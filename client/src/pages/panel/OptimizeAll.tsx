import {
  AlertTriangle,
  Check,
  ChevronRight,
  Loader,
  Undo2,
  Zap,
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import { CLEANUP_GROUPS, peekProfile, readProfile } from "@/lib/native";
import { undoOptimizations } from "@/lib/desktopExecutor";
import { optimizationManifest } from "@/data/optimizationManifest";
import {
  AUTO_CLEAN,
  appendOptimizeLine,
  bulkIdsFor,
  checkHealth,
  getOptimizeSnapshot,
  setOptimizeNotifier,
  startOptimize,
  subscribeOptimize,
} from "./optimizeRun";
import HealthCard from "./HealthCard";

function buildBlueprint(count: number) {
  return [
    {
      key: "scan",
      label: "Ler o PC",
      detail: "Processador, vídeo, memória e disco",
    },
    {
      key: "gpu",
      label: "Ajustar o painel da placa",
      detail:
        "NVIDIA aplica sozinho; AMD e Intel recebem os ajustes de GPU do Windows",
    },
    {
      key: "clean",
      label: "Limpar temporários",
      detail: "Só o que é descartável do seu usuário",
    },
    {
      key: "services",
      label: "Acender serviços parados",
      detail: "Executa como administrador uma vez",
    },
    {
      key: "optimize",
      label: `Aplicar ${count} ajustes aprovados`,
      detail: "Executa como administrador, com backup antes",
    },
    {
      key: "fivem",
      label: "Medir cache do FiveM",
      detail: "Mostra o tamanho, não apaga",
    },
  ];
}

export default function OptimizeAll({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const snapshot = useSyncExternalStore(subscribeOptimize, getOptimizeSnapshot);
  const state = snapshot.steps;
  const lines = snapshot.lines;
  const running = snapshot.running;
  const done = snapshot.done;
  const backupDir = snapshot.backupDir;
  const [undoBusy, setUndoBusy] = useState(false);
  const [confirm, setConfirm] = useState<"run" | "undo" | null>(null);
  // A placa decide se os dois .reg só de NVIDIA entram na contagem e na rodada.
  const [vendor, setVendor] = useState<string | undefined>(
    () => peekProfile()?.vendor
  );

  useEffect(() => {
    setOptimizeNotifier(onNotify);
  }, [onNotify]);

  useEffect(() => {
    void readProfile()
      .then(status => setVendor(status.vendor))
      .catch(() => undefined);
  }, []);

  const idsCount = bulkIdsFor(vendor).length;
  const blueprint = buildBlueprint(idsCount);

  const finishedCount = blueprint.filter(
    step => state[step.key] === "done"
  ).length;
  const skippedCount = blueprint.filter(
    step => state[step.key] === "skip"
  ).length;

  const run = () => {
    void startOptimize();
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
        appendOptimizeLine(
          `Desfazer: ${restored} chave(s) reimportadas de ${backupDir}.`
        );
        onNotify("Otimizações desfeitas", `${restored} chave(s) restauradas.`);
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
            Diagnóstico, painel da placa, temporários, serviços e os {idsCount}{" "}
            ajustes revisados em sequência.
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
              {skippedCount ? ` · ${skippedCount} sem ação neste PC` : ""}. O
              relatório da rodada está logo abaixo.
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

      <HealthCard
        health={snapshot.health}
        running={running}
        onCheck={() => void checkHealth()}
      />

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
          {optimizationManifest.length - idsCount} arquivos do inventário seguem
          bloqueados.
        </p>
      )}

      <PanelConfirm
        open={confirm === "run"}
        kicker="UMA PASSADA SÓ"
        title="Deixar o PC no máximo?"
        description={
          <>
            Vou ler o PC, ajustar o painel da placa, limpar os temporários do
            seu usuário, reativar os serviços parados, aplicar os {idsCount}{" "}
            ajustes revisados (aparência, input lag, debloat, remoção de IA,
            svchost por RAM, SSD/HDD e plano de energia) e medir o cache do
            FiveM. Tudo roda como administrador uma vez, com o seu Sim no
            Windows.
            <AdminRunHint />
          </>
        }
        points={[
          "O painel NVIDIA é aplicado sozinho; na AMD o passo a passo do Adrenalin fica na aba Placa de vídeo.",
          "Agendamento de GPU por hardware e prioridade MMCSS entram em qualquer placa (AMD, NVIDIA ou Intel).",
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
        footnote="O NXFPS vai reimportar o backup como administrador. Quando o Windows pedir permissão, clique em Sim."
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
