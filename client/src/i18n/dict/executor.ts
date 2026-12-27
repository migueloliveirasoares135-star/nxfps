import type { TranslationDictionary } from "../translations";

// Mensagens do executor Rust (executor.rs) exibidas com t() na ficha do ajuste, toasts e AdminRunNotice.
export const executorTranslations: TranslationDictionary = {
  // prepare_optimization / gate / verified_file / manifest
  "Manifesto de otimizações inválido": { en: "Invalid optimization manifest", es: "Manifiesto de optimizaciones no válido" },
  "Identificador de otimização inválido": { en: "Invalid optimization identifier", es: "Identificador de optimización no válido" },
  "Otimização não está presente no manifesto autorizado": {
    en: "Optimization is not in the authorized manifest",
    es: "La optimización no está en el manifiesto autorizado",
  },
  "Otimização bloqueada até revisão e aprovação do administrador": {
    en: "Optimization blocked until administrator review and approval",
    es: "Optimización bloqueada hasta revisión y aprobación del administrador",
  },
  "Este script não passou na revisão de allowlist e continua bloqueado": {
    en: "This script did not pass the allowlist review and remains blocked",
    es: "Este script no pasó la revisión de lista blanca y sigue bloqueado",
  },
  "Aprovada; as chaves afetadas são exportadas antes de aplicar": {
    en: "Approved; affected keys are exported before applying",
    es: "Aprobada; las claves afectadas se exportan antes de aplicar",
  },
  "Caminho de otimização inválido": { en: "Invalid optimization path", es: "Ruta de optimización no válida" },
  "A pasta de otimizações não está no instalador": { en: "The optimizations folder is not in the installer", es: "La carpeta de optimizaciones no está en el instalador" },
  "O arquivo da otimização não está no instalador": { en: "The optimization file is not in the installer", es: "El archivo de la optimización no está en el instalador" },
  "O arquivo da otimização está fora da pasta autorizada": {
    en: "The optimization file is outside the authorized folder",
    es: "El archivo de la optimización está fuera de la carpeta autorizada",
  },
  "Não foi possível ler a otimização": { en: "Could not read the optimization", es: "No se pudo leer la optimización" },
  "O arquivo não bate com o manifesto; mudou depois da revisão": {
    en: "The file does not match the manifest; it changed after review",
    es: "El archivo no coincide con el manifiesto; cambió después de la revisión",
  },
  "Não foi possível preparar a rodada de otimização": { en: "Could not prepare the optimization run", es: "No se pudo preparar la pasada de optimización" },
  "Não foi possível achar a pasta local do usuário": { en: "Could not find the user's local folder", es: "No se pudo encontrar la carpeta local del usuario" },
  "Não foi possível localizar as otimizações no instalador": {
    en: "Could not locate the optimizations in the installer",
    es: "No se pudieron localizar las optimizaciones en el instalador",
  },
  "Não foi possível criar a pasta de backup": { en: "Could not create the backup folder", es: "No se pudo crear la carpeta de copia" },

  // profile_skip
  "Script de restauração: não entra na rodada automática": {
    en: "Restore script: not part of the automatic run",
    es: "Script de restauración: no entra en la pasada automática",
  },
  "Não foi possível ler a RAM instalada; perfil pulado": {
    en: "Could not read installed RAM; profile skipped",
    es: "No se pudo leer la RAM instalada; perfil omitido",
  },
  "Ajuste de HDD; o disco do sistema é SSD": { en: "HDD tweak; the system disk is an SSD", es: "Ajuste de HDD; el disco del sistema es SSD" },
  "Ajuste de SSD; o disco do sistema é HDD": { en: "SSD tweak; the system disk is an HDD", es: "Ajuste de SSD; el disco del sistema es HDD" },

  // run_ids / apply_optimizations / undo_optimizations
  "Você não autorizou o administrador do Windows, então nada foi aplicado.": {
    en: "You did not authorize Windows administrator, so nothing was applied.",
    es: "No autorizaste al administrador de Windows, así que no se aplicó nada.",
  },
  "O Windows não confirmou esta otimização": { en: "Windows did not confirm this optimization", es: "Windows no confirmó esta optimización" },
  "Aplicado; não foi possível reler o plano ativo": {
    en: "Applied; could not re-read the active plan",
    es: "Aplicado; no se pudo volver a leer el plan activo",
  },
  "Aplicado; não foi possível reler a chave para conferir.": {
    en: "Applied; could not re-read the key to verify.",
    es: "Aplicado; no se pudo volver a leer la clave para comprobar.",
  },
  "Nenhuma otimização foi escolhida": { en: "No optimization was selected", es: "No se eligió ninguna optimización" },
  "Otimizações demais para uma rodada": { en: "Too many optimizations for one run", es: "Demasiadas optimizaciones para una pasada" },
  "A rodada de otimização não pôde ser terminada": { en: "The optimization run could not finish", es: "La pasada de optimización no pudo terminar" },
  "Pasta de backup inválida": { en: "Invalid backup folder", es: "Carpeta de copia no válida" },
  "A pasta de backup não existe mais": { en: "The backup folder no longer exists", es: "La carpeta de copia ya no existe" },
  "Não havia backup para desfazer": { en: "There was no backup to undo", es: "No había copia para deshacer" },
  "Não foi possível desfazer as otimizações": { en: "Could not undo the optimizations", es: "No se pudieron deshacer las optimizaciones" },
};
