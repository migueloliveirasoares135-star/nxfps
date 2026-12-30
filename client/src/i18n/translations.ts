import type { Language } from "./core";

export type TranslationEntry = Record<Exclude<Language, "pt">, string>;
export type TranslationDictionary = Record<string, TranslationEntry>;

import { activationTranslations } from "./dict/activation";
import { panelTranslations } from "./dict/panel";
import { panelAccountTranslations } from "./dict/panel-account";
import { inventoryTranslations } from "./dict/inventory";
import { optimizeTranslations } from "./dict/optimize";
import { executorTranslations } from "./dict/executor";
import { errorsTranslations } from "./dict/errors";
import { pagesTranslations } from "./dict/pages";
import { pagesMiscTranslations } from "./dict/pages-misc";
import { displayTranslations } from "./dict/display";
import { pcInfoTranslations } from "./dict/pc-info";
import { manifestTranslations } from "./dict/manifest";
import { gameProfilesTranslations } from "./dict/game-profiles";

export const translations: TranslationDictionary = {
  ...activationTranslations,
  ...panelTranslations,
  ...panelAccountTranslations,
  ...inventoryTranslations,
  ...optimizeTranslations,
  ...executorTranslations,
  ...errorsTranslations,
  ...pagesTranslations,
  ...pagesMiscTranslations,
  ...displayTranslations,
  ...pcInfoTranslations,
  ...manifestTranslations,
  ...gameProfilesTranslations,
};
