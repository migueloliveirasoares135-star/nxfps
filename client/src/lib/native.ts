// Ponte entre as páginas do painel e os comandos Rust. No preview web (sem __TAURI_INTERNALS__)
// cada leitura devolve dados de demonstração e cada ação responde com um aviso, nunca com um
// número inventado apresentado como real.
import { invoke } from "@tauri-apps/api/core";
import { ADMIN_RUN_DETAIL, ADMIN_RUN_TITLE, withAdminRun } from "./adminRun";
import { isDesktopApp } from "./desktopExecutor";

export const nativeAvailable = isDesktopApp();
export const WEB_ONLY = "Esta ação só executa no aplicativo Windows.";

export type SystemInfo = {
  cpuName: string;
  cpuCores: number;
  cpuThreads: number;
  cpuMaxMhz: number;
  gpuName: string;
  gpuVendor: string;
  gpuDriver: string;
  gpuVramMb: number;
  ramTotalMb: number;
  ramModules: number;
  ramSpeedMhz: number;
  diskFreeMb: number;
  diskTotalMb: number;
  diskFreeAllMb: number;
  diskTotalAllMb: number;
  manufacturer: string;
  model: string;
  biosVendor: string;
  biosVersion: string;
  osName: string;
  osVersion: string;
  osBuild: string;
  osArch: string;
  uptimeSeconds: number;
};

export type LiveUsage = {
  cpuPercent: number;
  ramUsedMb: number;
  ramTotalMb: number;
  ramPercent: number;
  diskPercent: number;
  diskFreeMb: number;
  diskTotalMb: number;
};
export type DisplayInfo = {
  width: number;
  height: number;
  refreshHz: number;
  bitsPerPel: number;
  mode: string;
  gpu: string;
  monitor: string;
};
export type VibranceStatus = {
  available: boolean;
  percent: number;
  minLevel: number;
  maxLevel: number;
  reason: string;
};
export type ProfileItem = {
  label: string;
  note: string;
  current: string;
  wanted: string;
  applied: boolean;
};
export type ProfileStatus = {
  vendor: string;
  gpuName: string;
  available: boolean;
  items: ProfileItem[];
  appliedCount: number;
  canUndo: boolean;
  amdSteps: string[];
  reason: string;
  stopped?: boolean;
};
export type ServiceRow = {
  name: string;
  displayName: string;
  before: string;
  after: string;
  result: string;
};
export type ServiceReport = {
  canceled: boolean;
  stopped?: boolean;
  services: ServiceRow[];
};
export type StartupApp = {
  id: string;
  name: string;
  command: string;
  location: string;
  enabled: boolean;
  requiresAdmin: boolean;
};
export type StartupReport = { apps: StartupApp[] };
export type StartupToggleResult = {
  ok: boolean;
  canceled: boolean;
  message: string;
};
export type CacheItem = {
  name: string;
  path: string;
  files: number;
  bytes: number;
};
export type GpuStatus = {
  vendor: string;
  name: string;
  percent: number;
  tempC: number;
  memUsedMb: number;
  memTotalMb: number;
  fanPercent: number;
  source: string;
};
export type FiveMInfo = {
  installed: boolean;
  rootPath: string;
  dataPath: string;
  exePath: string;
  cacheBytes: number;
  caches: CacheItem[];
};
export type CleanupGroup = {
  id: string;
  present: boolean;
  files: number;
  bytes: number;
  freedBytes: number;
};
export type CleanupReport = {
  groups: CleanupGroup[];
  totalBytes: number;
  stopped?: boolean;
};
export type RestorePoint = {
  created: boolean;
  canceled: boolean;
  detail: string;
};
/** Estado relido do Windows para o card "Saúde do PC". `null` é "não deu para ler". */
export type TuningState = {
  scheme: string | null;
  svchostKb: number | null;
  keyboardDelay: string | null;
  keyboardSpeed: string | null;
  mouseSpeed: string | null;
  mouseThreshold1: string | null;
};

const DEMO_SYSTEM_INFO: SystemInfo = {
  cpuName: "Intel Core i5-10400F",
  cpuCores: 6,
  cpuThreads: 12,
  cpuMaxMhz: 2900,
  gpuName: "NVIDIA GeForce GTX 1660",
  gpuVendor: "NVIDIA",
  gpuDriver: "552.44",
  gpuVramMb: 6144,
  ramTotalMb: 16384,
  ramModules: 2,
  ramSpeedMhz: 2667,
  diskFreeMb: 188_416,
  diskTotalMb: 476_156,
  diskFreeAllMb: 188_416,
  diskTotalAllMb: 953_208,
  manufacturer: "Dell Inc.",
  model: "OptiPlex 3080",
  biosVendor: "Dell Inc.",
  biosVersion: "1.14.2",
  osName: "Microsoft Windows 11 Pro",
  osVersion: "23H2",
  osBuild: "22631",
  osArch: "64 bits",
  uptimeSeconds: 5_400,
};

