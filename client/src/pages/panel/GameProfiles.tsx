import {
  AlertTriangle,
  Boxes,
  Check,
  Cpu,
  Crosshair,
  Focus,
  Gamepad2,
  Loader,
  MemoryStick,
  Square,
  Swords,
  Target,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ApplyBar from "@/components/ApplyBar";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import {
  GAME_PROFILES,
  nominalRamGb,
  resolveGameProfile,
  type GameProfileIcon,
} from "@/data/gameProfiles";
import {
  applyOptimizations,
  cancelOptimizationRun,
  undoOptimizations,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import { useApplyProgress } from "@/lib/useApplyProgress";
import {
  nativeAvailable,
  peekProfile,
  peekSystemInfo,
  readProfile,
  readSystemInfo,
} from "@/lib/native";
import { translateBackend } from "@/i18n/backend";
import { useI18n } from "@/i18n/core";

const GAME_ICONS: Record<GameProfileIcon, LucideIcon> = {
  fivem: Gamepad2,
  fortnite: Target,
  valorant: Focus,
  cs2: Crosshair,
  roblox: Boxes,
};

const VENDOR_NAMES: Record<string, string> = {
  nvidia: "NVIDIA",
  amd: "AMD",
  intel: "Intel",
};

const BACKUP_PREFIX = "nxfps.gameProfileBackup.";

function normalizeVendor(
  profileVendor: string | undefined,
  gpuVendor: string | undefined
) {
  const fromProfile = (profileVendor ?? "").toLowerCase();
  if (fromProfile === "nvidia" || fromProfile === "amd" || fromProfile === "intel")
    return fromProfile;
  const raw = (gpuVendor ?? "").toLowerCase();
  if (raw.includes("nvidia")) return "nvidia";
  if (raw.includes("amd") || raw.includes("radeon")) return "amd";
  if (raw.includes("intel")) return "intel";
  return "desconhecido";
}

function readHardware() {
  const profile = peekProfile();
  const info = peekSystemInfo();
  return {
    vendor: normalizeVendor(profile?.vendor, info?.gpuVendor),
    ramGb: info && info.ramTotalMb > 0 ? info.ramTotalMb / 1024 : 0,
  };
}

export default function GameProfiles({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  const [hardware, setHardware] = useState(readHardware);
  const [gameId, setGameId] = useState(GAME_PROFILES[0].id);
  const [deselected, setDeselected] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [run, setRun] = useState<OptimizationRun | null>(null);
  const [runTotal, setRunTotal] = useState(0);
  const [backups, setBackups] = useState<Record<string, string>>(() => {
    const saved: Record<string, string> = {};
    try {
      for (const game of GAME_PROFILES) {
        const dir = window.localStorage.getItem(BACKUP_PREFIX + game.id);
        if (dir) saved[game.id] = dir;
      }
    } catch {
      // Sem localStorage o backup só não é lembrado entre sessões.
    }
    return saved;
  });

  const progress = useApplyProgress(busy);

  useEffect(() => {
    let alive = true;
    Promise.all([
      readProfile().catch(() => null),
      readSystemInfo().catch(() => null),
    ])
      .then(([profile, info]) => {
        if (!alive) return;
        setHardware({
          vendor: normalizeVendor(profile?.vendor, info?.gpuVendor),
          ramGb: info && info.ramTotalMb > 0 ? info.ramTotalMb / 1024 : 0,
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const game = GAME_PROFILES.find(item => item.id === gameId) ?? GAME_PROFILES[0];
  const resolved = resolveGameProfile(game, hardware);
  const categories = Array.from(
    new Set(resolved.items.map(item => item.category))
  ).slice(0, 6);
  const gameDeselected = deselected[game.id] ?? [];
  const enabled = resolved.items.filter(
    item => !gameDeselected.includes(item.id)
  );
  const enabledIds = enabled.map(item => item.id);
  const allSelected =
    resolved.items.length > 0 && enabled.length === resolved.items.length;
  const backupDir = backups[game.id] ?? "";

  const rows = run?.results ?? [];
  const applied = rows.filter(row => row.ok).length;
  const failed = rows.filter(row => !row.ok);
  const stopped = Boolean(run?.stopped);
  const done = Boolean(run) && !run?.canceled && !stopped;

  const vendorName = VENDOR_NAMES[hardware.vendor] ?? "";
  const nominalRam = nominalRamGb(hardware.ramGb);

  const selectGame = (id: string) => {
    if (busy || id === game.id) return;
    setGameId(id);
    setRun(null);
    setRunTotal(0);
    setConfirm(false);
  };

  const toggle = (id: string) => {
    if (busy) return;
    setDeselected(current => {
      const list = current[game.id] ?? [];
      const next = list.includes(id)
        ? list.filter(item => item !== id)
        : [...list, id];
      return { ...current, [game.id]: next };
    });
  };

  const selectAll = (select: boolean) => {
    if (busy) return;
    setDeselected(current => ({
      ...current,
      [game.id]: select ? [] : resolved.items.map(item => item.id),
    }));
  };

  const apply = async () => {
    const ids = enabledIds;
    if (!ids.length) return;
    setBusy(true);
    setRun(null);
    setRunTotal(ids.length);
    try {
      const result = await applyOptimizations(ids);
      setRun(result);
      if (result.canceled) {
        toast.info(t("Nada foi aplicado"), {
          description: t(
            "Você não autorizou o administrador do Windows, então as chaves não foram liberadas."
          ),
        });
        return;
      }
      if (result.backupDir) {
        try {
          window.localStorage.setItem(
            BACKUP_PREFIX + game.id,
            result.backupDir
          );
        } catch {
          // Sem localStorage o botão desfazer só não aparece depois de fechar.
        }
        setBackups(current => ({ ...current, [game.id]: result.backupDir }));
      }
      const good = result.results.filter(row => row.ok).length;
      if (result.stopped) {
        const detail = t(
          "{finished} de {total} ajustes aplicados antes de você parar.",
          { finished: good, total: ids.length }
        );
        toast.info(t("Passada interrompida"), { description: detail });
        onNotify(t("Passada interrompida"), detail);
        return;
      }
      toast.success(t("Perfil {game} aplicado", { game: game.name }), {
        description: t("{good} de {total} ajustes aplicados{backup}.", {
          good,
          total: ids.length,
          backup: result.backedUp
            ? ` · ${t("{count} chave(s) no backup", { count: result.backedUp })}`
            : "",
        }),
      });
      onNotify(
        t("Perfil {game} aplicado", { game: game.name }),
        t("{good} de {total} ajustes do perfil {game}.", {
          good,
          total: ids.length,
          game: game.name,
        })
      );
    } catch (error) {
      toast.error(t("Não deu para aplicar o perfil"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("O executor recusou a rodada antes de rodar."),
      });
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    if (!backupDir || undoBusy) return;
    setUndoBusy(true);
    try {
      const restored = await undoOptimizations(backupDir);
      if (restored > 0) {
        toast.success(t("Backup reimportado"), {
          description: t(
            "{restored} chave(s) voltaram ao valor anterior.",
            { restored }
          ),
        });
        onNotify(
          t("Perfil {game} desfeito", { game: game.name }),
          t("{restored} chave(s) restauradas.", { restored })
        );
      } else {
        toast.info(t("Nada foi reimportado"), {
          description: t(
            "Você não autorizou o administrador do Windows ou o backup já tinha sido usado."
          ),
        });
      }
    } catch (error) {
      toast.error(t("Não deu para desfazer"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("A pasta de backup não existe mais neste PC."),
      });
    } finally {
      setUndoBusy(false);
    }
  };

  return (
    <section className="client-card optimize-all game-profiles">
      <div className="optimize-all-top">
        <div className="optimization-module-icon">
          <Swords size={21} />
        </div>
        <div>
          <div className="client-kicker">{t("PRESETS POR JOGO")}</div>
          <h2>{t("Perfis por jogo")}</h2>
          <p>
            {t(
              "Escolha o jogo e o painel deixa marcados só os ajustes que importam para ele — e já pula os que não valem para o seu PC."
            )}
          </p>
        </div>
        <div
          className="game-profiles-hw"
          aria-label={t("Hardware detectado")}
        >
          <span>
            <Cpu size={12} />{" "}
            {vendorName
              ? t("Placa {vendor}", { vendor: vendorName })
              : t("Placa não identificada")}
          </span>
          <span>
            <MemoryStick size={12} />{" "}
            {nominalRam
              ? t("{ram} GB RAM", { ram: nominalRam })
              : t("RAM não detectada")}
          </span>
        </div>
      </div>

      <div
        className="game-profile-tabs"
        role="tablist"
        aria-label={t("Jogos")}
      >
        {GAME_PROFILES.map(item => {
          const Icon = GAME_ICONS[item.icon];
          const active = item.id === game.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? "active" : ""}
              onClick={() => selectGame(item.id)}
              disabled={busy}
            >
              <Icon size={15} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </div>

      <div
        className="game-profile-panel"
        role="tabpanel"
        aria-label={game.name}
      >
        <div className="game-profile-intro">
          <div>
            <div className="client-kicker">{t(game.kicker)}</div>
            <h3>{game.name}</h3>
            <p>{t(game.tagline)}</p>
            <div className="game-profile-tags">
              {categories.map(category => (
                <span key={category}>{t(category)}</span>
              ))}
            </div>
          </div>
          {busy ? (
            <ApplyBar
              label={
                progress.total > 0 && progress.done > 0
                  ? t("Aplicando {done} de {total}", {
                      done: progress.done,
                      total: progress.total,
                    })
                  : t("Aplicando…")
              }
              percent={progress.percent}
              onStop={() => void cancelOptimizationRun()}
            />
          ) : (
            <button
              className="optimize-all-run"
              onClick={() => setConfirm(true)}
              disabled={!nativeAvailable || enabledIds.length === 0}
            >
              <Check size={16} />{" "}
              {done ? t("Aplicar de novo") : t("Aplicar perfil")}
            </button>
          )}
        </div>

        {!nativeAvailable && (
          <p className="optimize-all-note">
            {t(
              "Os ajustes do perfil ficam para o aplicativo Windows — no Preview nada é aplicado."
            )}
          </p>
        )}

        <div className="game-profile-hints">
          {resolved.ramItem ? (
            <span className="ok">
              <Check size={12} />{" "}
              {t("Ajuste de memória para {ram} incluído", {
                ram: resolved.ramLabel,
              })}
            </span>
          ) : (
            <span>
              <AlertTriangle size={12} />{" "}
              {t("RAM não detectada: o ajuste de memória ficou de fora")}
            </span>
          )}
          {resolved.excludedByVendor.length > 0 && (
            <span>
              <AlertTriangle size={12} />{" "}
              {vendorName
                ? t(
                    "Placa {vendor}: {count} ajuste(s) exclusivo(s) de NVIDIA ficaram de fora",
                    {
                      vendor: vendorName,
                      count: resolved.excludedByVendor.length,
                    }
                  )
                : t(
                    "Placa não identificada: {count} ajuste(s) exclusivo(s) de NVIDIA ficaram de fora",
                    { count: resolved.excludedByVendor.length }
                  )}
            </span>
          )}
        </div>

        {stopped && run && (
          <div
            className="optimize-all-done optimize-all-stopped"
            role="status"
            aria-live="polite"
          >
            <span className="optimize-all-done-mark">
              <Square size={14} fill="currentColor" />
            </span>
            <div>
              <strong>{t("Passada interrompida")}</strong>
              <small>
                {t(
                  "{finished} de {total} ajustes aplicados antes de você parar.",
                  { finished: applied, total: runTotal }
                )}
              </small>
            </div>
          </div>
        )}

        {done && (
          <div className="optimize-all-done" role="status" aria-live="polite">
            <span className="optimize-all-done-mark">
              <Check size={18} />
            </span>
            <div>
              <strong>
                {t("{applied} de {total} ajustes do perfil {game} aplicados", {
                  applied,
                  total: runTotal,
                  game: game.name,
                })}
              </strong>
              <small>
                {failed.length
                  ? t(
                      "{count} ficaram de fora — o motivo está na lista abaixo.",
                      { count: failed.length }
                    )
                  : t("Perfil aplicado com backup das chaves de registro.")}
              </small>
            </div>
          </div>
        )}

        {rows.length > 0 && (
          <ul className="optimize-all-report">
            {rows.map((row, index) => (
              <li key={`${row.id}-${index}`}>
                {row.ok ? (
                  <Check size={12} />
                ) : (
                  <AlertTriangle size={12} />
                )}{" "}
                <strong>{row.name}</strong>:{" "}
                {translateBackend(row.detail, lang, t)}
              </li>
            ))}
          </ul>
        )}

        <div className="game-profile-list-head">
          <strong>
            {t("{enabled} de {total} ajustes marcados", {
              enabled: enabled.length,
              total: resolved.items.length,
            })}
          </strong>
          <div>
            <button
              type="button"
              onClick={() => selectAll(true)}
              disabled={busy || allSelected}
            >
              {t("Marcar todos")}
            </button>
            <button
              type="button"
              onClick={() => selectAll(false)}
              disabled={busy || enabled.length === 0}
            >
              {t("Limpar seleção")}
            </button>
          </div>
        </div>

        <ul className="game-profile-list">
          {resolved.items.map(item => {
            const on = enabledIds.includes(item.id);
            return (
              <li key={item.id} className={on ? "on" : "off"}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  aria-label={item.name}
                  className="game-profile-check"
                  onClick={() => toggle(item.id)}
                  disabled={busy}
                >
                  {on && <Check size={12} />}
                </button>
                <div>
                  <strong>{item.name}</strong>
                  <small>
                    {t(item.category)} · {t(item.summary)}
                  </small>
                </div>
              </li>
            );
          })}
        </ul>

        {backupDir && (
          <div className="optimize-all-undo">
            <div>
              <strong>
                {t("Última rodada de {game} guardada", { game: game.name })}
              </strong>
              <small>{backupDir}</small>
            </div>
            <button onClick={() => void undo()} disabled={undoBusy}>
              {undoBusy ? (
                <Loader className="spin" size={13} />
              ) : (
                <Undo2 size={13} />
              )}{" "}
              {undoBusy ? t("Desfazendo") : t("Desfazer registro")}
            </button>
          </div>
        )}
      </div>

      <PanelConfirm
        open={confirm}
        kicker={t("PERFIS POR JOGO")}
        title={t("Aplicar o perfil {game} agora?", { game: game.name })}
        description={
          <>
            {t(
              "Vou aplicar {count} ajustes revisados do perfil {game} como administrador do Windows uma vez. Cada chave de registro é exportada para backup antes de mudar.",
              { count: enabledIds.length, game: game.name }
            )}
            <AdminRunHint />
          </>
        }
        points={[
          t("Só entram os {count} ajustes marcados para este jogo.", {
            count: enabledIds.length,
          }),
          t(
            "Ajustes que não valem para a sua placa ou memória já ficaram de fora."
          ),
          t("Nada apaga arquivo nem mexe nas configurações internas do jogo."),
          t("O botão Desfazer registro reimporta o backup desta rodada."),
        ]}
        footnote={t("O perfil não altera nem apaga os arquivos do jogo.")}
        confirmLabel={t("Aplicar perfil")}
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          void apply();
        }}
      />
    </section>
  );
}
