import { useEffect, useState } from "react";
import {
  isDesktopApp,
  readApplyProgress,
  type ApplyProgress,
} from "./desktopExecutor";

export type ApplyProgressState = {
  /** 0..100 quando dá para medir; undefined enquanto o primeiro item ainda não terminou. */
  percent: number | undefined;
  done: number;
  total: number;
};

/**
 * Acompanha o arquivo de progresso que o lote no Windows atualiza a cada item.
 * Enquanto o lote não gravou o primeiro item, a barra fica indeterminada em vez de fingir 0%.
 */
export function useApplyProgress(active: boolean): ApplyProgressState {
  const [live, setLive] = useState<ApplyProgress | null>(null);

  useEffect(() => {
    if (!active) {
      setLive(null);
      return;
    }
    if (!isDesktopApp()) return;
    let cancelled = false;
    setLive(null);
    const poll = () => {
      void readApplyProgress()
        .then(value => {
          if (!cancelled) setLive(value);
        })
        .catch(() => undefined);
    };
    // Pequeno atraso inicial: o comando Rust apaga o progresso antigo antes de começar.
    const first = window.setTimeout(poll, 140);
    const timer = window.setInterval(poll, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [active]);

  const done = live?.done ?? 0;
  const total = live?.total ?? 0;
  if (total <= 0) {
    return { percent: undefined, done, total };
  }
  if (done <= 0) {
    return { percent: undefined, done, total };
  }
  if (done >= total) {
    return { percent: 100, done, total };
  }
  return {
    percent: Math.min(99, Math.round(((done + 0.5) / total) * 100)),
    done,
    total,
  };
}