const DEMO_USAGE: LiveUsage = {
  cpuPercent: 9,
  ramUsedMb: 5_120,
  ramTotalMb: 16_384,
  ramPercent: 31,
  diskPercent: 62,
  diskFreeMb: 188_416,
  diskTotalMb: 476_156,
};

const DEMO_GPU: GpuStatus = {
  vendor: "NVIDIA",
  name: "NVIDIA GeForce GTX 1660",
  percent: 12,
  tempC: 46,
  memUsedMb: 1_024,
  memTotalMb: 6_144,
  fanPercent: 34,
  source: "demo",
};

const DEMO_DISPLAY: DisplayInfo = {
  width: 1920,
  height: 1080,
  refreshHz: 144,
  bitsPerPel: 32,
  mode: "1920 x 1080 x 32768 colores (144 Hz)",
  gpu: "NVIDIA GeForce GTX 1660",
  monitor: 'MONITOR 24" 144Hz',
};

const DEMO_SERVICES: ServiceRow[] = [
  {
    name: "DiagTrack",
    displayName: "Connected User Experiences and Telemetry",
    before: "Stopped",
    after: "Stopped",
    result: "seen",
  },
  {
    name: "SysMain",
    displayName: "SysMain",
    before: "Running",
    after: "Running",
    result: "seen",
  },
  {
    name: "WSearch",
    displayName: "Windows Search",
    before: "Running",
    after: "Running",
    result: "seen",
  },
];

const DEMO_STARTUP: StartupApp[] = [
  {
    id: "demo:discord",
    name: "Discord",
    command:
      '"C:\\Users\\voce\\AppData\\Local\\Discord\\Update.exe" --processStart Discord.exe',
    location: "user",
    enabled: true,
    requiresAdmin: false,
  },
  {
    id: "demo:steam",
    name: "Steam",
    command: '"C:\\Program Files (x86)\\Steam\\steam.exe" -silent',
    location: "machine",
    enabled: true,
    requiresAdmin: true,
  },
  {
    id: "demo:spotify",
    name: "Spotify",
    command:
      '"C:\\Users\\voce\\AppData\\Roaming\\Spotify\\Spotify.exe" --autostart',
    location: "startup-user",
    enabled: false,
    requiresAdmin: false,
  },
];

const DEMO_FIVEM: FiveMInfo = {
  installed: true,
  rootPath: "C:\\Users\\you\\AppData\\Local\\FiveM",
  dataPath: "C:\\Users\\you\\AppData\\Local\\FiveM\\FiveM.app\\data",
  exePath: "C:\\Users\\you\\AppData\\Local\\FiveM\\FiveM.app\\FiveM.exe",
  cacheBytes: 1_403_000_000,
  caches: [
    { name: "cache", path: "", files: 284, bytes: 634_000_000 },
    { name: "server-cache", path: "", files: 512, bytes: 488_000_000 },
    { name: "blob_cache_1", path: "", files: 96, bytes: 281_000_000 },
  ],
};

const DEMO_TUNING: TuningState = {
  scheme: "Equilibrado",
  svchostKb: 2 * 1024 * 1024,
  keyboardDelay: "1",
  keyboardSpeed: "31",
  mouseSpeed: "1",
  mouseThreshold1: "6",
};

export const CLEANUP_GROUPS: { id: string; label: string; hint: string }[] = [
  { id: "temp-user", label: "Arquivos temporários do usuário", hint: "%TEMP%" },
  {
    id: "temp-local",
    label: "Temporários locais",
    hint: "AppData\\Local\\Temp",
  },
  {
    id: "temp-windows",
    label: "Temporários do Windows",
    hint: "C:\\Windows\\Temp (pede administrador)",
  },
  { id: "inet-cache", label: "Cache de internet", hint: "INetCache" },
  { id: "thumbs", label: "Miniaturas do Explorer", hint: "*.db de cache" },
  { id: "crash-dumps", label: "Despejos de erro", hint: "CrashDumps" },
  {
    id: "error-reports",
    label: "Relatórios do Windows (WER)",
    hint: "ReportQueue",
  },
  { id: "recycle-bin", label: "Lixeira", hint: "Esvazia a lixeira" },
];

/**
 * Última leitura que já veio do Windows. Trocar de página não pode deixar a tela em branco
 * enquanto o PowerShell responde de novo: as páginas começam daqui e atualizam em seguida.
 */
type Slot<T> = { value: T | null; at?: number; pending?: Promise<T> };

