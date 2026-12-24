import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Clipboard,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  Gauge,
  HardDrive,
  KeyRound,
  Laptop,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Server,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { trpc } from "@/lib/trpc";
import { LICENSE_LOGOUT_LOCK_HWID } from "@shared/const";
import { toast } from "sonner";

type LicenseStatus = "Ativa" | "Pendente" | "Revogada" | "Expirada";
type Plan = "Pro" | "Ultimate" | "Essencial" | "Lifetime";

type License = {
  id: number;
  key: string;
  customer: string;
  email: string;
  hwid: string;
  plan: Plan;
  expiresAt: string;
  expiresMs: number | null;
  activatedMs: number | null;
  status: LicenseStatus;
  lastSeen: string;
  device: string;
};

type ModalState =
  | { type: "generate" }
  | { type: "reset"; license: License }
  | { type: "revoke"; license: License }
  | { type: "details"; license: License }
  | null;

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "licenses", label: "Licenças", icon: KeyRound },
  { id: "logs", label: "Logs de atividade", icon: Activity },
  { id: "settings", label: "Configurações", icon: Settings },
];

function formatDateTime(value: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function todayLabel() {
  const parts = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("day")} ${get("month").replace(".", "").toUpperCase()} ${get("year")}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function isUnauthorizedError(error: unknown) {
  if (!error || typeof error !== "object" || !("data" in error)) return false;
  return (error as { data?: { code?: string } }).data?.code === "UNAUTHORIZED";
}

function startOfDay(ms: number) {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function formatLicenseDate(value: Date | string | null) {
  return value ? new Intl.DateTimeFormat("pt-BR").format(new Date(value)) : "Lifetime";
}

function statusTone(status: LicenseStatus) {
  if (status === "Ativa") return "status-active";
  if (status === "Pendente") return "status-pending";
  if (status === "Expirada") return "status-expired";
  return "status-revoked";
}

function StatusBadge({ status }: { status: LicenseStatus }) {
  return (
    <span className={`status-badge ${statusTone(status)}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  accent,
  trend,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Gauge;
  accent: string;
  trend?: "up" | "down";
}) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <div className={`stat-icon ${accent}`}><Icon size={18} strokeWidth={1.8} /></div>
        {trend && (
          <span className={`trend ${trend}`}>
            {trend === "up" ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />} 12,4%
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}

function ModalShell({ title, eyebrow, children, onClose }: { title: string; eyebrow: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Fechar modal"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function LicenseTable({
  licenses,
  onAction,
  onCopy,
}: {
  licenses: License[];
  onAction: (type: "reset" | "revoke" | "details", license: License) => void;
  onCopy: (license: License) => void;
}) {
  return (
    <div className="table-wrap">
      <table className="license-table">
        <thead>
          <tr>
            <th>Chave de licença</th>
            <th>Cliente</th>
            <th>Plano</th>
            <th>HWID vinculado</th>
            <th>Expira em</th>
            <th>Status</th>
            <th aria-label="Ações" />
          </tr>
        </thead>
        <tbody>
          {licenses.length === 0 ? (
            <tr><td colSpan={7} className="empty-state"><Search size={23} /><span>Nenhuma licença encontrada.</span><small>Altere a busca ou o filtro de status.</small></td></tr>
          ) : licenses.map((license) => (
            <tr key={license.id}>
              <td>
                <button className="key-cell" onClick={() => onCopy(license)} title="Copiar chave">
                  <span className="key-mark"><KeyRound size={14} /></span>
                  <span><strong>{license.key}</strong><small>{license.lastSeen}</small></span>
                  <Copy size={13} className="copy-icon" />
                </button>
              </td>
              <td><div className="customer-cell"><span className="avatar-dot">{license.customer.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span><span><strong>{license.customer}</strong><small>{license.email}</small></span></div></td>
              <td><span className={`plan-label plan-${license.plan.toLowerCase()}`}>{license.plan}</span></td>
              <td><span className="hwid-cell">{license.hwid}</span></td>
              <td><span className="expires-cell">{license.expiresAt}</span></td>
              <td><StatusBadge status={license.status} /></td>
              <td>
                <div className="row-actions">
                  <button className="row-action" onClick={() => onAction("details", license)} aria-label={`Ver detalhes de ${license.key}`}><MoreHorizontal size={16} /></button>
                  <button className="row-action" onClick={() => onAction("reset", license)} aria-label={`Resetar HWID de ${license.key}`}><RotateCcw size={15} /></button>
                  {license.status !== "Revogada" && <button className="row-action danger" onClick={() => onAction("revoke", license)} aria-label={`Revogar ${license.key}`}><Trash2 size={15} /></button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminHome({ username, onLogout }: { username: string; onLogout: () => void }) {
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [licenses, setLicenses] = useState<License[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Todos" | LicenseStatus>("Todos");
  const [modal, setModal] = useState<ModalState>(null);
  const [newPlan, setNewPlan] = useState<Plan>("Pro");
  const [newDuration, setNewDuration] = useState("30 dias");
  const [copiedKey, setCopiedKey] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState("");
  const [showDisableTwoFactor, setShowDisableTwoFactor] = useState(false);
  const licenseListQuery = trpc.license.list.useQuery(undefined, { retry: false });
  const auditQuery = trpc.audit.list.useQuery({ limit: 100 }, { retry: false });
  const securityQuery = trpc.adminAuth.security.useQuery(undefined, { retry: false });
  const createLicenseMutation = trpc.license.create.useMutation();
  const resetHwidMutation = trpc.license.resetHwid.useMutation();
  const revokeLicenseMutation = trpc.license.revoke.useMutation();
  const changePasswordMutation = trpc.adminAuth.changePassword.useMutation();
  const revokeSessionsMutation = trpc.adminAuth.revokeOtherSessions.useMutation();
  const beginTwoFactorMutation = trpc.adminAuth.twoFactorSetup.useMutation();
  const confirmTwoFactorMutation = trpc.adminAuth.twoFactorConfirm.useMutation();
  const disableTwoFactorMutation = trpc.adminAuth.twoFactorDisable.useMutation();

  // Se a sessão expirar ou for invalidada (outro navegador trocou a senha), volta para o login.
  const sessionExpired = useMemo(
    () => [licenseListQuery.error, auditQuery.error, securityQuery.error].some(isUnauthorizedError),
    [licenseListQuery.error, auditQuery.error, securityQuery.error],
  );
  useEffect(() => {
    if (!sessionExpired) return;
    toast.error("Sessão expirada", { description: "Entre novamente para continuar." });
    onLogout();
  }, [sessionExpired]);

  useEffect(() => {
    if (!licenseListQuery.data) return;
    setLicenses(licenseListQuery.data.map((license) => {
      const lifetime = !license.expiresAt && !license.durationDays;
      return {
        id: license.id,
        key: license.key,
        customer: license.hwid === LICENSE_LOGOUT_LOCK_HWID ? "Cliente saiu da key" : license.hwid ? "Cliente ativado" : "Novo cliente",
        email: "Aguardando cadastro",
        hwid: license.hwid === LICENSE_LOGOUT_LOCK_HWID ? "Aguardando reset (saiu da key)" : (license.hwid ?? "-"),
        plan: lifetime ? "Lifetime" : license.plan,
        expiresAt: license.expiresAt
          ? formatLicenseDate(license.expiresAt)
          : license.durationDays ? `${license.durationDays} dias após ativar` : "Lifetime",
        expiresMs: license.expiresAt ? new Date(license.expiresAt).getTime() : null,
        activatedMs: license.activatedAt ? new Date(license.activatedAt).getTime() : null,
        status: license.status,
        lastSeen: license.lastSeenAt ? formatDateTime(license.lastSeenAt) : "nunca ativada",
        device: license.hwid === LICENSE_LOGOUT_LOCK_HWID ? "Aguardando reset do HWID" : license.hwid ? "Dispositivo vinculado" : "Aguardando ativação",
      };
    }));
  }, [licenseListQuery.data]);

  const metrics = useMemo(() => ({
    active: licenses.filter((license) => license.status === "Ativa").length,
    pending: licenses.filter((license) => license.status === "Pendente").length,
    expiring: licenses.filter((license) => license.status === "Ativa" && license.expiresMs !== null && license.expiresMs - Date.now() <= 7 * DAY_MS).length,
    revoked: licenses.filter((license) => license.status === "Revogada" || license.status === "Expirada").length,
  }), [licenses]);

  // Estado real do servidor em vez de texto fixo: as duas consultas caem junto sem banco.
  const apiOnline = !licenseListQuery.isPending && !licenseListQuery.isError;
  const dbOnline = apiOnline && Boolean(licenseListQuery.data);
  const activeShare = licenses.length ? (metrics.active / licenses.length) * 100 : null;
  const ringStyle = { "--ring": `${activeShare ?? 0}%` } as CSSProperties;

  const activationDays = useMemo(() => {
    const today = startOfDay(Date.now());
    const days = Array.from({ length: 7 }, (_, index) => ({ start: today - (6 - index) * DAY_MS, count: 0 }));
    for (const license of licenses) {
      if (license.activatedMs === null) continue;
      const day = days.find((item) => startOfDay(license.activatedMs as number) === item.start);
      if (day) day.count += 1;
    }
    const max = Math.max(1, ...days.map((day) => day.count));
    return { days, max, total: days.reduce((sum, day) => sum + day.count, 0), today: days[6].count };
  }, [licenses]);

  const filteredLicenses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return licenses.filter((license) => {
      const matchesQuery = !normalizedQuery || [license.key, license.customer, license.email, license.hwid].some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesStatus = statusFilter === "Todos" || license.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [licenses, query, statusFilter]);

  const pageTitle = navItems.find((item) => item.id === activePage)?.label ?? "Início";

  const goTo = (page: string) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  const handleActionError = (error: unknown, title: string, description?: string) => {
    if (isUnauthorizedError(error)) {
      toast.error("Sessão expirada", { description: "Entre novamente para continuar." });
      onLogout();
      return;
    }
    toast.error(title, description ? { description } : undefined);
  };

  const copyLicense = async (license: License) => {
    try {
      await navigator.clipboard.writeText(license.key);
      setCopiedKey(license.key);
      window.setTimeout(() => setCopiedKey(""), 1800);
      toast.success("Key copiada", { description: `${license.key} está pronta para uso.` });
    } catch {
      toast.error("Não foi possível copiar a key");
    }
  };

  const generateLicense = () => {
    const durationDays = newDuration === "Lifetime" ? null : Number.parseInt(newDuration, 10) as 7 | 30 | 90;
    createLicenseMutation.mutate({ plan: newPlan === "Lifetime" ? "Pro" : newPlan, durationDays }, {
      onSuccess: (license) => {
        setModal(null);
        void licenseListQuery.refetch();
        toast.success("Licença gerada", { description: `${license.key} foi criada como pendente.` });
      },
      onError: (error) => handleActionError(error, "Não foi possível gerar a key", "Verifique a conexão com o banco de licenças."),
    });
  };

  const resetHwid = () => {
    if (!modal || modal.type !== "reset") return;
    const license = modal.license;
    resetHwidMutation.mutate({ id: license.id }, {
      onSuccess: () => {
        setModal(null);
        void licenseListQuery.refetch();
        toast.success("HWID resetado", { description: `A key ${license.key} está liberada para ativar de novo neste ou em outro PC.` });
      },
      onError: (error) => handleActionError(error, "Não foi possível resetar o HWID"),
    });
  };

  const revokeLicense = () => {
    if (!modal || modal.type !== "revoke") return;
    const license = modal.license;
    revokeLicenseMutation.mutate({ id: license.id }, {
      onSuccess: () => {
        setModal(null);
        void licenseListQuery.refetch();
        toast.success("Licença revogada", { description: `${license.key} não poderá mais ser ativada.` });
      },
      onError: (error) => handleActionError(error, "Não foi possível revogar a licença"),
    });
  };

  const changePassword = (event: FormEvent) => {
    event.preventDefault();
    const minLength = securityQuery.data?.passwordMinLength ?? 12;
    if (!currentPassword) {
      toast.error("Digite a senha atual", { description: "Ela é necessária para confirmar que é você." });
      return;
    }
    if (newPassword.length < minLength) {
      toast.error("Senha nova muito curta", { description: `Use pelo menos ${minLength} caracteres, com letras e números.` });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("As senhas não conferem", { description: "Digite exatamente a mesma senha nova nos dois campos." });
      return;
    }
    if (newPassword === currentPassword) {
      toast.error("A senha nova precisa ser diferente da atual");
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword }, {
      onSuccess: () => {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setShowPasswords(false);
        void securityQuery.refetch();
        toast.success("Senha alterada", { description: "Use a nova senha no próximo login. As outras sessões foram encerradas." });
      },
      onError: (error) => handleActionError(error, "Não foi possível alterar a senha", error.message),
    });
  };

  const revokeOtherSessions = () => {
    revokeSessionsMutation.mutate(undefined, {
      onSuccess: () => {
        void securityQuery.refetch();
        toast.success("Outras sessões encerradas", { description: "Só este navegador continua conectado ao painel." });
      },
      onError: (error) => handleActionError(error, "Não foi possível encerrar as sessões", error.message),
    });
  };

  const copyText = async (value: string, title: string, description?: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(title, description ? { description } : undefined);
    } catch {
      toast.error("Não foi possível copiar", { description: "Selecione o texto e copie manualmente." });
    }
  };

  const startTwoFactorSetup = () => {
    setRecoveryCodes(null);
    beginTwoFactorMutation.mutate(undefined, {
      onSuccess: (data) => {
        setTotpSetup({ secret: data.secret, qrSvg: data.qrSvg });
        setTotpCode("");
      },
      onError: (error) => handleActionError(error, "Não foi possível iniciar a verificação em duas etapas", error.message),
    });
  };

  const confirmTwoFactor = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(totpCode.trim())) {
      toast.error("Digite os 6 números do código");
      return;
    }
    confirmTwoFactorMutation.mutate({ code: totpCode.trim() }, {
      onSuccess: (data) => {
        setRecoveryCodes(data.recoveryCodes);
        setTotpSetup(null);
        setTotpCode("");
        void securityQuery.refetch();
        toast.success("Verificação em duas etapas ativada", { description: "Guarde os códigos de recuperação que apareceram." });
      },
      onError: (error) => handleActionError(error, "Não foi possível ativar a verificação em duas etapas", error.message),
    });
  };

  const disableTwoFactor = (event: FormEvent) => {
    event.preventDefault();
    if (!disablePassword) return;
    disableTwoFactorMutation.mutate({ password: disablePassword }, {
      onSuccess: () => {
        setDisablePassword("");
        setShowDisableTwoFactor(false);
        void securityQuery.refetch();
        toast.success("Verificação em duas etapas desativada", { description: "O login voltou a pedir só usuário e senha." });
      },
      onError: (error) => handleActionError(error, "Não foi possível desativar a verificação em duas etapas", error.message),
    });
  };

  const renderOverview = () => (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">VISÃO GERAL / {todayLabel()}</div>
          <h1>Olá, <span>{username}</span><span className="title-dot">.</span></h1>
          <p>Licenças sob controle, sem ruído.</p>
        </div>
        <button className="primary-button" onClick={() => setModal({ type: "generate" })}><Plus size={17} /> Gerar nova key</button>
      </section>

      <section className="stats-grid">
        <StatCard label="Licenças ativas" value={String(metrics.active).padStart(2, "0")} detail="Todas em funcionamento" icon={ShieldCheck} accent="lime" trend="up" />
        <StatCard label="Licenças pendentes" value={String(metrics.pending).padStart(2, "0")} detail="Aguardando ativação" icon={KeyRound} accent="blue" />
        <StatCard label="Expiram em breve" value={String(metrics.expiring).padStart(2, "0")} detail="Nos próximos 30 dias" icon={AlertTriangle} accent="amber" trend="down" />
        <StatCard label="Revogadas / expiradas" value={String(metrics.revoked).padStart(2, "0")} detail="Fora de circulação" icon={LockKeyhole} accent="red" />
      </section>

      <section className="insights-grid">
        <div className="panel system-panel">
          <div className="panel-heading"><div><div className="eyebrow">MONITORAMENTO</div><h2>Status do sistema</h2></div><span className={`live-indicator${apiOnline ? "" : " down"}`}><i /> {licenseListQuery.isPending ? "Verificando" : apiOnline ? "Operacional" : "Sem resposta do servidor"}</span></div>
          <div className="system-content">
            <div className="system-ring" style={ringStyle}><div><strong>{activeShare === null ? "—" : activeShare.toFixed(1)}</strong><span>%</span><small>licenças ativas</small></div></div>
            <div className="system-list">
              <div><span><Server size={15} /> API de licenças</span><strong className={apiOnline ? "good" : "bad"}>{apiOnline ? "Online" : "Offline"} <i /></strong></div>
              <div><span><DatabaseIcon /> Banco de dados</span><strong className={dbOnline ? "good" : "bad"}>{dbOnline ? "Online" : "Offline"} <i /></strong></div>
              <div><span><Activity size={15} /> Ativações hoje</span><strong>{activationDays.today}</strong></div>
            </div>
          </div>
          <div className="system-footer"><span>Última verificação</span><strong>agora mesmo <span className="pulse" /></strong></div>
        </div>

        <div className="panel activity-panel">
          <div className="panel-heading"><div><div className="eyebrow">ÚLTIMOS 7 DIAS</div><h2>Atividade de ativações</h2></div><button className="ghost-button">Esta semana <ChevronDown size={14} /></button></div>
          <div className="activity-total"><strong>{activationDays.total}</strong><span><ArrowUpRight size={13} /> ativações nos últimos 7 dias</span></div>
          <div className="bar-chart" aria-label="Gráfico de ativações nos últimos sete dias">{activationDays.days.map((day, index) => <span key={day.start} title={`${day.count} ativações`} className={index === activationDays.days.length - 1 ? "selected" : ""} style={{ height: `${Math.max(8, (day.count / activationDays.max) * 100)}%` }} />)}</div>
          <div className="chart-labels">{[0, 2, 4, 6].map((index) => <span key={index}>{new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(activationDays.days[index].start)).replace(".", "").toUpperCase()}</span>)}</div>
        </div>
      </section>

      <section className="panel licenses-panel">
        <div className="panel-heading table-heading"><div><div className="eyebrow">CONTROLE DE ACESSO</div><h2>Licenças recentes</h2><p>Gerencie as keys e os dispositivos vinculados.</p></div><button className="outline-button" onClick={() => goTo("licenses")}>Ver todas <ChevronRight size={15} /></button></div>
        <LicenseTable licenses={filteredLicenses.slice(0, 5)} onAction={(type, license) => setModal({ type, license } as ModalState)} onCopy={copyLicense} />
      </section>
    </>
  );

  const renderLicenses = () => (
    <section className="license-page">
      <div className="page-heading-row"><div><div className="eyebrow">ADMIN / LICENÇAS</div><h1>Licenças</h1><p>Visualize, ative e controle o acesso de cada cliente.</p></div><button className="primary-button" onClick={() => setModal({ type: "generate" })}><Plus size={17} /> Gerar nova key</button></div>
      <div className="license-toolbar"><div className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por key, cliente ou HWID..." /></div><div className="filter-box"><SlidersHorizontal size={15} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "Todos" | LicenseStatus)}><option>Todos</option><option>Ativa</option><option>Pendente</option><option>Revogada</option><option>Expirada</option></select></div><div className="result-count">{filteredLicenses.length} resultado{filteredLicenses.length === 1 ? "" : "s"}</div></div>
      <div className="panel licenses-panel full-table"><LicenseTable licenses={filteredLicenses} onAction={(type, license) => setModal({ type, license } as ModalState)} onCopy={copyLicense} /></div>
    </section>
  );

  const renderLogs = () => (
    <section className="license-page">
      <div className="page-heading-row"><div><div className="eyebrow">ADMIN / AUDITORIA</div><h1>Logs de atividade</h1><p>Quem gerou, resetou ou revogou keys e tentativas de login.</p></div></div>
      <div className="panel licenses-panel full-table">
        <div className="table-wrap">
          <table className="license-table">
            <thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Key</th><th>Detalhe</th><th>IP</th></tr></thead>
            <tbody>
              {(auditQuery.data ?? []).map((entry) => (
                <tr key={entry.id}><td>{formatDateTime(entry.createdAt)}</td><td>{entry.actor}</td><td>{entry.action}</td><td>{entry.licenseKey ?? "—"}</td><td>{entry.detail ?? "—"}</td><td>{entry.ip ?? "—"}</td></tr>
              ))}
              {auditQuery.data?.length === 0 && <tr><td colSpan={6}>Nenhum registro ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );

  const renderSettings = () => {
    const security = securityQuery.data;
    const minLength = security?.passwordMinLength ?? 12;
    const passwordHasLength = newPassword.length >= minLength;
    const passwordHasMix = /\p{L}/u.test(newPassword) && /\p{N}/u.test(newPassword);
    const passwordMatches = newPassword.length > 0 && newPassword === confirmPassword;
    const passwordSourceLabel = security?.passwordSource === "db" ? "Alterada pelo painel" : "Definida no servidor";
    return (
      <section className="license-page admin-settings-page">
        <div className="page-heading-row"><div><div className="eyebrow">ADMIN / SEGURANÇA</div><h1>Configurações</h1><p>Proteja o acesso ao painel e altere a senha de entrada.</p></div></div>
        <div className="admin-settings-grid">
          <div className="panel admin-settings-card">
            <div className="panel-heading"><div><div className="eyebrow">ACESSO ATUAL</div><h2>Proteção da conta</h2></div><span className="admin-security-badge"><ShieldCheck size={14} /> Sessão protegida</span></div>
            <div className="admin-security-list">
              <div><span><UserRound size={15} /> Usuário</span><strong>{username}</strong></div>
              <div><span><KeyRound size={15} /> Senha</span><strong>{securityQuery.isPending ? "Verificando..." : passwordSourceLabel}</strong></div>
              <div><span><RotateCcw size={15} /> Última troca de senha</span><strong>{security?.passwordUpdatedAt ? formatDateTime(security.passwordUpdatedAt) : "Ainda não alterada no painel"}</strong></div>
              <div><span><LockKeyhole size={15} /> Sessão atual expira</span><strong>{security?.sessionExpiresAt ? formatDateTime(security.sessionExpiresAt) : `Em ${security?.sessionHours ?? 12} horas`}</strong></div>
            </div>
            <div className="admin-security-note"><AlertTriangle size={15} /><span>Ao trocar a senha, todos os outros navegadores conectados são desconectados na hora. Este navegador continua conectado.</span></div>
            <div className="admin-security-actions">
              <button className="outline-button" onClick={revokeOtherSessions} disabled={revokeSessionsMutation.isPending}><LogOut size={15} /> {revokeSessionsMutation.isPending ? "Encerrando..." : "Encerrar outras sessões"}</button>
            </div>
          </div>

          <div className="panel admin-settings-card">
            <div className="panel-heading"><div><div className="eyebrow">ALTERAR SENHA</div><h2>Nova senha de acesso</h2><p>Mínimo de {minLength} caracteres, com letras e números.</p></div></div>
            <form className="admin-password-form" onSubmit={changePassword} autoComplete="off">
              <label>Senha atual
                <div className="admin-password-field"><LockKeyhole size={15} /><input type={showPasswords ? "text" : "password"} autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Digite a senha que você usa hoje" maxLength={security?.passwordMaxLength ?? 256} required /></div>
              </label>
              <label>Nova senha
                <div className="admin-password-field"><KeyRound size={15} /><input type={showPasswords ? "text" : "password"} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder={`Mínimo de ${minLength} caracteres`} minLength={minLength} maxLength={security?.passwordMaxLength ?? 256} required /></div>
              </label>
              <label>Confirmar nova senha
                <div className="admin-password-field"><Check size={15} /><input type={showPasswords ? "text" : "password"} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Repita a nova senha" minLength={minLength} maxLength={security?.passwordMaxLength ?? 256} required /></div>
              </label>
              <button type="button" className="admin-show-password" onClick={() => setShowPasswords((value) => !value)}>{showPasswords ? <EyeOff size={14} /> : <Eye size={14} />} {showPasswords ? "Ocultar senhas" : "Mostrar senhas"}</button>
              <div className="admin-password-rules">
                <span className={passwordHasLength ? "ok" : ""}><Check size={13} /> {minLength} caracteres ou mais</span>
                <span className={passwordHasMix ? "ok" : ""}><Check size={13} /> Letras e números</span>
                <span className={passwordMatches ? "ok" : ""}><Check size={13} /> Senhas iguais</span>
              </div>
              <div className="modal-actions"><button className="primary-button" type="submit" disabled={changePasswordMutation.isPending || !currentPassword || !newPassword || !confirmPassword}>{changePasswordMutation.isPending ? "Salvando..." : "Alterar senha"} <ChevronRight size={15} /></button></div>
            </form>
          </div>

          <div className="panel admin-settings-card admin-settings-card-wide">
            <div className="panel-heading">
              <div><div className="eyebrow">VERIFICAÇÃO EM DUAS ETAPAS</div><h2>Proteção extra no login</h2><p>Além da senha, o painel pede um código de 6 dígitos gerado no celular.</p></div>
              <span className={`admin-security-badge${security?.twoFactorEnabled ? " is-on" : ""}`}><Smartphone size={14} /> {security?.twoFactorEnabled ? "Ativada" : "Desativada"}</span>
            </div>
            {recoveryCodes ? (
              <div className="admin-totp-recovery">
                <div className="admin-security-note"><AlertTriangle size={15} /><span><strong>Guarde estes códigos agora.</strong> Cada um entra no lugar do código do app se você perder o celular. Eles não serão mostrados de novo.</span></div>
                <div className="admin-recovery-grid">{recoveryCodes.map((recoveryCode) => <code key={recoveryCode}>{recoveryCode}</code>)}</div>
                <div className="admin-totp-actions">
                  <button className="outline-button" onClick={() => copyText(recoveryCodes.join("\n"), "Códigos copiados", "Cole e salve em um lugar seguro.")}><Copy size={15} /> Copiar códigos</button>
                  <button className="primary-button" onClick={() => setRecoveryCodes(null)}><Check size={15} /> Já salvei, fechar</button>
                </div>
              </div>
            ) : totpSetup ? (
              <div className="admin-totp-setup">
                <div className="admin-totp-steps">
                  <div><strong>1. Instale um app autenticador</strong><span>Google Authenticator, Microsoft Authenticator ou Authy no celular.</span></div>
                  <div><strong>2. Escaneie o QR Code</strong><span>No app, toque em “+” → “Ler QR Code” e aponte para o código ao lado. Se preferir, digite a chave manualmente.</span></div>
                  <div><strong>3. Digite o código gerado</strong><span>O app mostra um código novo de 6 dígitos a cada 30 segundos.</span></div>
                </div>
                <div className="admin-totp-scan">
                  <div className="admin-totp-qr" dangerouslySetInnerHTML={{ __html: totpSetup.qrSvg }} />
                  <div className="admin-totp-manual">
                    <span>Chave manual (se não conseguir escanear)</span>
                    <code>{totpSetup.secret.replace(/(.{4})/g, "$1 ").trim()}</code>
                    <button type="button" className="outline-button" onClick={() => copyText(totpSetup.secret, "Chave copiada", "Digite ou cole no app autenticador.")}><Copy size={14} /> Copiar chave</button>
                  </div>
                </div>
                <form className="admin-totp-confirm" onSubmit={confirmTwoFactor}>
                  <label>Código do app
                    <div className="admin-password-field"><ShieldCheck size={15} /><input inputMode="numeric" autoComplete="one-time-code" value={totpCode} onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" maxLength={6} required /></div>
                  </label>
                  <div className="admin-totp-actions">
                    <button type="button" className="ghost-button" onClick={() => { setTotpSetup(null); setTotpCode(""); }} disabled={confirmTwoFactorMutation.isPending}>Cancelar</button>
                    <button type="submit" className="primary-button" disabled={confirmTwoFactorMutation.isPending || totpCode.length !== 6}>{confirmTwoFactorMutation.isPending ? "Ativando..." : "Confirmar e ativar"} <ChevronRight size={15} /></button>
                  </div>
                </form>
              </div>
            ) : security?.twoFactorEnabled ? (
              <div className="admin-totp-enabled">
                <div className="admin-security-note"><ShieldCheck size={15} /><span><strong>Verificação em duas etapas ativada.</strong> No próximo login, depois da senha, será pedido o código do app. Códigos de recuperação restantes: <strong>{security.recoveryCodesRemaining}</strong>.</span></div>
                {showDisableTwoFactor ? (
                  <form className="admin-totp-confirm" onSubmit={disableTwoFactor}>
                    <label>Confirme sua senha atual para desativar
                      <div className="admin-password-field"><LockKeyhole size={15} /><input type={showPasswords ? "text" : "password"} autoComplete="current-password" value={disablePassword} onChange={(event) => setDisablePassword(event.target.value)} placeholder="Senha atual" maxLength={security.passwordMaxLength} required /></div>
                    </label>
                    <div className="admin-totp-actions">
                      <button type="button" className="ghost-button" onClick={() => { setShowDisableTwoFactor(false); setDisablePassword(""); }} disabled={disableTwoFactorMutation.isPending}>Cancelar</button>
                      <button type="submit" className="danger-button" disabled={disableTwoFactorMutation.isPending || !disablePassword}>{disableTwoFactorMutation.isPending ? "Desativando..." : "Desativar verificação"}</button>
                    </div>
                  </form>
                ) : (
                  <div className="admin-totp-actions">
                    <button className="outline-button" onClick={() => setShowDisableTwoFactor(true)}><Smartphone size={15} /> Desativar verificação em duas etapas</button>
                  </div>
                )}
              </div>
            ) : (
              <div className="admin-totp-disabled">
                <div className="admin-security-note"><AlertTriangle size={15} /><span>Sem a verificação em duas etapas, quem descobrir sua senha consegue entrar. Com ela ativada, também será exigido um código que só aparece no seu celular.</span></div>
                <div className="admin-totp-actions">
                  <button className="primary-button" onClick={startTwoFactorSetup} disabled={beginTwoFactorMutation.isPending}><ShieldCheck size={15} /> {beginTwoFactorMutation.isPending ? "Gerando QR Code..." : "Ativar verificação em duas etapas"}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  };

  const renderPlaceholder = () => (
    <section className="placeholder-page"><div className="placeholder-orb"><Sparkles size={25} /></div><div className="eyebrow">MÓDULO EM PREPARAÇÃO</div><h1>{pageTitle}</h1><p>Este espaço está reservado para o fluxo de {pageTitle.toLowerCase()}. A gestão de licenças já está operacional no menu <button onClick={() => goTo("licenses")}>Licença</button>.</p><button className="outline-button" onClick={() => goTo("dashboard")}>Voltar para início <ChevronRight size={15} /></button></section>
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand"><img className="brand-logo-image" src={`${import.meta.env.BASE_URL}logo-square.png`} alt="Logo NXFPS" /></div>
        <div className="workspace-chip"><span className="workspace-dot" /><span><small>WORKSPACE</small><strong>NXFPS / PROD</strong></span><ChevronDown size={14} /></div>
        <div className="nav-label">GERENCIAMENTO</div>
        <nav>{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${activePage === id ? "active" : ""}`} onClick={() => goTo(id)}><Icon size={17} strokeWidth={activePage === id ? 2.2 : 1.8} /><span>{label}</span>{id === "licenses" && <span className="nav-count">{metrics.active + metrics.pending}</span>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="connection"><span className={`connection-dot${apiOnline ? "" : " error"}`} /><span><strong>{apiOnline ? "Conectado" : "Desconectado"}</strong><small>{licenseListQuery.isPending ? "Consultando o servidor" : apiOnline ? "API normal" : "Servidor indisponível"}</small></span></div><div className="sidebar-user"><span className="avatar-dot large">{username.slice(0, 2).toUpperCase()}</span><span><strong>{username}</strong><small>Conta principal</small></span><MoreHorizontal size={16} /></div><div className="version">NXFPS PANEL <span>v{import.meta.env.VITE_PANEL_VERSION ?? "dev"}</span></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><button className="mobile-menu" onClick={() => setSidebarOpen((current) => !current)} aria-label="Abrir menu"><Menu size={20} /></button><div className="breadcrumbs"><span>Painel</span><ChevronRight size={13} /><strong>{pageTitle}</strong></div><div className="top-actions"><span className="top-date">{todayLabel()} <i /></span><button className="icon-button notification-button"><Bell size={18} /><span /></button><div className="top-avatar" title={username}>{username.slice(0, 2).toUpperCase()}</div><button className="icon-button" onClick={onLogout} aria-label="Sair"><LogOut size={18} /></button></div></header>
        <div className="content-area">{activePage === "dashboard" ? renderOverview() : activePage === "licenses" ? renderLicenses() : activePage === "logs" ? renderLogs() : activePage === "settings" ? renderSettings() : renderPlaceholder()}</div>
        <footer className="main-footer"><span><span className={`connection-dot${apiOnline ? "" : " error"}`} /> {apiOnline ? "Todos os sistemas operacionais" : "Falha de comunicação com o servidor"}</span><span>NXFPS License Panel · {licenses.length} licens{(licenses.length === 1 ? "ão" : "ões")} no banco</span></footer>
      </main>

      {modal?.type === "generate" && <ModalShell eyebrow="NOVA LICENÇA" title="Gerar nova key" onClose={() => setModal(null)}><div className="form-stack"><label>Plano de licença<select value={newPlan} onChange={(event) => setNewPlan(event.target.value as Plan)}><option>Essencial</option><option>Pro</option><option>Ultimate</option></select></label><label>Duração<select value={newDuration} onChange={(event) => setNewDuration(event.target.value)}><option>7 dias</option><option>30 dias</option><option>90 dias</option><option>Lifetime</option></select></label><div className="modal-note"><Sparkles size={16} /><span>A key será criada no banco como <strong>Pendente</strong> e ficará pronta para ser enviada ao cliente.</span></div><div className="modal-actions"><button className="ghost-button" onClick={() => setModal(null)}>Cancelar</button><button className="primary-button" onClick={generateLicense} disabled={createLicenseMutation.isPending}><KeyRound size={16} /> {createLicenseMutation.isPending ? "Gerando..." : "Gerar key"}</button></div></div></ModalShell>}
      {modal?.type === "reset" && <ModalShell eyebrow="AÇÃO DE SEGURANÇA" title="Resetar HWID?" onClose={() => setModal(null)}><div className="confirm-content"><div className="confirm-icon amber"><RotateCcw size={21} /></div><p>O dispositivo vinculado à key <strong>{modal.license.key}</strong> será removido. O cliente poderá ativar a licença de novo neste ou em outro computador — inclusive se a key estava aguardando reset porque o cliente saiu dela.</p><div className="current-hwid"><span>HWID atual</span><strong>{modal.license.hwid}</strong></div><div className="modal-actions"><button className="ghost-button" onClick={() => setModal(null)}>Voltar</button><button className="primary-button amber-button" onClick={resetHwid}>Confirmar reset</button></div></div></ModalShell>}
      {modal?.type === "revoke" && <ModalShell eyebrow="AÇÃO IRREVERSÍVEL" title="Revogar licença?" onClose={() => setModal(null)}><div className="confirm-content"><div className="confirm-icon red"><Trash2 size={21} /></div><p>A key <strong>{modal.license.key}</strong> será cancelada imediatamente e não poderá mais ser utilizada pelo cliente.</p><div className="modal-warning"><AlertTriangle size={16} /><span>Esta ação não pode ser desfeita pela interface.</span></div><div className="modal-actions"><button className="ghost-button" onClick={() => setModal(null)}>Manter licença</button><button className="danger-button" onClick={revokeLicense}>Revogar licença</button></div></div></ModalShell>}
      {modal?.type === "details" && <ModalShell eyebrow="DETALHES DA LICENÇA" title={modal.license.key} onClose={() => setModal(null)}><div className="detail-grid"><div><span>Cliente</span><strong>{modal.license.customer}</strong><small>{modal.license.email}</small></div><div><span>Plano</span><strong>{modal.license.plan}</strong><small>Expira em {modal.license.expiresAt}</small></div><div><span>HWID vinculado</span><strong>{modal.license.hwid}</strong><small>{modal.license.device}</small></div><div><span>Status atual</span><StatusBadge status={modal.license.status} /></div></div><div className="modal-actions"><button className="ghost-button" onClick={() => copyLicense(modal.license)}><Copy size={15} /> Copiar key</button><button className="primary-button" onClick={() => setModal({ type: "reset", license: modal.license })}><RotateCcw size={15} /> Resetar HWID</button></div></ModalShell>}

      {copiedKey && <div className="copied-toast"><Check size={15} /> Key copiada</div>}
    </div>
  );
}

function DatabaseIcon() {
  return <HardDrive size={15} />;
}
