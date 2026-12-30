import { toast } from "sonner";
import {
  applyProfile,
  eraseTempFiles,
  formatBytes,
  measureTempFiles,
  nativeAvailable,
  readFiveM,
  readLiveUsage,
  readProfile,
  readServices,
  readSystemInfo,
  readTuningState,
  repairServices,
} from "@/lib/native";
import {
  applyOptimizations,
  cancelOptimizationRun,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import { scoreTuning, type TuningScore } from "@/lib/tuningScore";
import { optimizationManifest } from "@/data/optimizationManifest";
import { NVIDIA_ONLY_IDS } from "@/data/gameProfiles";
import { t } from "@/i18n/core";
import { backend } from "@/i18n/backend";

// A passada automática só toca no que é descartável por definição: temporários do próprio
// usuário. Lixeira e C:\\Windows\\Temp ficam de fora.
export const AUTO_CLEAN = [
  "temp-user",
  "temp-local",
  "inet-cache",
  "thumbs",
  "crash-dumps",
  "error-reports",
];

// Os arquivos que passaram um por um na revisão de allowlist (tools/build-optimization-manifest.mjs).
// O executor do Rust confere a mesma lista no binário; aqui é só a ordem de entrada.
export const APPROVED_IDS = optimizationManifest
  .filter(item => item.approved)
  .map(item => item.id);

// Estes dois .reg escrevem só nas chaves do driver NVIDIA (nvlddmkm). Em AMD/Intel o reg.exe
// importa o arquivo, devolve código 0 e não muda nada: contá-los como "aplicados" era mentira.
// Fora da NVIDIA a passada automática (e os perfis por jogo) pula os dois; quem tiver NVIDIA
// continua recebendo. A lista vive em data/gameProfiles.ts para os dois usarem a mesma fonte.
export { NVIDIA_ONLY_IDS };

// Ajustes de GPU que o Windows aplica em qualquer placa: agendamento por hardware (HAGS) e a
// prioridade de GPU do MMCSS, que ficam em chaves genéricas do Windows e não no driver.
export const WINDOWS_GPU_IDS = [
  "33-gpu-scheduler-mode-reg",
  "32-gpu-mmcss-gamemode-priority-reg",
];

/** Lista da passada automática para a placa detectada (NVIDIA recebe tudo). */
export function bulkIdsFor(vendor: string | undefined) {
  if (vendor === "nvidia") return APPROVED_IDS;
  return APPROVED_IDS.filter(id => !NVIDIA_ONLY_IDS.includes(id));
}

const BACKUP_KEY = "nxfps.lastOptimizeBackup";

export type StepState = "wait" | "run" | "done" | "skip" | "stop";

/** Nota do card "Saúde do PC": antes e depois da última rodada, ou só a leitura atual. */
export type HealthSnapshot = {
  before?: TuningScore;
  after?: TuningScore;
  checkedAt?: number;
  busy: boolean;
};

export type OptimizeSnapshot = {
  steps: Record<string, StepState>;
  lines: string[];
  running: boolean;
  done: boolean;
  stopped: boolean;
  backupDir: string;
  health: HealthSnapshot;
};

const HEALTH_KEY = "nxfps.health";

function loadHealth(): HealthSnapshot {
  if (typeof window === "undefined") return { busy: false };
  try {
    const raw = window.localStorage.getItem(HEALTH_KEY);
    if (!raw) return { busy: false };
    const parsed = JSON.parse(raw) as Partial<HealthSnapshot>;
    return {
      busy: false,
      before: parsed.before,
      after: parsed.after,
      checkedAt: parsed.checkedAt,
    };
  } catch {
    return { busy: false };
  }
}

function saveHealth(health: HealthSnapshot) {
  try {
    window.localStorage.setItem(
      HEALTH_KEY,
      JSON.stringify({
        before: health.before,
        after: health.after,
        checkedAt: health.checkedAt,
      })
    );
  } catch {
    // Sem localStorage a nota só não sobrevive ao fechar o painel.
  }
}

// O estado da rodada vive fora do componente: trocar de aba desmonta a página, e a rodada não pode
// sumir junto (nem deixar começar uma segunda por cima).
let snapshot: OptimizeSnapshot = {
  steps: {},
  lines: [],
  running: false,
  done: false,
  stopped: false,
  backupDir:
    typeof window === "undefined"
      ? ""
      : (window.localStorage.getItem(BACKUP_KEY) ?? ""),
  health: loadHealth(),
};

const listeners = new Set<() => void>();

let notify: ((title: string, body: string) => void) | null = null;

function publish(next: OptimizeSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function patch(changes: Partial<OptimizeSnapshot>) {
  publish({ ...snapshot, ...changes });
}

export function subscribeOptimize(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getOptimizeSnapshot() {
  return snapshot;
}

export function setOptimizeNotifier(fn: (title: string, body: string) => void) {
  notify = fn;
}

export function appendOptimizeLine(text: string) {
  patch({ lines: [...snapshot.lines, text] });
}

const mark = (key: string, value: StepState) =>
  patch({ steps: { ...snapshot.steps, [key]: value } });
const say = (text: string) => appendOptimizeLine(text);
const saveBackup = (dir: string) => {
  if (!dir) return;
  window.localStorage.setItem(BACKUP_KEY, dir);
  patch({ backupDir: dir });
};

/** Lê tudo o que a nota usa numa única leva paralela e devolve os dados brutos para reaproveitar. */
async function readTuningBundle() {
  const [info, profile, services, temp, tuning] = await Promise.all([
    readSystemInfo(),
    readProfile(),
    readServices(true),
    measureTempFiles(AUTO_CLEAN),
    readTuningState(),
  ]);
  const score = scoreTuning({
    tuning,
    ramTotalMb: info.ramTotalMb,
    profile,
    services,
    tempBytes: temp.totalBytes,
  });
  return { score, info, profile, services, temp };
}

type TuningBundle = Awaited<ReturnType<typeof readTuningBundle>>;

/** Botão "Conferir estado": relê o PC sem aplicar nada e atualiza a nota. */
export async function checkHealth() {
  if (snapshot.running || snapshot.health.busy) return;
  patch({ health: { ...snapshot.health, busy: true } });
  try {
    const { score: after } = await readTuningBundle();
    const health: HealthSnapshot = {
      ...snapshot.health,
      after,
      checkedAt: Date.now(),
      busy: false,
    };
    patch({ health });
    saveHealth(health);
  } catch {
    patch({ health: { ...snapshot.health, busy: false } });
  }
}

let runSeq = 0;
let activeRunId = 0;
let activeTask: Promise<void> | null = null;

const runIsActive = (runId: number) =>
  runId === activeRunId && snapshot.running;

/** Para a passada: marca a etapa atual, não começa as próximas e pede parada ao lote do Windows. */
export function cancelOptimize() {
  if (!snapshot.running) return;
  const steps = { ...snapshot.steps };
  for (const key of Object.keys(steps)) {
    if (steps[key] === "run") steps[key] = "stop";
  }
  const title = t("Passada interrompida");
  const detail = t(
    "Você parou a otimização. As etapas já concluídas continuam feitas; as próximas não rodaram."
  );
  publish({
    ...snapshot,
    running: false,
    done: false,
    stopped: true,
    steps,
    lines: [...snapshot.lines, t("Passada interrompida por você.")],
  });
  void cancelOptimizationRun();
  notify?.(title, detail);
  toast.info(title, { description: detail });
}

export async function startOptimize() {
  if (snapshot.running) return;
  // Uma rodada parada ainda pode ter uma chamada do Windows terminando. A próxima só começa
  // depois dela para não sobrepor duas elevações nem misturar resultados.
  if (activeTask) {
    try {
      await activeTask;
    } catch {
      // O erro da rodada anterior já foi tratado dentro dela.
    }
  }
  if (snapshot.running) return;
  const runId = ++runSeq;
  activeRunId = runId;
  publish({
    ...snapshot,
    running: true,
    done: false,
    stopped: false,
    lines: [],
    steps: {},
  });
  const task = runOptimize(runId);
  activeTask = task;
  try {
    await task;
  } finally {
    if (activeTask === task) activeTask = null;
  }
}

async function runOptimize(runId: number) {
  const active = () => runIsActive(runId);

  // O scan e a nota de partida correm juntos: a tela mostra o PC na hora e os dados
  // (placa de vídeo, serviços e temporários) são reaproveitados nas etapas seguintes.
  mark("scan", "run");
  const scanPromise = Promise.all([readSystemInfo(), readLiveUsage()]);
  const beforePromise = readTuningBundle();
  beforePromise.catch(() => undefined);

  try {
    const [info, usage] = await scanPromise;
    if (!active()) return;
    say(
      t(
        "{cpu} · {ram} GB de RAM, {used}% em uso · {free} livres no C:.",
        {
          cpu: info.cpuName,
          ram: Math.round(info.ramTotalMb / 1024),
          used: usage.ramPercent.toFixed(0),
          free: formatBytes(info.diskFreeMb * 1024 * 1024),
        }
      )
    );
    mark("scan", "done");
  } catch (error) {
    if (!active()) return;
    say(
      t("Não deu para ler o sistema: {error}.", {
        error:
          error instanceof Error ? backend(error.message) : t("erro do Windows"),
      })
    );
    mark("scan", "skip");
  }

  let initial: TuningBundle | null = null;
  // Nota de partida: medida antes de qualquer ajuste entrar.
  try {
    initial = await beforePromise;
    if (!active()) return;
    const health: HealthSnapshot = {
      before: initial.score,
      checkedAt: Date.now(),
      busy: false,
    };
    patch({ health });
    saveHealth(health);
  } catch {
    // Sem leitura o card fica sem nota; a rodada segue normalmente.
  }
  if (!active()) return;

  mark("gpu", "run");
  let vendor: string | undefined;
  try {
    const profile = initial?.profile ?? (await readProfile());
    if (!active()) return;
    vendor = profile.vendor;
    if (profile.vendor === "nvidia" && profile.available) {
      const applied = await applyProfile();
      if (!active()) return;
      say(
        t(
          "Painel NVIDIA: {applied} de {total} ajustes 3D ativos, com backup para desfazer.",
          {
            applied: applied.appliedCount,
            total: applied.items.length,
          }
        )
      );
      mark("gpu", "done");
    } else if (profile.vendor === "amd") {
      say(
        t(
          "Placa AMD: o Adrenalin não aceita escrita segura pelo painel. O que o Windows controla (agendamento de GPU por hardware e prioridade MMCSS) entra na etapa de ajustes; o passo a passo do Adrenalin está na aba Display."
        )
      );
      mark("gpu", "skip");
    } else if (profile.vendor === "intel") {
      say(
        t(
          "Placa Intel: o ajuste fica no centro de controladores da Intel; o painel 3D automático não existe. O agendamento de GPU e o MMCSS do Windows entram na etapa de ajustes."
        )
      );
      mark("gpu", "skip");
    } else {
      say(
        t(
          "Nenhuma placa NVIDIA ou AMD detectada para ajustar automaticamente."
        )
      );
      mark("gpu", "skip");
    }
  } catch (error) {
    if (!active()) return;
    say(
      t("Painel da placa não ajustado: {error}.", {
        error:
          error instanceof Error ? backend(error.message) : t("erro do Windows"),
      })
    );
    mark("gpu", "skip");
  }
  if (!active()) return;

  mark("clean", "run");
  try {
    const measure = initial?.temp ?? (await measureTempFiles(AUTO_CLEAN));
    if (!active()) return;
    if (measure.totalBytes < 1024 * 1024) {
      say(t("Temporários já estavam limpos — nada para apagar."));
      mark("clean", "skip");
    } else {
      const report = await eraseTempFiles(AUTO_CLEAN);
      if (!active()) return;
      const freed = report.groups.reduce(
        (sum, group) => sum + group.freedBytes,
        0
      );
      const files = report.groups.reduce((sum, group) => sum + group.files, 0);
      say(
        t(
          "{freed} liberados em {files} arquivos. O que estava em uso ficou onde está.",
          { freed: formatBytes(freed), files }
        )
      );
      mark("clean", "done");
    }
  } catch (error) {
    if (!active()) return;
    say(
      t("Limpeza parada: {error}.", {
        error:
          error instanceof Error ? backend(error.message) : t("erro do Windows"),
      })
    );
    mark("clean", "skip");
  }
  if (!active()) return;

  mark("services", "run");
  try {
    const before = initial?.services ?? (await readServices());
    if (!active()) return;
    const stopped = before.services.filter(
      row => row.before !== "Running" && row.before !== "Absent"
    );
    if (!stopped.length) {
      say(t("Todos os serviços do jogo já estavam rodando."));
      mark("services", "skip");
    } else if (!nativeAvailable) {
      say(
        t(
          "{count} serviço(s) parado(s): reative na aba Serviços do aplicativo Windows.",
          { count: stopped.length }
        )
      );
      mark("services", "skip");
    } else {
      const report = await repairServices();
      if (!active()) return;
      if (report.canceled) {
        say(
          t(
            "Você não autorizou o administrador do Windows, então nenhum serviço foi mexido."
          )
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
          t("{fixed} serviço(s) aceso(s){stuck}.", {
            fixed,
            stuck: stuck
              ? ` ${t("e {count} sem solução pelo Windows", { count: stuck })}`
              : "",
          })
        );
        mark("services", "done");
      }
    }
  } catch (error) {
    if (!active()) return;
    say(
      t("Serviços não conferidos: {error}.", {
        error:
          error instanceof Error ? backend(error.message) : t("erro do Windows"),
      })
    );
    mark("services", "skip");
  }
  if (!active()) return;

  mark("optimize", "run");
  if (!nativeAvailable) {
    say(
      t(
        "{count} ajustes aprovados ficam para o aplicativo Windows — no Preview nada é aplicado.",
        { count: APPROVED_IDS.length }
      )
    );
    mark("optimize", "skip");
  } else {
    const ids = bulkIdsFor(vendor);
    try {
      const result: OptimizationRun = await applyOptimizations(ids);
      if (!active()) return;
      if (result.canceled) {
        say(
          t(
            "Você não autorizou o administrador do Windows, então nenhum ajuste foi aplicado."
          )
        );
        mark("optimize", "skip");
      } else {
        const failed = result.results.filter(row => !row.ok);
        const considered = ids.length - result.skipped.length;
        say(
          t("{applied} de {considered} ajustes aplicados{backup}.", {
            applied: result.applied,
            considered,
            backup: result.backedUp
              ? t(", com {count} chave(s) de registro salvas antes", {
                  count: result.backedUp,
                })
              : "",
          })
        );
        if (vendor && vendor !== "nvidia") {
          const skippedForDriver = APPROVED_IDS.length - ids.length;
          if (skippedForDriver > 0)
            say(
              t(
                "{count} ajuste(s) que só valem em placa NVIDIA ficaram de fora nesta placa ({vendor}).",
                {
                  count: skippedForDriver,
                  vendor:
                    vendor === "amd"
                      ? "AMD"
                      : vendor === "intel"
                        ? "Intel"
                        : t("sem NVIDIA"),
                }
              )
            );
        }
        if (result.skipped.length) {
          say(
            t(
              "{count} ajuste(s) pulados por não valerem para este PC:",
              { count: result.skipped.length }
            )
          );
          for (const row of result.skipped.slice(0, 6)) {
            say(
              t("Pulado — {name}: {detail}", {
                name: row.name,
                detail: backend(row.detail),
              })
            );
          }
          if (result.skipped.length > 6) {
            say(
              t("Outros {count} pulados pelo mesmo motivo.", {
                count: result.skipped.length - 6,
              })
            );
          }
        }
        for (const row of failed.slice(0, 4)) {
          say(`${row.name}: ${backend(row.detail)}`);
        }
        if (failed.length > 4) {
          say(
            t("Outros {count} ajustes na ficha de cada arquivo.", {
              count: failed.length - 4,
            })
          );
        }
        if (result.backupDir) saveBackup(result.backupDir);
        mark("optimize", result.applied ? "done" : "skip");
      }
    } catch (error) {
      if (!active()) return;
      say(
        t("Executor recusou a rodada: {error}.", {
          error:
            error instanceof Error ? backend(error.message) : t("erro do Windows"),
        })
      );
      mark("optimize", "skip");
    }
  }
  if (!active()) return;

  mark("fivem", "run");
  try {
    const fiveM = await readFiveM();
    if (!active()) return;
    if (!fiveM.installed) {
      say(t("FiveM não está instalado neste PC."));
      mark("fivem", "skip");
    } else {
      say(
        t(
          "Cache do FiveM com {size}. Limpe na aba Jogos quando quiser.",
          { size: formatBytes(fiveM.cacheBytes) }
        )
      );
      mark("fivem", "done");
    }
  } catch {
    if (!active()) return;
    say(t("FiveM não foi localizado."));
    mark("fivem", "skip");
  }
  if (!active()) return;

  // O Windows leva um instante para refletir o registro e a limpeza: mede de novo no fim.
  try {
    await new Promise(resolve => window.setTimeout(resolve, 800));
    if (!active()) return;
    const { score: after } = await readTuningBundle();
    if (!active()) return;
    const health: HealthSnapshot = {
      ...snapshot.health,
      after,
      checkedAt: Date.now(),
      busy: false,
    };
    patch({ health });
    saveHealth(health);
  } catch {
    // Mantém a nota de antes.
  }
  if (!active()) return;

  patch({ running: false, done: true });
  notify?.(
    t("Otimiza tudo concluído"),
    t("Veja o relatório na aba Otimização.")
  );
  toast.success(t("Passada concluída"), {
    description: t("O relatório ficou salvo nesta tela."),
  });
}
