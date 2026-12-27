import { getLanguage, t as globalT, type Language, type TranslationParams } from "./core";

export type BackendTranslate = (text: string, params?: TranslationParams) => string;

const CODE_SUFFIX = /^(.*?)\s+\(código ([^)]+)\)$/;

const PATTERNS: {
  re: RegExp;
  key: string;
  params: (match: RegExpExecArray) => TranslationParams;
}[] = [
  {
    re: /^O Windows devolveu o código (-?\d+): (.+)$/,
    key: "O Windows devolveu o código {code}: {note}",
    params: match => ({ code: match[1], note: match[2] }),
  },
  {
    re: /^O Windows devolveu o código (-?\d+)$/,
    key: "O Windows devolveu o código {code}",
    params: match => ({ code: match[1] }),
  },
  {
    re: /^Plano de energia ativo: (.+)$/,
    key: "Plano de energia ativo: {name}",
    params: match => ({ name: match[1] }),
  },
  {
    re: /^O script terminou, mas o plano ativo continua (.+)$/,
    key: "O script terminou, mas o plano ativo continua {name}",
    params: match => ({ name: match[1] }),
  },
  {
    re: /^O registro ficou em (\d+) KB; a RAM pede (\d+) KB\.$/,
    key: "O registro ficou em {actual} KB; a RAM pede {expected_kb} KB.",
    params: match => ({ actual: match[1], expected_kb: match[2] }),
  },
  {
    re: /^SvcHost ajustado para (\d+) GB e conferido no registro\.$/,
    key: "SvcHost ajustado para {gb} GB e conferido no registro.",
    params: match => ({ gb: match[1] }),
  },
  {
    re: /^Perfil para (\d+) GB; este PC tem (\d+) GB$/,
    key: "Perfil para {capacity} GB; este PC tem {ram_gb} GB",
    params: match => ({ capacity: match[1], ram_gb: match[2] }),
  },
  {
    re: /^O driver não tem (.+)$/,
    key: "O driver não tem {label}",
    params: match => ({ label: match[1] }),
  },
];

/**
 * Traduz mensagens que vêm prontas do Rust (erros, detalhes de execução, motivos de pulo).
 * Primeiro tenta a chave exata; depois os formatos dinâmicos com código/valores.
 */
export function translateBackend(
  text: string,
  lang: Language,
  t: BackendTranslate
): string {
  if (!text || lang === "pt") return text;
  const direct = t(text);
  if (direct !== text) return direct;

  const code = CODE_SUFFIX.exec(text);
  if (code) {
    const translated = t(`${code[1]} (código {code})`, { code: code[2] });
    if (translated !== text) return translated;
  }

  for (const pattern of PATTERNS) {
    const match = pattern.re.exec(text);
    if (!match) continue;
    const translated = t(pattern.key, pattern.params(match));
    if (translated !== text) return translated;
  }
  return text;
}

/** Versão fora de componentes React (usa o idioma atual do store). */
export function backend(text: string): string {
  return translateBackend(text, getLanguage(), globalT);
}
