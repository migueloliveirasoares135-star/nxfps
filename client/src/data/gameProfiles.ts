import {
  optimizationManifest,
  type OptimizationAsset,
} from "./optimizationManifest";

// Perfis por jogo: cada preset é uma lista enxuta de ajustes já aprovados no
// catálogo. A placa de vídeo e a quantidade de RAM decidem o que entra e o que
// fica de fora antes de a tela mostrar a lista para o cliente.

export type GameProfileIcon =
  | "fivem"
  | "fortnite"
  | "valorant"
  | "cs2"
  | "roblox"
  | "minecraft"
  | "freefire";

export type GameProfile = {
  id: string;
  name: string;
  kicker: string;
  tagline: string;
  icon: GameProfileIcon;
  /** Ids do catálogo aprovado (ordem de aplicação). */
  ids: string[];
  /** Inclui o arquivo de limiar do svchost adequado à RAM do PC. */
  ramTuning: boolean;
};

/** Ajustes que só têm efeito em placa NVIDIA (mesma lista da passada automática). */
export const NVIDIA_ONLY_IDS = [
  "nvidia-gpu-latency-reg",
  "26-otimizar-gpu-reg",
];

// Ordem: primeiro o que prepara o Windows e a resposta do sistema, depois GPU,
// energia, rede e input. Nada de storage/HDD/SSD aqui: muda por PC e já fica
// coberto por "Otimiza tudo".
const FPS_CORE = [
  "16-desativar-game-dvr-reg",
  "19-desativar-gamedvr-appcapture-reg",
  "01-desativar-gamedvr-bat",
  "04-game-fluidity-bat",
  "06-prioridade-de-jogos-bat",
  "27-power-throttling-off-reg",
  "28-prioridade-maxima-para-jogos-reg",
  "32-gpu-mmcss-gamemode-priority-reg",
  "33-gpu-scheduler-mode-reg",
  "12-aumentar-prioridade-da-gpu-e-renderizacao-reg",
  "14-configurar-escalonamento-de-baixa-latencia-reg",
  "1-globaltimerresolution-reg",
  "26-otimizar-gpu-reg",
  "nvidia-gpu-latency-reg",
  "instalar-plano-nxfps-bat",
];

const NET_CORE = ["15-clear-dns-cache-ping-improve-cmd"];

const INPUT_BASE = [
  "v3-01-reducao-de-latencia-reg",
  "v3-02-otimizacao-do-teclado-reg",
  "v3-mouse-optimization-reg",
  "v3-disable-accessibility-reg",
  "v3-disable-filter-keys-reg",
  "v3-06-desativar-suspensao-seletiva-usb-reg",
];

// Extras de precisão do mouse que só fazem sentido em FPS tático.
const INPUT_TACTICAL = [
  "v3-mouse-registry-reg",
  "v3-mouse-tracking-reg",
  "v3-mouse-flick-ps1",
];

const WINDOWS_LIGHT = [
  "reduzir-efeitos-visuais-e-animacoes-do-windows-bat",
  "desativar-transparencia-do-windows-bat",
  "ajustar-mascara-de-efeitos-visuais-do-usuario-bat",
  "reduzir-telemetria-do-windows-allowtelemetry-0-bat",
  "desativar-historico-de-atividades-bat",
];

export const GAME_PROFILES: GameProfile[] = [
  {
    id: "fivem",
    name: "FiveM",
    kicker: "GTA RP / CIDADES",
    tagline:
      "Prioridade no processo do FiveM, Game DVR desligado e rede limpa para os servidores.",
    icon: "fivem",
    ids: [
      "nxfps-prioridade-alta-fivem-ps1",
      "v3-fivem-performance-reg",
      ...FPS_CORE,
      ...NET_CORE,
      ...INPUT_BASE,
    ],
    ramTuning: true,
  },
  {
    id: "fortnite",
    name: "Fortnite",
    kicker: "BATTLE ROYALE / UNREAL",
    tagline:
      "FPS estável, Game DVR fora do caminho e input mais direto para build e edição.",
    icon: "fortnite",
    ids: [...FPS_CORE, ...NET_CORE, ...INPUT_BASE],
    ramTuning: true,
  },
  {
    id: "valorant",
    name: "Valorant",
    kicker: "FPS TÁTICO / 5V5",
    tagline:
      "Input mínimo, agendamento de GPU no ponto e resposta do sistema para trocas rápidas.",
    icon: "valorant",
    ids: [...FPS_CORE, ...NET_CORE, ...INPUT_BASE, ...INPUT_TACTICAL],
    ramTuning: true,
  },
  {
    id: "cs2",
    name: "CS2",
    kicker: "FPS TÁTICO / PRECISÃO",
    tagline:
      "Fila de mouse e teclado, timer de alta resolução e CPU prioritária para o servidor.",
    icon: "cs2",
    ids: [...FPS_CORE, ...NET_CORE, ...INPUT_BASE, ...INPUT_TACTICAL],
    ramTuning: true,
  },
  {
    id: "roblox",
    name: "Roblox",
    kicker: "LEVEZA / BAIXO CONSUMO",
    tagline:
      "Menos peso do Windows para sobrar CPU e memória: aparência simples, Game DVR desligado e foco no processo.",
    icon: "roblox",
    ids: [...FPS_CORE, ...WINDOWS_LIGHT, ...NET_CORE, ...INPUT_BASE],
    ramTuning: true,
  },
  {
    id: "minecraft",
    name: "Minecraft",
    kicker: "SANDBOX / SOBREVIVÊNCIA",
    tagline:
      "Menos peso do Windows para o Java respirar: Game DVR desligado, prioridade nos jogos e resposta mais direta do sistema.",
    icon: "minecraft",
    ids: [...FPS_CORE, ...WINDOWS_LIGHT, ...NET_CORE, ...INPUT_BASE],
    ramTuning: true,
  },
  {
    id: "freefire",
    name: "Free Fire",
    kicker: "BATTLE ROYALE / MOBILE",
    tagline:
      "Leveza para o Free Fire no PC: Game DVR desligado, Windows mais leve, rede limpa e prioridade para o jogo.",
    icon: "freefire",
    ids: [...FPS_CORE, ...WINDOWS_LIGHT, ...NET_CORE, ...INPUT_BASE],
    ramTuning: true,
  },
];

