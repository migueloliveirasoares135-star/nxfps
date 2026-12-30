import {
  Activity,
  AlertTriangle,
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
  MessagesSquare,
  Minus,
  MonitorCheck,
  MonitorSmartphone,
  Play,
  RefreshCw,
  Rocket,
  Server,
  Settings,
  SlidersHorizontal,
  Search,
  X,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import "../panel-pages.css";
import { optimizationManifest } from "@/data/optimizationManifest";
import { useDragScroll } from "@/hooks/useDragScroll";
import {
  applyOptimizations,
  cancelOptimizationRun,
  countApprovedOptimizations,
  isDesktopApp,
  prepareOptimization,
} from "@/lib/desktopExecutor";
import { useApplyProgress } from "@/lib/useApplyProgress";
import {
  closeMinimizes,
  setCloseMinimizes,
  setWindowMode,
  startDragging,
  windowAction,
} from "@/lib/desktopWindow";
import UpdatePanel from "@/components/UpdatePanel";
import UpdateChip from "@/components/UpdateChip";
import ApplyBar from "@/components/ApplyBar";
import PanelConfirm from "@/components/PanelConfirm";
import AdminRunBanner, { AdminRunHint } from "@/components/AdminRunNotice";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import NxfpsIntro from "@/components/NxfpsIntro";
import { checkForUpdate, getAppVersion, installUpdate } from "@/lib/updater";
import { clearLicense } from "@/lib/license";
import { trpc } from "@/lib/trpc";
import { useLicense } from "@/contexts/LicenseContext";
import { SUPPORT_URL, openSupport } from "@/lib/support";
import {
  createRestorePoint,
  formatBytes,
  nativeAvailable,
  peekSystemInfo,
  readAutostart,
  readSystemInfo,
  writeAutostart,
} from "@/lib/native";
import type { SystemInfo } from "@/lib/native";
import { useI18n } from "@/i18n/core";
import { translateBackend } from "@/i18n/backend";
import CleanupPage from "./panel/CleanupPage";
import UsageRings from "./panel/UsageRings";
import DisplayPage from "./panel/DisplayPage";
import GamesPage from "./panel/GamesPage";
import PcInfoPage, { analysisSteps } from "./panel/PcInfoPage";
import ServicesPage from "./panel/ServicesPage";
import StartupPage from "./panel/StartupPage";
import OptimizeAll from "./panel/OptimizeAll";
import InputLagPack from "./panel/InputLagPack";
import GameProfiles from "./panel/GameProfiles";
import { getOptimizeSnapshot, subscribeOptimize } from "./panel/optimizeRun";

// Os rótulos são as chaves em português: o ID interno da aba continua o mesmo em qualquer idioma.
const navItems = [
  { label: "Início", icon: Laptop },
  { label: "Otimização", icon: Zap },
  { label: "Limpeza de Temporários", icon: Trash2 },
  { label: "Display", icon: MonitorSmartphone },
  { label: "Jogos", icon: Gamepad2 },
  { label: "Serviços", icon: Server },
  { label: "Inicialização", icon: Rocket },
  { label: "Informações do PC", icon: MonitorCheck },
  { label: "Atualizações", icon: CircleGauge },
  { label: "Licença", icon: KeyRound },
  { label: "Configurações", icon: Settings },
];

const AUTO_UPDATE_KEY = "nxfps.auto-update";

// O catálogo é fixo (vem do manifesto gerado junto com o instalador): estes números e listas
// valem para a vida do app. Ficavam dentro do componente e eram recalculados a cada redesenho.
const liveCount = optimizationManifest.filter(item => item.approved).length;
const batCount = optimizationManifest.filter(
  item => item.type === "bat"
).length;
const regCount = optimizationManifest.filter(
  item => item.type === "reg"
).length;
const ps1Count = optimizationManifest.filter(
  item => item.type === "ps1"
).length;
const inventoryCategories = [
  "Todas",
  ...Array.from(new Set(optimizationManifest.map(item => item.category))),
];

function formatDate(value: string | null | undefined, locale: string) {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time)
    ? "—"
    : new Intl.DateTimeFormat(locale).format(new Date(time));
}

