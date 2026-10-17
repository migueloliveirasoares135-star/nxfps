/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base da API usada pelo app desktop, ex.: https://api.seudominio.com (sem barra no final). */
  readonly VITE_API_URL?: string;
  /** Chave pública ES256 (SPKI PEM) que confere o token de licença. */
  readonly VITE_LICENSE_PUBLIC_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
