import { useEffect, useState } from "react";

// O logo é servido pela raiz pública do bundle.
const logoSrc = `${import.meta.env.BASE_URL}logo.jpg`;

/**
 * Abertura do painel: a estrela entra no preto e some sozinha depois do
 * carregamento, igual à intro do site nxFPS Reset. Não deixa fundo fixo.
 */
export default function NxfpsIntro() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let hideTimer: number | undefined;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hide = () => {
      hideTimer = window.setTimeout(
        () => setHidden(true),
        reduce ? 120 : 1500
      );
    };
    const fallback = window.setTimeout(
      () => setHidden(true),
      reduce ? 200 : 2700
    );
    if (document.readyState === "complete") hide();
    else window.addEventListener("load", hide, { once: true });
    return () => {
      window.clearTimeout(fallback);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      window.removeEventListener("load", hide);
    };
  }, []);

  return (
    <div className={`nxfps-intro${hidden ? " hide" : ""}`} aria-hidden="true">
      <img
        className="nxfps-intro-logo"
        src={logoSrc}
        alt=""
        draggable={false}
      />
    </div>
  );
}
