import {
  AlertTriangle,
  Check,
  Cpu,
  Gamepad2,
  Loader,
  MemoryStick,
  Square,
  Undo2,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import cs2Cover from "@/assets/games/cs2.jpg";
import fivemLogo from "@/assets/games/fivem-logo.svg";
import fortniteCover from "@/assets/games/fortnite.jpg";
import freefireCover from "@/assets/games/freefire.jpg";
import minecraftCover from "@/assets/games/minecraft.jpg";
import robloxCover from "@/assets/games/roblox.jpg";
import valorantCover from "@/assets/games/valorant.jpg";
import {
  GAME_PROFILES,
  nominalRamGb,
  resolveGameProfile,
  type GameProfile,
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

const GAME_COVERS: Partial<Record<string, string>> = {
  fortnite: fortniteCover,
  valorant: valorantCover,
  cs2: cs2Cover,
  roblox: robloxCover,
  minecraft: minecraftCover,
  freefire: freefireCover,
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
  if (
    fromProfile === "nvidia" ||
    fromProfile === "amd" ||
    fromProfile === "intel"
  )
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

function readBackups(): Record<string, string> {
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
}

export default function GameProfiles({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  const [hardware, setHardware] = useState(readHardware);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [undoBusyId, setUndoBusyId] = useState<string | null>(null);
  const [runs, setRuns] = useState<Record<string, OptimizationRun>>({});
  const [runTotals, setRunTotals] = useState<Record<string, number>>({});
  const [backups, setBackups] = useState<Record<string, string>>(readBackups);

  const progress = useApplyProgress(Boolean(busyId));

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

  const busyGame = busyId
    ? (GAME_PROFILES.find(item => item.id === busyId) ?? null)
    : null;
  const confirmGame = confirmId
    ? (GAME_PROFILES.find(item => item.id === confirmId) ?? null)
    : null;
  const confirmResolved = confirmGame
    ? resolveGameProfile(confirmGame, hardware)
    : null;
  const confirmRun = confirmGame ? runs[confirmGame.id] : undefined;
  const confirmApplied = confirmRun
    ? confirmRun.results.filter(row => row.ok).length
    : 0;
  const confirmDone = Boolean(
    confirmRun &&
      !confirmRun.canceled &&
      !confirmRun.stopped &&
      confirmApplied > 0
  );

  const vendorName = VENDOR_NAMES[hardware.vendor] ?? "";
  const nominalRam = nominalRamGb(hardware.ramGb);

  const apply = async (game: GameProfile) => {
    const resolved = resolveGameProfile(game, hardware);
    const ids = resolved.items.map(item => item.id);
    if (!ids.length || busyId) return;
    setBusyId(game.id);
    setRuns(current => {
      const next = { ...current };
      delete next[game.id];
      return next;
    });
    setRunTotals(current => ({ ...current, [game.id]: ids.length }));
    try {
      const result = await applyOptimizations(ids);
      setRuns(current => ({ ...current, [game.id]: result }));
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
      if (good === 0) {
        const detail = t("Nenhum ajuste foi aplicado — veja o motivo abaixo.");
        toast.error(t("Não deu para aplicar o perfil"), {
          description: detail,
        });
        onNotify(t("Não deu para aplicar o perfil"), detail);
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
      setBusyId(null);
    }
  };

  const undo = async (game: GameProfile) => {
    const backupDir = backups[game.id];
    if (!backupDir || undoBusyId || busyId) return;
    setUndoBusyId(game.id);
    try {
      const restored = await undoOptimizations(backupDir);
      if (restored > 0) {
        toast.success(t("Backup reimportado"), {
          description: t("{restored} chave(s) voltaram ao valor anterior.", {
            restored,
          }),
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
      setUndoBusyId(null);
    }
  };

  const stoppedRuns = GAME_PROFILES.flatMap(game => {
    const run = runs[game.id];
    if (!run?.stopped) return [];
    return [
      {
        game,
        applied: run.results.filter(row => row.ok).length,
        total: runTotals[game.id] ?? run.results.length,
      },
    ];
  });
  const failureRuns = GAME_PROFILES.flatMap(game => {
    const failed = (runs[game.id]?.results ?? []).filter(row => !row.ok);
    return failed.length ? [{ game, failed }] : [];
  });
  const backupGames = GAME_PROFILES.filter(game => backups[game.id]);
  const hasExtras =
    stoppedRuns.length > 0 || failureRuns.length > 0 || backupGames.length > 0;

  return (
    <section className="client-card optimize-all game-picks">
      <div className="optimize-all-top game-picks-top">
        <div className="optimization-module-icon">
          <Gamepad2 size={21} />
        </div>
        <div className="game-picks-copy">
          <div className="client-kicker">{t("PERFIS POR JOGO")}</div>
          <h2>{t("Otimizar por jogo")}</h2>
          <p>
            {t(
              "Clique no jogo e o painel aplica só os ajustes que importam para ele — e já pula o que não vale para a sua placa e memória."
            )}
          </p>
        </div>
        <div className="game-picks-hw" aria-label={t("Hardware detectado")}>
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

      {!nativeAvailable && (
        <p className="optimize-all-note game-picks-note">
          {t(
            "Os ajustes do perfil ficam para o aplicativo Windows — no Preview nada é aplicado."
          )}
        </p>
      )}

      <div
        className={`game-picks-grid${busyId ? " is-running" : ""}`}
        role="list"
      >
        {GAME_PROFILES.map(game => {
          const resolved = resolveGameProfile(game, hardware);
          const run = runs[game.id];
          const appliedCount = run
            ? run.results.filter(row => row.ok).length
            : 0;
          const busy = busyId === game.id;
          const done = Boolean(
            run && !run.canceled && !run.stopped && appliedCount > 0
          );
          const cover = GAME_COVERS[game.id];
          const disabled = !nativeAvailable || Boolean(busyId);
          const state = busy ? "busy" : done ? "done" : "idle";
          const actionLabel = busy
            ? t("Otimizando {game}", { game: game.name })
            : done
              ? t("Aplicar o perfil {game} de novo", { game: game.name })
              : t("Otimizar {game}", { game: game.name });

          return (
            <article
              key={game.id}
              role="listitem"
              data-game={game.id}
              data-state={state}
              className={`game-pick-card${busy ? " is-busy" : ""}${
                done ? " is-done" : ""
              }`}
            >
              {cover ? (
                <img
                  className="game-pick-cover"
                  src={cover}
                  alt=""
                  draggable={false}
                />
              ) : (
                <div
                  className="game-pick-cover game-pick-fivem"
                  role="img"
                  aria-label={game.name}
                >
                  <img
                    className="game-pick-fivem-mark"
                    src={fivemLogo}
                    alt=""
                    draggable={false}
                  />
                </div>
              )}
              <div className="game-pick-shade" aria-hidden="true" />
              <span className="game-pick-kicker">{t(game.kicker)}</span>
              <div className="game-pick-bottom">
                <strong className="game-pick-name">{game.name}</strong>
                <button
                  type="button"
                  className={`game-pick-btn${done ? " is-done" : ""}`}
                  onClick={() => setConfirmId(game.id)}
                  disabled={disabled}
                  aria-label={actionLabel}
                  title={t("{count} ajustes para este PC", {
                    count: resolved.items.length,
                  })}
                >
                  {busy ? (
                    <>
                      <span className="game-pick-spinner" aria-hidden="true" />
                      {t("Otimizando…")}
                    </>
                  ) : done ? (
                    <>
                      <Check size={12} strokeWidth={3} />
                      {t("Pronto")}
                    </>
                  ) : (
                    <>
                      <Zap size={12} />
                      {t("Otimizar")}
                    </>
                  )}
                </button>
              </div>
              {busy && (
                <div
                  className="game-pick-progress"
                  role="progressbar"
                  aria-label={t("Progresso da aplicação")}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress.percent}
                >
                  <i
                    className={
                      progress.percent === undefined
                        ? "indeterminate"
                        : undefined
                    }
                    style={
                      progress.percent === undefined
                        ? undefined
                        : { width: `${Math.max(4, progress.percent)}%` }
                    }
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>

      {busyGame && (
        <div
          className="game-picks-running-row"
          role="status"
          aria-live="polite"
        >
          <span className="game-picks-running">
            <Loader className="spin" size={12} />
            {progress.total > 0
              ? t("Aplicando {done} de {total} em {game}", {
                  done: progress.done,
                  total: progress.total,
                  game: busyGame.name,
                })
              : t("Aplicando o perfil {game}…", { game: busyGame.name })}
          </span>
          <button
            type="button"
            className="game-picks-stop"
            onClick={() => void cancelOptimizationRun()}
          >
            <Square size={10} fill="currentColor" /> {t("Parar")}
          </button>
        </div>
      )}

      {hasExtras && (
        <div className="game-picks-extras">
          {stoppedRuns.map(({ game, applied, total }) => (
            <div
              className="game-picks-alert"
              key={`stopped-${game.id}`}
              role="status"
            >
              <Square size={12} fill="currentColor" />
              <div>
                <strong>
                  {game.name} · {t("Passada interrompida")}
                </strong>
                <small>
                  {t(
                    "{finished} de {total} ajustes aplicados antes de você parar.",
                    { finished: applied, total }
                  )}
                </small>
              </div>
            </div>
          ))}

          {failureRuns.map(({ game, failed }) => (
            <details className="game-picks-report" key={`failed-${game.id}`}>
              <summary>
                <AlertTriangle size={12} />
                <span>
                  {game.name}:{" "}
                  {t("{count} ajuste(s) ficaram de fora", {
                    count: failed.length,
                  })}{" "}
                  — {t("Ver motivo")}
                </span>
              </summary>
              <ul className="optimize-all-report">
                {failed.map((row, index) => (
                  <li key={`${row.id}-${index}`}>
                    <AlertTriangle size={12} /> <strong>{row.name}</strong>:{" "}
                    {translateBackend(row.detail, lang, t)}
                  </li>
                ))}
              </ul>
            </details>
          ))}

          {backupGames.map(game => {
            const undoing = undoBusyId === game.id;
            return (
              <div className="optimize-all-undo" key={`backup-${game.id}`}>
                <div>
                  <strong>
                    {t("Última rodada de {game} guardada", {
                      game: game.name,
                    })}
                  </strong>
                  <small>{backups[game.id]}</small>
                </div>
                <button
                  type="button"
                  onClick={() => void undo(game)}
                  disabled={Boolean(busyId) || undoBusyId !== null}
                >
                  {undoing ? (
                    <Loader className="spin" size={13} />
                  ) : (
                    <Undo2 size={13} />
                  )}{" "}
                  {undoing ? t("Desfazendo") : t("Desfazer registro")}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="game-picks-foot">
        <span>
          <b>{t("Backup antes de aplicar")}</b> ·{" "}
          {t("dá para desfazer quando quiser")}
        </span>
        <span>
          <b>{t("{count} jogos", { count: GAME_PROFILES.length })}</b> ·{" "}
          {t("ajustes revisados")}
        </span>
      </div>

      <PanelConfirm
        open={Boolean(confirmGame && confirmResolved)}
        kicker={t("PERFIS POR JOGO")}
        title={
          confirmGame
            ? t("Aplicar o perfil {game} agora?", { game: confirmGame.name })
            : ""
        }
        description={
          confirmGame && confirmResolved ? (
            <>
              {t(
                "Vou aplicar {count} ajustes revisados do perfil {game} como administrador do Windows uma vez. Cada chave de registro é exportada para backup antes de mudar.",
                {
                  count: confirmResolved.items.length,
                  game: confirmGame.name,
                }
              )}
              <AdminRunHint />
            </>
          ) : null
        }
        points={
          confirmResolved
            ? [
                t(
                  "Entram os {count} ajustes revisados que valem para este jogo e para o seu PC.",
                  { count: confirmResolved.items.length }
                ),
                t(
                  "Ajustes que não valem para a sua placa ou memória já ficaram de fora."
                ),
                t(
                  "Nada apaga arquivo nem mexe nas configurações internas do jogo."
                ),
                t("O botão Desfazer registro reimporta o backup desta rodada."),
              ]
            : []
        }
        footnote={t("O perfil não altera nem apaga os arquivos do jogo.")}
        confirmLabel={confirmDone ? t("Aplicar de novo") : t("Aplicar perfil")}
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          const game = confirmGame;
          setConfirmId(null);
          if (game) void apply(game);
        }}
      />
    </section>
  );
}
