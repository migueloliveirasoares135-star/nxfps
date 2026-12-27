import { describe, expect, it } from "vitest";
import { translateBackend } from "./backend";
import { interpolate, type Language, type TranslationParams } from "./core";
import { translations } from "./translations";

function makeT(lang: Exclude<Language, "pt">) {
  return (text: string, params?: TranslationParams) => {
    const entry = translations[text];
    return interpolate(entry?.[lang] ?? text, params);
  };
}

describe("translateBackend", () => {
  it("traduz detalhes dinâmicos do executor", () => {
    expect(translateBackend("Aplicado", "en", makeT("en"))).toBe("Applied");
    expect(
      translateBackend("O Windows devolveu o código 5", "es", makeT("es"))
    ).toBe("Windows devolvió el código 5");
    expect(
      translateBackend(
        "O Windows devolveu o código 5: acesso negado",
        "en",
        makeT("en")
      )
    ).toBe("Windows returned code 5: acesso negado");
    expect(
      translateBackend("Plano de energia ativo: nxFPS MAXIMO", "en", makeT("en"))
    ).toBe("Active power plan: nxFPS MAXIMO");
    expect(
      translateBackend(
        "O registro ficou em 4194304 KB; a RAM pede 8388608 KB.",
        "en",
        makeT("en")
      )
    ).toBe("The registry stayed at 4194304 KB; the RAM requires 8388608 KB.");
    expect(
      translateBackend(
        "SvcHost ajustado para 16 GB e conferido no registro.",
        "es",
        makeT("es")
      )
    ).toBe("SvcHost ajustado a 16 GB y comprobado en el registro.");
    expect(
      translateBackend("Perfil para 16 GB; este PC tem 8 GB", "en", makeT("en"))
    ).toBe("Profile for 16 GB; this PC has 8 GB");
  });

  it("traduz erros com código entre parênteses", () => {
    expect(
      translateBackend(
        "Não foi possível abrir o perfil 3D (código -8)",
        "en",
        makeT("en")
      )
    ).toBe("Could not open the 3D profile (code -8)");
    expect(
      translateBackend(
        "O driver não aplicou a saturação (código 3)",
        "es",
        makeT("es")
      )
    ).toBe("El controlador no aplicó la saturación (código 3)");
  });

  it("mantém o texto original quando não há tradução ou o idioma é PT", () => {
    const raw = "Mensagem desconhecida do backend";
    expect(translateBackend(raw, "en", makeT("en"))).toBe(raw);
    const pt = (text: string, params?: TranslationParams) =>
      interpolate(text, params);
    expect(translateBackend("Aplicado", "pt", pt)).toBe("Aplicado");
  });
});
