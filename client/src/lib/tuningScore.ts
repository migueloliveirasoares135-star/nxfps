import type { ProfileStatus, ServiceReport, TuningState } from "@/lib/native";

// Nota de ajustes, não de FPS: só entra checagem que o painel consegue reler do Windows.
// AMD/Intel e o Preview não expõem o perfil 3D, então o item sai da conta em vez de zerar.
export type TuningCheckId =
  | "power"
  | "gpu"
  | "svchost"
  | "services"
  | "temp"
  | "input";

export type TuningCheck = {
  id: TuningCheckId;
  label: string;
  hint: string;
  hintParams?: Record<string, string | number>;
  value: string;
  valueKey?: string;
  valueParams?: Record<string, string | number>;
  weight: number;
  ratio: number;
  countable: boolean;
};

export type TuningScore = {
  score: number;
  checks: TuningCheck[];
};

export type TuningInputs = {
  tuning: TuningState;
  ramTotalMb: number;
  profile: ProfileStatus;
  services: ServiceReport;
  tempBytes: number;
};

const WEIGHTS: Record<TuningCheckId, number> = {
  power: 24,
  gpu: 20,
  svchost: 16,
  services: 16,
  temp: 12,
  input: 12,
};

const KB_PER_GB = 1024 * 1024;
const TEMP_OK_BYTES = 512 * 1024 * 1024;
const TEMP_FULL_BYTES = 3 * 1024 * 1024 * 1024;

// Valores que o pacote de input lag escreve (resources/optimizations/input-lag).
const INPUT_VALUES = [
  { key: "keyboardDelay", wanted: "0" },
  { key: "keyboardSpeed", wanted: "31" },
  { key: "mouseSpeed", wanted: "0" },
  { key: "mouseThreshold1", wanted: "0" },
] as const;

/** "GUID do Esquema de Energia: ... (nxFPS MAXIMO)" vira "nxFPS MAXIMO". */
export function schemeName(text: string | null | undefined): string {
  const match = text?.match(/\(([^)]+)\)/);
  return (match?.[1] ?? text ?? "").trim();
}

function sizeLabel(bytes: number): string {
  const mb = Math.max(0, bytes) / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(1).replace(".", ",")} GB`;
  return `${Math.round(mb)} MB`;
}

function tempRatio(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= TEMP_OK_BYTES) return 1;
  if (bytes >= TEMP_FULL_BYTES) return 0;
  return (TEMP_FULL_BYTES - bytes) / (TEMP_FULL_BYTES - TEMP_OK_BYTES);
}

export function scoreTuning(input: TuningInputs): TuningScore {
  const ramGb = Math.max(0, Math.round(input.ramTotalMb / 1024));
  const expectedKb = ramGb * KB_PER_GB;
  const plan = schemeName(input.tuning.scheme);
  const gpu = input.profile;

  const gpuCountable = gpu.available && gpu.items.length > 0;
  const serviceRows = input.services.services.filter(
    row => row.after !== "Absent"
  );
  const running = serviceRows.filter(row => row.after === "Running").length;
  const inputMatched = INPUT_VALUES.filter(
    item => (input.tuning[item.key] ?? "").trim() === item.wanted
  ).length;
  const inputCountable = INPUT_VALUES.some(item =>
    Boolean(input.tuning[item.key])
  );

  const gpuValue = gpuCountable
    ? `${gpu.appliedCount} de ${gpu.items.length}`
    : gpu.vendor === "amd"
      ? "manual (AMD)"
      : gpu.vendor === "intel"
        ? "manual (Intel)"
        : "só no aplicativo";
  const svchostValue = input.tuning.svchostKb
    ? `${Math.round(input.tuning.svchostKb / KB_PER_GB)} GB`
    : "padrão do Windows";
  const stoppedCount = serviceRows.length - running;
  const servicesValue = serviceRows.length
    ? running === serviceRows.length
      ? "todos rodando"
      : `${stoppedCount} parado(s)`
    : "sem leitura";
  const inputValue =
    inputMatched === INPUT_VALUES.length
      ? "aplicado"
      : inputMatched > 0
        ? `${inputMatched} de ${INPUT_VALUES.length}`
        : "não aplicado";

  const checks: TuningCheck[] = [
    {
      id: "power",
      label: "Plano de energia",
      hint: "Tempo de resposta e frequência da CPU",
      value: plan || "sem leitura",
      valueKey: plan ? undefined : "sem leitura",
      weight: WEIGHTS.power,
      ratio: plan.toLowerCase().includes("nxfps") ? 1 : 0,
      countable: true,
    },
    {
      id: "gpu",
      label: "Painel da placa",
      hint: "Ajustes 3D no máximo",
      value: gpuValue,
      valueKey: gpuCountable
        ? "{applied} de {total}"
        : gpu.vendor === "amd"
          ? "manual (AMD)"
          : gpu.vendor === "intel"
            ? "manual (Intel)"
            : "só no aplicativo",
      valueParams: gpuCountable
        ? { applied: gpu.appliedCount, total: gpu.items.length }
        : undefined,
      weight: WEIGHTS.gpu,
      ratio: gpuCountable ? gpu.appliedCount / gpu.items.length : 0,
      countable: gpuCountable,
    },
    {
      id: "svchost",
      label: "SvcHost",
      hint: "Limite igual à RAM instalada ({ramGb} GB)",
      hintParams: { ramGb },
      value: svchostValue,
      valueKey: input.tuning.svchostKb ? undefined : "padrão do Windows",
      weight: WEIGHTS.svchost,
      ratio: expectedKb > 0 && input.tuning.svchostKb === expectedKb ? 1 : 0,
      countable: true,
    },
    {
      id: "services",
      label: "Serviços do jogo",
      hint: "Serviços que o FiveM usa",
      value: servicesValue,
      valueKey: serviceRows.length
        ? running === serviceRows.length
          ? "todos rodando"
          : "{count} parado(s)"
        : "sem leitura",
      valueParams:
        serviceRows.length && running !== serviceRows.length
          ? { count: serviceRows.length - running }
          : undefined,
      weight: WEIGHTS.services,
      ratio: serviceRows.length ? running / serviceRows.length : 0,
      countable: serviceRows.length > 0,
    },
    {
      id: "temp",
      label: "Temporários",
      hint: "Arquivos descartáveis do seu usuário",
      value: sizeLabel(input.tempBytes),
      weight: WEIGHTS.temp,
      ratio: tempRatio(input.tempBytes),
      countable: true,
    },
    {
      id: "input",
      label: "Input lag",
      hint: "Teclado, mouse e USB",
      value: inputValue,
      valueKey:
        inputMatched === INPUT_VALUES.length
          ? "aplicado"
          : inputMatched > 0
            ? "{matched} de {total}"
            : "não aplicado",
      valueParams:
        inputMatched > 0 && inputMatched < INPUT_VALUES.length
          ? { matched: inputMatched, total: INPUT_VALUES.length }
          : undefined,
      weight: WEIGHTS.input,
      ratio: inputMatched / INPUT_VALUES.length,
      countable: inputCountable,
    },
  ];

  const counted = checks.filter(check => check.countable);
  const total = counted.reduce((sum, check) => sum + check.weight, 0);
  const earned = counted.reduce(
    (sum, check) => sum + check.weight * check.ratio,
    0
  );

  return {
    score: total > 0 ? Math.round((earned / total) * 100) : 0,
    checks,
  };
}
