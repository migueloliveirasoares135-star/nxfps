/**
 * No navegador a API é do mesmo domínio ("/api/trpc"). No app Tauri empacotado não existe
 * servidor local, então a URL precisa ser absoluta (VITE_API_URL).
 */
export const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export const TRPC_URL = `${API_URL}/api/trpc`;
