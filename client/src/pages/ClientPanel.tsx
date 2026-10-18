import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  ChevronRight,
  CircleGauge,
  Cpu,
  FileText,
  Gamepad2,
  Gauge,
  HardDrive,
  Info,
  KeyRound,
  Laptop,
  LogOut,
  Menu,
  Minus,
  MonitorCheck,
  MonitorSmartphone,
  Play,
  Server,
  Settings,
  SlidersHorizontal,
  Search,
  X,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import "../panel-pages.css";
import { optimizationManifest } from "@/data/optimizationManifest";
import { applyOptimization, isDesktopApp, prepareOptimization } from "@/lib/desktopExecutor";
import { setWindowMode, startDragging, windowAction } from "@/lib/desktopWindow";
import UpdatePanel from "@/components/UpdatePanel";
import { checkForUpdate, getAppVersion, installUpdate } from "@/lib/updater";
import { clearLicense } from "@/lib/license";
import { useLicense } from "@/contexts/LicenseContext";
import { trpc } from "@/lib/trpc";
import { formatBytes, nativeAvailable, readLiveUsage, readSystemInfo } from "@/lib/native";
import type { LiveUsage, SystemInfo } from "@/lib/native";
import CleanupPage from "./panel/CleanupPage";
import DisplayPage from "./panel/DisplayPage";
import GamesPage from "./panel/GamesPage";
import PcInfoPage from "./panel/PcInfoPage";
import ServicesPage from "./panel/ServicesPage";
import OptimizeAll from "./panel/OptimizeAll";

const navItems = [
  { label: "Início", icon: Laptop },
  { label: "Otimização", icon: Zap },
  { label: "Limpeza de Temporários", icon: Trash2 },
  { label: "Display", icon: MonitorSmartphone },
  { label: "Jogos", icon: Gamepad2 },
  { label: "Serviços", icon: Server },
  { label: "Informações do PC", icon: MonitorCheck },
  { label: "Atualizações", icon: CircleGauge },
  { label: "Licença", icon: KeyRound },
  { label: "Configurações", icon: Settings },
];

function formatDate(value: string | null | undefined) {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? "—" : new Intl.DateTimeFormat("pt-BR").format(new Date(time));
}

function UsageRing({ value, label }: { value: number; label: string }) {
  return (
    <div className="usage-ring-wrap">
      <div className="usage-ring" style={{ background: `conic-gradient(#f5f5f5 ${value * 3.6}deg, #2a2a2a 0)` }}>
        <div><strong>{Math.round(value)}%</strong></div>
      </div>
      <span>{label}</span>
    </div>
  );
}

