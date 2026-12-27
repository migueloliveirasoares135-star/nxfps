import { useI18n } from "@/i18n/core";
import { LANGUAGES } from "@/i18n/core";
import "./LanguageSwitcher.css";

function BrazilFlag() {
  return (
    <svg viewBox="0 0 28 20" aria-hidden="true" focusable="false">
      <rect width="28" height="20" rx="2.5" fill="#009C3B" />
      <path d="M14 2.6 25 10 14 17.4 3 10Z" fill="#FFDF00" />
      <circle cx="14" cy="10" r="4.1" fill="#002776" />
      <path
        d="M10.4 9.2c2.2-.8 5-.7 7.3.4"
        fill="none"
        stroke="#fff"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UsaFlag() {
  return (
    <svg viewBox="0 0 28 20" aria-hidden="true" focusable="false">
      <rect width="28" height="20" rx="2.5" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map(index => (
        <rect
          key={index}
          x="0"
          y={index * (20 / 13) + 0.25}
          width="28"
          height={20 / 13}
          fill="#B22234"
        />
      ))}
      <rect width="12" height="10.8" fill="#3C3B6E" />
      {[0, 1, 2, 3].map(row =>
        [0, 1, 2, 3, 4].map(col => (
          <circle
            key={`${row}-${col}`}
            cx={1.5 + col * 2.25 + (row % 2 ? 1.1 : 0)}
            cy={1.5 + row * 2.6}
            r="0.62"
            fill="#fff"
          />
        ))
      )}
    </svg>
  );
}

function SpainFlag() {
  return (
    <svg viewBox="0 0 28 20" aria-hidden="true" focusable="false">
      <rect width="28" height="20" rx="2.5" fill="#AA151B" />
      <rect y="5" width="28" height="10" fill="#F1BF00" />
      <rect x="6.4" y="8.2" width="2.1" height="3.6" rx="0.4" fill="#AA151B" />
      <rect x="6.9" y="8.8" width="1.1" height="2.3" rx="0.2" fill="#F1BF00" />
      <rect x="9.2" y="8.5" width="3" height="2.8" rx="0.5" fill="#AD1519" />
      <rect x="9.8" y="9.2" width="1.8" height="1.4" rx="0.2" fill="#F1BF00" />
    </svg>
  );
}

const FLAGS = {
  pt: BrazilFlag,
  en: UsaFlag,
  es: SpainFlag,
} as const;

/** Seletor de idioma do topo: bandeira do Brasil + "PT" em destaque, EUA e Espanha. */
export default function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      className="language-switcher"
      role="group"
      aria-label={t("Idioma")}
    >
      {LANGUAGES.map(item => {
        const Flag = FLAGS[item.id];
        const active = lang === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`language-option${active ? " active" : ""}`}
            onClick={() => setLang(item.id)}
            aria-pressed={active}
            aria-label={item.label}
            title={item.label}
          >
            <span className="language-flag">
              <Flag />
            </span>
            {active && item.id === "pt" && (
              <span className="language-code">{item.short}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
