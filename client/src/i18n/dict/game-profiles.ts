import type { TranslationDictionary } from "../translations";

// Textos dos perfis por jogo (data/gameProfiles.ts e pages/panel/GameProfiles.tsx).
export const gameProfilesTranslations: TranslationDictionary = {
  "PRESETS POR JOGO": { en: "GAME PRESETS", es: "PRESETS POR JUEGO" },
  "PERFIS POR JOGO": { en: "GAME PROFILES", es: "PERFILES POR JUEGO" },
  "Perfis por jogo": { en: "Game profiles", es: "Perfiles por juego" },
  "Escolha o jogo e o painel deixa marcados só os ajustes que importam para ele — e já pula os que não valem para o seu PC.":
    {
      en: "Pick the game and the panel keeps checked only the tweaks that matter for it — and already skips the ones that do not fit your PC.",
      es: "Elige el juego y el panel deja marcados solo los ajustes que importan para él — y ya omite los que no sirven para tu PC.",
    },
  "Hardware detectado": {
    en: "Detected hardware",
    es: "Hardware detectado",
  },
  "Placa {vendor}": { en: "{vendor} graphics", es: "Gráfica {vendor}" },
  "Placa não identificada": {
    en: "Graphics card not identified",
    es: "Gr\u00e1fica no identificada",
  },
  "{ram} GB RAM": { en: "{ram} GB RAM", es: "{ram} GB RAM" },
  "RAM não detectada": { en: "RAM not detected", es: "RAM no detectada" },
  "Aplicar perfil": { en: "Apply profile", es: "Aplicar perfil" },
  "Os ajustes do perfil ficam para o aplicativo Windows — no Preview nada é aplicado.":
    {
      en: "Profile tweaks wait for the Windows app — nothing is applied in Preview.",
      es: "Los ajustes del perfil quedan para la app de Windows — en Preview no se aplica nada.",
    },
  "Ajuste de memória para {ram} incluído": {
    en: "Memory tweak for {ram} included",
    es: "Ajuste de memoria para {ram} incluido",
  },
  "RAM não detectada: o ajuste de memória ficou de fora": {
    en: "RAM not detected: the memory tweak was left out",
    es: "RAM no detectada: el ajuste de memoria quedó fuera",
  },
  "Placa {vendor}: {count} ajuste(s) exclusivo(s) de NVIDIA ficaram de fora": {
    en: "{vendor} graphics: {count} NVIDIA-only tweak(s) were left out",
    es: "Gráfica {vendor}: {count} ajuste(s) exclusivo(s) de NVIDIA quedaron fuera",
  },
  "Placa não identificada: {count} ajuste(s) exclusivo(s) de NVIDIA ficaram de fora":
    {
      en: "Graphics card not identified: {count} NVIDIA-only tweak(s) were left out",
      es: "Gráfica no identificada: {count} ajuste(s) exclusivo(s) de NVIDIA quedaron fuera",
    },
  "{enabled} de {total} ajustes marcados": {
    en: "{enabled} of {total} tweaks checked",
    es: "{enabled} de {total} ajustes marcados",
  },
  "Marcar todos": { en: "Check all", es: "Marcar todos" },
  "Limpar seleção": { en: "Clear selection", es: "Limpiar selección" },
  "Última rodada de {game} guardada": {
    en: "Last {game} run saved",
    es: "Última ronda de {game} guardada",
  },
  "Aplicar o perfil {game} agora?": {
    en: "Apply the {game} profile now?",
    es: "¿Aplicar el perfil {game} ahora?",
  },
  "Vou aplicar {count} ajustes revisados do perfil {game} como administrador do Windows uma vez. Cada chave de registro é exportada para backup antes de mudar.":
    {
      en: "I will apply {count} reviewed tweaks from the {game} profile as Windows administrator once. Each registry key is exported to a backup before changing.",
      es: "Voy a aplicar {count} ajustes revisados del perfil {game} como administrador de Windows una vez. Cada clave del registro se exporta a una copia antes de cambiar.",
    },
  "Só entram os {count} ajustes marcados para este jogo.": {
    en: "Only the {count} tweaks checked for this game go in.",
    es: "Solo entran los {count} ajustes marcados para este juego.",
  },
  "Ajustes que não valem para a sua placa ou memória já ficaram de fora.": {
    en: "Tweaks that do not fit your graphics card or memory are already left out.",
    es: "Los ajustes que no sirven para tu gráfica o memoria ya quedaron fuera.",
  },
  "Nada apaga arquivo nem mexe nas configurações internas do jogo.": {
    en: "Nothing deletes files or touches the game's internal settings.",
    es: "Nada borra archivos ni toca la configuración interna del juego.",
  },
  "O perfil não altera nem apaga os arquivos do jogo.": {
    en: "The profile does not change or delete the game's files.",
    es: "El perfil no altera ni borra los archivos del juego.",
  },
  "Perfil {game} aplicado": {
    en: "{game} profile applied",
    es: "Perfil {game} aplicado",
  },
  "{good} de {total} ajustes do perfil {game}.": {
    en: "{good} of {total} {game} profile tweaks.",
    es: "{good} de {total} ajustes del perfil {game}.",
  },
  "Não deu para aplicar o perfil": {
    en: "Could not apply the profile",
    es: "No se pudo aplicar el perfil",
  },
  "Perfil {game} desfeito": {
    en: "{game} profile undone",
    es: "Perfil {game} deshecho",
  },
  "{applied} de {total} ajustes do perfil {game} aplicados": {
    en: "{applied} of {total} {game} profile tweaks applied",
    es: "{applied} de {total} ajustes del perfil {game} aplicados",
  },
  "Perfil aplicado com backup das chaves de registro.": {
    en: "Profile applied with a backup of the registry keys.",
    es: "Perfil aplicado con copia de seguridad de las claves del registro.",
  },

  // Kickers e chamadas dos jogos (data/gameProfiles.ts)
  "GTA RP / CIDADES": { en: "GTA RP / CITY SERVERS", es: "GTA RP / CIUDADES" },
  "BATTLE ROYALE / UNREAL": {
    en: "BATTLE ROYALE / UNREAL",
    es: "BATTLE ROYALE / UNREAL",
  },
  "FPS TÁTICO / 5V5": { en: "TACTICAL FPS / 5V5", es: "FPS TÁCTICO / 5V5" },
  "FPS TÁTICO / PRECISÃO": {
    en: "TACTICAL FPS / PRECISION",
    es: "FPS TÁCTICO / PRECISIÓN",
  },
  "LEVEZA / BAIXO CONSUMO": {
    en: "LIGHTWEIGHT / LOW OVERHEAD",
    es: "LIGEREZA / BAJO CONSUMO",
  },
  "SANDBOX / SOBREVIVÊNCIA": {
    en: "SANDBOX / SURVIVAL",
    es: "SANDBOX / SUPERVIVENCIA",
  },
  "BATTLE ROYALE / MOBILE": {
    en: "BATTLE ROYALE / MOBILE",
    es: "BATTLE ROYALE / MÓVIL",
  },
  "Prioridade no processo do FiveM, Game DVR desligado e rede limpa para os servidores.":
    {
      en: "Priority on the FiveM process, Game DVR off and a clean network path to servers.",
      es: "Prioridad en el proceso de FiveM, Game DVR desactivado y red limpia para los servidores.",
    },
  "FPS estável, Game DVR fora do caminho e input mais direto para build e edição.":
    {
      en: "Steady FPS, Game DVR out of the way and more direct input for building and editing.",
      es: "FPS estables, Game DVR fuera del camino e input más directo para construir y editar.",
    },
  "Input mínimo, agendamento de GPU no ponto e resposta do sistema para trocas rápidas.":
    {
      en: "Minimal input, GPU scheduling dialed in and system response for fast swaps.",
      es: "Input mínimo, planificación de GPU a punto y respuesta del sistema para cambios rápidos.",
    },
  "Fila de mouse e teclado, timer de alta resolução e CPU prioritária para o servidor.":
    {
      en: "Mouse and keyboard queue, high-resolution timer and priority CPU for the server.",
      es: "Cola de ratón y teclado, temporizador de alta resolución y CPU prioritaria para el servidor.",
    },
  "Menos peso do Windows para sobrar CPU e memória: aparência simples, Game DVR desligado e foco no processo.":
    {
      en: "Less Windows overhead so CPU and memory are left over: plain look, Game DVR off and focus on the process.",
      es: "Menos peso de Windows para que sobren CPU y memoria: aspecto simple, Game DVR desactivado y foco en el proceso.",
    },
  "Menos peso do Windows para o Java respirar: Game DVR desligado, prioridade nos jogos e resposta mais direta do sistema.":
    {
      en: "Less Windows overhead so Java can breathe: Game DVR off, priority for games and a more direct system response.",
      es: "Menos peso de Windows para que Java respire: Game DVR desactivado, prioridad en los juegos y respuesta más directa del sistema.",
    },
  "Leveza para o Free Fire no PC: Game DVR desligado, Windows mais leve, rede limpa e prioridade para o jogo.":
    {
      en: "Lightness for Free Fire on PC: Game DVR off, lighter Windows, clean network and priority for the game.",
      es: "Ligereza para Free Fire en PC: Game DVR desactivado, Windows más ligero, red limpia y prioridad para el juego.",
    },

  // Aba Jogos: quadradinhos com capa, botão Otimizar e estados da rodada.
  "JOGOS / OTIMIZAÇÃO": {
    en: "GAMES / OPTIMIZATION",
    es: "JUEGOS / OPTIMIZACIÓN",
  },
  "Escolha o jogo e otimize com um clique. O painel aplica só o que importa para cada um.":
    {
      en: "Pick the game and optimize in one click. The panel applies only what matters for each one.",
      es: "Elige el juego y optimiza con un clic. El panel aplica solo lo que importa para cada uno.",
    },
  "Otimizar por jogo": { en: "Optimize by game", es: "Optimizar por juego" },
  "Clique no jogo e o painel aplica só os ajustes que importam para ele — e já pula o que não vale para a sua placa e memória.":
    {
      en: "Click the game and the panel applies only the tweaks that matter for it — and already skips the ones that do not fit your graphics card and memory.",
      es: "Haz clic en el juego y el panel aplica solo los ajustes que importan para él — y ya omite los que no sirven para tu gráfica y memoria.",
    },
  Otimizar: { en: "Optimize", es: "Optimizar" },
  "Otimizando…": { en: "Optimizing…", es: "Optimizando…" },
  Pronto: { en: "Done", es: "Listo" },
  "Otimizar {game}": { en: "Optimize {game}", es: "Optimizar {game}" },
  "Otimizando {game}": { en: "Optimizing {game}", es: "Optimizando {game}" },
  "Aplicar o perfil {game} de novo": {
    en: "Apply the {game} profile again",
    es: "Aplicar el perfil {game} de nuevo",
  },
  "{count} ajustes para este PC": {
    en: "{count} tweaks for this PC",
    es: "{count} ajustes para este PC",
  },
  "Aplicando {done} de {total} em {game}": {
    en: "Applying {done} of {total} in {game}",
    es: "Aplicando {done} de {total} en {game}",
  },
  "Aplicando o perfil {game}…": {
    en: "Applying the {game} profile…",
    es: "Aplicando el perfil {game}…",
  },
  "Backup antes de aplicar": {
    en: "Backup before applying",
    es: "Copia antes de aplicar",
  },
  "dá para desfazer quando quiser": {
    en: "you can undo whenever you want",
    es: "puedes deshacer cuando quieras",
  },
  "{count} jogos": { en: "{count} games", es: "{count} juegos" },
  "ajustes revisados": { en: "reviewed tweaks", es: "ajustes revisados" },
  "{count} ajuste(s) ficaram de fora": {
    en: "{count} tweak(s) were left out",
    es: "{count} ajuste(s) quedaron fuera",
  },
  "Ver motivo": { en: "See why", es: "Ver motivo" },
  "Entram os {count} ajustes revisados que valem para este jogo e para o seu PC.":
    {
      en: "The {count} reviewed tweaks that fit this game and your PC go in.",
      es: "Entran los {count} ajustes revisados que valen para este juego y para tu PC.",
    },
  "Nenhum ajuste foi aplicado — veja o motivo abaixo.": {
    en: "No tweak was applied — see why below.",
    es: "Ningún ajuste se aplicó — mira el motivo abajo.",
  },
};
