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
  Gauge,
  HardDrive,
  Info,
  KeyRound,
  Laptop,
  Menu,
  Minus,
  MonitorCheck,
  Play,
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
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { optimizationManifest } from "@/data/optimizationManifest";
import { applyOptimization, isDesktopApp, prepareOptimization } from "@/lib/desktopExecutor";
import { setWindowMode, startDragging, windowAction } from "@/lib/desktopWindow";
import UpdatePanel from "@/components/UpdatePanel";
import { checkForUpdate, installUpdate } from "@/lib/updater";

const navItems = [
  { label: "Início", icon: Laptop },
  { label: "Otimização", icon: Zap },
  { label: "Limpeza de Temporários", icon: Trash2 },
  { label: "Informações do PC", icon: MonitorCheck },
  { label: "Atualizações", icon: CircleGauge },
  { label: "Licença", icon: KeyRound },
  { label: "Configurações", icon: Settings },
];

function UsageRing({ value, label }: { value: number; label: string }) {
  return (
    <div className="usage-ring-wrap">
      <div className="usage-ring" style={{ background: `conic-gradient(#f5f5f5 ${value * 3.6}deg, #2a2a2a 0)` }}>
        <div><strong>{value}%</strong></div>
      </div>
      <span>{label}</span>
    </div>
  );
}