type RamTuningTier = { id: string; label: string };

const RAM_TUNING_TIERS: RamTuningTier[] = [
  { id: "1-4gb-ram-reg", label: "4 GB" },
  { id: "2-6gb-ram-reg", label: "6 GB" },
  { id: "3-8gb-ram-reg", label: "8 GB" },
  { id: "4-12gb-ram-reg", label: "12 GB" },
  { id: "5-16gb-ram-reg", label: "16 GB" },
  { id: "6-32gb-ram-reg", label: "32 GB+" },
];

/** Memória instalada arredondada para a capacidade comercial (16, 32...). */
export function nominalRamGb(ramGb: number | undefined): number | null {
  if (!ramGb || !Number.isFinite(ramGb) || ramGb <= 0) return null;
  if (ramGb <= 4.7) return 4;
  if (ramGb <= 6.8) return 6;
  if (ramGb <= 10) return 8;
  if (ramGb <= 14) return 12;
  if (ramGb <= 20) return 16;
  if (ramGb <= 26) return 24;
  if (ramGb <= 40) return 32;
  return Math.round(ramGb);
}

export function ramTuningFor(ramGb: number | undefined): RamTuningTier | null {
  const nominal = nominalRamGb(ramGb);
  if (nominal === null) return null;
  if (nominal <= 4) return RAM_TUNING_TIERS[0];
  if (nominal <= 6) return RAM_TUNING_TIERS[1];
  if (nominal <= 8) return RAM_TUNING_TIERS[2];
  if (nominal <= 12) return RAM_TUNING_TIERS[3];
  if (nominal <= 16) return RAM_TUNING_TIERS[4];
  return RAM_TUNING_TIERS[5];
}

export type HardwareProfile = {
  /** "nvidia" | "amd" | "intel" | "desconhecido" */
  vendor?: string;
  /** RAM total em GB (pode vir com casas decimais, ex.: 15.4). */
  ramGb?: number;
};

export type ResolvedGameProfile = {
  game: GameProfile;
  /** Ajustes aprovados que valem para este PC, na ordem de aplicação. */
  items: OptimizationAsset[];
  /** Ajustes do preset ignorados por serem exclusivos de NVIDIA. */
  excludedByVendor: OptimizationAsset[];
  /** Arquivo de memória escolhido para a RAM detectada (já incluso em items). */
  ramItem: OptimizationAsset | null;
  ramLabel: string;
};

const approvedById = new Map(
  optimizationManifest
    .filter(item => item.approved)
    .map(item => [item.id, item])
);

export function resolveGameProfile(
  game: GameProfile,
  hardware: HardwareProfile
): ResolvedGameProfile {
  const ramTier = game.ramTuning ? ramTuningFor(hardware.ramGb) : null;
  const ids = [...game.ids];
  if (ramTier) ids.push(ramTier.id);

  const items: OptimizationAsset[] = [];
  const excludedByVendor: OptimizationAsset[] = [];
  const seen = new Set<string>();

  for (const id of ids) {
    if (seen.has(id)) continue;
    const item = approvedById.get(id);
    // Id fora do catálogo aprovado nunca entra no perfil.
    if (!item) continue;
    seen.add(id);
    if (NVIDIA_ONLY_IDS.includes(id) && hardware.vendor !== "nvidia") {
      excludedByVendor.push(item);
    } else {
      items.push(item);
    }
  }

  return {
    game,
    items,
    excludedByVendor,
    ramItem: ramTier ? (approvedById.get(ramTier.id) ?? null) : null,
    ramLabel: ramTier?.label ?? "",
  };
}
