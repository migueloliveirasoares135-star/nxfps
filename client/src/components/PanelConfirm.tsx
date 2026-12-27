import { ShieldCheck, Undo2, X, Zap } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/core";
import "./PanelConfirm.css";

type Tone = "run" | "undo" | "shield";

export default function PanelConfirm({
  open,
  tone = "run",
  kicker,
  title,
  description,
  points,
  footnote,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  tone?: Tone;
  kicker: string;
  title: string;
  description: ReactNode;
  points?: ReactNode[];
  footnote?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const cancelText = cancelLabel ?? t("Agora não");
  const [closing, setClosing] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const copyId = useId();

  useEffect(() => {
    if (open) setClosing(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(
      () => confirmButton.current?.focus(),
      120
    );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        leave(onCancel);
      }
      if (event.key !== "Tab") return;
      const focusable = card.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previous?.focus?.();
    };
    // leave só usa estado local e as callbacks do clique; reexecutar aqui reiniciaria o foco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const leave = (action: () => void) => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      action();
    }, 190);
  };

  const onBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) leave(onCancel);
  };

  if (!open) return null;

  const Icon = tone === "undo" ? Undo2 : tone === "shield" ? ShieldCheck : Zap;

  return createPortal(
    <div
      className={`panel-confirm${closing ? " closing" : ""}`}
      data-tone={tone}
      onMouseDown={onBackdrop}
    >
      <div
        className="panel-confirm-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={copyId}
        ref={card}
      >
        <span className="panel-confirm-sheen" aria-hidden />
        <button
          className="panel-confirm-close"
          type="button"
          aria-label={t("Fechar")}
          onClick={() => leave(onCancel)}
        >
          <X size={15} />
        </button>

        <div className="panel-confirm-emblem" aria-hidden>
          <span className="panel-confirm-ring" />
          <Icon />
        </div>

        <div className="client-kicker">{kicker}</div>
        <h2 id={titleId}>{title}</h2>
        <div className="panel-confirm-copy" id={copyId}>
          {description}
        </div>

        {points?.length ? (
          <ul className="panel-confirm-points">
            {points.map((point, index) => (
              <li key={index} style={{ animationDelay: `${150 + index * 55}ms` }}>
                <span aria-hidden>{index + 1}</span>
                {point}
              </li>
            ))}
          </ul>
        ) : null}

        {footnote ? <div className="panel-confirm-note">{footnote}</div> : null}

        <div className="panel-confirm-actions">
          <button
            className="panel-confirm-cancel"
            type="button"
            onClick={() => leave(onCancel)}
          >
            {cancelText}
          </button>
          <button
            className="panel-confirm-go"
            type="button"
            ref={confirmButton}
            onClick={() => leave(onConfirm)}
          >
            <Icon />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
