import { isDesktopApp } from "./desktopExecutor";

export type WindowMode = "activation" | "panel";

const SIZES: Record<
  WindowMode,
  { w: number; h: number; minW: number; minH: number }
> = {
  activation: { w: 920, h: 600, minW: 760, minH: 500 },
  panel: { w: 1180, h: 760, minW: 900, minH: 620 },
};

/** Ajusta o tamanho da janela do Tauri para a tela atual (ativação ou painel). */
export async function setWindowMode(mode: WindowMode) {
  if (!isDesktopApp()) return;
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    const { LogicalSize } = await import("@tauri-apps/api/dpi");
    const win = getCurrentWindow();
    const size = SIZES[mode];
    await win.setMinSize(new LogicalSize(size.minW, size.minH));
    await win.setSize(new LogicalSize(size.w, size.h));
    await win.center();
  } catch (error) {
    console.warn(
      "[desktopWindow] não foi possível redimensionar a janela",
      error
    );
  }
}

export const CLOSE_MINIMIZES_KEY = "nxfps.closeMinimizes";

/** Preferência do Configurações: o X esconde o painel em vez de encerrar o aplicativo. */
export function closeMinimizes(): boolean {
  return window.localStorage.getItem(CLOSE_MINIMIZES_KEY) !== "off";
}

export function setCloseMinimizes(enabled: boolean) {
  window.localStorage.setItem(CLOSE_MINIMIZES_KEY, enabled ? "on" : "off");
}

export async function windowAction(
  action: "minimize" | "close",
  options?: { ignoreClosePreference?: boolean }
) {
  if (!isDesktopApp()) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  const win = getCurrentWindow();
  if (action === "minimize") await win.minimize();
  else if (!options?.ignoreClosePreference && closeMinimizes())
    await win.minimize();
  else await win.close();
}

/**
 * Arrasta a janela ao clicar numa barra vazia de um elemento que NÃO tem data-tauri-drag-region.
 * Quem tem o atributo é tratado pelo script que o próprio Tauri injeta, e disparar os dois no
 * mesmo mousedown seria um problema: `start_dragging` segura a thread da janela durante o arraste,
 * então o segundo chamado só rodaria depois que o primeiro soltasse.
 */
export function startDragging(event: {
  button: number;
  target: EventTarget | null;
}) {
  if (!isDesktopApp() || event.button !== 0) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest("button, input, a, select, textarea")) return;
  if (target?.closest("[data-tauri-drag-region]")) return;
  void import("@tauri-apps/api/window")
    .then(({ getCurrentWindow }) => getCurrentWindow().startDragging())
    .catch(() => undefined);
}
