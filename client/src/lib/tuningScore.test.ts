import { describe, expect, it } from "vitest";
import { schemeName, scoreTuning, type TuningInputs } from "./tuningScore";

const profile = (overrides: Partial<TuningInputs["profile"]> = {}) => ({
  vendor: "nvidia",
  gpuName: "GeForce RTX 3060",
  available: true,
  items: Array.from({ length: 6 }, (_, index) => ({
    label: `ajuste ${index}`,
    note: "",
    current: "",
    wanted: "",
    applied: true,
  })),
  appliedCount: 6,
  canUndo: true,
  amdSteps: [],
  reason: "",
  ...overrides,
});

const tuned = (): TuningInputs => ({
  tuning: {
    scheme:
      "GUID do Esquema de Energia: 62da500e-612b-40af-adce-374a1fb19d14  (nxFPS MAXIMO)",
    svchostKb: 8 * 1024 * 1024,
    keyboardDelay: "0",
    keyboardSpeed: "31",
    mouseSpeed: "0",
    mouseThreshold1: "0",
  },
  ramTotalMb: 8 * 1024,
  profile: profile(),
  services: {
    canceled: false,
    services: [
      {
        name: "SysMain",
        displayName: "SysMain",
        before: "Running",
        after: "Running",
        result: "seen",
      },
      {
        name: "TBS",
        displayName: "TBS",
        before: "Running",
        after: "Running",
        result: "seen",
      },
    ],
  },
  tempBytes: 120 * 1024 * 1024,
});

describe("scoreTuning", () => {
  it("PC todo ajustado chega a 100", () => {
    const result = scoreTuning(tuned());
    expect(result.score).toBe(100);
    expect(result.checks).toHaveLength(6);
    expect(result.checks.every(check => check.ratio === 1)).toBe(true);
  });

  it("Windows de fábrica fica baixo e mostra Equilibrado", () => {
    const result = scoreTuning({
      ...tuned(),
      tuning: {
        scheme:
          "GUID do Esquema de Energia: 381b4222-f694-41f0-9685-ff5bb260df2e  (Equilibrado)",
        svchostKb: null,
        keyboardDelay: "1",
        keyboardSpeed: "31",
        mouseSpeed: "1",
        mouseThreshold1: "6",
      },
      tempBytes: 2 * 1024 * 1024 * 1024,
    });
    expect(result.score).toBeLessThan(50);
    expect(result.checks.find(check => check.id === "power")?.value).toBe(
      "Equilibrado"
    );
    expect(result.checks.find(check => check.id === "svchost")?.value).toBe(
      "padrão do Windows"
    );
    expect(result.checks.find(check => check.id === "input")?.value).toBe(
      "1 de 4"
    );
  });

  it("placa sem leitura sai da conta em vez de zerar a nota", () => {
    const result = scoreTuning(
      tunedWith({
        profile: profile({ available: false, appliedCount: 0, vendor: "amd" }),
      })
    );
    expect(result.score).toBe(100);
    const gpu = result.checks.find(check => check.id === "gpu");
    expect(gpu?.countable).toBe(false);
    expect(gpu?.value).toBe("manual (AMD)");
  });

  it("SvcHost de outro tamanho de RAM não passa", () => {
    const result = scoreTuning({
      ...tuned(),
      ramTotalMb: 16 * 1024,
      tuning: { ...tuned().tuning, svchostKb: 8 * 1024 * 1024 },
    });
    const svchost = result.checks.find(check => check.id === "svchost");
    expect(svchost?.ratio).toBe(0);
    expect(svchost?.hint).toContain("{ramGb}");
    expect(svchost?.hintParams?.ramGb).toBe(16);
  });

  it("serviço parado dá crédito parcial", () => {
    const result = scoreTuning({
      ...tuned(),
      services: {
        canceled: false,
        services: [
          {
            name: "SysMain",
            displayName: "SysMain",
            before: "Running",
            after: "Running",
            result: "seen",
          },
          {
            name: "TBS",
            displayName: "TBS",
            before: "Stopped",
            after: "Stopped",
            result: "seen",
          },
        ],
      },
    });
    const services = result.checks.find(check => check.id === "services");
    expect(services?.ratio).toBe(0.5);
    expect(services?.value).toBe("1 parado(s)");
    expect(result.score).toBeLessThan(100);
  });

  it("input lag pela metade conta metade do peso", () => {
    const result = scoreTuning({
      ...tuned(),
      tuning: { ...tuned().tuning, mouseSpeed: "1", mouseThreshold1: "6" },
    });
    const input = result.checks.find(check => check.id === "input");
    expect(input?.ratio).toBe(0.5);
    expect(input?.value).toBe("2 de 4");
  });
});

describe("schemeName", () => {
  it("extrai o nome entre parênteses", () => {
    expect(schemeName("GUID do Esquema de Energia: 123  (nxFPS MAXIMO)")).toBe(
      "nxFPS MAXIMO"
    );
  });

  it("sem parênteses devolve o texto original", () => {
    expect(schemeName("Equilibrado")).toBe("Equilibrado");
    expect(schemeName(null)).toBe("");
  });
});

function tunedWith(changes: Partial<TuningInputs>): TuningInputs {
  return { ...tuned(), ...changes };
}
