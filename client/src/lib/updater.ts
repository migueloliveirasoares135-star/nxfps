import { isDesktopApp } from "./desktopExecutor";
import { t } from "@/i18n/core";

export type UpdateInfo = { version: string; notes: string | null; date: string | null };

type PendingUpdate = {
  version: string;
  body?: string;
  date?: string;
  downloadAndInstall: (onEvent?: (event: { event: string; data?: { contentLength?: number; chunkLength?: number } }) => void) => Promise<void>;
};

let pending: PendingUpdate | null = null;

export async function getAppVersion(): Promise<string> {
  if (!isDesktopApp()) return "web";
  const { getVersion } = await import("@tauri-apps/api/app");
  return getVersion();
}

/** Consulta o latest.json (GitHub Releases). Retorna null se já está na versão mais recente. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  if (!isDesktopApp()) return null;
  const { check } = await import("@tauri-apps/plugin-updater");
  const update = (await check()) as PendingUpdate | null;
  pending = update;
  return update ? { version: update.version, notes: update.body ?? null, date: update.date ?? null } : null;
}

/** Baixa, instala (assinatura verificada pelo Tauri) e reinicia o app. */
export async function installUpdate(onProgress?: (percent: number | null) => void): Promise<void> {
  if (!pending) throw new Error(t("Nenhuma atualização pendente"));
  let total = 0;
  let received = 0;
  await pending.downloadAndInstall((event) => {
    if (event.event === "Started") total = event.data?.contentLength ?? 0;
    if (event.event === "Progress") {
      received += event.data?.chunkLength ?? 0;
      onProgress?.(total > 0 ? Math.min(100, Math.round((received / total) * 100)) : null);
    }
    if (event.event === "Finished") onProgress?.(100);
  });
  const { relaunch } = await import("@tauri-apps/plugin-process");
  await relaunch();
}
