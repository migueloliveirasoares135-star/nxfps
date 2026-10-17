import { isDesktopApp } from "./desktopExecutor";

export const SUPPORT_URL = "https://discord.gg/PPv6nBhJzC";

/** Abre o servidor de suporte no navegador padrão (no desktop, via comando Rust com URL fixa). */
export async function openSupport() {
  if (isDesktopApp()) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("open_support");
    return;
  }
  window.open(SUPPORT_URL, "_blank", "noopener,noreferrer");
}
