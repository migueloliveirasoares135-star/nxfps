import { trpc } from "@/lib/trpc";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import "./index.css";
import { TRPC_URL } from "./lib/api";
import { isDesktopApp } from "./lib/desktopExecutor";

// Janela do Tauri é transparente: o CSS arredonda o frame (html.tauri-app).
if (isDesktopApp()) {
  document.documentElement.classList.add("tauri-app");
  // O menu nativo do WebView2 (Voltar, Atualizar, Salvar como, Imprimir) é do navegador,
  // não do aplicativo, e confusem quem usa o painel como programa.
  document.addEventListener("contextmenu", event => event.preventDefault());
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: TRPC_URL,
      transformer: superjson,
      fetch(input, init) {
        // O app do cliente só usa a rota pública de ativação: não envia cookies.
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "omit",
        });
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
