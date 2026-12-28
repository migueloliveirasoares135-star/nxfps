import type { TranslationDictionary } from "../translations";

// Mensagens de erro e detalhes vindos do Rust (executor, jogos, inicialização, serviços,
// configurações, limpeza, sistema, vídeo) exibidos em toasts e relatórios via translateBackend().
export const errorsTranslations: TranslationDictionary = {
  // executor.rs — detalhes de resultado e motivos de pulo
  "Aplicado": { en: "Applied", es: "Aplicado" },
  "Você parou a rodada antes deste ajuste.": {
    en: "You stopped the run before this tweak.",
    es: "Detuviste la pasada antes de este ajuste.",
  },
  "O Windows devolveu o código {code}": {
    en: "Windows returned code {code}",
    es: "Windows devolvió el código {code}",
  },
  "O Windows devolveu o código {code}: {note}": {
    en: "Windows returned code {code}: {note}",
    es: "Windows devolvió el código {code}: {note}",
  },
  "Plano de energia ativo: {name}": {
    en: "Active power plan: {name}",
    es: "Plan de energía activo: {name}",
  },
  "O script terminou, mas o plano ativo continua {name}": {
    en: "The script finished, but the active plan is still {name}",
    es: "El script terminó, pero el plan activo sigue siendo {name}",
  },
  "O registro ficou em {actual} KB; a RAM pede {expected_kb} KB.": {
    en: "The registry stayed at {actual} KB; the RAM requires {expected_kb} KB.",
    es: "El registro quedó en {actual} KB; la RAM pide {expected_kb} KB.",
  },
  "SvcHost ajustado para {gb} GB e conferido no registro.": {
    en: "SvcHost set to {gb} GB and verified in the registry.",
    es: "SvcHost ajustado a {gb} GB y comprobado en el registro.",
  },
  "Perfil para {capacity} GB; este PC tem {ram_gb} GB": {
    en: "Profile for {capacity} GB; this PC has {ram_gb} GB",
    es: "Perfil para {capacity} GB; este PC tiene {ram_gb} GB",
  },

  // games.rs
  "Não foi possível procurar o FiveM": { en: "Could not look for FiveM", es: "No se pudo buscar FiveM" },
  "Endereço de servidor inválido": { en: "Invalid server address", es: "Dirección de servidor no válida" },
  "FiveM não foi encontrado neste PC": { en: "FiveM was not found on this PC", es: "FiveM no se encontró en este PC" },
  "Caminho do FiveM inesperado": { en: "Unexpected FiveM path", es: "Ruta de FiveM inesperada" },
  "Não foi possível abrir o FiveM": { en: "Could not open FiveM", es: "No se pudo abrir FiveM" },
  "FiveM não está instalado neste PC": { en: "FiveM is not installed on this PC", es: "FiveM no está instalado en este PC" },
  "Cache desconhecido": { en: "Unknown cache", es: "Caché desconocida" },
  "Pasta de dados do FiveM não encontrada": { en: "FiveM data folder not found", es: "Carpeta de datos de FiveM no encontrada" },
  "Não foi possível limpar o cache do FiveM": { en: "Could not clear the FiveM cache", es: "No se pudo limpiar la caché de FiveM" },

  // startup.rs
  "Aplicativo de inicialização inválido": { en: "Invalid startup app", es: "Aplicación de inicio no válida" },
  "Não foi possível ler os aplicativos de inicialização": {
    en: "Could not read the startup apps",
    es: "No se pudieron leer las aplicaciones de inicio",
  },
  "Não foi possível consultar os aplicativos de inicialização": {
    en: "Could not query the startup apps",
    es: "No se pudieron consultar las aplicaciones de inicio",
  },
  "Não foi possível preparar o ajuste no Windows": {
    en: "Could not prepare the tweak in Windows",
    es: "No se pudo preparar el ajuste en Windows",
  },
  "Não foi possível alterar a inicialização do Windows": {
    en: "Could not change Windows startup",
    es: "No se pudo cambiar el inicio de Windows",
  },

  // services.rs / pwsh.rs
  "Não foi possível preparar a tarefa no Windows": {
    en: "Could not prepare the task in Windows",
    es: "No se pudo preparar la tarea en Windows",
  },
  "Não foi possível consultar os serviços do Windows": {
    en: "Could not query Windows services",
    es: "No se pudieron consultar los servicios de Windows",
  },
  "Não foi possível consultar o Windows neste computador": {
    en: "Could not query Windows on this computer",
    es: "No se pudo consultar Windows en este equipo",
  },
  "O Windows recusou a consulta de sistema": { en: "Windows refused the system query", es: "Windows rechazó la consulta del sistema" },
  "O Windows não devolveu nenhum dado": { en: "Windows returned no data", es: "Windows no devolvió ningún dato" },
  "A resposta do Windows veio em formato inesperado": {
    en: "The Windows response came in an unexpected format",
    es: "La respuesta de Windows vino en un formato inesperado",
  },
  "Não foi possível iniciar a tarefa no Windows": {
    en: "Could not start the task in Windows",
    es: "No se pudo iniciar la tarea en Windows",
  },

  // settings.rs
  "Não foi possível falar com o registro do Windows": {
    en: "Could not talk to the Windows registry",
    es: "No se pudo hablar con el registro de Windows",
  },
  "Não foi possível achar o próprio NXFPS": { en: "Could not locate NXFPS itself", es: "No se pudo encontrar el propio NXFPS" },
  "Caminho do NXFPS inesperado": { en: "Unexpected NXFPS path", es: "Ruta de NXFPS inesperada" },
  "Não foi possível ler a inicialização do Windows": {
    en: "Could not read Windows startup",
    es: "No se pudo leer el inicio de Windows",
  },
  "Não foi possível mudar a inicialização do Windows": {
    en: "Could not change Windows startup",
    es: "No se pudo cambiar el inicio de Windows",
  },
  "Não foi possível criar o ponto de restauração": {
    en: "Could not create the restore point",
    es: "No se pudo crear el punto de restauración",
  },

  // maintenance.rs
  "Grupo de limpeza inválido": { en: "Invalid cleanup group", es: "Grupo de limpieza no válido" },
  "Não foi possível medir os arquivos temporários": {
    en: "Could not measure temporary files",
    es: "No se pudieron medir los archivos temporales",
  },
  "Não foi possível apagar os arquivos temporários": {
    en: "Could not delete temporary files",
    es: "No se pudieron borrar los archivos temporales",
  },

  // system.rs / gpu.rs / hwid.rs / nvapi.rs
  "Não foi possível medir o uso do sistema": { en: "Could not measure system usage", es: "No se pudo medir el uso del sistema" },
  "Este PC não expõe uso da placa de vídeo para o painel": {
    en: "This PC does not expose graphics card usage to the panel",
    es: "Este PC no expone el uso de la tarjeta gráfica al panel",
  },
  "Não foi possível ler a placa de vídeo": { en: "Could not read the graphics card", es: "No se pudo leer la tarjeta gráfica" },
  "Não foi possível identificar este computador": { en: "Could not identify this computer", es: "No se pudo identificar este equipo" },
  "O driver não tem {label}": { en: "The driver does not have {label}", es: "El controlador no tiene {label}" },
};