/**
 * Última leitura, reaproveitada por até `ttl` ms. Cada chamada daqui custa um PowerShell novo
 * (1–2 s); sem isso, toda troca de aba pagava esse preço de novo mesmo com o dado na mão. Duas
 * telas pedindo ao mesmo tempo também dividem a mesma chamada, em vez de abrir dois processos.
 */
function remember<T>(
  store: Slot<T>,
  run: () => Promise<T>,
  ttl = 60_000
): Promise<T> {
  if (
    store.value !== null &&
    store.at !== undefined &&
    Date.now() - store.at < ttl
  )
    return Promise.resolve(store.value);
  if (store.pending) return store.pending;
  const pending = run()
    .then(value => {
      store.value = value;
      store.at = Date.now();
      return value;
    })
    .finally(() => {
      store.pending = undefined;
    });
  store.pending = pending;
  return pending;
}

const infoCache: Slot<SystemInfo> = { value: null };
const displayCache: Slot<DisplayInfo> = { value: null };
const servicesCache: Slot<ServiceReport> = { value: null };
const fiveMCache: Slot<FiveMInfo> = { value: null };
const gpuCache: Slot<GpuStatus> = { value: null };

export const peekSystemInfo = () => infoCache.value;
export const peekDisplayInfo = () => displayCache.value;
export const peekServices = () => servicesCache.value;
export const peekFiveM = () => fiveMCache.value;
export const peekGpuStatus = () => gpuCache.value;

export function readSystemInfo(): Promise<SystemInfo> {
  return remember(infoCache, () =>
    nativeAvailable
      ? invoke<SystemInfo>("get_system_info")
      : Promise.resolve(DEMO_SYSTEM_INFO)
  );
}

export function readLiveUsage(): Promise<LiveUsage> {
  return nativeAvailable
    ? invoke<LiveUsage>("get_live_usage")
    : Promise.resolve(DEMO_USAGE);
}

// `null` quando o driver não expõe nada: a tela mostra "—" em vez de inventar 0 °C.
export function readGpuStatus(): Promise<GpuStatus | null> {
  if (!nativeAvailable) return Promise.resolve(DEMO_GPU);
  // Sem TTL: os anéis perguntam de 4 em 4 s e o número precisa ser o de agora. O que se aproveita
  // é a chamada em voo, para dois cartões não abrirem dois `nvidia-smi` ao mesmo tempo.
  return remember(gpuCache, () => invoke<GpuStatus>("get_gpu_status"), 0).catch(
    () => gpuCache.value
  );
}

export function readDisplayInfo(): Promise<DisplayInfo> {
  // Resolução e taxa só mudam quando o cliente mexe no Windows: cinco minutos de validade.
  return remember(
    displayCache,
    () =>
      nativeAvailable
        ? invoke<DisplayInfo>("get_display_info")
        : Promise.resolve(DEMO_DISPLAY),
    300_000
  );
}

const NO_VIBRANCE: VibranceStatus = {
  available: false,
  percent: 50,
  minLevel: 0,
  maxLevel: 0,
  reason: "Digital Vibrance só existe em placas NVIDIA",
};
const vibranceCache: Slot<VibranceStatus> = { value: null };

export const peekVibrance = () => vibranceCache.value;

/**
 * `available: false` não é um erro: em AMD e Intel não existe Digital Vibrance, e a tela esconde
 * o controle em vez de mostrar um slider que não faria nada.
 */
export function readVibrance(): Promise<VibranceStatus> {
  if (!nativeAvailable) return Promise.resolve(NO_VIBRANCE);
  return remember(
    vibranceCache,
    () => invoke<VibranceStatus>("vibrance_status"),
    30_000
  ).catch(() => vibranceCache.value ?? NO_VIBRANCE);
}

export function applyVibrance(percent: number): Promise<VibranceStatus> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<VibranceStatus>("set_vibrance", {
    percent: Math.round(percent),
  }).then(value => {
    vibranceCache.value = value;
    vibranceCache.at = Date.now();
    return value;
  });
}

const NO_PROFILE: ProfileStatus = {
  vendor: "desconhecido",
  gpuName: "",
  available: false,
  items: [],
  appliedCount: 0,
  canUndo: false,
  amdSteps: [],
  reason: "O perfil 3D só existe dentro do app instalado",
};
const profileCache: Slot<ProfileStatus> = { value: null };

export const peekProfile = () => profileCache.value;

/** `available: false` é o caso AMD/Intel e o do preview web: a tela mostra o motivo, não um erro. */
export function readProfile(): Promise<ProfileStatus> {
  if (!nativeAvailable) return Promise.resolve(NO_PROFILE);
  // A leitura abre a NVAPI e pergunta a marca da placa por PowerShell: 30 s de validade deixam a
  // aba Placa de vídeo e a rodada automática instantâneas depois da primeira leitura.
  return remember(
    profileCache,
    () => invoke<ProfileStatus>("gpu_profile_status"),
    30_000
  ).catch(() => profileCache.value ?? NO_PROFILE);
}

