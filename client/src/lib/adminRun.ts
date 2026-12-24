// Aviso global enquanto uma ação elevada está rodando. O UAC do Windows aparece por cima do
// painel; deixar isso claro na tela evita que o cliente ache que é vírus ou feche a janela.

export type AdminRunState = {
  active: boolean;
  title: string;
  detail: string;
};

export const ADMIN_RUN_TITLE = "Executando como administrador…";
export const ADMIN_RUN_DETAIL =
  "Se o Windows pedir permissão, clique em Sim. É o NXFPS aplicando os ajustes revisados — nada é instalado.";

const IDLE: AdminRunState = { active: false, title: "", detail: "" };
let state: AdminRunState = IDLE;
let depth = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeAdminRun(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAdminRunState() {
  return state;
}

/** Mostra o aviso enquanto `task` roda; se duas ações se sobrepuserem, o aviso só some no fim. */
export async function withAdminRun<T>(
  title: string,
  detail: string,
  task: () => Promise<T>
): Promise<T> {
  depth += 1;
  state = { active: true, title, detail };
  emit();
  try {
    return await task();
  } finally {
    depth -= 1;
    if (depth <= 0) {
      depth = 0;
      state = IDLE;
      emit();
    }
  }
}
