import { AlertTriangle, Check, ChevronRight, Loader, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  CLEANUP_GROUPS,
  eraseTempFiles,
  formatBytes,
  measureTempFiles,
  nativeAvailable,
  readFiveM,
  readLiveUsage,
  readServices,
  readSystemInfo,
  repairServices,
} from "@/lib/native";

// A passada automática só toca no que é descartável por definição: temporários do próprio
// usuário. Lixeira e C:\\Windows\\Temp ficam de fora, assim como os 154 scripts bloqueados.
const AUTO_CLEAN = ["temp-user", "temp-local", "inet-cache", "thumbs", "crash-dumps", "error-reports"];

type StepState = "wait" | "run" | "done" | "skip";

const blueprint = [
  { key: "scan", label: "Ler o PC", detail: "Processador, vídeo, memória e disco" },
  { key: "clean", label: "Limpar temporários", detail: "Só o que é descartável do seu usuário" },
  { key: "services", label: "Acender serviços parados", detail: "O Windows pede administração" },
  { key: "fivem", label: "Medir cache do FiveM", detail: "Mostra o tamanho, não apaga" },
];

export default function OptimizeAll({ onNotify }: { onNotify: (title: string, body: string) => void }) {
  const [state, setState] = useState<Record<string, StepState>>({});
  const [lines, setLines] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);

  const mark = (key: string, value: StepState) => setState((current) => ({ ...current, [key]: value }));
  const say = (text: string) => setLines((current) => [...current, text]);

  const run = async () => {
    const proceed = window.confirm(
      "Otimiza tudo vai: medir o PC, apagar os temporários do seu usuário, reativar serviços parados (o Windows vai pedir administração) e medir o cache do FiveM.\n\nNenhum arquivo de registro ou script .bat é executado. Continuar?",
    );
    if (!proceed) return;
    setRunning(true);
    setDone(false);
    setLines([]);
    setState({});

    mark("scan", "run");
    try {
      const info = await readSystemInfo();
      const usage = await readLiveUsage();
      say(`${info.cpuName} · ${Math.round(info.ramTotalMb / 1024)} GB em uso de ${usage.ramPercent.toFixed(0)}% · ${formatBytes(info.diskFreeMb * 1024 * 1024)} livres no C:.`);
      mark("scan", "done");
    } catch (error) {
      say(`Não deu para ler o sistema: ${error instanceof Error ? error.message : "erro do Windows"}.`);
      mark("scan", "skip");
    }

    mark("clean", "run");
    try {
      const measure = await measureTempFiles(AUTO_CLEAN);
      const freedBefore = measure.totalBytes;
      if (freedBefore < 1024 * 1024) {
        say("Temporários já estavam limpos — nada para apagar.");
        mark("clean", "skip");
      } else {
        const report = await eraseTempFiles(AUTO_CLEAN);
        const freed = report.groups.reduce((sum, group) => sum + group.freedBytes, 0);
        const files = report.groups.reduce((sum, group) => sum + group.files, 0);
        say(`${formatBytes(freed)} liberados em ${files} arquivos. O que estava em uso ficou onde está.`);
        mark("clean", "done");
      }
    } catch (error) {
      say(`Limpeza parada: ${error instanceof Error ? error.message : "erro do Windows"}.`);
      mark("clean", "skip");
    }

    mark("services", "run");
    try {
      const before = await readServices();
      const stopped = before.services.filter((row) => row.before !== "Running" && row.before !== "Absent");
      if (!stopped.length) {
        say("Todos os serviços do jogo já estavam rodando.");
        mark("services", "skip");
      } else if (!nativeAvailable) {
        say(`${stopped.length} serviço(s) parado(s): reative na aba Serviços do aplicativo Windows.`);
        mark("services", "skip");
      } else {
        const report = await repairServices();
        if (report.canceled) {
          say("Você cancelou a janela de administração, então nenhum serviço foi mexido.");
          mark("services", "skip");
        } else {
          const fixed = report.services.filter((row) => row.result === "started").length;
          const stuck = report.services.filter((row) => row.result === "failed" || row.result === "absent").length;
          say(`${fixed} serviço(s) aceso(s)${stuck ? ` e ${stuck} sem solução pelo Windows` : ""}.`);
          mark("services", "done");
        }
      }
    } catch (error) {
      say(`Serviços não conferidos: ${error instanceof Error ? error.message : "erro do Windows"}.`);
      mark("services", "skip");
    }

    mark("fivem", "run");
    try {
      const fiveM = await readFiveM();
      if (!fiveM.installed) {
        say("FiveM não está instalado neste PC.");
        mark("fivem", "skip");
      } else {
        say(`Cache do FiveM com ${formatBytes(fiveM.cacheBytes)}. Limpe na aba Jogos quando quiser.`);
        mark("fivem", "done");
      }
    } catch {
      say("FiveM não foi localizado.");
      mark("fivem", "skip");
    }

    setRunning(false);
    setDone(true);
    onNotify("Otimiza tudo concluído", "Veja o relatório na aba Otimização.");
    toast.success("Passada concluída", { description: "O relatório ficou salvo nesta tela." });
  };

  return (
    <section className="client-card optimize-all">
      <div className="optimize-all-top">
        <div className="optimization-module-icon"><Zap size={21} /></div>
        <div>
          <div className="client-kicker">UMA PASSADA SÓ</div>
          <h2>Otimiza tudo</h2>
          <p>Diagnóstico, temporários e serviços em sequência. Registro e scripts continuam bloqueados.</p>
        </div>
        <button className="optimize-all-run" onClick={() => void run()} disabled={running}>
          {running ? <Loader className="spin" size={16} /> : <ChevronRight size={17} />} {running ? "Rodando" : "Rodar agora"}
        </button>
      </div>

      <div className="optimize-all-steps">
        {blueprint.map((step) => {
          const current = state[step.key] ?? "wait";
          return (
            <div className={`optimize-step ${current}`} key={step.key}>
              <span className="optimize-step-mark">{current === "done" ? <Check size={13} /> : current === "skip" ? <AlertTriangle size={13} /> : current === "run" ? <Loader className="spin" size={13} /> : null}</span>
              <span className="optimize-step-text"><strong>{step.label}</strong><small>{step.detail}</small></span>
            </div>
          );
        })}
      </div>

      {lines.length > 0 && (
        <ul className="optimize-all-report">
          {lines.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
      {done && <p className="optimize-all-note">{CLEANUP_GROUPS.length} grupos existem; esta passada usou {AUTO_CLEAN.length} deles e deixou lixeira e C:\Windows\Temp para você decidir na página de limpeza.</p>}
    </section>
  );
}