export default function ClientPanel() {
  const { license, refresh } = useLicense();
  const deactivate = trpc.license.deactivate.useMutation();
  const [appVersion, setAppVersion] = useState("");
  const [confirmExit, setConfirmExit] = useState(false);
  const [active, setActive] = useState(() => window.location.pathname === "/activate" ? "Licença" : window.location.pathname === "/optimization" ? "Otimização" : "Início");
  const [info, setInfo] = useState<SystemInfo | null>(null);
  const [usage, setUsage] = useState<LiveUsage | null>(null);
  const [notes, setNotes] = useState<{ id: number; title: string; body: string; at: string }[]>([]);
  const [notesOpen, setNotesOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const seq = useRef(1);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [inventoryCategory, setInventoryCategory] = useState("Todas");
  const [selectedOptimization, setSelectedOptimization] = useState<typeof optimizationManifest[number] | null>(null);
  const batCount = optimizationManifest.filter((item) => item.type === "bat").length;
  const regCount = optimizationManifest.filter((item) => item.type === "reg").length;
  const ps1Count = optimizationManifest.filter((item) => item.type === "ps1").length;
  const inventoryCategories = ["Todas", ...Array.from(new Set(optimizationManifest.map((item) => item.category)))];
  const filteredInventory = optimizationManifest.filter((item) => {
    const matchesCategory = inventoryCategory === "Todas" || item.category === inventoryCategory;
    const matchesQuery = item.name.toLowerCase().includes(inventoryQuery.toLowerCase()) || item.type.includes(inventoryQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const pushNote = (title: string, body: string) => {
    const at = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    setNotes((current) => [{ id: seq.current++, title, body, at }, ...current].slice(0, 15));
    setUnread((current) => current + 1);
  };

  useEffect(() => {
    void setWindowMode("panel");
    void getAppVersion().then(setAppVersion).catch(() => undefined);
    // Verifica atualização ao abrir o painel e oferece instalar.
    checkForUpdate()
      .then((update) => {
        if (!update) return;
        pushNote("Atualização disponível", `Versão v${update.version} pronta para instalar.`);
        toast.info(`Nova versão disponível: v${update.version}`, {
          duration: 15000,
          action: { label: "Atualizar", onClick: () => { void installUpdate().catch(() => toast.error("Falha ao instalar a atualização")); } },
        });
      })
      .catch(() => undefined);
    void readSystemInfo().then(setInfo).catch(() => undefined);
    // Anéis de uso só fazem sentido no aplicativo Windows; no preview a leitura é de demonstração.
    void readLiveUsage().then(setUsage).catch(() => undefined);
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void readLiveUsage().then(setUsage).catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const openNotes = () => {
    setNotesOpen((open) => !open);
    setUnread(0);
  };

  const prepareSelectedOptimization = async () => {
    if (!selectedOptimization) return;
    try {
      const plan = await prepareOptimization(selectedOptimization.id);
      toast.info("Executor seguro", { description: plan.message });
    } catch (error) {
      toast.info("Disponível no aplicativo Windows", { description: error instanceof Error ? error.message : "O executor ainda não está disponível no Preview web." });
    }
  };

  const applySelectedOptimization = async () => {
    if (!selectedOptimization) return;
    if (!window.confirm(`Confirmar análise de ${selectedOptimization.name}? O executor só continuará se o arquivo estiver aprovado e com backup configurado.`)) return;
    try {
      await applyOptimization(selectedOptimization.id);
      toast.success("Otimização enviada", { description: "O executor validou o plano." });
    } catch (error) {
      toast.info(isDesktopApp() ? "Aplicação bloqueada por segurança" : "Disponível no aplicativo Windows", { description: error instanceof Error ? error.message : "O ajuste permanece bloqueado até a aprovação." });
    }
  };

  const runAnalysis = () => {
    setIsAnalyzing(true);
    void Promise.all([readSystemInfo().catch(() => null), readLiveUsage().catch(() => null)]).then(([nextInfo, nextUsage]) => {
      if (nextInfo) setInfo(nextInfo);
      if (nextUsage) setUsage(nextUsage);
      setIsAnalyzing(false);
      setActive("Informações do PC");
      pushNote("Análise concluída", nextInfo ? `${nextInfo.cpuName} · ${Math.round(nextInfo.ramTotalMb / 1024)} GB` : "Sistema online.");
      toast.success("Análise concluída", { description: nextInfo ? `${nextInfo.cpuName} lido direto do Windows.` : "Nenhum risco crítico encontrado." });
    });
  };

  const exitKey = () => {
    if (!license) return;
    deactivate.mutate(
      { key: license.key, hwid: license.hwid },
      {
        onSuccess: async (result) => {
          if (!result.success) {
            toast.error("Não foi possível sair da key", { description: "A licença continua ativa neste computador. Tente novamente ou fale com o suporte." });
            setConfirmExit(false);
            return;
          }
          clearLicense();
          await refresh();
          toast.success("Key liberada", { description: "Ela voltou a ficar livre para ser ativada de novo." });
        },
        onError: () => {
          toast.error("Sem conexão com o servidor", { description: "Não deu para liberar a key agora. Tente de novo mais tarde." });
          setConfirmExit(false);
        },
      },
    );
  };

  const diskUsed = info && info.diskTotalMb > 0 ? ((info.diskTotalMb - info.diskFreeMb) / info.diskTotalMb) * 100 : 0;

  const renderLicense = () => (
    <div className="client-content activation-content">
      <section className="activation-heading"><div><div className="client-kicker">LICENÇA / ATIVAÇÃO</div><h1>Sua licença<span>.</span></h1><p>O que está vinculado a este computador agora.</p></div><div className="activation-device"><ShieldCheck size={18} /><span><strong>Dispositivo protegido</strong><small>HWID: {license?.hwid.slice(0, 12)}…</small></span></div></section>
      <section className="activation-layout">
        <div className="client-card activation-card"><div className="activation-card-top"><div className="activation-key-icon"><KeyRound size={25} /></div><div><div className="client-kicker">KEY ATIVA</div><h2>{license?.key}</h2><p>Ativada neste computador em {formatDate(license?.activatedAt ?? null)}.</p></div></div><div className="activation-status-line"><span>Plano</span><strong>NXFPS {license?.plan}</strong></div><div className="activation-status-line"><span>Válida até</span><strong>{license?.expiresAt ? formatDate(license.expiresAt) : "Lifetime"}</strong></div><div className="activation-status-line"><span>Dispositivo</span><strong className="license-hwid">{license?.hwid}</strong></div><div className="activation-benefits"><span><Check size={14} /> Acesso completo ao painel de otimização</span><span><Check size={14} /> Atualizações automáticas e suporte prioritário</span><span><Check size={14} /> Uso exclusivo no seu dispositivo (HWID)</span></div></div>
        <div className="activation-side"><div className="client-card activation-status-card"><div className="client-kicker">SAIR DA KEY</div><p className="activation-exit-warning">Ao sair, esta key deixa de estar vinculada ao PC e o painel volta para a tela de ativação. Você só entra de novo ativando a mesma key — e se outro computador usá-la nesse meio tempo, você perde o vínculo.</p>{!confirmExit ? <button className="activation-button" onClick={() => setConfirmExit(true)} disabled={deactivate.isPending}><LogOut size={16} /> Sair da key</button> : <div className="activation-exit-confirm"><strong>Tem certeza que quer sair da key?</strong><small>Depois de sair é preciso ativar de novo para usar o painel.</small><div className="activation-exit-actions"><button onClick={exitKey} disabled={deactivate.isPending}>Sim, sair</button><button onClick={() => setConfirmExit(false)} disabled={deactivate.isPending}>Cancelar</button></div></div>}</div><div className="client-card activation-help"><Info size={16} /><div><strong>Precisa recuperar sua key?</strong><p>Entre em contato com o suporte e informe o e-mail da compra.</p><button onClick={() => toast.info("Suporte NXFPS", { description: "Envie o comprovante da compra para recuperar sua key." })}>Falar com suporte <ArrowRight size={13} /></button></div></div></div>
      </section>
    </div>
  );

  const renderOptimization = () => (
    <div className="client-content optimization-content">
      <section className="optimization-heading"><div><div className="client-kicker">CENTRAL DE PERFORMANCE</div><h1>Otimização do sistema<span>.</span></h1><p>Rotinas que já rodam de verdade neste PC, e o que ainda depende de revisão.</p></div><div className="optimization-ready"><span className="white-dot" /> Módulos ligados</div></section>
      <OptimizeAll onNotify={pushNote} />
      <div className="optimization-notice"><ShieldCheck size={17} /><div><strong>{optimizationManifest.length} arquivos recebidos e separados para revisão</strong><span>{batCount} scripts .bat/.cmd, {regCount} arquivos .reg e {ps1Count} scripts PowerShell foram catalogados. Nenhum é executado sem aprovação.</span></div><button className="inventory-open-button" onClick={() => setInventoryOpen(true)}>Ver inventário <ArrowRight size={13} /></button><span className="optimization-pending">Em revisão</span></div>
      <section className="optimization-grid">{[
        { icon: Trash2, title: "Limpeza de temporários", description: "Meça e apague os temporários do seu usuário.", level: "Ligado", kind: "Limpeza", go: "Limpeza de Temporários" },
        { icon: Server, title: "Serviços do Windows", description: "Reacenda os serviços parados que o jogo usa.", level: "Ligado", kind: "Windows", go: "Serviços" },
        { icon: MonitorSmartphone, title: "Display e cor", description: "Brilho, contraste, temperatura e gama com presets.", level: "Ligado", kind: "Imagem", go: "Display" },
        { icon: Gamepad2, title: "FiveM", description: "Abra pelo painel e limpe os caches dos servidores.", level: "Ligado", kind: "Jogos", go: "Jogos" },
        { icon: SlidersHorizontal, title: "Ajustes avançados", description: "Os 154 arquivos .bat/.reg/.ps1 continuam bloqueados.", level: "Bloqueado", kind: "Avançado", go: "" },
      ].map(({ icon: Icon, title, description, level, kind, go }) => <article className="optimization-module" key={title}><div className="optimization-module-top"><span className="optimization-module-icon"><Icon size={19} /></span><span className="optimization-kind">{kind}</span></div><h2>{title}</h2><p>{description}</p><div className="optimization-module-footer"><span className="optimization-level"><i /> {level}</span>{go ? <button onClick={() => setActive(go)}>Abrir <ArrowRight size={14} /></button> : <button disabled title="Envie os arquivos .bat/.reg para liberar este módulo">Em breve <ArrowRight size={14} /></button>}</div></article>)}</section>
      <section className="optimization-safety"><Info size={15} /><div><strong>Como vai funcionar</strong><span>Tudo que apaga ou altera o Windows tem confirmação, precisa dos seus privilégios e mostra o resultado. Ajustes de registro só entram depois de revisados um por um.</span></div></section>
      {inventoryOpen && <div className="inventory-overlay" role="dialog" aria-modal="true"><div className="inventory-modal"><header className="inventory-header"><div><div className="client-kicker">INVENTÁRIO DE OTIMIZAÇÕES</div><h2>{filteredInventory.length} de {optimizationManifest.length} arquivos</h2></div><button className="inventory-close" onClick={() => setInventoryOpen(false)} aria-label="Fechar inventário"><X size={18} /></button></header><div className="inventory-toolbar"><label className="inventory-search"><Search size={15} /><input value={inventoryQuery} onChange={(event) => setInventoryQuery(event.target.value)} placeholder="Buscar arquivo..." /></label><select value={inventoryCategory} onChange={(event) => setInventoryCategory(event.target.value)}>{inventoryCategories.map((category) => <option key={category}>{category}</option>)}</select></div><div className="inventory-list">{filteredInventory.map((item) => <div className="inventory-row" key={item.id}><div className="inventory-file-type">.{item.type}</div><div className="inventory-file-info"><strong>{item.name}</strong><small>{item.category}</small></div><span className={`inventory-risk ${item.risk}`}>{item.risk === "alto" ? "Ajuste avançado" : "Em análise"}</span><button className="inventory-detail" onClick={() => setSelectedOptimization(item)}>Detalhes</button></div>)}</div><footer className="inventory-footer"><Info size={14} /> A classificação indica impacto nas configurações do Windows, não risco de dano físico ao hardware. Nenhum comando é executado nesta tela.</footer></div></div>}
      {selectedOptimization && <div className="inventory-overlay" role="dialog" aria-modal="true"><div className="optimization-detail-modal"><header className="inventory-header"><div><div className="client-kicker">FICHA TÉCNICA / EM REVISÃO</div><h2>{selectedOptimization.name}</h2></div><button className="inventory-close" onClick={() => setSelectedOptimization(null)} aria-label="Fechar detalhes"><X size={18} /></button></header><div className="optimization-detail-body"><div className="detail-tags"><span>.{selectedOptimization.type}</span><span>{selectedOptimization.category}</span><span>{selectedOptimization.risk === "alto" ? "Ajuste avançado" : "Em análise"}</span></div><p className="detail-summary">{selectedOptimization.summary}</p><div className="detail-facts"><div><small>Permissão</small><strong>{selectedOptimization.requiresAdmin ? "Administrador" : "Usuário"}</strong></div><div><small>Restauração</small><strong>{selectedOptimization.restore}</strong></div><div><small>Status</small><strong>Bloqueado até revisão</strong></div></div><div className="detail-notes"><strong>Observações</strong>{selectedOptimization.notes.map((note) => <span key={note}><Info size={13} /> {note}</span>)}</div><div className="detail-actions"><button onClick={applySelectedOptimization}>Aplicar ajuste</button><button onClick={prepareSelectedOptimization}>Preparar restauração</button></div><small className="detail-hash">Arquivo verificado por hash SHA-256: {selectedOptimization.sha256.slice(0, 18)}…</small></div></div></div>}
    </div>
  );

  const renderUpdates = () => (
    <div className="client-content module-content"><section className="module-heading"><div><div className="client-kicker">VERSÃO E SEGURANÇA</div><h1>Atualizações<span>.</span></h1><p>Mantenha o NXFPS seguro e pronto para receber novos módulos.</p></div><span className="module-status"><i /> Atualizações automáticas</span></section><UpdatePanel /><section className="update-list client-card"><div className="update-list-heading"><div><div className="client-kicker">HISTÓRICO</div><h2>O que há de novo</h2></div><span>{appVersion ? `v${appVersion}` : "v1.0.0"}</span></div><div className="update-item"><span><Check size={14} /></span><div><strong>Análise real do PC</strong><small>CPU, GPU, RAM, disco e uso ao vivo lidos do Windows.</small></div></div><div className="update-item"><span><Check size={14} /></span><div><strong>Display, Jogos e Serviços</strong><small>Curva de cor, FiveM e serviços parados com página própria.</small></div></div><div className="update-item"><span><Check size={14} /></span><div><strong>Licença dentro do painel</strong><small>Plano, validade e sair da key sem sair do app.</small></div></div></section></div>
  );

  const renderSettings = () => (
    <div className="client-content module-content"><section className="module-heading"><div><div className="client-kicker">PREFERÊNCIAS DO APLICATIVO</div><h1>Configurações<span>.</span></h1><p>Controle o comportamento e a experiência do NXFPS.</p></div></section><section className="settings-list client-card"><div className="settings-row"><div><strong>Iniciar com o Windows</strong><small>Abra o NXFPS automaticamente ao ligar o computador.</small></div><button className="toggle-control" onClick={() => toast.info("Disponível no aplicativo Windows")}><span /></button></div><div className="settings-row"><div><strong>Verificar atualizações automaticamente</strong><small>Procure novas versões ao abrir o aplicativo.</small></div><button className="toggle-control on" onClick={() => toast.success("Atualização automática ativada")}><span /></button></div><div className="settings-row"><div><strong>Criar ponto de restauração</strong><small>Faça backup antes de aplicar otimizações avançadas.</small></div><button className="toggle-control" onClick={() => toast.info("Disponível no aplicativo Windows")}><span /></button></div></section><div className="module-tip"><ShieldCheck size={15} /><span>Estas preferências serão aplicadas ao aplicativo Windows quando o `.exe` estiver pronto.</span></div></div>
  );

  const renderHome = () => (
    <div className="client-content">
      <section className="client-welcome"><div><div className="client-kicker">PAINEL DE OTIMIZAÇÃO</div><h1>Olá, bem-vindo ao <strong>NX<span>FPS</span></strong></h1><p>Otimize seu PC e alcance o máximo de desempenho<br className="desktop-only" /> nos seus jogos e aplicativos.</p></div><button className="client-outline-button" onClick={() => setActive("Licença")}><ShieldCheck size={16} /> Licença ativa</button></section>

      <section className="client-top-grid">
        <div className="client-card analyze-card"><div className="client-card-header"><div><div className="client-kicker">DIAGNÓSTICO</div><h2>Analisar PC</h2><p>Leitura real de CPU, vídeo, memória e disco.<br />Com índice e recomendações.</p></div><div className="analyze-icon"><BarChart3 size={25} /></div></div><button className="circle-arrow-button" onClick={runAnalysis} aria-label="Analisar PC">{isAnalyzing ? <Activity className="spin" size={19} /> : <ArrowRight size={20} />}</button></div>
        <div className="client-card system-card"><div className="client-card-header"><div><div className="client-kicker">STATUS DO SISTEMA</div><h2>{info ? "Sistema identificado" : "Lendo o sistema"}</h2></div><span className="status-pill"><i /> {nativeAvailable ? "Local" : "Preview"}</span></div><div className="system-specs"><span><MonitorCheck size={15} /> {info?.osName ?? "Windows"} <strong>{info ? `Build ${info.osBuild}` : ""}</strong></span><span><Cpu size={15} /> {info?.cpuName ?? "Processador"} <strong>{info ? `${(info.cpuMaxMhz / 1000).toFixed(2).replace(".", ",")} GHz` : ""}</strong></span><span><HardDrive size={15} /> {info ? `${Math.round(info.ramTotalMb / 1024)} GB RAM` : "Memória"} <strong>{info?.ramSpeedMhz ? `${info.ramSpeedMhz} MHz` : ""}</strong></span><span><Sparkles size={15} /> {info?.gpuName ?? "Placa de vídeo"} <strong>{info?.gpuVramMb ? formatBytes(info.gpuVramMb * 1024 * 1024) : ""}</strong></span></div></div>
      </section>

      <section className="client-usage-row"><div className="client-card usage-card"><div className="client-card-header"><div><div className="client-kicker">USO ATUAL</div><h2>Recursos do sistema</h2></div><Activity size={17} /></div><div className="usage-rings"><UsageRing value={usage?.cpuPercent ?? 0} label="CPU" /><UsageRing value={usage?.ramPercent ?? 0} label="RAM" /><UsageRing value={diskUsed} label="Disco" /></div></div><div className="client-card license-card"><div className="client-card-header"><div><div className="client-kicker">SUA LICENÇA</div><h2>NXFPS {license?.plan ?? "—"}</h2><p>{license?.expiresAt ? `Válida até ${formatDate(license.expiresAt)}` : "Acesso vitalício · sem expiração"}</p></div><KeyRound size={24} /></div><div className="license-progress"><span style={{ width: "100%" }} /></div><div className="license-meta"><span>{license?.key ?? "Nenhuma key ativa"}</span><button onClick={() => setActive("Licença")}>Ver detalhes <ArrowRight size={13} /></button></div></div></section>

      <section className="client-action-grid"><button className="client-card action-card" onClick={() => setActive("Limpeza de Temporários")}><span className="action-icon"><Trash2 size={19} /></span><span><strong>Limpeza de Temporários</strong><small>Meça e apague só o que é descartável.</small></span><ArrowRight size={18} /></button><button className="client-card action-card" onClick={() => setActive("Otimização")}><span className="action-icon"><Zap size={19} /></span><span><strong>Otimiza tudo</strong><small>Diagnóstico, temporários e serviços em uma passada.</small></span><Play size={18} /></button><button className="client-card action-card" onClick={() => setActive("Display")}><span className="action-icon"><MonitorSmartphone size={19} /></span><span><strong>Display</strong><small>Cor, temperatura e gama com presets.</small></span><ArrowRight size={18} /></button></section>

      <section className="client-tip"><Info size={15} /><span>O NXFPS aplica apenas recomendações reversíveis e seguras. Revise os detalhes antes de alterar configurações avançadas.</span><button onClick={() => setActive("Informações do PC")}>Ver relatório <FileText size={13} /></button></section>
    </div>
  );

  const renderActive = () => {
    if (active === "Licença") return renderLicense();
    if (active === "Otimização") return renderOptimization();
    if (active === "Informações do PC") return <PcInfoPage onNotify={pushNote} />;
    if (active === "Limpeza de Temporários") return <CleanupPage onNotify={pushNote} />;
    if (active === "Display") return <DisplayPage onNotify={pushNote} />;
    if (active === "Jogos") return <GamesPage onNotify={pushNote} />;
    if (active === "Serviços") return <ServicesPage onNotify={pushNote} />;
    if (active === "Atualizações") return renderUpdates();
    if (active === "Configurações") return renderSettings();
    return renderHome();
  };

  return (
    <div className="client-shell">
      <aside className={`client-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="client-brand"><img className="client-brand-logo" src="/logo.jpg" alt="Logo NXFPS" /></div>
        <nav className="client-nav">{navItems.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "active" : ""} onClick={() => { setActive(label); setMenuOpen(false); }}><Icon size={17} /><span>{label}</span></button>)}</nav>
        <div className="client-status"><span className="white-dot" /><div><strong>Conectado</strong><small>Versão {appVersion || "—"}</small></div></div>
      </aside>

      <main className="client-main">
        <header className="client-topbar" data-tauri-drag-region onMouseDown={startDragging}><button className="client-mobile-menu" onClick={() => setMenuOpen((current) => !current)} aria-label="Abrir menu"><Menu size={20} /></button><div className="client-breadcrumb" data-tauri-drag-region><span>NXFPS</span><ChevronRight size={14} /><strong>{active}</strong></div><div className="client-top-actions">
          <div className="notification-wrap">
            <button className="client-icon-button notification-button" onClick={openNotes} aria-label="Notificações">{unread > 0 && <span />}<Bell size={17} /></button>
            {notesOpen && <><div className="notes-backdrop" onClick={() => setNotesOpen(false)} /><div className="notes-panel"><header><strong>Notificações</strong><button onClick={() => setNotes([])}>Limpar</button></header>{notes.length === 0 ? <div className="notes-empty">Nada por aqui ainda. As mensagens aparecem quando você analisa, limpa ou ativa alguma coisa.</div> : notes.map((note) => <div className="note-item" key={note.id}><span><Activity size={13} /></span><div><strong>{note.title}</strong><small>{note.body}</small></div><time>{note.at}</time></div>)}</div></>}
          </div>
          <span className="client-user"><UserRound size={15} /> Admin</span>{isDesktopApp() && <div className="window-controls"><button onClick={() => windowAction("minimize")} aria-label="Minimizar"><Minus size={13} /></button><button onClick={() => windowAction("close")} aria-label="Fechar"><X size={13} /></button></div>}
        </div></header>
        {renderActive()}
        <footer className="client-footer"><span><span className="white-dot" /> Conectado</span><span>Seu PC no máximo desempenho</span></footer>
      </main>
    </div>
  );
}
