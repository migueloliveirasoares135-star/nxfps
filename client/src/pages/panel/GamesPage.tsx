import {
  AlertTriangle,
  Check,
  Gamepad2,
  HardDriveDownload,
  Loader,
  Play,
  RefreshCw,
  Rocket,
  Trash2,
  Undo2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import { optimizationManifest } from "@/data/optimizationManifest";
import {
  applyOptimizations,
  undoOptimizations,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import {
  formatBytes,
  nativeAvailable,
  openFiveM,
  peekFiveM,
  readFiveM,
  eraseFiveMCache,
} from "@/lib/native";
import type { FiveMInfo } from "@/lib/native";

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
  // Começa do último resultado: reabrir a página não pode mostrar "não encontrado" enquanto
  // o Windows ainda está contando os arquivos de cache.
  const [info, setInfo] = useState<FiveMInfo | null>(peekFiveM);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState("");
  const [probing, setProbing] = useState(!peekFiveM());
  const [fivemOptBusy, setFivemOptBusy] = useState(false);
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
        toast.error("Não foi possível procurar o FiveM", {
          description:
            "O painel pediu a lista de pastas ao Windows e ele não respondeu. Tente de novo em um instante.",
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
      toast.success("Cache limpo", {
        description: `${formatBytes(result.freedBytes)} liberados.`,
      });
      onNotify(
        "Cache do FiveM limpo",
        `${formatBytes(result.freedBytes)} liberados.`
      );
      reload();
    } catch (error) {
      toast.error("Não deu para limpar", {
        description: error instanceof Error ? error.message : undefined,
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
        withAddress ? `Abrindo o FiveM em ${withAddress}` : "Abrindo o FiveM"
      );
      onNotify(
        "FiveM iniciado",
        withAddress ? `Conectando em ${withAddress}` : "Aberto pelo painel."
      );
    } catch (error) {
      toast.error("FiveM não abriu", {
        description: error instanceof Error ? error.message : undefined,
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
        toast.info("Nada foi aplicado", {
          description:
            "Você não autorizou o administrador do Windows, então as chaves não foram liberadas.",
        });
        return;
      }
      if (result.backupDir) {
        window.localStorage.setItem(FIVEM_BACKUP_KEY, result.backupDir);
        setFivemBackupDir(result.backupDir);
      }
      const good = result.results.filter(row => row.ok).length;
      toast.success("Otimizações FiveM aplicadas", {
        description: `${good} de ${fivemOptimizations.length} ajustes aplicados${
          result.backedUp ? ` · ${result.backedUp} chave(s) no backup` : ""
        }.`,
      });
      onNotify(
        "Otimizações FiveM aplicadas",
        `${good} de ${fivemOptimizations.length} ajustes de prioridade e Game DVR.`
      );
    } catch (error) {
      toast.error("Não deu para aplicar no FiveM", {
        description:
          error instanceof Error
            ? error.message
            : "O executor recusou a rodada antes de rodar.",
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
        toast.success("Backup do FiveM reimportado", {
          description: `${restored} chave(s) voltaram ao valor anterior.`,
        });
        onNotify(
          "Otimizações FiveM desfeitas",
          `${restored} chave(s) restauradas.`
        );
      } else {
        toast.info("Nada foi reimportado", {
          description:
            "Você não autorizou o administrador do Windows ou o backup já tinha sido usado.",
        });
      }
    } catch (error) {
      toast.error("Não deu para desfazer", {
        description:
          error instanceof Error
            ? error.message
            : "A pasta de backup não existe mais neste PC.",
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
          <div className="client-kicker">JOGOS / FIVEM</div>
          <h1>
            Configurar jogos<span>.</span>
          </h1>
          <p>
            Abrir o FiveM pelo painel e limpar os caches que travam o login dos
            servidores.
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
          {busy === "probe" ? "Procurando…" : "Procurar de novo"}
        </button>
      </section>

      {probing && !info && (
        <section className="client-card fivem-probing">
          <RefreshCw className="spin" size={19} />
          <div>
            <strong>Procurando o FiveM</strong>
            <small>
              Lendo{" "}
              {nativeAvailable ? "AppData\\Local\\FiveM" : "a pasta de dados"} e
              contando os arquivos de cache. Pode levar alguns segundos.
            </small>
          </div>
        </section>
      )}

      {!probing && !installed && (
        <section className="client-card fivem-missing">
          <Gamepad2 size={20} />
          <div>
            <strong>FiveM não foi encontrado</strong>
            <small>
              {nativeAvailable
                ? "Abra o FiveM pelo menos uma vez para ele criar a pasta de dados. O painel procura em AppData\\Local\\FiveM."
                : "No aplicativo Windows esta tela acha o FiveM instalado."}
            </small>
          </div>
          <button className="analysis-run" onClick={reload}>
            <RefreshCw size={14} /> Procurar de novo
          </button>
        </section>
      )}

      {installed && (
        <section className="games-layout">
          <div className="client-card games-launch">
            <div className="client-card-header">
              <div>
                <div className="client-kicker">INICIAR</div>
                <h2>Abrir o FiveM</h2>
                <p>Use o painel no lugar do atalho da área de trabalho.</p>
              </div>
              <Gamepad2 size={19} />
            </div>
            <button
              className="games-play"
              onClick={() => void launch()}
              disabled={busy === "launch"}
            >
              <Play size={16} />{" "}
              {busy === "launch" ? "Abrindo…" : "Abrir FiveM"}
            </button>
            <div className="games-connect">
              <label>
                Conectar direto a um servidor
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
                Conectar
              </button>
            </div>
            <div className="info-lines">
              <span>
                Instalado em{" "}
                <strong className="path-value">{info?.exePath || "—"}</strong>
              </span>
            </div>
          </div>

          <div className="client-card games-cache">
            <div className="client-card-header">
              <div>
                <div className="client-kicker">CACHE</div>
                <h2>{formatBytes(info?.cacheBytes)} ocupados</h2>
                <p>Limpar resolve “servidor não carrega” e avatar travado.</p>
              </div>
              <HardDriveDownload size={19} />
            </div>
            <div className="games-cache-list">
              {(info?.caches ?? []).map(item => (
                <div className="games-cache-row" key={item.name}>
                  <div>
                    <strong>{labels[item.name] ?? item.name}</strong>
                    <small>
                      {item.files} arquivos · {formatBytes(item.bytes)}
                    </small>
                  </div>
                  <button
                    onClick={() => void clearCache(item.name)}
                    disabled={busy === item.name || item.files === 0}
                  >
                    <Trash2 size={14} />{" "}
                    {busy === item.name ? "Limpando" : "Limpar"}
                  </button>
                </div>
              ))}
            </div>
            <button
              className="games-clear-all"
              onClick={() => void clearCache("all")}
              disabled={busy !== "" || cleanable.length === 0}
            >
              <Trash2 size={15} /> Limpar tudo ({formatBytes(info?.cacheBytes)})
            </button>
            <div className="games-cache-note">
              <span>
                “{labels["server-cache-priv"]}” guarda o token dos servidores:
                ao limpar, você precisa entrar de novo em cada um.
              </span>
            </div>
          </div>

          <div className="client-card games-optimizations">
            <div className="optimize-all-top">
              <div className="optimization-module-icon">
                <Rocket size={21} />
              </div>
              <div>
                <div className="client-kicker">FIVEM +FPS</div>
                <h2>Otimizações do FiveM</h2>
                <p>
                  Prioridade alta no processo e Game DVR desligado para o FiveM,
                  com backup antes de escrever no registro.
                </p>
              </div>
              <button
                className="optimize-all-run"
                onClick={() => setFivemConfirm(true)}
                disabled={fivemOptBusy || !nativeAvailable}
              >
                {fivemOptBusy ? (
                  <Loader className="spin" size={16} />
                ) : (
                  <Rocket size={16} />
                )}{" "}
                {fivemOptBusy ? "Aplicando" : "Aplicar agora"}
              </button>
            </div>

            {!nativeAvailable && (
              <p className="optimize-all-note">
                Os {fivemOptimizations.length} ajustes do FiveM ficam para o
                aplicativo Windows — no Preview nada é aplicado.
              </p>
            )}

            <div className="games-opt-list">
              {fivemOptimizations.map(item => (
                <div className="games-opt-item" key={item.id}>
                  <Check size={14} />
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.detail}</small>
                  </div>
                </div>
              ))}
            </div>

            {fivemRun && !fivemRun.canceled && (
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
                    {fivemRun.results.filter(row => row.ok).length} de{" "}
                    {fivemRun.results.length} ajustes aplicados
                  </strong>
                  <small>
                    {fivemRun.results.some(row => !row.ok)
                      ? "O motivo de cada falha está na lista abaixo."
                      : "Prioridade do FiveM e Game DVR configurados pelo painel."}
                  </small>
                </div>
              </div>
            )}

            {fivemRun && fivemRun.results.length > 0 && (
              <ul className="optimize-all-report">
                {fivemRun.results.map(row => (
                  <li key={row.id}>
                    {row.ok ? <Check size={12} /> : <AlertTriangle size={12} />}{" "}
                    <strong>{row.name}</strong>: {row.detail}
                  </li>
                ))}
              </ul>
            )}

            {fivemBackupDir && (
              <div className="optimize-all-undo">
                <div>
                  <strong>Última rodada do FiveM guardada</strong>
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
                  {fivemUndoBusy ? "Desfazendo" : "Desfazer registro"}
                </button>
              </div>
            )}

            <PanelConfirm
              open={fivemConfirm}
              kicker="FIVEM +FPS"
              title="Aplicar as otimizações do FiveM agora?"
              description={
                <>
                  Vou aplicar {fivemOptimizations.length} ajustes revisados do
                  FiveM como administrador do Windows uma vez; as chaves de
                  registro são exportadas antes de mudar.
                  <AdminRunHint />
                </>
              }
              points={[
                "Prioridade alta para o processo do FiveM enquanto ele estiver aberto.",
                "Game DVR desligado e prioridade do FiveM ajustada no registro.",
                "Nada apaga arquivo nem mexe nos gráficos do jogo.",
                "O botão Desfazer registro reimporta o backup desta rodada.",
              ]}
              footnote="O script de prioridade só tem efeito com o FiveM aberto; o ajuste de registro vale para as próximas vezes."
              confirmLabel="Aplicar agora"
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
          Limpar cache não apaga suas configs, screenshots nem histórico de
          servidor. Só os arquivos baixados dos servidores voltam a ser
          baixados.
        </span>
      </div>
    </div>
  );
}