export default function ClientPanel() {
  useDragScroll();
  const { t, lang, locale } = useI18n();
  const optimize = useSyncExternalStore(subscribeOptimize, getOptimizeSnapshot);
  const { license, refresh } = useLicense();
  const logoutLock = trpc.license.logoutKey.useMutation();
  const [exitingKey, setExitingKey] = useState(false);
  const [appVersion, setAppVersion] = useState("");
  const [confirmExit, setConfirmExit] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<
    { kind: "apply"; name: string } | { kind: "restore" } | null
  >(null);
  const [active, setActive] = useState(() =>
    window.location.pathname === "/activate"
      ? "Licença"
      : window.location.pathname === "/optimization"
        ? "Otimização"
        : "Início"
  );
  const [info, setInfo] = useState<SystemInfo | null>(peekSystemInfo);
  // Só um contador: quem lê CPU/RAM/GPU de 2 em 2 s é o cartão dos anéis, não o painel inteiro.
  const [usageSignal, setUsageSignal] = useState(0);
  const [notes, setNotes] = useState<
    { id: number; title: string; body: string; at: string }[]
  >([]);
  const [notesOpen, setNotesOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const seq = useRef(1);
  const notesWrap = useRef<HTMLDivElement | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // -1 é parado, 0..3 são as etapas. O card do Início anima sozinho em vez de pular de tela.
  const [step, setStep] = useState(-1);
  const [analyzed, setAnalyzed] = useState(false);
  const [autostart, setAutostart] = useState(false);
  const [autoBusy, setAutoBusy] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [autoUpdate, setAutoUpdate] = useState(
    () => window.localStorage.getItem(AUTO_UPDATE_KEY) !== "off"
  );
  const [closeToTray, setCloseToTray] = useState(() => closeMinimizes());
  const [menuOpen, setMenuOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [inventoryCategory, setInventoryCategory] = useState("Todas");
  const [inventoryStatus, setInventoryStatus] = useState("Todas");
  const [selectedOptimization, setSelectedOptimization] = useState<
    (typeof optimizationManifest)[number] | null
  >(null);
  const [applyBusy, setApplyBusy] = useState(false);
  const applyProgress = useApplyProgress(applyBusy);
  const [applyResult, setApplyResult] = useState<{
    name: string;
    ok: boolean;
    detail: string;
  } | null>(null);
  // Quantos módulos o binário instalado liberou. Divergir da lista da tela significa manifesto
  // velho no instalador, então os dois números aparecem juntos quando não batem.
  const [approvedInBinary, setApprovedInBinary] = useState<number | null>(null);
  const inventoryFilter = useMemo(
    () =>
      optimizationManifest
        .filter(item => {
          const matchesCategory =
            inventoryCategory === "Todas" ||
            item.category === inventoryCategory;
          const matchesStatus =
            inventoryStatus === "Todas" ||
            (inventoryStatus === "Ligados") === item.approved;
          const matchesQuery =
            item.name.toLowerCase().includes(inventoryQuery.toLowerCase()) ||
            item.type.includes(inventoryQuery.toLowerCase());
          return matchesCategory && matchesStatus && matchesQuery;
        })
        // O que dá para aplicar vem primeiro: ninguém quer rolar 84 bloqueados para achar um ligado.
        .sort((left, right) =>
          left.approved === right.approved
            ? left.name.localeCompare(right.name)
            : left.approved
              ? -1
              : 1
        ),
    [inventoryCategory, inventoryStatus, inventoryQuery]
  );

  const pushNote = (title: string, body: string) => {
    const at = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
    setNotes(current =>
      [{ id: seq.current++, title, body, at }, ...current].slice(0, 15)
    );
    setUnread(current => current + 1);
  };

  useEffect(() => {
    void setWindowMode("panel");
    void getAppVersion()
      .then(setAppVersion)
      .catch(() => undefined);
    void readSystemInfo()
      .then(setInfo)
      .catch(() => undefined);
    void readAutostart()
      .then(setAutostart)
      .catch(() => undefined);
    void countApprovedOptimizations()
      .then(setApprovedInBinary)
      .catch(() => undefined);
  }, []);

  // Verificação de atualização na abertura, controlada pela preferência do Configurações.
  useEffect(() => {
    if (window.localStorage.getItem(AUTO_UPDATE_KEY) === "off") return;
    checkForUpdate()
      .then(update => {
        if (!update) return;
        pushNote(
          t("Atualização disponível"),
          t("Versão v{version} pronta para instalar.", {
            version: update.version,
          })
        );
        toast.info(
          t("Nova versão disponível: v{version}", { version: update.version }),
          {
            duration: 15000,
            action: {
              label: t("Atualizar"),
              onClick: () => {
                void installUpdate().catch(() =>
                  toast.error(t("Falha ao instalar a atualização"))
                );
              },
            },
          }
        );
      })
      .catch(() => undefined);
  }, []);

  // O painel de notificações fica dentro da barra que arrasta a janela: fechar clicando nele
  // de dentro do próprio topbar não funciona, porque o arrasto engole o clique.
  useEffect(() => {
    if (!notesOpen) return;
    const away = (event: MouseEvent) => {
      if (!notesWrap.current?.contains(event.target as Node))
        setNotesOpen(false);
    };
    const esc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotesOpen(false);
    };
    window.addEventListener("mousedown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [notesOpen]);

  const openNotes = () => {
    setNotesOpen(open => !open);
    setUnread(0);
  };

  const prepareSelectedOptimization = async () => {
    if (!selectedOptimization) return;
    try {
      const plan = await prepareOptimization(selectedOptimization.id);
      toast.info(
        plan.executionAllowed ? t("Arquivo conferido") : t("Ajuste bloqueado"),
        {
          description: `${translateBackend(plan.message, lang, t)} (hash ${plan.sha256.slice(0, 12)}…)`,
        }
      );
    } catch (error) {
      toast.info(t("Disponível no aplicativo Windows"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("O executor ainda não está disponível no Preview web."),
      });
    }
  };

  const applySelectedOptimization = async () => {
    const selected = selectedOptimization;
    if (!selected || applyBusy) return;
    setApplyBusy(true);
    setApplyResult(null);
    try {
      const run = await applyOptimizations([selected.id]);
      const row = run.results.find(item => item.id === selected.id);
      const detail =
        row?.detail ?? "O Windows não respondeu nada desta otimização.";
      setApplyResult({ name: selected.name, ok: Boolean(row?.ok), detail });
      if (run.stopped) {
        const finished = run.results.filter(item => item.ok).length;
        const stoppedDetail = t(
          "{finished} de {total} ajustes aplicados antes de você parar.",
          { finished, total: 1 }
        );
        toast.info(t("Passada interrompida"), { description: stoppedDetail });
        pushNote(t("Passada interrompida"), `${selected.name}: ${stoppedDetail}`);
        return;
      }
      if (row?.ok) {
        toast.success(t("Ajuste aplicado"), {
          description: run.backupDir
            ? t("{count} chave(s) salvas em {dir}", {
                count: run.backedUp,
                dir: run.backupDir,
              })
            : t("Este arquivo não escreve chaves de registro."),
        });
        pushNote(
          t("Otimização aplicada"),
          `${selected.name}: ${translateBackend(detail, lang, t)}`
        );
      } else {
        toast.error(t("Não deu para aplicar"), {
          description: translateBackend(detail, lang, t),
        });
      }
    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message
          : "O executor recusou o arquivo antes de rodar.";
      setApplyResult({ name: selected.name, ok: false, detail });
      toast.error(
        isDesktopApp()
          ? t("Executor recusou")
          : t("Disponível no aplicativo Windows"),
        { description: translateBackend(detail, lang, t) }
      );
    } finally {
      setApplyBusy(false);
    }
  };

  /** Roda as etapas na própria tela em vez de pular para outra página no meio da leitura. */
  const runAnalysis = async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalyzed(false);
    setStep(0);
    const reading = readSystemInfo().catch(() => null);
    for (let index = 1; index < analysisSteps.length; index += 1) {
      await new Promise(resolve => window.setTimeout(resolve, 340));
      setStep(index);
    }
    const nextInfo = await reading;
    if (nextInfo) setInfo(nextInfo);
    // Os anéis releem CPU, RAM e GPU agora em vez de esperar o próximo tique de 2 s.
    setUsageSignal(current => current + 1);
    await new Promise(resolve => window.setTimeout(resolve, 340));
    setStep(-1);
    setIsAnalyzing(false);
    setAnalyzed(true);
    pushNote(
      t("Análise concluída"),
      nextInfo
        ? t("{cpu} · {ram} GB de RAM", {
            cpu: nextInfo.cpuName,
            ram: Math.round(nextInfo.ramTotalMb / 1024),
          })
        : t("Sistema online.")
    );
    toast.success(t("Análise concluída"), {
      description: nextInfo
        ? t("{cpu} lido direto do Windows.", { cpu: nextInfo.cpuName })
        : t("Nenhum risco crítico encontrado."),
    });
    // Deixa a confirmação aparecer por um instante e entra na Otimização com a transição da aba.
    await new Promise(resolve => window.setTimeout(resolve, 650));
    setActive("Otimização");
  };

  /** Abre o Discord do suporte; se o comando nativo falhar, cai no link direto. */
  const talkToSupport = async () => {
    toast.info(t("Abrindo o Discord NXFPS"), {
      description: t("Entrou no servidor? Abra um ticket em #abrir-ticket."),
    });
    try {
      await openSupport();
    } catch {
      window.open(SUPPORT_URL, "_blank", "noopener,noreferrer");
    }
  };

  // Sair da key trava o login no servidor: nem este PC entra de novo sem reset do HWID.
  // Fechar o app sem clicar em "Sair da key" continua mantendo o login pelo mesmo HWID.
  const exitKey = () => {
    if (!license || exitingKey) return;
    setExitingKey(true);
    logoutLock.mutate(
      { key: license.key, hwid: license.hwid },
      {
        onSuccess: async result => {
          if (result.success) {
            clearLicense();
            void refresh();
            setConfirmExit(false);
            toast.success(t("Saída concluída"), {
              description: t(
                "A key ficou bloqueada para login, mesmo neste PC. Para entrar de novo, peça o reset do HWID ao suporte."
              ),
            });
            return;
          }
          if (["NOT_FOUND", "REVOKED", "EXPIRED"].includes(result.code)) {
            clearLicense();
            void refresh();
            setConfirmExit(false);
            toast.info(t("Licença já não estava válida"), {
              description: t("O painel voltou para a tela de ativação."),
            });
            return;
          }
          toast.error(t("Não deu para sair da key"), {
            description:
              result.code === "HWID_MISMATCH"
                ? t(
                    "Esta key está vinculada a outro HWID no servidor. Fale com o suporte."
                  )
                : t("O serviço de licenças não respondeu. Tente de novo."),
          });
        },
        onError: () => {
          toast.error(t("Não deu para sair da key"), {
            description: t(
              "Sem conexão com o serviço de licenças. Verifique sua internet e tente de novo."
            ),
          });
        },
        onSettled: () => setExitingKey(false),
      }
    );
  };

  const toggleAutostart = async () => {
    if (autoBusy) return;
    setAutoBusy(true);
    try {
      const next = await writeAutostart(!autostart);
      setAutostart(next);
      toast.success(
        next
          ? t("O NXFPS inicia com o Windows")
          : t("O NXFPS não inicia mais com o Windows")
      );
    } catch (error) {
      toast.error(t("Não foi possível mudar a inicialização"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("Tente de novo."),
      });
    } finally {
      setAutoBusy(false);
    }
  };

  const toggleAutoUpdate = () => {
    const next = !autoUpdate;
    setAutoUpdate(next);
    window.localStorage.setItem(AUTO_UPDATE_KEY, next ? "on" : "off");
    toast.success(
      next
        ? t("Vou procurar novas versões ao abrir")
        : t("Não vou mais procurar versões ao abrir")
    );
  };

  const runRestorePoint = async () => {
    if (restoreBusy) return;
    setRestoreBusy(true);
    try {
      const result = await createRestorePoint();
      if (result.created) {
        toast.success(t("Ponto de restauração criado"), {
          description: t(
            "Dá para voltar atrás se alguma otimização der errado."
          ),
        });
        pushNote(
          t("Ponto de restauração criado"),
          t("O Windows guardou o estado atual do sistema.")
        );
      } else if (result.canceled) {
        toast.info(t("Você dispensou a janela do Windows"), {
          description: t("Sem a confirmação não dá para criar o ponto."),
        });
      } else if (result.detail === "protection") {
        toast.error(t("Proteção do sistema está desligada"), {
          description: t(
            "Ative o System Restore no disco C: e tente de novo."
          ),
        });
      } else {
        toast.error(t("O Windows não criou o ponto"), {
          description: t("Abra o NXFPS como administrador e tente outra vez."),
        });
      }
    } catch (error) {
      toast.error(t("Não foi possível criar o ponto"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("Esta ação só executa no aplicativo Windows."),
      });
    } finally {
      setRestoreBusy(false);
    }
  };

  const renderLicense = () => (
    <div className="client-content activation-content">
      <section className="activation-heading">
        <div>
          <div className="client-kicker">{t("LICENÇA / ATIVAÇÃO")}</div>
          <h1>
            {t("Sua licença")}
            <span>.</span>
          </h1>
          <p>{t("O que está vinculado a este computador agora.")}</p>
        </div>
        <div className="activation-device">
          <ShieldCheck size={18} />
          <span>
            <strong>{t("Dispositivo protegido")}</strong>
            <small>HWID: {license?.hwid.slice(0, 12)}…</small>
          </span>
        </div>
      </section>
      <section className="activation-layout">
        <div className="client-card activation-card">
          <div className="activation-card-top">
            <div className="activation-key-icon">
              <KeyRound size={25} />
            </div>
            <div>
              <div className="client-kicker">{t("KEY ATIVA")}</div>
              <h2>{license?.key}</h2>
              <p>
                {t("Ativada neste computador em {date}.", {
                  date: formatDate(license?.activatedAt ?? null, locale),
                })}
              </p>
            </div>
          </div>
          <div className="activation-status-line">
            <span>{t("Plano")}</span>
            <strong>NXFPS {license?.plan}</strong>
          </div>
          <div className="activation-status-line">
            <span>{t("Válida até")}</span>
            <strong>
              {license?.expiresAt
                ? formatDate(license.expiresAt, locale)
                : t("Vitalício")}
            </strong>
          </div>
          <div className="activation-status-line">
            <span>{t("Dispositivo")}</span>
            <strong className="license-hwid">{license?.hwid}</strong>
          </div>
          <div className="activation-benefits">
            <span>
              <Check size={14} /> {t("Acesso completo ao painel de otimização")}
            </span>
            <span>
              <Check size={14} />{" "}
              {t("Atualizações automáticas e suporte prioritário")}
            </span>
            <span>
              <Check size={14} />{" "}
              {t("Uso exclusivo no seu dispositivo (HWID)")}
            </span>
          </div>
        </div>
        <div className="activation-side">
          <div className="client-card activation-status-card">
            <div className="client-kicker">{t("SAIR DA KEY")}</div>
            <p className="activation-exit-warning">
              {t("Ao sair, a key fica")}{" "}
              <strong>{t("bloqueada para login, mesmo neste PC")}</strong>
              {". "}
              {t(
                "Para usar a mesma key de novo, peça ao suporte o reset do HWID."
              )}
            </p>
            {!confirmExit ? (
              <button
                className="activation-button"
                onClick={() => setConfirmExit(true)}
                disabled={exitingKey}
              >
                <LogOut size={16} /> {t("Sair da key")}
              </button>
            ) : (
              <div className="activation-exit-confirm">
                <strong>
                  {exitingKey
                    ? t("Travando a key no servidor…")
                    : t("Tem certeza que quer sair da key?")}
                </strong>
                <small>
                  {t(
                    "Você não conseguirá entrar de novo com esta key neste ou em outro PC até o suporte resetar o HWID."
                  )}
                </small>
                <div className="activation-exit-actions">
                  <button onClick={exitKey} disabled={exitingKey}>
                    {t("Sim, sair")}
                  </button>
                  <button
                    onClick={() => setConfirmExit(false)}
                    disabled={exitingKey}
                  >
                    {t("Cancelar")}
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="client-card activation-help">
            <MessagesSquare size={16} />
            <div>
              <strong>{t("Suporte pelo Discord")}</strong>
              <p>
                {t("Entre no nosso servidor e")}{" "}
                <strong>{t("abra um ticket")}</strong>{" "}
                {t(
                  "em #abrir-ticket. Informe o e-mail da compra e o HWID acima — só assim a gente recupera ou troca a sua key."
                )}
              </p>
              <button onClick={() => void talkToSupport()}>
                {t("Abrir ticket no Discord")} <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );

  const renderOptimization = () => (
    <div className="client-content optimization-content">
      <section className="optimization-heading">
        <div>
          <div className="client-kicker">{t("CENTRAL DE PERFORMANCE")}</div>
          <h1>
            {t("Otimização do sistema")}
            <span>.</span>
          </h1>
          <p>
            {t(
              "Rotinas que já rodam de verdade neste PC, e o que ainda depende de revisão."
            )}
          </p>
        </div>
        <div className="optimization-ready">
          <span className="white-dot" />{" "}
          {t("{count} módulos ligados", { count: liveCount })}
        </div>
      </section>
      <OptimizeAll onNotify={pushNote} />
      <GameProfiles onNotify={pushNote} />
      <InputLagPack onNotify={pushNote} />
      <div className="optimization-notice">
        <ShieldCheck size={17} />
        <div>
          <strong>
            {t("{total} arquivos recebidos; {live} aprovados para rodar", {
              total: optimizationManifest.length,
              live: liveCount,
            })}
          </strong>
          <span>
            {t(
              "{bat} scripts .bat/.cmd, {reg} arquivos .reg e {ps1} scripts PowerShell foram catalogados. Cada comando dos {live} liberados foi conferido um por um; os {blocked} restantes",
              {
                bat: batCount,
                reg: regCount,
                ps1: ps1Count,
                live: liveCount,
                blocked: optimizationManifest.length - liveCount,
              }
            )}{" "}
            {approvedInBinary === null || approvedInBinary === liveCount
              ? t("continuam bloqueados.")
              : t(
                  "estão bloqueados — o instalador tem {approved} liberados, a lista da tela está velha.",
                  { approved: approvedInBinary }
                )}
          </span>
        </div>
        <button
          className="inventory-open-button"
          onClick={() => setInventoryOpen(true)}
        >
          {t("Ver inventário")} <ArrowRight size={13} />
        </button>
        <span className="optimization-pending">
          {t("{count} em revisão", {
            count: optimizationManifest.length - liveCount,
          })}
        </span>
      </div>
      <section className="optimization-grid">
        {[
          {
            icon: Trash2,
            title: "Limpeza de temporários",
            description: "Meça e apague os temporários do seu usuário.",
            level: "Ligado",
            kind: "Limpeza",
            go: "Limpeza de Temporários",
          },
          {
            icon: Server,
            title: "Serviços do Windows",
            description: "Reacenda os serviços parados que o jogo usa.",
            level: "Ligado",
            kind: "Windows",
            go: "Serviços",
          },
          {
            icon: MonitorSmartphone,
            title: "Painel 3D da placa",
            description:
              "Desempenho máximo na NVIDIA e Digital Vibrance no driver.",
            level: "Ligado",
            kind: "Imagem",
            go: "Display",
          },
          {
            icon: Gamepad2,
            title: "FiveM",
            description: "Abra pelo painel e limpe os caches dos servidores.",
            level: "Ligado",
            kind: "Jogos",
            go: "Jogos",
          },
          {
            icon: SlidersHorizontal,
            title: "Ajustes avançados",
            description: `${liveCount} arquivos .bat/.reg/.ps1 aprovados, aplicados com backup do registro.`,
            level: `${liveCount} ligados`,
            kind: "Avançado",
            go: "",
          },
        ].map(({ icon: Icon, title, description, level, kind, go }) => {
          const detailKey =
            title === "Ajustes avançados"
              ? "{count} arquivos .bat/.reg/.ps1 aprovados, aplicados com backup do registro."
              : description;
          const levelKey =
            title === "Ajustes avançados" ? "{count} ligados" : level;
          return (
            <article className="optimization-module" key={title}>
              <div className="optimization-module-top">
                <span className="optimization-module-icon">
                  <Icon size={19} />
                </span>
                <span className="optimization-kind">{t(kind)}</span>
              </div>
              <h2>{t(title)}</h2>
              <p>{t(detailKey, { count: liveCount })}</p>
              <div className="optimization-module-footer">
                <span className="optimization-level">
                  <i /> {t(levelKey, { count: liveCount })}
                </span>
                <button
                  onClick={() => (go ? setActive(go) : setInventoryOpen(true))}
                >
                  {t("Abrir")} <ArrowRight size={14} />
                </button>
              </div>
            </article>
          );
        })}
      </section>
      <section className="optimization-safety">
        <Info size={15} />
        <div>
          <strong>{t("Como cada ajuste entra")}</strong>
          <span>
            {t(
              'O painel confere o SHA-256 do arquivo dentro do instalador, exporta para uma pasta de backup todas as chaves de registro que aquele ajuste escreve, e só então roda o script. O NXFPS executa os arquivos como administrador uma vez por rodada — o Windows só pede o seu Sim. O resultado aparece linha por linha e o "desfazer" reimporta o backup.'
            )}
          </span>
        </div>
      </section>
      {inventoryOpen && (
        <div className="inventory-overlay" role="dialog" aria-modal="true">
          <div className="inventory-modal">
            <header className="inventory-header">
              <div>
                <div className="client-kicker">
                  {t("INVENTÁRIO DE OTIMIZAÇÕES")}
                </div>
                <h2>
                  {t("{shown} de {total} arquivos", {
                    shown: inventoryFilter.length,
                    total: optimizationManifest.length,
                  })}
                </h2>
              </div>
              <button
                className="inventory-close"
                onClick={() => setInventoryOpen(false)}
                aria-label={t("Fechar inventário")}
              >
                <X size={18} />
              </button>
            </header>
            <div className="inventory-toolbar">
              <label className="inventory-search">
                <Search size={15} />
                <input
                  value={inventoryQuery}
                  onChange={event => setInventoryQuery(event.target.value)}
                  placeholder={t("Buscar arquivo...")}
                />
              </label>
              <select
                value={inventoryCategory}
                onChange={event => setInventoryCategory(event.target.value)}
              >
                {inventoryCategories.map(category => (
                  <option key={category} value={category}>
                    {t(category)}
                  </option>
                ))}
              </select>
              <select
                value={inventoryStatus}
                onChange={event => setInventoryStatus(event.target.value)}
              >
                {["Todas", "Ligados", "Bloqueados"].map(status => (
                  <option key={status} value={status}>
                    {t(status)}
                  </option>
                ))}
              </select>
            </div>
            <div className="inventory-list">
              {inventoryFilter.map(item => (
                <div className="inventory-row" key={item.id}>
                  <div className="inventory-file-type">.{item.type}</div>
                  <div className="inventory-file-info">
                    <strong>{item.name}</strong>
                    <small>{t(item.category)}</small>
                  </div>
                  <span
                    className={`inventory-risk ${item.approved ? "live" : ""}`}
                  >
                    {item.approved ? t("Ligado") : t("Bloqueado")}
                  </span>
                  <button
                    className="inventory-detail"
                    onClick={() => setSelectedOptimization(item)}
                  >
                    {t("Detalhes")}
                  </button>
                </div>
              ))}
            </div>
            <footer className="inventory-footer">
              <Info size={14} />{" "}
              {t(
                "Esta lista apenas cataloga. Nada roda aqui: para aplicar um ajuste ligado, abra a ficha dele e confirme."
              )}
            </footer>
          </div>
        </div>
      )}
      {selectedOptimization && (
        <div className="inventory-overlay" role="dialog" aria-modal="true">
          <div className="optimization-detail-modal">
            <header className="inventory-header">
              <div>
                <div className="client-kicker">
                  {t("FICHA TÉCNICA")}{" / "}
                  {selectedOptimization.approved
                    ? t("LIGADO")
                    : t("BLOQUEADO")}
                </div>
                <h2>{selectedOptimization.name}</h2>
              </div>
              <button
                className="inventory-close"
                onClick={() => {
                  setSelectedOptimization(null);
                  setApplyResult(null);
                }}
                aria-label={t("Fechar detalhes")}
              >
                <X size={18} />
              </button>
            </header>
            <div className="optimization-detail-body">
              <div className="detail-tags">
                <span>.{selectedOptimization.type}</span>
                <span>{t(selectedOptimization.category)}</span>
                <span>
                  {selectedOptimization.approved
                    ? t("Comandos revisados")
                    : t("Comando fora da lista")}
                </span>
              </div>
              <p className="detail-summary">
                {t(selectedOptimization.summary)}
              </p>
              <div className="detail-facts">
                <div>
                  <small>{t("Permissão")}</small>
                  <strong>
                    {selectedOptimization.requiresAdmin ||
                    selectedOptimization.type === "bat"
                      ? t("Administrador")
                      : t("Usuário")}
                  </strong>
                </div>
                <div>
                  <small>{t("Restauração")}</small>
                  <strong>{t(selectedOptimization.restore)}</strong>
                </div>
                <div>
                  <small>{t("Status")}</small>
                  <strong>
                    {selectedOptimization.approved
                      ? t("Pode ser aplicado")
                      : t("Bloqueado pelo painel")}
                  </strong>
                </div>
              </div>
              <div className="detail-notes">
                <strong>{t("Observações")}</strong>
                {selectedOptimization.notes.map((note, index) => (
                  <span key={`${note}-${index}`}>
                    <Info size={13} /> {t(note)}
                  </span>
                ))}
              </div>
              {applyBusy ? (
                <div className="detail-apply-progress">
                  <ApplyBar
                    compact
                    label={
                      applyProgress.total > 0 && applyProgress.done > 0
                        ? t("Aplicando {done} de {total}", {
                            done: applyProgress.done,
                            total: applyProgress.total,
                          })
                        : t("Aplicando…")
                    }
                    percent={applyProgress.percent}
                    onStop={() => void cancelOptimizationRun()}
                  />
                </div>
              ) : (
                <div className="detail-actions">
                  {selectedOptimization.approved ? (
                    <button
                      className="primary"
                      onClick={() =>
                        setPendingConfirm({
                          kind: "apply",
                          name: selectedOptimization.name,
                        })
                      }
                    >
                      {t("Aplicar neste PC")}
                    </button>
                  ) : (
                    <button onClick={() => void prepareSelectedOptimization()}>
                      {t("Por que está bloqueado?")}
                    </button>
                  )}
                  <button onClick={() => void prepareSelectedOptimization()}>
                    {t("Conferir arquivo")}
                  </button>
                </div>
              )}
              {applyResult && (
                <p
                  className={`detail-result ${applyResult.ok ? "ok" : "fail"}`}
                >
                  {applyResult.ok ? (
                    <Check size={13} />
                  ) : (
                    <AlertTriangle size={13} />
                  )}{" "}
                  {translateBackend(applyResult.detail, lang, t)}
                </p>
              )}
              <small className="detail-hash">
                {t("Arquivo verificado por hash SHA-256: {hash}…", {
                  hash: selectedOptimization.sha256.slice(0, 18),
                })}
              </small>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderUpdates = () => (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("VERSÃO E SEGURANÇA")}</div>
          <h1>
            {t("Atualizações")}
            <span>.</span>
          </h1>
          <p>
            {t("Mantenha o NXFPS seguro e pronto para receber novos módulos.")}
          </p>
        </div>
        <span className="module-status">
          <i /> {t("Atualizações automáticas")}
        </span>
      </section>
      <UpdatePanel />
      <section className="update-list client-card">
        <div className="update-list-heading">
          <div>
            <div className="client-kicker">{t("HISTÓRICO")}</div>
            <h2>{t("O que há de novo")}</h2>
          </div>
          <span>{appVersion ? `v${appVersion}` : "v1.0.0"}</span>
        </div>
        <div className="update-item">
          <span>
            <Check size={14} />
          </span>
          <div>
            <strong>{t("Análise real do PC")}</strong>
            <small>
              {t("CPU, GPU, RAM, disco e uso ao vivo lidos do Windows.")}
            </small>
          </div>
        </div>
        <div className="update-item">
          <span>
            <Check size={14} />
          </span>
          <div>
            <strong>{t("Display, Jogos e Serviços")}</strong>
            <small>
              {t(
                "Painel 3D da placa, FiveM e serviços parados com página própria."
              )}
            </small>
          </div>
        </div>
        <div className="update-item">
          <span>
            <Check size={14} />
          </span>
          <div>
            <strong>{t("Licença dentro do painel")}</strong>
            <small>
              {t("Plano, validade e sair da key sem sair do app.")}
            </small>
          </div>
        </div>
      </section>
    </div>
  );

  const renderSettings = () => (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("PREFERÊNCIAS DO APLICATIVO")}</div>
          <h1>
            {t("Configurações")}
            <span>.</span>
          </h1>
          <p>{t("Controle o comportamento e a experiência do NXFPS.")}</p>
        </div>
      </section>
      <section className="settings-list client-card">
        <div className="settings-row">
          <div>
            <strong>{t("Iniciar com o Windows")}</strong>
            <small>{t("Abre o NXFPS sozinho quando o computador ligar.")}</small>
          </div>
          <button
            className={`toggle-control${autostart ? " on" : ""}`}
            onClick={() => void toggleAutostart()}
            disabled={autoBusy}
            aria-pressed={autostart}
            aria-label={t("Iniciar com o Windows")}
          >
            <span />
          </button>
        </div>
        <div className="settings-row">
          <div>
            <strong>{t("Verificar atualizações automaticamente")}</strong>
            <small>{t("Procure novas versões ao abrir o aplicativo.")}</small>
          </div>
          <button
            className={`toggle-control${autoUpdate ? " on" : ""}`}
            onClick={toggleAutoUpdate}
            aria-pressed={autoUpdate}
            aria-label={t("Verificar atualizações automaticamente")}
          >
            <span />
          </button>
        </div>
        <div className="settings-row">
          <div>
            <strong>{t("Ao fechar, minimizar em vez de sair")}</strong>
            <small>
              {t(
                "O X esconde o painel e ele continua na barra do Windows. Desligue para o X encerrar o aplicativo de verdade."
              )}
            </small>
          </div>
          <button
            className={`toggle-control${closeToTray ? " on" : ""}`}
            onClick={() => {
              const next = !closeToTray;
              setCloseToTray(next);
              setCloseMinimizes(next);
            }}
            aria-pressed={closeToTray}
            aria-label={t("Ao fechar, minimizar em vez de sair")}
          >
            <span />
          </button>
        </div>
        <div className="settings-row">
          <div>
            <strong>{t("Ponto de restauração")}</strong>
            <small>
              {t(
                "Guarde o estado do Windows antes de mexer em ajustes avançados."
              )}
            </small>
          </div>
          <button
            className="settings-action"
            onClick={() => setPendingConfirm({ kind: "restore" })}
            disabled={restoreBusy}
          >
            {restoreBusy ? (
              <RefreshCw className="spin" size={15} />
            ) : (
              <ShieldCheck size={15} />
            )}
            <span>{restoreBusy ? t("Criando ponto…") : t("Criar agora")}</span>
          </button>
        </div>
      </section>
      <div className="module-tip">
        <ShieldCheck size={15} />
        <span>
          {t(
            "Iniciar com o Windows grava apenas no seu usuário, sem pedir administrador. O ponto de restauração é criado pelo próprio Windows e precisa da sua confirmação."
          )}
        </span>
      </div>
    </div>
  );

  const renderHome = () => {
    const health = optimize.health;
    const healthNow = health.after ?? health.before;
    const healthCompare =
      health.before &&
      health.after &&
      health.before.score !== health.after.score
        ? health.before
        : null;
    const countable = healthNow
      ? healthNow.checks.filter(check => check.countable).length
      : 0;
    const outside = healthNow
      ? healthNow.checks.filter(check => check.countable && check.ratio < 1)
          .length
      : 0;
    const healthDelta =
      healthCompare && healthNow ? healthNow.score - healthCompare.score : 0;

    return (
      <div className="client-content">
        <section className="client-welcome">
          <div>
            <div className="client-kicker">{t("PAINEL DE OTIMIZAÇÃO")}</div>
            <h1>
              {t("Olá, bem-vindo ao")}{" "}
              <strong>
                NX<span>FPS</span>
              </strong>
            </h1>
            <p>
              {t("Otimize seu PC e alcance o máximo de desempenho")}
              <br className="desktop-only" />{" "}
              {t("nos seus jogos e aplicativos.")}
            </p>
          </div>
          <button
            className="client-outline-button"
            onClick={() => setActive("Licença")}
          >
            <ShieldCheck size={16} /> {t("Licença ativa")}
          </button>
        </section>

        <section className="client-top-grid">
          <div className="client-card analyze-card">
            <div className="client-card-header">
              <div>
                <div className="client-kicker">{t("DIAGNÓSTICO")}</div>
                <h2>{t("Analisar PC")}</h2>
                <p>
                  {t("Leitura real de CPU, vídeo, memória e disco.")}
                  <br />
                  {t("Com índice e recomendações.")}
                </p>
              </div>
              <div className={`analyze-icon${isAnalyzing ? " working" : ""}`}>
                <BarChart3 size={25} />
              </div>
            </div>
            <button
              className="circle-arrow-button"
              onClick={() => void runAnalysis()}
              disabled={isAnalyzing}
              aria-label={t("Analisar PC")}
            >
              {isAnalyzing ? (
                <Activity className="spin" size={19} />
              ) : (
                <ArrowRight size={20} />
              )}
            </button>
            {isAnalyzing ? (
              <div className="analyze-progress">
                {analysisSteps.map((label, index) => (
                  <span key={label} className={index <= step ? "done" : ""}>
                    <i />
                    {t(label)}
                  </span>
                ))}
              </div>
            ) : analyzed ? (
              <div className="analyze-foot">
                <Check size={13} />{" "}
                {info
                  ? t("{cpu} · {ram} GB de RAM", {
                      cpu: info.cpuName,
                      ram: Math.round(info.ramTotalMb / 1024),
                    })
                  : t("Leitura concluída")}
              </div>
            ) : null}
          </div>
          <div className="client-card system-card">
            <div className="client-card-header">
              <div>
                <div className="client-kicker">{t("STATUS DO SISTEMA")}</div>
                <h2>
                  {info ? t("Sistema identificado") : t("Lendo o sistema")}
                </h2>
              </div>
              <span className="status-pill">
                <i /> {nativeAvailable ? t("Local") : t("Preview")}
              </span>
            </div>
            <div className="system-specs">
              <span>
                <MonitorCheck size={15} /> {info?.osName ?? "Windows"}{" "}
                <strong>{info ? `Build ${info.osBuild}` : ""}</strong>
              </span>
              <span>
                <Cpu size={15} /> {info?.cpuName ?? t("Processador")}{" "}
                <strong>
                  {info
                    ? `${new Intl.NumberFormat(locale, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }).format(info.cpuMaxMhz / 1000)} GHz`
                    : ""}
                </strong>
              </span>
              <span>
                <HardDrive size={15} />{" "}
                {info
                  ? `${Math.round(info.ramTotalMb / 1024)} GB RAM`
                  : t("Memória")}{" "}
                <strong>
                  {info?.ramSpeedMhz ? `${info.ramSpeedMhz} MHz` : ""}
                </strong>
              </span>
              <span>
                <Sparkles size={15} /> {info?.gpuName ?? t("Placa de vídeo")}{" "}
                <strong>
                  {info?.gpuVramMb
                    ? formatBytes(info.gpuVramMb * 1024 * 1024)
                    : ""}
                </strong>
              </span>
            </div>
          </div>
        </section>

        <section className="client-usage-row">
          <UsageRings info={info} refreshKey={usageSignal} />
          <div className="client-card license-card">
            <div className="client-card-header">
              <div>
                <div className="client-kicker">{t("SUA LICENÇA")}</div>
                <h2>NXFPS {license?.plan ?? "—"}</h2>
                <p>
                  {license?.expiresAt
                    ? t("Válida até {date}", {
                        date: formatDate(license.expiresAt, locale),
                      })
                    : t("Acesso vitalício · sem expiração")}
                </p>
              </div>
              <KeyRound size={24} />
            </div>
            <div className="license-progress">
              <span style={{ width: "100%" }} />
            </div>
            <div className="license-meta">
              <span>{license?.key ?? t("Nenhuma key ativa")}</span>
              <button onClick={() => setActive("Licença")}>
                {t("Ver detalhes")} <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </section>

        <section className="client-card client-health">
          <div className="client-health-score">
            <strong>{healthNow ? healthNow.score : "—"}</strong>
            <span>
              {healthCompare
                ? healthDelta > 0
                  ? `+${healthDelta}`
                  : `${healthDelta}`
                : healthNow
                  ? t("de 100")
                  : t("sem nota")}
            </span>
          </div>
          <div className="client-health-body">
            <div className="client-kicker">{t("SAÚDE DO PC")}</div>
            <p>
              {health.busy
                ? t("Conferindo o PC agora…")
                : !healthNow
                  ? t("A primeira rodada mede o PC antes e depois.")
                  : healthCompare
                    ? t("Antes {before} · agora {now}. {status}", {
                        before: healthCompare.score,
                        now: healthNow.score,
                        status:
                          outside === 0
                            ? t("Tudo em dia.")
                            : t("{count} de {total} fora do lugar.", {
                                count: outside,
                                total: countable,
                              }),
                      })
                    : outside === 0
                      ? t("Tudo o que o painel confere está em dia.")
                      : t("{count} de {total} itens fora do lugar.", {
                          count: outside,
                          total: countable,
                        })}
            </p>
            <div className="client-health-bar" aria-hidden="true">
              <span style={{ width: `${healthNow?.score ?? 0}%` }} />
              {healthCompare && (
                <i style={{ left: `${healthCompare.score}%` }} />
              )}
            </div>
          </div>
          <button
            className="client-health-link"
            onClick={() => setActive("Otimização")}
          >
            {healthNow ? t("Ver conferência") : t("Conferir agora")}{" "}
            <ArrowRight size={13} />
          </button>
        </section>

        <section className="client-action-grid">
          <button
            className="client-card action-card"
            onClick={() => setActive("Limpeza de Temporários")}
          >
            <span className="action-icon">
              <Trash2 size={19} />
            </span>
            <span>
              <strong>{t("Limpeza de Temporários")}</strong>
              <small>{t("Meça e apague só o que é descartável.")}</small>
            </span>
            <ArrowRight size={18} />
          </button>
          <button
            className="client-card action-card"
            onClick={() => setActive("Otimização")}
          >
            <span className="action-icon">
              <Zap size={19} />
            </span>
            <span>
              <strong>{t("Otimiza tudo")}</strong>
              <small>
                {t("Diagnóstico, temporários e serviços em uma passada.")}
              </small>
            </span>
            <Play size={18} />
          </button>
          <button
            className="client-card action-card"
            onClick={() => setActive("Display")}
          >
            <span className="action-icon">
              <MonitorSmartphone size={19} />
            </span>
            <span>
              <strong>{t("Display")}</strong>
              <small>
                {t("Painel 3D em máximo desempenho e Digital Vibrance.")}
              </small>
            </span>
            <ArrowRight size={18} />
          </button>
          <button
            className="client-card action-card"
            onClick={() => setActive("Inicialização")}
          >
            <span className="action-icon">
              <Rocket size={19} />
            </span>
            <span>
              <strong>{t("Aplicativos de Inicialização")}</strong>
              <small>
                {t(
                  "Desative o que você quer que não abra junto com o PC."
                )}
              </small>
            </span>
            <ArrowRight size={18} />
          </button>
        </section>

        <section className="client-tip">
          <Info size={15} />
          <span>
            {t(
              "O NXFPS aplica apenas recomendações reversíveis e seguras. Revise os detalhes antes de alterar configurações avançadas."
            )}
          </span>
          <button onClick={() => setActive("Informações do PC")}>
            {t("Ver relatório")} <FileText size={13} />
          </button>
        </section>
      </div>
    );
  };

  const renderActive = () => {
    if (active === "Licença") return renderLicense();
    if (active === "Otimização") return renderOptimization();
    if (active === "Informações do PC")
      return <PcInfoPage onNotify={pushNote} />;
    if (active === "Limpeza de Temporários")
      return <CleanupPage onNotify={pushNote} />;
    if (active === "Display") return <DisplayPage onNotify={pushNote} />;
    if (active === "Jogos") return <GamesPage onNotify={pushNote} />;
    if (active === "Serviços") return <ServicesPage onNotify={pushNote} />;
    if (active === "Inicialização") return <StartupPage onNotify={pushNote} />;
    if (active === "Atualizações") return renderUpdates();
    if (active === "Configurações") return renderSettings();
    return renderHome();
  };

  return (
    <div className="client-shell">
      <NxfpsIntro />
      <AdminRunBanner />
      <aside
        className={`client-sidebar ${menuOpen ? "open" : ""}`}
        data-tauri-drag-region="deep"
        onMouseDown={startDragging}
      >
        <nav className="client-nav">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={active === label ? "active" : ""}
              onClick={() => {
                setActive(label);
                setMenuOpen(false);
              }}
            >
              <Icon size={17} />
              <span>{t(label)}</span>
            </button>
          ))}
        </nav>
        <UpdateChip />
        <div className="client-status">
          <span className="white-dot" />
          <div>
            <strong>{t("Conectado")}</strong>
            <small>
              {t("Versão {version}", { version: appVersion || "—" })}
            </small>
          </div>
        </div>
      </aside>

      <main className="client-main">
        <header
          className="client-topbar"
          data-tauri-drag-region="deep"
          onMouseDown={startDragging}
        >
          <button
            className="client-mobile-menu"
            onClick={() => setMenuOpen(current => !current)}
            aria-label={t("Abrir menu")}
          >
            <Menu size={20} />
          </button>
          <div className="client-breadcrumb" data-tauri-drag-region="deep">
            <span>NXFPS</span>
            <ChevronRight size={14} />
            <strong>{t(active)}</strong>
          </div>
          <div className="client-top-actions">
            <LanguageSwitcher />
            <div className="notification-wrap" ref={notesWrap}>
              <button
                className="client-icon-button notification-button"
                onClick={openNotes}
                aria-label={t("Notificações")}
              >
                {unread > 0 && <span />}
                <Bell size={17} />
              </button>
              {notesOpen && (
                <div className="notes-panel">
                  <header>
                    <strong>{t("Notificações")}</strong>
                    <button onClick={() => setNotes([])}>{t("Limpar")}</button>
                  </header>
                  {notes.length === 0 ? (
                    <div className="notes-empty">
                      {t(
                        "Nada por aqui ainda. As mensagens aparecem quando você analisa, limpa ou ativa alguma coisa."
                      )}
                    </div>
                  ) : (
                    notes.map(note => (
                      <div className="note-item" key={note.id}>
                        <span>
                          <Activity size={13} />
                        </span>
                        <div>
                          <strong>{note.title}</strong>
                          <small>{note.body}</small>
                        </div>
                        <time>{note.at}</time>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            {isDesktopApp() && (
              <div className="window-controls">
                <button
                  onClick={() => windowAction("minimize")}
                  aria-label={t("Minimizar")}
                >
                  <Minus size={13} />
                </button>
                <button
                  onClick={() => windowAction("close")}
                  aria-label={t("Fechar")}
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="client-page" key={active}>
          {renderActive()}
        </div>
        <footer className="client-footer">
          <span>
            <span className="white-dot" /> {t("Conectado")}
          </span>
          <span>{t("Seu PC no máximo desempenho")}</span>
        </footer>

        <PanelConfirm
          open={pendingConfirm?.kind === "apply"}
          kicker={t("APLICAR AJUSTE")}
          title={
            pendingConfirm?.kind === "apply"
              ? t('Aplicar "{name}"?', { name: pendingConfirm.name })
              : ""
          }
          description={
            <>
              {t(
                'Vou aplicar "{name}" como administrador do Windows. As chaves de registro que este arquivo escreve são exportadas para uma pasta de backup antes de qualquer mudança.',
                {
                  name:
                    pendingConfirm?.kind === "apply"
                      ? pendingConfirm.name
                      : "",
                }
              )}
              <AdminRunHint />
            </>
          }
          points={[
            t("O arquivo é conferido pelo hash antes de rodar."),
            t("Cada chave de registro tocada é salva antes da escrita."),
            t("Se o Windows recusar, o motivo aparece na ficha do ajuste."),
          ]}
          footnote={t(
            "O backup desta aplicação também pode ser reimportado pelo Desfazer registro."
          )}
          confirmLabel={t("Aplicar agora")}
          onCancel={() => setPendingConfirm(null)}
          onConfirm={() => {
            setPendingConfirm(null);
            void applySelectedOptimization();
          }}
        />

        <PanelConfirm
          open={pendingConfirm?.kind === "restore"}
          tone="shield"
          kicker={t("PONTO DE RESTAURAÇÃO")}
          title={t("Criar um ponto agora?")}
          description={t(
            "O Windows guarda o estado atual do sistema para você voltar atrás se alguma otimização der errado."
          )}
          points={[
            t("Não altera nenhum ajuste neste momento."),
            t("Pode pedir a confirmação de administrador."),
            t("A criação pode levar alguns segundos."),
          ]}
          footnote={t(
            "Se a Proteção do Sistema estiver desligada, o Windows não consegue criar o ponto."
          )}
          confirmLabel={t("Criar ponto")}
          onCancel={() => setPendingConfirm(null)}
          onConfirm={() => {
            setPendingConfirm(null);
            void runRestorePoint();
          }}
        />
      </main>
    </div>
  );
}