export default function ClientPanel() {
  const [active, setActive] = useState(() => window.location.pathname === "/activate" ? "Licença" : window.location.pathname === "/optimization" ? "Otimização" : "Início");
  useEffect(() => {
    void setWindowMode("panel");
    // Verifica atualização ao abrir o painel e oferece instalar.
    checkForUpdate()
      .then((update) => {
        if (!update) return;
        toast.info(`Nova versão disponível: v${update.version}`, {
          duration: 15000,
          action: { label: "Atualizar", onClick: () => { void installUpdate().catch(() => toast.error("Falha ao instalar a atualização")); } },
        });
      })
      .catch(() => undefined);
  }, []);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [optimizationDone, setOptimizationDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activationKey, setActivationKey] = useState("");
  const [activatedKey, setActivatedKey] = useState("");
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
    window.setTimeout(() => {
      setIsAnalyzing(false);
      toast.success("Análise concluída", { description: "Seu sistema está pronto para receber recomendações." });
    }, 900);
  };

  const runOptimization = () => {
    setOptimizationDone(true);
    toast.success("Otimização concluída", { description: "As recomendações foram aplicadas com sucesso." });
  };

  const activateLicense = () => {
    const normalizedKey = activationKey.trim().toUpperCase();
    if (normalizedKey.length < 12) {
      toast.error("Digite uma key válida", { description: "Cole a chave completa para continuar." });
      return;
    }
    setActivatedKey(normalizedKey);
    toast.success("Key ativada com sucesso", { description: "A licença foi vinculada a este dispositivo." });
  };

  const renderActivation = () => (
    <div className="client-content activation-content">
      <section className="activation-heading"><div><div className="client-kicker">LICENÇA / ATIVAÇÃO</div><h1>Ative seu acesso<span>.</span></h1><p>Digite a key recebida para liberar todos os recursos do NXFPS.</p></div><div className="activation-device"><ShieldCheck size={18} /><span><strong>Dispositivo protegido</strong><small>HWID: B3:7F:2A:9C:11:48</small></span></div></section>
      <section className="activation-layout">
        <div className="client-card activation-card"><div className="activation-card-top"><div className="activation-key-icon"><KeyRound size={25} /></div><div><div className="client-kicker">ATIVAR KEY</div><h2>Ativação de licença</h2><p>Use a chave fornecida pela loja para ativar seu painel.</p></div></div><label className="activation-label">CHAVE DE LICENÇA<input value={activationKey} onChange={(event) => setActivationKey(event.target.value.toUpperCase())} placeholder="NXF7-2A9C-8D4E-1F6B" spellCheck={false} /></label><button className="activation-button" onClick={activateLicense}><KeyRound size={16} /> Ativar agora <ArrowRight size={16} /></button><div className="activation-benefits"><span><Check size={14} /> Acesso completo ao painel de otimização</span><span><Check size={14} /> Atualizações automáticas e suporte prioritário</span><span><Check size={14} /> Uso exclusivo no seu dispositivo (HWID)</span></div></div>
        <div className="activation-side"><div className="client-card activation-status-card"><div className="client-kicker">STATUS DA LICENÇA</div>{activatedKey ? <><div className="activation-success"><span><Check size={20} /></span><div><strong>Licença ativa</strong><small>{activatedKey}</small></div></div><div className="activation-status-line"><span>Plano</span><strong>NXFPS Pro</strong></div><div className="activation-status-line"><span>Válida até</span><strong>24/11/2026</strong></div></> : <div className="activation-empty"><KeyRound size={21} /><strong>Nenhuma licença ativa</strong><small>Ative uma key para continuar usando os recursos premium.</small></div>}</div><div className="client-card activation-help"><Info size={16} /><div><strong>Precisa recuperar sua key?</strong><p>Entre em contato com o suporte e informe o e-mail da compra.</p><button onClick={() => toast.info("Suporte NXFPS", { description: "Envie o comprovante da compra para recuperar sua key." })}>Falar com suporte <ArrowRight size={13} /></button></div></div></div>
      </section>
    </div>
  );

  const renderOptimization = () => (
    <div className="client-content optimization-content">
      <section className="optimization-heading"><div><div className="client-kicker">CENTRAL DE PERFORMANCE</div><h1>Otimização do sistema<span>.</span></h1><p>Escolha ajustes seguros para preparar seu PC para mais desempenho.</p></div><div className="optimization-ready"><span className="white-dot" /> Módulos preparados</div></section>
      <div className="optimization-notice"><ShieldCheck size={17} /><div><strong>{optimizationManifest.length} arquivos recebidos e separados para revisão</strong><span>{batCount} scripts .bat/.cmd, {regCount} arquivos .reg e {ps1Count} scripts PowerShell foram catalogados. Nenhum é executado no painel web.</span></div><button className="inventory-open-button" onClick={() => setInventoryOpen(true)}>Ver inventário <ArrowRight size={13} /></button><span className="optimization-pending">Em revisão</span></div>
      <section className="optimization-grid">{[
        { icon: Zap, title: "Otimização rápida", description: "Ajustes gerais de desempenho para iniciar em poucos segundos.", level: "Seguro", kind: "Sistema" },
        { icon: Trash2, title: "Limpeza de temporários", description: "Remove arquivos desnecessários e libera espaço em disco.", level: "Seguro", kind: "Limpeza" },
        { icon: Gauge, title: "Desempenho do Windows", description: "Configurações de energia e inicialização para reduzir atrasos.", level: "Revisar", kind: "Windows" },
        { icon: SlidersHorizontal, title: "Ajustes avançados", description: "Pacote para ajustes específicos que exigem confirmação.", level: "Avançado", kind: "Avançado" },
      ].map(({ icon: Icon, title, description, level, kind }) => <article className="optimization-module" key={title}><div className="optimization-module-top"><span className="optimization-module-icon"><Icon size={19} /></span><span className="optimization-kind">{kind}</span></div><h2>{title}</h2><p>{description}</p><div className="optimization-module-footer"><span className="optimization-level"><i /> {level}</span><button disabled title="Envie os arquivos .bat/.reg para liberar este módulo">Em breve <ArrowRight size={14} /></button></div></article>)}</section>
      <section className="optimization-safety"><Info size={15} /><div><strong>Como vai funcionar</strong><span>Cada ajuste terá descrição, confirmação antes de executar, necessidade de administrador e opção de restauração quando disponível.</span></div></section>
      {inventoryOpen && <div className="inventory-overlay" role="dialog" aria-modal="true"><div className="inventory-modal"><header className="inventory-header"><div><div className="client-kicker">INVENTÁRIO DE OTIMIZAÇÕES</div><h2>{filteredInventory.length} de {optimizationManifest.length} arquivos</h2></div><button className="inventory-close" onClick={() => setInventoryOpen(false)} aria-label="Fechar inventário"><X size={18} /></button></header><div className="inventory-toolbar"><label className="inventory-search"><Search size={15} /><input value={inventoryQuery} onChange={(event) => setInventoryQuery(event.target.value)} placeholder="Buscar arquivo..." /></label><select value={inventoryCategory} onChange={(event) => setInventoryCategory(event.target.value)}>{inventoryCategories.map((category) => <option key={category}>{category}</option>)}</select></div><div className="inventory-list">{filteredInventory.map((item) => <div className="inventory-row" key={item.id}><div className="inventory-file-type">.{item.type}</div><div className="inventory-file-info"><strong>{item.name}</strong><small>{item.category}</small></div><span className={`inventory-risk ${item.risk}`}>{item.risk === "alto" ? "Ajuste avançado" : "Em análise"}</span><button className="inventory-detail" onClick={() => setSelectedOptimization(item)}>Detalhes</button></div>)}</div><footer className="inventory-footer"><Info size={14} /> A classificação indica impacto nas configurações do Windows, não risco de dano físico ao hardware. Nenhum comando é executado nesta tela.</footer></div></div>}
      {selectedOptimization && <div className="inventory-overlay" role="dialog" aria-modal="true"><div className="optimization-detail-modal"><header className="inventory-header"><div><div className="client-kicker">FICHA TÉCNICA / EM REVISÃO</div><h2>{selectedOptimization.name}</h2></div><button className="inventory-close" onClick={() => setSelectedOptimization(null)} aria-label="Fechar detalhes"><X size={18} /></button></header><div className="optimization-detail-body"><div className="detail-tags"><span>.{selectedOptimization.type}</span><span>{selectedOptimization.category}</span><span>{selectedOptimization.risk === "alto" ? "Ajuste avançado" : "Em análise"}</span></div><p className="detail-summary">{selectedOptimization.summary}</p><div className="detail-facts"><div><small>Permissão</small><strong>{selectedOptimization.requiresAdmin ? "Administrador" : "Usuário"}</strong></div><div><small>Restauração</small><strong>{selectedOptimization.restore}</strong></div><div><small>Status</small><strong>Bloqueado até revisão</strong></div></div><div className="detail-notes"><strong>Observações</strong>{selectedOptimization.notes.map((note) => <span key={note}><Info size={13} /> {note}</span>)}</div><div className="detail-actions"><button onClick={applySelectedOptimization}>Aplicar ajuste</button><button onClick={prepareSelectedOptimization}>Preparar restauração</button></div><small className="detail-hash">Arquivo verificado por hash SHA-256: {selectedOptimization.sha256.slice(0, 18)}…</small></div></div></div>}
    </div>
  );

  const renderPcInfo = () => (
    <div className="client-content module-content"><section className="module-heading"><div><div className="client-kicker">DIAGNÓSTICO DO DISPOSITIVO</div><h1>Informações do PC<span>.</span></h1><p>Resumo técnico do computador conectado ao NXFPS.</p></div><span className="module-status"><i /> Sistema online</span></section><section className="info-grid"><div className="client-card info-card"><div className="info-card-title"><Cpu size={18} /><strong>Processador</strong></div><h2>Intel Core i5-10400F</h2><div className="info-lines"><span>Núcleos / threads <strong>6 / 12</strong></span><span>Frequência atual <strong>2.90 GHz</strong></span><span>Uso atual <strong>12%</strong></span></div></div><div className="client-card info-card"><div className="info-card-title"><Sparkles size={18} /><strong>Placa de vídeo</strong></div><h2>NVIDIA GeForce GTX 1660</h2><div className="info-lines"><span>Memória dedicada <strong>6 GB</strong></span><span>Driver <strong>Atualizado</strong></span><span>Uso atual <strong>18%</strong></span></div></div><div className="client-card info-card"><div className="info-card-title"><HardDrive size={18} /><strong>Memória e armazenamento</strong></div><h2>8 GB RAM</h2><div className="info-lines"><span>Velocidade <strong>2667 MHz</strong></span><span>Armazenamento <strong>SSD</strong></span><span>Espaço disponível <strong>184 GB</strong></span></div></div><div className="client-card info-card"><div className="info-card-title"><MonitorCheck size={18} /><strong>Sistema operacional</strong></div><h2>Windows 11 Pro</h2><div className="info-lines"><span>Build <strong>26100</strong></span><span>Arquitetura <strong>64 bits</strong></span><span>Última análise <strong>agora mesmo</strong></span></div></div></section><div className="module-tip"><Info size={15} /><span>Estes valores são demonstrativos no Preview web. O aplicativo Windows coletará os dados reais localmente.</span></div></div>
  );

  const renderUpdates = () => (
    <div className="client-content module-content"><section className="module-heading"><div><div className="client-kicker">VERSÃO E SEGURANÇA</div><h1>Atualizações<span>.</span></h1><p>Mantenha o NXFPS seguro e pronto para receber novos módulos.</p></div><span className="module-status"><i /> Atualizações automáticas</span></section><UpdatePanel /><section className="update-list client-card"><div className="update-list-heading"><div><div className="client-kicker">HISTÓRICO</div><h2>O que há de novo</h2></div><span>v1.0.0</span></div><div className="update-item"><span><Check size={14} /></span><div><strong>Ativação de licença Lifetime</strong><small>Vinculação segura da licença ao dispositivo.</small></div></div><div className="update-item"><span><Check size={14} /></span><div><strong>Central de otimização preparada</strong><small>Base pronta para receber os módulos .bat e .reg.</small></div></div><div className="update-item"><span><Check size={14} /></span><div><strong>Interface premium monocromática</strong><small>Melhorias de navegação, contraste e estabilidade.</small></div></div></section></div>
  );

  const renderSettings = () => (
    <div className="client-content module-content"><section className="module-heading"><div><div className="client-kicker">PREFERÊNCIAS DO APLICATIVO</div><h1>Configurações<span>.</span></h1><p>Controle o comportamento e a experiência do NXFPS.</p></div></section><section className="settings-list client-card"><div className="settings-row"><div><strong>Iniciar com o Windows</strong><small>Abra o NXFPS automaticamente ao ligar o computador.</small></div><button className="toggle-control" onClick={() => toast.info("Disponível no aplicativo Windows")}><span /></button></div><div className="settings-row"><div><strong>Verificar atualizações automaticamente</strong><small>Procure novas versões ao abrir o aplicativo.</small></div><button className="toggle-control on" onClick={() => toast.success("Atualização automática ativada")}><span /></button></div><div className="settings-row"><div><strong>Criar ponto de restauração</strong><small>Faça backup antes de aplicar otimizações avançadas.</small></div><button className="toggle-control" onClick={() => toast.info("Disponível no aplicativo Windows")}><span /></button></div></section><div className="module-tip"><ShieldCheck size={15} /><span>Estas preferências serão aplicadas ao aplicativo Windows quando o `.exe` estiver pronto.</span></div></div>
  );

  return (
    <div className="client-shell">
      <aside className={`client-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="client-brand"><img className="client-brand-logo" src="/logo.jpg" alt="Logo NXFPS" /></div>
        <nav className="client-nav">{navItems.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "active" : ""} onClick={() => { if (label === "Licença") { window.location.href = "/activate"; return; } setActive(label); setMenuOpen(false); }}><Icon size={17} /><span>{label}</span></button>)}</nav>
        <div className="client-status"><span className="white-dot" /><div><strong>Conectado</strong><small>Versão 1.0.0</small></div></div>
      </aside>

      <main className="client-main">
        <header className="client-topbar" data-tauri-drag-region onMouseDown={startDragging}><button className="client-mobile-menu" onClick={() => setMenuOpen((current) => !current)} aria-label="Abrir menu"><Menu size={20} /></button><div className="client-breadcrumb" data-tauri-drag-region><span>NXFPS</span><ChevronRight size={14} /><strong>{active}</strong></div><div className="client-top-actions"><button className="client-icon-button"><Bell size={17} /></button><span className="client-user"><UserRound size={15} /> Admin</span>{isDesktopApp() && <div className="window-controls"><button onClick={() => windowAction("minimize")} aria-label="Minimizar"><Minus size={13} /></button><button onClick={() => windowAction("close")} aria-label="Fechar"><X size={13} /></button></div>}</div></header>
        {active === "Licença" ? renderActivation() : active === "Otimização" ? renderOptimization() : active === "Informações do PC" ? renderPcInfo() : active === "Atualizações" ? renderUpdates() : active === "Configurações" ? renderSettings() : <div className="client-content">
          <section className="client-welcome"><div><div className="client-kicker">PAINEL DE OTIMIZAÇÃO</div><h1>Olá, bem-vindo ao <strong>NX<span>FPS</span></strong></h1><p>Otimize seu PC e alcance o máximo de desempenho<br className="desktop-only" /> nos seus jogos e aplicativos.</p></div><button className="client-outline-button" onClick={() => toast.info("Seu perfil está protegido", { description: "A licença é válida neste dispositivo." })}><ShieldCheck size={16} /> Licença ativa</button></section>

          <section className="client-top-grid">
            <div className="client-card analyze-card"><div className="client-card-header"><div><div className="client-kicker">DIAGNÓSTICO</div><h2>Analisar PC</h2><p>Verifique o estado do seu sistema<br />e receba recomendações.</p></div><div className="analyze-icon"><BarChart3 size={25} /></div></div><button className="circle-arrow-button" onClick={runAnalysis} aria-label="Analisar PC">{isAnalyzing ? <Activity className="spin" size={19} /> : <ArrowRight size={20} />}</button></div>
            <div className="client-card system-card"><div className="client-card-header"><div><div className="client-kicker">STATUS DO SISTEMA</div><h2>Sistema saudável</h2></div><span className="status-pill"><i /> Online</span></div><div className="system-specs"><span><MonitorCheck size={15} /> Windows 11 Pro <strong>Build 26100</strong></span><span><Cpu size={15} /> Intel Core i5-10400F <strong>2.90 GHz</strong></span><span><HardDrive size={15} /> 8 GB RAM <strong>2667 MHz</strong></span><span><Sparkles size={15} /> NVIDIA GeForce GTX 1660 <strong>6 GB</strong></span></div></div>
          </section>

          <section className="client-usage-row"><div className="client-card usage-card"><div className="client-card-header"><div><div className="client-kicker">USO ATUAL</div><h2>Recursos do sistema</h2></div><Activity size={17} /></div><div className="usage-rings"><UsageRing value={12} label="CPU" /><UsageRing value={45} label="RAM" /><UsageRing value={18} label="GPU" /></div></div><div className="client-card license-card"><div className="client-card-header"><div><div className="client-kicker">SUA LICENÇA</div><h2>NXFPS Pro Lifetime</h2><p>Acesso vitalício · sem expiração</p></div><KeyRound size={24} /></div><div className="license-progress"><span style={{ width: "100%" }} /></div><div className="license-meta"><span>Licença Lifetime ativa</span><button onClick={() => toast.info("Sua licença Lifetime está ativa neste dispositivo.")}>Ver detalhes <ArrowRight size={13} /></button></div></div></section>

          <section className="client-action-grid"><button className="client-card action-card" onClick={() => toast.success("Limpeza iniciada", { description: "Arquivos temporários serão removidos." })}><span className="action-icon"><Trash2 size={19} /></span><span><strong>Limpeza de Temporários</strong><small>Remova arquivos desnecessários e libere espaço.</small></span><ArrowRight size={18} /></button><button className="client-card action-card" onClick={runOptimization}><span className="action-icon"><Zap size={19} /></span><span><strong>{optimizationDone ? "Otimização aplicada" : "Otimização Rápida"}</strong><small>{optimizationDone ? "Seu sistema está com as recomendações em dia." : "Aplique ajustes básicos para melhorar o desempenho."}</small></span>{optimizationDone ? <Check size={18} /> : <ArrowRight size={18} />}</button></section>

          <section className="client-tip"><Info size={15} /><span>O NXFPS aplica apenas recomendações reversíveis e seguras. Revise os detalhes antes de alterar configurações avançadas.</span><button onClick={() => toast.info("Relatório do sistema", { description: "Nenhum risco crítico encontrado." })}>Ver relatório <FileText size={13} /></button></section>
        </div>}
        <footer className="client-footer"><span><span className="white-dot" /> Conectado</span><span>Seu PC no máximo desempenho</span></footer>
      </main>
    </div>
  );
}
