import { invoke } from "@tauri-apps/api/core";

export type ExecutorResult = {
  id: string;
  name: string;
  category: string;
  requiresAdmin: boolean;
  sourcePath: string;
  sha256: string;
  executionAllowed: boolean;
  message: string;
};

export function isDesktopApp() {
  return typeof window !== "undefined" && Boolean((window as Window & { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
}

export async function prepareOptimization(id: string): Promise<ExecutorResult> {
  if (!isDesktopApp()) throw new Error("O executor fica disponível somente no aplicativo Windows.");
  return invoke<ExecutorResult>("prepare_optimization", { id });
}

export async function applyOptimization(id: string): Promise<ExecutorResult> {
  if (!isDesktopApp()) throw new Error("O executor fica disponível somente no aplicativo Windows.");
  return invoke<ExecutorResult>("apply_optimization", { id });
}
