import { invoke } from "@tauri-apps/api/core";
import { ADMIN_RUN_DETAIL, ADMIN_RUN_TITLE, withAdminRun } from "./adminRun";
import { t } from "@/i18n/core";

export type OptimizationPlan = {
  id: string;
  name: string;
  category: string;
  requiresAdmin: boolean;
  sourcePath: string;
  sha256: string;
  executionAllowed: boolean;
  message: string;
};

export type OptimizationOutcome = {
  id: string;
  name: string;
  ok: boolean;
  detail: string;
};

export type OptimizationRun = {
  results: OptimizationOutcome[];
  skipped: OptimizationOutcome[];
  applied: number;
  backedUp: number;
  backupDir: string;
  canceled: boolean;
  stopped: boolean;
};

/** Andamento do lote que está rodando no Windows (otimizações, serviços ou limpeza). */
export type ApplyProgress = {
  done: number;
  total: number;
  stopped: boolean;
};

export function isDesktopApp() {
  return (
    typeof window !== "undefined" &&
    Boolean(
      (window as Window & { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__
    )
  );
}

const onlyDesktop = () => {
  if (!isDesktopApp())
    throw new Error(
      t("O executor fica disponível somente no aplicativo Windows.")
    );
};

/** Consulta o Rust antes de aplicar: hash, aprovação e chaves que o arquivo escreve. */
export async function prepareOptimization(
  id: string
): Promise<OptimizationPlan> {
  onlyDesktop();
  return invoke<OptimizationPlan>("prepare_optimization", { id });
}

/** Aplica a rodada inteira como administrador, com uma única elevação. O retorno diz linha por linha o que pegou. */
export async function applyOptimizations(
  ids: string[]
): Promise<OptimizationRun> {
  onlyDesktop();
  return withAdminRun(ADMIN_RUN_TITLE, ADMIN_RUN_DETAIL, () =>
    invoke<OptimizationRun>("apply_optimizations", { ids })
  );
}

/** Pede ao lote elevado que pare antes do próximo ajuste. As etapas seguintes ficam com a tela. */
export async function cancelOptimizationRun(): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    await invoke("cancel_optimization");
  } catch {
    // Binário anterior sem o comando: a rodada ainda termina, mas a tela não segue adiante.
  }
}

/** Lê quantos itens do lote atual já terminaram. Sem lote ativo devolve zeros. */
export async function readApplyProgress(): Promise<ApplyProgress> {
  if (!isDesktopApp()) return { done: 0, total: 0, stopped: false };
  try {
    return await invoke<ApplyProgress>("read_apply_progress");
  } catch {
    // Binário anterior sem o comando: a tela usa a barra indeterminada.
    return { done: 0, total: 0, stopped: false };
  }
}

/** Reimporta os backups da rodada. Devolve quantas chaves voltaram. */
export async function undoOptimizations(backupDir: string): Promise<number> {
  onlyDesktop();
  return withAdminRun(
    "Reimportando o backup como administrador…",
    "Se o Windows pedir permissão, clique em Sim. É o NXFPS restaurando as chaves de registro.",
    () => invoke<number>("undo_optimizations", { backupDir })
  );
}

/** Quantos módulos o binário instalado realmente liberou, sem contar a mão na interface. */
export async function countApprovedOptimizations(): Promise<number> {
  onlyDesktop();
  return invoke<number>("count_approved_optimizations");
}
