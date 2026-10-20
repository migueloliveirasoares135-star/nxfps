import {
  Gamepad2,
  HardDriveDownload,
  Play,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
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
