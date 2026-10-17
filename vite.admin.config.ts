import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

// O painel não deve anunciar uma versão inventada: vem do package.json, a mesma do tauri.conf.json.
const panelVersion = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf8")).version as string;

// App separado de gerenciamento de keys. Build em dist/admin, servido pelo Express em /admin.
// Dev: `pnpm dev:admin` (porta 3001) com proxy de /api para o servidor em 3000.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "/admin/",
  define: { "import.meta.env.VITE_PANEL_VERSION": JSON.stringify(panelVersion) },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client", "admin"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/admin"),
    emptyOutDir: true,
  },
  server: {
    host: true,
    port: 3001,
    strictPort: true,
    proxy: { "/api": "http://localhost:3000" },
  },
});
