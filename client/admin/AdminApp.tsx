import { Check, ChevronRight, CircleHelp, KeyRound, Lock, Minus, ShieldCheck, Smartphone, UserRound, X } from "lucide-react";
import { useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { toast } from "sonner";
import AdminHome from "@/admin/AdminHome";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { trpc } from "@/lib/trpc";

// O bundle do admin é servido em /admin, então os assets públicos precisam do base path.
const asset = (name: string) => `${import.meta.env.BASE_URL}${name}`;

const EDGE_MARGIN = 8;

/** Janela compacta e flutuante: arrastável pela barra, com minimizar e fechar próprios. */
function AccessWindow({ tab, children }: { tab: string; children: ReactNode }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [minimized, setMinimized] = useState(false);
  const [hidden, setHidden] = useState(false);
  const windowRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const node = windowRef.current;
    if (!drag.current || !node) return;
    const rect = node.getBoundingClientRect();
    let dx = event.clientX - drag.current.x;
    let dy = event.clientY - drag.current.y;
    drag.current = { x: event.clientX, y: event.clientY };
    if (rect.left + dx < EDGE_MARGIN) dx = EDGE_MARGIN - rect.left;
    if (rect.right + dx > window.innerWidth - EDGE_MARGIN) dx = window.innerWidth - EDGE_MARGIN - rect.right;
    if (rect.top + dy < EDGE_MARGIN) dy = EDGE_MARGIN - rect.top;
    if (rect.bottom + dy > window.innerHeight - EDGE_MARGIN) dy = window.innerHeight - EDGE_MARGIN - rect.bottom;
    setOffset((current) => ({ x: current.x + dx, y: current.y + dy }));
  };

  const endDrag = () => { drag.current = null; };

  if (hidden) {
    return (
      <div className="admin-login-page">
        <button className="outline-button admin-restore" onClick={() => setHidden(false)}><Lock size={15} /> Abrir gerenciador</button>
      </div>
    );
  }

  return (
    <div className="admin-login-page">
      <div ref={windowRef} className={`admin-login-window${drag.current ? " is-dragging" : ""}`} style={{ transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))` }}>
        <header className="activation-window-bar flat-window-bar admin-login-bar" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
          <div className="activation-window-brand drag-fill"><span>NXFPS / ADMIN</span></div>
          <div className="window-controls">
            <button onClick={() => setMinimized((value) => !value)} aria-label={minimized ? "Restaurar janela" : "Minimizar"}><Minus size={13} /></button>
            <button onClick={() => setHidden(true)} aria-label="Fechar"><X size={13} /></button>
          </div>
        </header>
        {!minimized && (
          <div className="admin-login-body">
            <section className="activation-visual photo-visual admin-visual">
              <img className="visual-photo" src={asset("activation-side.jpg")} alt="" draggable={false} />
              <div className="photo-visual-overlay" />
              <div className="photo-visual-copy"><img src={asset("logo-square.png")} alt="Logo da loja" draggable={false} /><h1>ACESSO ADMINISTRATIVO</h1><p>Gerencie keys, HWIDs e<br />o acesso dos seus clientes.</p></div>
            </section>
            <section className="activation-form-panel flat-form-panel">
              <div className="single-tab">{tab}</div>
              {children}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminLogin({ configured, onSuccess }: { configured: boolean; onSuccess: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const login = trpc.adminAuth.login.useMutation();
  const verifyCode = trpc.adminAuth.loginTwoFactor.useMutation();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    login.mutate({ username, password }, {
      onSuccess: (result) => {
        if (result.requiresTwoFactor) {
          // A senha conferiu: agora pede o código do app antes de abrir a sessão.
          setChallengeToken(result.challengeToken);
          setCode("");
          setRecoveryMode(false);
          setPassword("");
          return;
        }
        setPassword("");
        onSuccess();
      },
      onError: (error) => toast.error("Não foi possível entrar", { description: error.message }),
    });
  };

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    if (!challengeToken) return;
    verifyCode.mutate({ challengeToken, code: code.trim() }, {
      onSuccess: () => {
        setChallengeToken(null);
        setCode("");
        setRecoveryMode(false);
        onSuccess();
      },
      onError: (error) => toast.error("Código não aceito", { description: error.message }),
    });
  };

  const resetChallenge = () => {
    setChallengeToken(null);
    setCode("");
    setRecoveryMode(false);
  };

  const handleCodeChange = (value: string) => {
    if (recoveryMode) setCode(value.toUpperCase().replace(/[^A-Z0-9\s-]/g, "").slice(0, 20));
    else setCode(value.replace(/\D/g, "").slice(0, 6));
  };

  if (!configured) {
    return (
      <AccessWindow tab="Entrar no gerenciador">
        <p className="recover-copy">O servidor ainda não tem o admin configurado. Defina <strong>ADMIN_USERNAME</strong>, <strong>ADMIN_PASSWORD_HASH</strong> e <strong>ADMIN_JWT_SECRET</strong> no <code>.env</code> e reinicie a API.</p>
      </AccessWindow>
    );
  }

  if (challengeToken) {
    const codeReady = recoveryMode
      ? code.replace(/[\s-]/g, "").length === 10
      : /^\d{6}$/.test(code);
    return (
      <AccessWindow tab="Verificação em duas etapas">
        <form onSubmit={submitCode}>
          <p className="recover-copy admin-twofa-copy">
            {recoveryMode
              ? <>Digite um dos <strong>códigos de recuperação</strong> que você salvou ao ativar. Cada um funciona uma vez.</>
              : <>Abra o app autenticador no celular e digite o <strong>código de 6 dígitos</strong> do NXFPS Admin.</>}
          </p>
          <label className="compact-field flat-field admin-twofa-field">
            {recoveryMode ? <KeyRound size={14} /> : <ShieldCheck size={14} />}
            <input
              autoFocus
              inputMode={recoveryMode ? "text" : "numeric"}
              autoComplete="one-time-code"
              placeholder={recoveryMode ? "Código de recuperação" : "Código de 6 dígitos"}
              value={code}
              onChange={(event) => handleCodeChange(event.target.value)}
              maxLength={recoveryMode ? 20 : 6}
            />
          </label>
          <button className="compact-primary flat-primary admin-twofa-submit" type="submit" disabled={verifyCode.isPending || !codeReady}>
            {verifyCode.isPending ? "Conferindo..." : "Confirmar código"} <ChevronRight size={15} />
          </button>
        </form>
        <div className="admin-twofa-links">
          <button type="button" onClick={() => { setRecoveryMode((value) => !value); setCode(""); }}>
            {recoveryMode ? "Usar código do app" : "Usar código de recuperação"}
          </button>
          <button type="button" onClick={resetChallenge}>Voltar para o login</button>
        </div>
        <div className="activation-help-link flat-help admin-twofa-help"><span><Smartphone size={14} /></span><small><strong>O código muda a cada 30 s</strong>Confira se o horário do celular está automático.</small></div>
      </AccessWindow>
    );
  }

  return (
    <AccessWindow tab="Entrar no gerenciador">
      <form onSubmit={submit}>
        <label className="compact-field flat-field"><UserRound size={14} /><input autoComplete="username" placeholder="Usuário" value={username} onChange={(event) => setUsername(event.target.value)} /></label>
        <label className="compact-field flat-field"><Lock size={14} /><input type="password" autoComplete="current-password" placeholder="Senha" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <button className="compact-primary flat-primary" type="submit" disabled={login.isPending || !username || !password}>{login.isPending ? "Entrando..." : "Entrar no painel"} <ChevronRight size={15} /></button>
      </form>
      <div className="compact-benefits"><span><Check size={13} /> Geração e revogação de keys</span><span><Check size={13} /> Reset de HWID por licença</span><span><Check size={13} /> Troca de senha, 2FA e auditoria</span></div>
      <div className="activation-help-link flat-help"><span><CircleHelp size={14} /></span><small><strong>Acesso restrito</strong>A sessão expira em 12 horas.</small></div>
    </AccessWindow>
  );
}

function AdminGate() {
  const utils = trpc.useUtils();
  const status = trpc.adminAuth.status.useQuery();
  const me = trpc.adminAuth.me.useQuery();
  const logout = trpc.adminAuth.logout.useMutation({
    onSettled: async () => {
      utils.adminAuth.me.setData(undefined, null);
      await utils.invalidate();
    },
  });

  if (me.isLoading || status.isLoading) {
    return <AccessWindow tab="Verificando acesso..."><p className="recover-copy">Validando a sessão administrativa.</p></AccessWindow>;
  }
  if (!me.data) {
    return <AdminLogin configured={status.data?.configured ?? false} onSuccess={() => void me.refetch()} />;
  }
  return <AdminHome username={me.data.username} onLogout={() => logout.mutate()} />;
}

export default function AdminApp() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster theme="dark" position="bottom-right" />
          <AdminGate />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