function rememberProfile(value: ProfileStatus): ProfileStatus {
  profileCache.value = value;
  profileCache.at = Date.now();
  return value;
}

export function applyProfile(): Promise<ProfileStatus> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<ProfileStatus>("gpu_profile_apply").then(rememberProfile);
}

export function undoProfile(): Promise<ProfileStatus> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<ProfileStatus>("gpu_profile_undo").then(rememberProfile);
}

export function readServices(fresh = false): Promise<ServiceReport> {
  if (!nativeAvailable)
    return Promise.resolve({ canceled: false, services: DEMO_SERVICES });
  if (fresh)
    return invoke<ServiceReport>("list_services").then(rememberServices);
  return remember(servicesCache, () => invoke<ServiceReport>("list_services"));
}

function rememberServices(value: ServiceReport) {
  servicesCache.value = value;
  servicesCache.at = Date.now();
  return value;
}

export function repairServices(): Promise<ServiceReport> {
  if (!nativeAvailable)
    return Promise.resolve({
      canceled: false,
      services: DEMO_SERVICES.map(row => ({ ...row, result: "seen" })),
    });
  return withAdminRun(ADMIN_RUN_TITLE, ADMIN_RUN_DETAIL, () =>
    invoke<ServiceReport>("fix_services")
  );
}

export function readStartupApps(): Promise<StartupReport> {
  if (!nativeAvailable) return Promise.resolve({ apps: DEMO_STARTUP });
  return invoke<StartupReport>("list_startup_apps");
}

export function writeStartupApp(
  id: string,
  enabled: boolean
): Promise<StartupToggleResult> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<StartupToggleResult>("set_startup_app", { id, enabled });
}

export function readFiveM(): Promise<FiveMInfo> {
  // 30 s: a pasta do FiveM aparece uma vez na aba Jogos e a rodada automática lê o mesmo dado.
  return remember(
    fiveMCache,
    () =>
      nativeAvailable
        ? invoke<FiveMInfo>("get_fivem_info")
        : Promise.resolve(DEMO_FIVEM),
    30_000
  );
}

/** Leitura para o card "Saúde do PC". Falha vira estado vazio, nunca um erro na tela. */
export function readTuningState(): Promise<TuningState> {
  if (!nativeAvailable) return Promise.resolve(DEMO_TUNING);
  return invoke<TuningState>("read_tuning_state").catch(() => ({
    scheme: null,
    svchostKb: null,
    keyboardDelay: null,
    keyboardSpeed: null,
    mouseSpeed: null,
    mouseThreshold1: null,
  }));
}

export function openFiveM(connect?: string): Promise<void> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<void>("launch_fivem", {
    target: { id: "launch", connect: connect || null },
  });
}

export function eraseFiveMCache(id: string): Promise<{
  freedBytes: number;
  groups: { name: string; removed: number; freedBytes: number }[];
}> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke("clear_fivem_cache", { target: { id } });
}

export function measureTempFiles(ids: string[]): Promise<CleanupReport> {
  if (!nativeAvailable) {
    const groups = ids.map((id, index) => ({
      id,
      present: index !== 2,
      files: 120 + index * 37,
      bytes: 38_000_000 * (index + 1),
      freedBytes: 0,
    }));
    return Promise.resolve({
      groups,
      totalBytes: groups.reduce((sum, group) => sum + group.bytes, 0),
    });
  }
  return invoke<CleanupReport>("scan_temp_files", { ids });
}

export function eraseTempFiles(ids: string[]): Promise<CleanupReport> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<CleanupReport>("clean_temp_files", { request: { ids } });
}

export function readAutostart(): Promise<boolean> {
  if (!nativeAvailable) return Promise.resolve(false);
  return invoke<boolean>("get_autostart");
}

export function writeAutostart(enabled: boolean): Promise<boolean> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<boolean>("set_autostart", { enabled });
}

export function createRestorePoint(): Promise<RestorePoint> {
  if (!nativeAvailable) return Promise.reject(new Error(WEB_ONLY));
  return invoke<RestorePoint>("create_restore_point");
}

export function formatBytes(value: number | undefined | null): string {
  if (!value || value < 0) return "0 MB";
  const mb = value / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(1).replace(".", ",")} GB`;
  if (mb >= 1) return `${Math.round(mb)} MB`;
  return `${Math.max(1, Math.round(value / 1024))} KB`;
}

export function formatUptime(seconds: number | undefined | null): string {
  const total = Math.max(0, Math.floor(seconds ?? 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes}min`;
  return `${minutes}min`;
}
