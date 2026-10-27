import {
  AlertTriangle,
  Check,
  ChevronRight,
  Loader,
  Undo2,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import PanelConfirm from "@/components/PanelConfirm";
import {
  applyProfile,
  CLEANUP_GROUPS,
  eraseTempFiles,
  formatBytes,
  measureTempFiles,
  nativeAvailable,
  readFiveM,
  readLiveUsage,
  readProfile,
  readServices,
  readSystemInfo,
  repairServices,
} from "@/lib/native";
import {
  applyOptimizations,
  undoOptimizations,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import { optimizationManifest } from "@/data/optimizationManifest";

// A passada automática só toca no que é descartável por definição: temporários do próprio
// usuário. Lixeira e C:\\Windows\\Temp ficam de fora.
const AUTO_CLEAN = [
  "temp-user",
  "temp-local",
  "inet-cache",
  "thumbs",
  "crash-dumps",
  "error-reports",
];

// Os arquivos que passaram um por um na revisão de allowlist (tools/build-optimization-manifest.mjs).
// O executor do Rust confere a mesma lista no binário; aqui é só a ordem de entrada.
const APPROVED_IDS = optimizationManifest
  .filter(item => item.approved)
  .map(item => item.id);

const BACKUP_KEY = "nxfps.lastOptimizeBackup";

type StepState = "wait" | "run" | "done" | "skip";

const blueprint = [
  {
    key: "scan",
    label: "Ler o PC",
    detail: "Processador, vídeo, memória e disco",
  },
  {
    key: "gpu",
    label: "Ajustar o painel da placa",
    detail: "NVIDIA aplica sozinho; AMD mostra o passo a passo",
  },
  {
    key: "clean",
    label: "Limpar temporários",
    detail: "Só o que é descartável do seu usuário",
  },
  {
    key: "services",
    label: "Acender serviços parados",
    detail: "O Windows pede administração",
  },
  {
    key: "optimize",
    label: `Aplicar ${APPROVED_IDS.length} ajustes aprovados`,
    detail: "Registro e scripts revisados, com backup antes",
  },
  {
    key: "fivem",
    label: "Medir cache do FiveM",
    detail: "Mostra o tamanho, não apaga",
  },
];

export default function OptimizeAll({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const [state, setState] = useState<Record<string, StepState>>({});
  const [lines, setLines] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [backupDir, setBackupDir] = useState(
    () => window.localStorage.getItem(BACKUP_KEY) ?? ""
  );
  const [undoBusy, setUndoBusy] = useState(false);
  const [confirm, setConfirm] = useState<"run" | "undo" | null>(null);

  const finishedCount = blueprint.filter(
    step => state[step.key] === "done"
  ).length;
  const skippedCount = blueprint.filter(
    step => state[step.key] === "skip"
  ).length;

  const mark = (key: string, value: StepState) =>
    setState(current => ({ ...current, [key]: value }));
  const say = (text: string) => setLines(current => [...current, text]);
  const saveBackup = (dir: string) => {
    if (!dir) return;
    window.localStorage.setItem(BACKUP_KEY, dir);
    setBackupDir(dir);
  };

  const run = async () => {
    setRunning(true);
    setDone(false);
    setLines([]);
    setState({});

    mark("scan", "run");
    try {
      const info = await readSystemInfo();
      const usage = await readLiveUsage();
      say(
        `${info.cpuName} · ${Math.round(info.ramTotalMb / 1024)} GB de RAM, ${usage.ramPercent.toFixed(0)}% em uso · ${formatBytes(info.diskFreeMb * 1024 * 1024)} livres no C:.`
      );
      mark("scan", "done");
    } catch (error) {
      say(
        `Não deu para ler o sistema: ${error instanceof Error ? error.message : "erro do Windows"}.`
      );
      mark("scan", "skip");
    }

    mark("gpu", "run");
    try {
      const profile = await readProfile();
      if (profile.vendor === "nvidia" && profile.available) {
        const applied = await applyProfile();
        say(
          `Painel NVIDIA: ${applied.appliedCount} de ${applied.items.length} ajustes 3D ativos, com backup para desfazer.`
        );
        mark("gpu", "done");
      } else if (profile.vendor === "amd") {
        say(
          "Placa AMD: o Adrenalin não aceita escrita segura pelo painel. O plano completo está na aba Placa de vídeo."
        );
        mark("gpu", "skip");
      } else if (profile.vendor === "intel") {
        say(
          "Placa Intel: o ajuste fica no centro de controladores da Intel; o painel 3D automático não existe."
        );
        mark("gpu", "skip");
      } else {
        say("Nenhuma placa NVIDIA ou AMD detectada para ajustar automaticamente.");
        mark("gpu", "skip");
      }
    } catch (error) {
      say(
        `Painel da placa não ajustado: ${error instanceof Error ? error.message : "erro do Windows"}.`
      );
      mark("gpu", "skip");
    }

    mark("clean", "run");
    try {
      const measure = await measureTempFiles(AUTO_CLEAN);
      if (measure.totalBytes < 1024 * 1024) {
        say("Temporários já estavam limpos — nada para apagar.");
        mark("clean", "skip");
      } else {
        const report = await eraseTempFiles(AUTO_CLEAN);
        const freed = report.groups.reduce(
          (sum, group) => sum + group.freedBytes,
          0
        );
        const files = report.groups.reduce(
          (sum, group) => sum + group.files,
          0
        );
        say(
          `${formatBytes(freed)} liberados em ${files} arquivos. O que estava em uso ficou onde está.`
        );
        mark("clean", "done");
      }
    } catch (error) {
      say(
        `Limpeza parada: ${error instanceof Error ? error.message : "erro do Windows"}.`
      );
      mark("clean", "skip");
    }

    mark("services", "run");
    try {
      const before = await readServices();
      const stopped = before.services.filter(
        row => row.before !== "Running" && row.before !== "Absent"
      );
      if (!stopped.length) {
        say("Todos os serviços do jogo já estavam rodando.");
        mark("services", "skip");
      } else if (!nativeAvailable) {
        say(
          `${stopped.length} serviço(s) parado(s): reative na aba Serviços do aplicativo Windows.`
        );
        mark("services", "skip");
      } else {
        const report = await repairServices();
        if (report.canceled) {
          say(
            "Você cancelou a janela de administração, então nenhum serviço foi mexido."
          );
          mark("services", "skip");
        } else {
          const fixed = report.services.filter(
            row => row.result === "started"
          ).length;
          const stuck = report.services.filter(
            row => row.result === "failed" || row.result === "absent"
          ).length;
          say(
            `${fixed} serviço(s) aceso(s)${stuck ? ` e ${stuck} sem solução pelo Windows` : ""}.`
          );
          mark("services", "done");
        }
      }
    } catch (error) {
      say(
        `Serviços não conferidos: ${error instanceof Error ? error.message : "erro do Windows"}.`
      );
      mark("services", "skip");
    }

    mark("optimize", "run");
    if (!nativeAvailable) {
      say(
        `${APPROVED_IDS.length} ajustes aprovados ficam para o aplicativo Windows — no Preview nada é aplicado.`
      );
      mark("optimize", "skip");
    } else {
      try {
        const result: OptimizationRun = await applyOptimizations(APPROVED_IDS);
        if (result.canceled) {
          say(
            "Você fechou a janela de administração, então nenhum ajuste foi aplicado."
          );
          mark("optimize", "skip");
        } else {
          const failed = result.results.filter(row => !row.ok);
          const considered = APPROVED_IDS.length - result.skipped.length;
          say(
            `${result.applied} de ${considered} ajustes aplicados${
              result.backedUp
                ? `, com ${result.backedUp} chave(s) de registro salvas antes`
                : ""
            }.`
          );
          if (result.skipped.length) {
            say(
              `${result.skipped.length} ajuste(s) pulados por não valerem para este PC:`
            );
            for (const row of result.skipped.slice(0, 6)) {
              say(`Pulado — ${row.name}: ${row.detail}`);
            }
            if (result.skipped.length > 6) {
              say(
                `Outros ${result.skipped.length - 6} pulados pelo mesmo motivo.`
              );
            }
          }
          for (const row of failed.slice(0, 4)) {
            say(`${row.name}: ${row.detail}`);
          }
          if (failed.length > 4) {
            say(
              `Outros ${failed.length - 4} ajustes na ficha de cada arquivo.`
            );
          }
          if (result.backupDir) saveBackup(result.backupDir);
          mark("optimize", result.applied ? "done" : "skip");
        }
      } catch (error) {
        say(
          `Executor recusou a rodada: ${error instanceof Error ? error.message : "erro do Windows"}.`
        );
        mark("optimize", "skip");
      }
    }

    mark("fivem", "run");
    try {
      const fiveM = await readFiveM();
      if (!fiveM.installed) {
        say("FiveM não está instalado neste PC.");
        mark("fivem", "skip");
      } else {
        say(
          `Cache do FiveM com ${formatBytes(fiveM.cacheBytes)}. Limpe na aba Jogos quando quiser.`
        );
        mark("fivem", "done");
      }
    } catch {
      say("FiveM não foi localizado.");
      mark("fivem", "skip");
    }

    setRunning(false);
    setDone(true);
    onNotify("Otimiza tudo concluído", "Veja o relatório na aba Otimização.");
    toast.success("Passada concluída", {
      description: "O relatório ficou salvo nesta tela.",
    });
  };

  const undo = async () => {
    if (!backupDir || undoBusy) return;
    setUndoBusy(true);
    try {
      const restored = await undoOptimizations(backupDir);
      if (restored > 0) {
        toast.success("Backup reimportado", {
          description: `${restored} chave(s) de registro voltaram ao estado anterior.`,
        });
        say(`Desfazer: ${restored} chave(s) reimportadas de ${backupDir}.`);
        onNotify("Otimizações desfeitas", `${restored} chave(s) restauradas.`);
      } else {
        toast.info("Nada foi reimportado", {
          description:
            "Você cancelou a janela de administração ou o backup já tinha sido usado.",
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
      setUndoBusy(false);
    }
  };

  return (
    <section className="client-card optimize-all">
      <div className="optimize-all-top">
        <div className="optimization-module-icon">
          <Zap size={21} />
        </div>
        <div>
          <div className="client-kicker">UMA PASSADA SÓ</div>
          <h2>Otimiza tudo</h2>
          <p>
            Diagnóstico, painel da placa, temporários, serviços e os{" "}
            {APPROVED_IDS.length} ajustes revisados em sequência.
          </p>
        </div>
        <button
          className="optimize-all-run"
          onClick={() => setConfirm("run")}
          disabled={running}
        >
          {running ? (
            <Loader className="spin" size={16} />
          ) : (
            <ChevronRight size={17} />
          )}{" "}
          {running ? "Rodando" : done ? "Rodar de novo" : "Rodar agora"}
        </button>
      </div>

      {done && (
        <div className="optimize-all-done" role="status" aria-live="polite">
          <span className="optimize-all-done-mark">
            <Check size={18} />
          </span>
          <div>
            <strong>Otimização completa</strong>
            <small>
              {finishedCount} de {blueprint.length} etapas concluídas
              {skippedCount
                ? ` · ${skippedCount} sem ação neste PC`
                : ""}
              . O relatório da rodada está logo abaixo.
            </small>
          </div>
        </div>
      )}

      <div className="optimize-all-steps">
        {blueprint.map(step => {
          const current = state[step.key] ?? "wait";
          return (
            <div className={`optimize-step ${current}`} key={step.key}>
              <span className="optimize-step-mark">
                {current === "done" ? (
                  <Check size={13} />
                ) : current === "skip" ? (
                  <AlertTriangle size={13} />
                ) : current === "run" ? (
                  <Loader className="spin" size={13} />
                ) : null}
              </span>
              <span className="optimize-step-text">
                <strong>{step.label}</strong>
                <small>{step.detail}</small>
              </span>
            </div>
          );
        })}
      </div>

      {lines.length > 0 && (
        <ul className="optimize-all-report">
          {lines.map((line, index) => (
            <li key={`${index}-${line}`}>{line}</li>
          ))}
        </ul>
      )}
      {backupDir && (
        <div className="optimize-all-undo">
          <div>
            <strong>Última rodada guardada</strong>
            <small>{backupDir}</small>
          </div>
          <button onClick={() => setConfirm("undo")} disabled={undoBusy}>
            {undoBusy ? (
              <Loader className="spin" size={13} />
            ) : (
              <Undo2 size={13} />
            )}{" "}
            {undoBusy ? "Desfazendo" : "Desfazer registro"}
          </button>
        </div>
      )}
      {done && (
        <p className="optimize-all-note">
          {CLEANUP_GROUPS.length} grupos de limpeza existem; esta passada usou{" "}
          {AUTO_CLEAN.length} deles e deixou lixeira e C:\Windows\Temp para você
          decidir na página de limpeza. Os outros{" "}
          {optimizationManifest.length - APPROVED_IDS.length} arquivos do
          inventário seguem bloqueados.
        </p>
      )}

      <PanelConfirm
        open={confirm === "run"}
        kicker="UMA PASSADA SÓ"
        title="Deixar o PC no máximo?"
        description={
          <>
            Vou ler o PC, ajustar o painel da placa, limpar os temporários do seu
            usuário, reativar os serviços parados, aplicar os{" "}
            {APPROVED_IDS.length} ajustes revisados (aparência, input lag,
            debloat, remoção de IA, svchost por RAM, SSD/HDD e plano de energia)
            e medir o cache do FiveM. O Windows vai pedir administração.
          </>
        }
        points={[
          "O painel NVIDIA é aplicado sozinho; na AMD o passo a passo do Adrenalin fica na aba Placa de vídeo.",
          "Só os temporários do seu usuário são apagados.",
          "Cada chave de registro é exportada para backup antes de escrever.",
          "Debloat e remoção de IA rodam uma vez; apps removidos voltam pela Microsoft Store.",
          "O cache do FiveM é medido, nunca apagado por esta passada.",
        ]}
        footnote={
          <>
            Se algo não entrar, o relatório mostra exatamente o que falhou. O
            botão <strong>Desfazer registro</strong> reimporta o backup depois.
          </>
        }
        confirmLabel="Começar agora"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          void run();
        }}
      />

      <PanelConfirm
        open={confirm === "undo"}
        tone="undo"
        kicker="DESFAZER A ÚLTIMA RODADA"
        title="Voltar o registro ao que era antes?"
        description={
          <>
            O backup guardado em <code>{backupDir}</code> será reimportado. As
            chaves de registro voltam exatamente ao valor da passada anterior.
          </>
        }
        points={[
          "Reimporta cada chave de registro exportada no backup.",
          "Ajustes que não escrevem registro, como a limpeza de DNS, não voltam sozinhos.",
          "A limpeza dos arquivos temporários não é desfeita por este botão.",
        ]}
        footnote="O Windows vai pedir administração uma vez para reimportar o backup."
        confirmLabel="Desfazer agora"
        cancelLabel="Manter como está"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          void undo();
        }}
      />
    </section>
  );
}
