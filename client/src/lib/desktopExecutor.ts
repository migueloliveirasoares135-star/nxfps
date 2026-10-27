import { invoke } from "@tauri-apps/api/core";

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
      "O executor fica disponível somente no aplicativo Windows."
    );
};

/** Consulta o Rust antes de aplicar: hash, aprovação e chaves que o arquivo escreve. */
export async function prepareOptimization(
  id: string
): Promise<OptimizationPlan> {
  onlyDesktop();
  return invoke<OptimizationPlan>("prepare_optimization", { id });
}

/** Aplica a rodada inteira com uma única elevação. O retorno diz linha por linha o que pegou. */
export async function applyOptimizations(
  ids: string[]
): Promise<OptimizationRun> {
  onlyDesktop();
  return invoke<OptimizationRun>("apply_optimizations", { ids });
}

/** Reimporta os backups da rodada. Devolve quantas chaves voltaram. */
export async function undoOptimizations(backupDir: string): Promise<number> {
  onlyDesktop();
  return invoke<number>("undo_optimizations", { backupDir });
}

/** Quantos módulos o binário instalado realmente liberou, sem contar a mão na interface. */
export async function countApprovedOptimizations(): Promise<number> {
  onlyDesktop();
  return invoke<number>("count_approved_optimizations");
}
