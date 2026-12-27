import type { TranslationDictionary } from "../translations";

// ClientPanel: área de Otimização, inventário de arquivos e ficha técnica.
export const inventoryTranslations: TranslationDictionary = {
  "CENTRAL DE PERFORMANCE": { en: "PERFORMANCE CENTER", es: "CENTRAL DE RENDIMIENTO" },
  "Otimização do sistema": { en: "System optimization", es: "Optimización del sistema" },
  "Rotinas que já rodam de verdade neste PC, e o que ainda depende de revisão.": {
    en: "Routines that genuinely run on this PC, and what still needs review.",
    es: "Rutinas que ya funcionan de verdad en este PC, y lo que aún depende de revisión.",
  },
  "{count} módulos ligados": { en: "{count} modules enabled", es: "{count} módulos activados" },
  "{total} arquivos recebidos; {live} aprovados para rodar": {
    en: "{total} files received; {live} approved to run",
    es: "{total} archivos recibidos; {live} aprobados para ejecutar",
  },
  "{bat} scripts .bat/.cmd, {reg} arquivos .reg e {ps1} scripts PowerShell foram catalogados. Cada comando dos {live} liberados foi conferido um por um; os {blocked} restantes": {
    en: "{bat} .bat/.cmd scripts, {reg} .reg files and {ps1} PowerShell scripts were catalogued. Every command in the {live} enabled ones was checked one by one; the remaining {blocked}",
    es: "Se catalogaron {bat} scripts .bat/.cmd, {reg} archivos .reg y {ps1} scripts de PowerShell. Cada comando de los {live} habilitados se comprobó uno por uno; los {blocked} restantes",
  },
  "continuam bloqueados.": { en: "remain blocked.", es: "siguen bloqueados." },
  "estão bloqueados — o instalador tem {approved} liberados, a lista da tela está velha.": {
    en: "are blocked — the installer has {approved} enabled, the on-screen list is outdated.",
    es: "están bloqueados — el instalador tiene {approved} habilitados, la lista de la pantalla está desactualizada.",
  },
  "Ver inventário": { en: "View inventory", es: "Ver inventario" },
  "{count} em revisão": { en: "{count} under review", es: "{count} en revisión" },
  "Ajustes avançados": { en: "Advanced tweaks", es: "Ajustes avanzados" },
  "{count} arquivos .bat/.reg/.ps1 aprovados, aplicados com backup do registro.": {
    en: "{count} approved .bat/.reg/.ps1 files, applied with a registry backup.",
    es: "{count} archivos .bat/.reg/.ps1 aprobados, aplicados con copia del registro.",
  },
  "{count} ligados": { en: "{count} enabled", es: "{count} activados" },
  "Imagem": { en: "Graphics", es: "Imagen" },
  "Ligado": { en: "Enabled", es: "Activado" },
  "Abrir": { en: "Open", es: "Abrir" },
  "Limpeza de temporários": { en: "Temporary cleanup", es: "Limpieza de temporales" },
  "Meça e apague os temporários do seu usuário.": {
    en: "Measure and delete your user's temporary files.",
    es: "Mide y borra los temporales de tu usuario.",
  },
  "Serviços do Windows": { en: "Windows services", es: "Servicios de Windows" },
  "Reacenda os serviços parados que o jogo usa.": {
    en: "Turn back on the stopped services your game uses.",
    es: "Vuelve a encender los servicios detenidos que usa el juego.",
  },
  "Painel 3D da placa": { en: "Graphics card 3D panel", es: "Panel 3D de la tarjeta" },
  "Desempenho máximo na NVIDIA e Digital Vibrance no driver.": {
    en: "Maximum performance on NVIDIA and Digital Vibrance in the driver.",
    es: "Máximo rendimiento en NVIDIA y Digital Vibrance en el controlador.",
  },
  "FiveM": { en: "FiveM", es: "FiveM" },
  "Abra pelo painel e limpe os caches dos servidores.": {
    en: "Open it from the panel and clear the server caches.",
    es: "Ábrelo desde el panel y limpia las cachés de los servidores.",
  },
  "Como cada ajuste entra": { en: "How each tweak is applied", es: "Cómo se aplica cada ajuste" },
  'O painel confere o SHA-256 do arquivo dentro do instalador, exporta para uma pasta de backup todas as chaves de registro que aquele ajuste escreve, e só então roda o script. O NXFPS executa os arquivos como administrador uma vez por rodada — o Windows só pede o seu Sim. O resultado aparece linha por linha e o "desfazer" reimporta o backup.': {
    en: 'The panel checks the file\'s SHA-256 inside the installer, exports every registry key that tweak writes to a backup folder, and only then runs the script. NXFPS runs the files as administrator once per pass — Windows only asks for your Yes. The result appears line by line and "undo" reimports the backup.',
    es: 'El panel comprueba el SHA-256 del archivo dentro del instalador, exporta a una carpeta de copia todas las claves del registro que escribe ese ajuste y solo entonces ejecuta el script. NXFPS ejecuta los archivos como administrador una vez por pasada — Windows solo pide tu Sí. El resultado aparece línea por línea y "deshacer" reimporta la copia.',
  },

  // Inventário
  "INVENTÁRIO DE OTIMIZAÇÕES": { en: "OPTIMIZATION INVENTORY", es: "INVENTARIO DE OPTIMIZACIONES" },
  "{shown} de {total} arquivos": { en: "{shown} of {total} files", es: "{shown} de {total} archivos" },
  "Fechar inventário": { en: "Close inventory", es: "Cerrar inventario" },
  "Buscar arquivo...": { en: "Search file...", es: "Buscar archivo..." },
  "Bloqueado": { en: "Blocked", es: "Bloqueado" },
  "Detalhes": { en: "Details", es: "Detalles" },
  "Esta lista apenas cataloga. Nada roda aqui: para aplicar um ajuste ligado, abra a ficha dele e confirme.": {
    en: "This list is only a catalogue. Nothing runs here: to apply an enabled tweak, open its sheet and confirm.",
    es: "Esta lista solo cataloga. Aquí no se ejecuta nada: para aplicar un ajuste activado, abre su ficha y confirma.",
  },

  // Ficha técnica
  "FICHA TÉCNICA": { en: "TECHNICAL SHEET", es: "FICHA TÉCNICA" },
  "LIGADO": { en: "ENABLED", es: "ACTIVADO" },
  "BLOQUEADO": { en: "BLOCKED", es: "BLOQUEADO" },
  "Fechar detalhes": { en: "Close details", es: "Cerrar detalles" },
  "Comandos revisados": { en: "Commands reviewed", es: "Comandos revisados" },
  "Comando fora da lista": { en: "Command not on the list", es: "Comando fuera de la lista" },
  "Permissão": { en: "Permission", es: "Permiso" },
  "Administrador": { en: "Administrator", es: "Administrador" },
  "Usuário": { en: "User", es: "Usuario" },
  "Restauração": { en: "Restore", es: "Restauración" },
  "Status": { en: "Status", es: "Estado" },
  "Pode ser aplicado": { en: "Can be applied", es: "Se puede aplicar" },
  "Bloqueado pelo painel": { en: "Blocked by the panel", es: "Bloqueado por el panel" },
  "Observações": { en: "Notes", es: "Observaciones" },
  "Aplicando…": { en: "Applying…", es: "Aplicando…" },
  "Aplicar neste PC": { en: "Apply on this PC", es: "Aplicar en este PC" },
  "Por que está bloqueado?": { en: "Why is it blocked?", es: "¿Por qué está bloqueado?" },
  "Conferir arquivo": { en: "Verify file", es: "Comprobar archivo" },
  "Arquivo verificado por hash SHA-256: {hash}…": {
    en: "File verified by SHA-256 hash: {hash}…",
    es: "Archivo verificado por hash SHA-256: {hash}…",
  },

  // Conferir / aplicar
  "Arquivo conferido": { en: "File verified", es: "Archivo comprobado" },
  "Ajuste bloqueado": { en: "Tweak blocked", es: "Ajuste bloqueado" },
  "Disponível no aplicativo Windows": { en: "Available in the Windows app", es: "Disponible en la aplicación de Windows" },
  "O executor ainda não está disponível no Preview web.": {
    en: "The executor is not available in the web preview yet.",
    es: "El ejecutor aún no está disponible en la vista previa web.",
  },
  "O Windows não respondeu nada desta otimização.": {
    en: "Windows returned no result for this optimization.",
    es: "Windows no devolvió nada sobre esta optimización.",
  },
  "Ajuste aplicado": { en: "Tweak applied", es: "Ajuste aplicado" },
  "{count} chave(s) salvas em {dir}": {
    en: "{count} key(s) saved to {dir}",
    es: "{count} clave(s) guardada(s) en {dir}",
  },
  "Este arquivo não escreve chaves de registro.": {
    en: "This file does not write registry keys.",
    es: "Este archivo no escribe claves del registro.",
  },
  "Otimização aplicada": { en: "Optimization applied", es: "Optimización aplicada" },
  "O executor recusou o arquivo antes de rodar.": {
    en: "The executor refused the file before running.",
    es: "El ejecutor rechazó el archivo antes de ejecutar.",
  },
  "Executor recusou": { en: "Executor refused", es: "El ejecutor rechazó" },
};
