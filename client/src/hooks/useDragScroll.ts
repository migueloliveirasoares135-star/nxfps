import { useEffect } from "react";

// Controles e campos continuam com o comportamento nativo: o arrasto só começa quando o
// ponteiro desce em área "vazia" do conteúdo.
const INTERACTIVE =
  'button, a, input, textarea, select, label, summary, [role="button"], [role="slider"], [role="switch"], [contenteditable="true"], [data-drag-scroll="off"]';
const THRESHOLD = 5;

function scrollableAt(start: HTMLElement, root: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = start;
  while (node) {
    const style = window.getComputedStyle(node);
    const scrolls =
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 1;
    if (scrolls) return node;
    if (node === root) break;
    node = node.parentElement;
  }
  return null;
}

/** Roda do mouse fica como está; a barra lateral some e o conteúdo passa a aceitar
 *  clique-e-arraste (segurar e puxar para cima ou para baixo). */
export function useDragScroll() {
  useEffect(() => {
    let drag: {
      scroller: HTMLElement;
      pointerId: number;
      startY: number;
      startTop: number;
      moved: boolean;
    } | null = null;
    let suppressClick = false;

    const onPointerDown = (event: PointerEvent) => {
      suppressClick = false;
      if (event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (!target || target.closest(INTERACTIVE)) return;
      const content = target.closest<HTMLElement>(".client-content");
      if (!content) return;
      const scroller = scrollableAt(target, content);
      if (!scroller) return;
      drag = {
        scroller,
        pointerId: event.pointerId,
        startY: event.clientY,
        startTop: scroller.scrollTop,
        moved: false,
      };
      scroller.classList.add("is-pressing");
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const delta = event.clientY - drag.startY;
      if (!drag.moved) {
        if (Math.abs(delta) < THRESHOLD) return;
        drag.moved = true;
        drag.scroller.classList.remove("is-pressing");
        drag.scroller.classList.add("is-dragging");
        try {
          drag.scroller.setPointerCapture(drag.pointerId);
        } catch {
          // Ponteiro sintético ou já solto: o arrasto continua pelo listener do documento.
        }
      }
      event.preventDefault();
      drag.scroller.scrollTop = drag.startTop - delta;
    };

    const finish = () => {
      if (!drag) return;
      suppressClick = drag.moved;
      drag.scroller.classList.remove("is-pressing", "is-dragging");
      try {
        if (drag.scroller.hasPointerCapture(drag.pointerId)) {
          drag.scroller.releasePointerCapture(drag.pointerId);
        }
      } catch {
        // Sem captura ativa não há o que soltar.
      }
      drag = null;
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointermove", onPointerMove, { passive: false });
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
    document.addEventListener("click", onClickCapture, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", finish);
      document.removeEventListener("pointercancel", finish);
      document.removeEventListener("click", onClickCapture, true);
    };
  }, []);
}
