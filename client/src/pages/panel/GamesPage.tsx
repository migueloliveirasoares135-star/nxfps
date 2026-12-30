import {
  AlertTriangle,
  Check,
  Gamepad2,
  HardDriveDownload,
  Loader,
  Play,
  RefreshCw,
  Rocket,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ApplyBar from "@/components/ApplyBar";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import GameProfiles from "./GameProfiles";
import { optimizationManifest } from "@/data/optimizationManifest";
import {
  applyOptimizations,
  cancelOptimizationRun,
  undoOptimizations,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import { useApplyProgress } from "@/lib/useApplyProgress";
import {
  formatBytes,
  nativeAvailable,
  openFiveM,
  peekFiveM,
  readFiveM,
  eraseFiveMCache,
} from "@/lib/native";
import type { FiveMInfo } from "@/lib/native";
import { translateBackend } from "@/i18n/backend";
import { useI18n } from "@/i18n/core";

const labels: Record<string, string> = {
  cache: "Cache de recursos dos servidores",
  "server-cache": "Cache do servidor",
  "server-cache-priv": "Cache privado (login de servidores)",
  blob_cache_1: "Cache de assets",
  blob_files_1: "Arquivos de assets",
  tmp: "Arquivos temporários do FiveM",
};

const FIVEM_TWEAKS = [
  {
    id: "nxfps-prioridade-alta-fivem-ps1",
    detail:
      "Coloca o processo do FiveM em prioridade alta enquanto o jogo está aberto.",
  },
  {
    id: "v3-fivem-performance-reg",
    detail:
      "Sobe a prioridade do FiveM e desliga o Game DVR; as chaves são exportadas antes.",
  },
] as const;

const fivemOptimizations = FIVEM_TWEAKS.flatMap(tweak => {
  const item = optimizationManifest.find(
    asset => asset.id === tweak.id && asset.approved
  );
  return item ? [{ id: item.id, name: item.name, detail: tweak.detail }] : [];
});

const FIVEM_BACKUP_KEY = "nxfps.fivemBackup";

export default function GamesPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  // Começa do último resultado: reabrir a página não pode mostrar "não encontrado" enquanto
  // o Windows ainda está contando os arquivos de cache.
  const [info, setInfo] = useState<FiveMInfo | null>(peekFiveM);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState("");
  const [probing, setProbing] = useState(!peekFiveM());
  const [fivemOptBusy, setFivemOptBusy] = useState(false);
  const fivemProgress = useApplyProgress(fivemOptBusy);
  const [fivemUndoBusy, setFivemUndoBusy] = useState(false);
  const [fivemConfirm, setFivemConfirm] = useState(false);
  const [fivemRun, setFivemRun] = useState<OptimizationRun | null>(null);
  const [fivemBackupDir, setFivemBackupDir] = useState(
    () => window.localStorage.getItem(FIVEM_BACKUP_KEY) ?? ""
  );

  const reload = () => {
    setBusy("probe");
    setProbing(true);
    readFiveM()
      .then(setInfo)
      .catch(() => {
        setInfo(null);
        toast.error(t("Não foi possível procurar o FiveM"), {
          description: t(
            "O painel pediu a lista de pastas ao Windows e ele não respondeu. Tente de novo em um instante."
          ),
        });
      })
      .finally(() => {
        setBusy("");
        setProbing(false);
      });
  };

  useEffect(reload, []);

  const clearCache = async (id: string) => {
    setBusy(id);
    try {
      const result = await eraseFiveMCache(id);
      const freed = formatBytes(result.freedBytes);
      toast.success(t("Cache limpo"), {
        description: t("{size} liberados.", { size: freed }),
      });
      onNotify(
        t("Cache do FiveM limpo"),
        t("{size} liberados.", { size: freed })
      );
      reload();
    } catch (error) {
      toast.error(t("Não deu para limpar"), {
        description:
          error instanceof Error ? translateBackend(error.message, lang, t) : undefined,
      });
    } finally {
      // O reload acima já marcou "probe": só limpa o estado se ainda for desta pasta.
      setBusy(current => (current === id ? "" : current));
    }
  };

  const launch = async (withAddress?: string) => {
    setBusy("launch");
    try {
      await openFiveM(withAddress);
      toast.success(
        withAddress
          ? t("Abrindo o FiveM em {address}", { address: withAddress })
          : t("Abrindo o FiveM")
      );
      onNotify(
        t("FiveM iniciado"),
        withAddress
          ? t("Conectando em {address}", { address: withAddress })
          : t("Aberto pelo painel.")
      );
    } catch (error) {
      toast.error(t("FiveM não abriu"), {
        description:
          error instanceof Error ? translateBackend(error.message, lang, t) : undefined,
      });
    } finally {
      setBusy("");
    }
  };

  const applyFivemOptimizations = async () => {
    setFivemOptBusy(true);
    setFivemRun(null);
    try {
      const result = await applyOptimizations(
        fivemOptimizations.map(item => item.id)
      );
      setFivemRun(result);
      if (result.canceled) {
        toast.info(t("Nada foi aplicado"), {
          description: t(
            "Você não autorizou o administrador do Windows, então as chaves não foram liberadas."
          ),
        });
        return;
      }
      if (result.backupDir) {
        window.localStorage.setItem(FIVEM_BACKUP_KEY, result.backupDir);
        setFivemBackupDir(result.backupDir);
      }
      const good = result.results.filter(row => row.ok).length;
      if (result.stopped) {
        const detail = t(
          "{finished} de {total} ajustes aplicados antes de você parar.",
          { finished: good, total: fivemOptimizations.length }
        );
        toast.info(t("Passada interrompida"), { description: detail });
        onNotify(t("Passada interrompida"), detail);
        return;
      }
      toast.success(t("Otimizações FiveM aplicadas"), {
        description: t("{good} de {total} ajustes aplicados{backup}.", {
          good,
          total: fivemOptimizations.length,
          backup: result.backedUp
            ? ` · ${t("{count} chave(s) no backup", { count: result.backedUp })}`
            : "",
        }),
      });
      onNotify(
        t("Otimizações FiveM aplicadas"),
        t("{good} de {total} ajustes de prioridade e Game DVR.", {
          good,
          total: fivemOptimizations.length,
        })
      );
    } catch (error) {
      toast.error(t("Não deu para aplicar no FiveM"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("O executor recusou a rodada antes de rodar."),
      });
    } finally {
      setFivemOptBusy(false);
    }
  };

  const undoFivemOptimizations = async () => {
    if (!fivemBackupDir || fivemUndoBusy) return;
    setFivemUndoBusy(true);
    try {
      const restored = await undoOptimizations(fivemBackupDir);
      if (restored > 0) {
        toast.success(t("Backup do FiveM reimportado"), {
          description: t("{count} chave(s) voltaram ao valor anterior.", {
            count: restored,
          }),
        });
        onNotify(
          t("Otimizações FiveM desfeitas"),
          t("{count} chave(s) restauradas.", { count: restored })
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
      setFivemUndoBusy(false);
    }
  };

  const installed = info?.installed ?? false;
  const cleanable = (info?.caches ?? []).filter(item => item.files > 0);

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("JOGOS / OTIMIZAÇÃO")}</div>
          <h1>
            {t("Configurar jogos")}
            <span>.</span>
          </h1>
          <p>
            {t(
              "Escolha o jogo, otimize com um clique e cuide dos caches do FiveM."
            )}
          </p>
        </div>
        <button
          className="analysis-run"
          onClick={reload}
          disabled={busy === "probe"}
        >
          <RefreshCw
            className={busy === "probe" ? "spin" : undefined}
            size={15}
          />{" "}
          {busy === "probe" ? t("Procurando…") : t("Procurar de novo")}
        </button>
      </section>

      <GameProfiles onNotify={onNotify} />

      {probing && !info && (
        <section className="client-card fivem-probing">
          <RefreshCw className="spin" size={19} />
          <div>
            <strong>{t("Procurando o FiveM")}</strong>
            <small>
              {t(
                "Lendo {path} e contando os arquivos de cache. Pode levar alguns segundos.",
                {
                  path: nativeAvailable
                    ? "AppData\\Local\\FiveM"
                    : t("a pasta de dados"),
                }
              )}
            </small>
          </div>
        </section>
      )}

      {!probing && !installed && (
        <section className="client-card fivem-missing">
          <Gamepad2 size={20} />
          <div>
            <strong>{t("FiveM não foi encontrado")}</strong>
            <small>
              {nativeAvailable
                ? t(
                    "Abra o FiveM pelo menos uma vez para ele criar a pasta de dados. O painel procura em AppData\\Local\\FiveM."
                  )
                : t("No aplicativo Windows esta tela acha o FiveM instalado.")}
            </small>
          </div>
          <button className="analysis-run" onClick={reload}>
            <RefreshCw size={14} /> {t("Procurar de novo")}
          </button>
        </section>
      )}

      {installed && (
        <section className="games-layout">
          <div className="client-card games-launch">
            <div className="client-card-header">
              <div>
                <div className="client-kicker">{t("INICIAR")}</div>
                <h2>{t("Abrir o FiveM")}</h2>
                <p>
                  {t("Use o painel no lugar do atalho da área de trabalho.")}
                </p>
              </div>
              <Gamepad2 size={19} />
            </div>
            <button
              className="games-play"
              onClick={() => void launch()}
              disabled={busy === "launch"}
            >
              <Play size={16} />{" "}
              {busy === "launch" ? t("Abrindo…") : t("Abrir FiveM")}
            </button>
            <div className="games-connect">
              <label>
                {t("Conectar direto a um servidor")}
                <input
                  value={address}
                  onChange={event => setAddress(event.target.value.trim())}
                  placeholder="servidor.portfive:30120"
                  spellCheck={false}
                />
              </label>
              <button
                onClick={() => void launch(address)}
                disabled={!address || busy === "launch"}
              >
                {t("Conectar")}
              </button>
            </div>
            <div className="info-lines">
              <span>
                {t("Instalado em")}{" "}
                <strong className="path-value">{info?.exePath || "—"}</strong>
              </span>
            </div>
          </div>

          <div className="client-card games-cache">
            <div className="client-card-header">
              <div>
                <div className="client-kicker">{t("CACHE")}</div>
                <h2>
                  {t("{size} ocupados", {
                    size: formatBytes(info?.cacheBytes),
                  })}
                </h2>
                <p>
                  {t(
                    "Limpar resolve “servidor não carrega” e avatar travado."
                  )}
                </p>
              </div>
              <HardDriveDownload size={19} />
            </div>
            <div className="games-cache-list">
              {(info?.caches ?? []).map(item => (
                <div className="games-cache-row" key={item.name}>
                  <div>
                    <strong>{t(labels[item.name] ?? item.name)}</strong>
                    <small>
                      {t("{files} arquivos · {size}", {
                        files: item.files,
                        size: formatBytes(item.bytes),
                      })}
                    </small>
                  </div>
                  <button
                    onClick={() => void clearCache(item.name)}
                    disabled={busy === item.name || item.files === 0}
                  >
                    <Trash2 size={14} />{" "}
                    {busy === item.name ? t("Limpando") : t("Limpar")}
                  </button>
                </div>
              ))}
            </div>
            <button
              className="games-clear-all"
              onClick={() => void clearCache("all")}
              disabled={busy !== "" || cleanable.length === 0}
            >
              <Trash2 size={15} />{" "}
              {t("Limpar tudo ({size})", {
                size: formatBytes(info?.cacheBytes),
              })}
            </button>
            <div className="games-cache-note">
              <span>
                {t(
                  "“{label}” guarda o token dos servidores: ao limpar, você precisa entrar de novo em cada um.",
                  { label: t(labels["server-cache-priv"]) }
                )}
              </span>
            </div>
          </div>

          <div className="client-card games-optimizations">
            <div className="optimize-all-top">
              <div className="optimization-module-icon">
                <Rocket size={21} />
              </div>
              <div>
                <div className="client-kicker">{t("FIVEM +FPS")}</div>
                <h2>{t("Otimizações do FiveM")}</h2>
                <p>
                  {t(
                    "Prioridade alta no processo e Game DVR desligado para o FiveM, com backup antes de escrever no registro."
                  )}
                </p>
              </div>
              {fivemOptBusy ? (
                <ApplyBar
                  label={
                    fivemProgress.total > 0 && fivemProgress.done > 0
                      ? t("Aplicando {done} de {total}", {
                          done: fivemProgress.done,
                          total: fivemProgress.total,
                        })
                      : t("Aplicando…")
                  }
                  percent={fivemProgress.percent}
                  onStop={() => void cancelOptimizationRun()}
                />
              ) : (
                <button
                  className="optimize-all-run"
                  onClick={() => setFivemConfirm(true)}
                  disabled={!nativeAvailable}
                >
                  <Rocket size={16} /> {t("Aplicar agora")}
                </button>
              )}
            </div>

            {!nativeAvailable && (
              <p className="optimize-all-note">
                {t(
                  "Os {count} ajustes do FiveM ficam para o aplicativo Windows — no Preview nada é aplicado.",
                  { count: fivemOptimizations.length }
                )}
              </p>
            )}

            {fivemRun?.stopped && (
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
                      {
                        finished: fivemRun.results.filter(row => row.ok)
                          .length,
                        total: fivemOptimizations.length,
                      }
                    )}
                  </small>
                </div>
              </div>
            )}

            <div className="games-opt-list">
              {fivemOptimizations.map(item => (
                <div className="games-opt-item" key={item.id}>
                  <Check size={14} />
                  <div>
                    <strong>{item.name}</strong>
                    <small>{t(item.detail)}</small>
                  </div>
                </div>
              ))}
            </div>

            {fivemRun && !fivemRun.canceled && !fivemRun.stopped && (
              <div
                className="optimize-all-done"
                role="status"
                aria-live="polite"
              >
                <span className="optimize-all-done-mark">
                  <Check size={18} />
                </span>
                <div>
                  <strong>
                    {t("{applied} de {total} ajustes aplicados", {
                      applied: fivemRun.results.filter(row => row.ok).length,
                      total: fivemRun.results.length,
                    })}
                  </strong>
                  <small>
                    {fivemRun.results.some(row => !row.ok)
                      ? t("O motivo de cada falha está na lista abaixo.")
                      : t(
                          "Prioridade do FiveM e Game DVR configurados pelo painel."
                        )}
                  </small>
                </div>
              </div>
            )}

            {fivemRun && fivemRun.results.length > 0 && (
              <ul className="optimize-all-report">
                {fivemRun.results.map(row => (
                  <li key={row.id}>
                    {row.ok ? <Check size={12} /> : <AlertTriangle size={12} />}{" "}
                    <strong>{row.name}</strong>:{" "}
                    {translateBackend(row.detail, lang, t)}
                  </li>
                ))}
              </ul>
            )}

            {fivemBackupDir && (
              <div className="optimize-all-undo">
                <div>
                  <strong>{t("Última rodada do FiveM guardada")}</strong>
                  <small>{fivemBackupDir}</small>
                </div>
                <button
                  onClick={() => void undoFivemOptimizations()}
                  disabled={fivemUndoBusy}
                >
                  {fivemUndoBusy ? (
                    <Loader className="spin" size={13} />
                  ) : (
                    <Undo2 size={13} />
                  )}{" "}
                  {fivemUndoBusy ? t("Desfazendo") : t("Desfazer registro")}
                </button>
              </div>
            )}

            <PanelConfirm
              open={fivemConfirm}
              kicker={t("FIVEM +FPS")}
              title={t("Aplicar as otimizações do FiveM agora?")}
              description={
                <>
                  {t(
                    "Vou aplicar {count} ajustes revisados do FiveM como administrador do Windows uma vez; as chaves de registro são exportadas antes de mudar.",
                    { count: fivemOptimizations.length }
                  )}
                  <AdminRunHint />
                </>
              }
              points={[
                t(
                  "Prioridade alta para o processo do FiveM enquanto ele estiver aberto."
                ),
                t(
                  "Game DVR desligado e prioridade do FiveM ajustada no registro."
                ),
                t("Nada apaga arquivo nem mexe nos gráficos do jogo."),
                t("O botão Desfazer registro reimporta o backup desta rodada."),
              ]}
              footnote={t(
                "O script de prioridade só tem efeito com o FiveM aberto; o ajuste de registro vale para as próximas vezes."
              )}
              confirmLabel={t("Aplicar agora")}
              onCancel={() => setFivemConfirm(false)}
              onConfirm={() => {
                setFivemConfirm(false);
                void applyFivemOptimizations();
              }}
            />
          </div>
        </section>
      )}

      <div className="module-tip">
        <Gamepad2 size={15} />
        <span>
          {t(
            "Limpar cache não apaga suas configs, screenshots nem histórico de servidor. Só os arquivos baixados dos servidores voltam a ser baixados."
          )}
        </span>
      </div>
    </div>
  );
}
