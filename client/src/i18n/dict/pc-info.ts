import type { TranslationDictionary } from "../translations";

// PcInfoPage (Análise do PC) e as etapas de análise compartilhadas com o Início.
export const pcInfoTranslations: TranslationDictionary = {
  // Etapas (analysisSteps)
  "Lendo o processador": { en: "Reading the processor", es: "Leyendo el procesador" },
  "Consultando a placa de vídeo": { en: "Querying the graphics card", es: "Consultando la tarjeta gráfica" },
  "Medindo memória e disco": { en: "Measuring memory and disk", es: "Midiendo memoria y disco" },
  "Calculando o índice NXFPS": { en: "Calculating the NXFPS score", es: "Calculando el índice NXFPS" },

  // Cabeçalho
  "DIAGNÓSTICO DO DISPOSITIVO": { en: "DEVICE DIAGNOSTICS", es: "DIAGNÓSTICO DEL DISPOSITIVO" },
  "Análise do PC": { en: "PC analysis", es: "Análisis del PC" },
  "Lido direto do Windows deste computador, sem enviar nada para fora.": {
    en: "Read directly from Windows on this computer, without sending anything out.",
    es: "Leído directamente de Windows en este equipo, sin enviar nada fuera.",
  },
  "Preview web: os valores abaixo são de demonstração.": {
    en: "Web preview: the values below are demo data.",
    es: "Vista previa web: los valores de abajo son de demostración.",
  },
  "Analisando": { en: "Analyzing", es: "Analizando" },
  "Analisar agora": { en: "Analyze now", es: "Analizar ahora" },
  "ANALISANDO": { en: "ANALYZING", es: "ANALIZANDO" },
  "ÍNDICE NXFPS": { en: "NXFPS SCORE", es: "ÍNDICE NXFPS" },
  "RESULTADO": { en: "RESULT", es: "RESULTADO" },
  "Sistema em ótimo estado": { en: "System in great shape", es: "Sistema en óptimo estado" },
  "Sistema saudável, com ajustes a fazer": { en: "Healthy system, with tweaks to make", es: "Sistema saludable, con ajustes por hacer" },
  "Precisa de atenção": { en: "Needs attention", es: "Necesita atención" },

  // Recomendações
  "Sobram {size} no disco C:. Use Limpeza de Temporários.": {
    en: "{size} free on drive C:. Use Temporary Files Cleanup.",
    es: "Quedan {size} en el disco C:. Usa Limpieza de Temporales.",
  },
  "Disco com {size} livres.": { en: "Disk with {size} free.", es: "Disco con {size} libres." },
  "Menos de 8 GB de RAM: feche navegador e overlays antes de jogar.": {
    en: "Less than 8 GB of RAM: close your browser and overlays before playing.",
    es: "Menos de 8 GB de RAM: cierra el navegador y los overlays antes de jugar.",
  },
  "{ram} GB de RAM{speed}.": { en: "{ram} GB of RAM{speed}.", es: "{ram} GB de RAM{speed}." },
  " a {mhz} MHz": { en: " at {mhz} MHz", es: " a {mhz} MHz" },
  "Ligado há {uptime}. Reiniciar libera memória e drivers.": {
    en: "On for {uptime}. Restarting frees memory and drivers.",
    es: "Encendido hace {uptime}. Reiniciar libera memoria y controladores.",
  },
  "CPU em {percent}% fora de jogo — algo está rodando em segundo plano.": {
    en: "CPU at {percent}% outside a game — something is running in the background.",
    es: "CPU al {percent}% fuera del juego — algo está corriendo en segundo plano.",
  },
  "VRAM baixa: reduza textura e resolução no FiveM.": {
    en: "Low VRAM: lower texture quality and resolution in FiveM.",
    es: "VRAM baja: reduce textura y resolución en FiveM.",
  },
  "RAM em {percent}%: feche programas pesados.": {
    en: "RAM at {percent}%: close heavy programs.",
    es: "RAM al {percent}%: cierra programas pesados.",
  },
  "Nada crítico. O PC está pronto para receber as otimizações.": {
    en: "Nothing critical. The PC is ready for optimizations.",
    es: "Nada crítico. El PC está listo para recibir las optimizaciones.",
  },

  // Uso ao vivo
  "USO AO VIVO": { en: "LIVE USAGE", es: "USO EN VIVO" },
  "Recursos agora": { en: "Resources now", es: "Recursos ahora" },
  "Disco C:": { en: "Drive C:", es: "Disco C:" },
  "{size} livres": { en: "{size} free", es: "{size} libres" },
  "Temp. GPU": { en: "GPU temp.", es: "Temp. GPU" },
  "Ligado há": { en: "On for", es: "Encendido hace" },

  // Fichas de hardware
  "Lendo…": { en: "Reading…", es: "Leyendo…" },
  "Núcleos / threads": { en: "Cores / threads", es: "Núcleos / hilos" },
  "Frequência base": { en: "Base frequency", es: "Frecuencia base" },
  "Uso atual": { en: "Current usage", es: "Uso actual" },
  "Memória dedicada": { en: "Dedicated memory", es: "Memoria dedicada" },
  "não informada": { en: "not reported", es: "no informada" },
  "Driver": { en: "Driver", es: "Controlador" },
  "Fabricante": { en: "Manufacturer", es: "Fabricante" },
  "Memória e armazenamento": { en: "Memory and storage", es: "Memoria y almacenamiento" },
  "Pentes / velocidade": { en: "Sticks / speed", es: "Módulos / velocidad" },
  "{free} livres de {total}": { en: "{free} free of {total}", es: "{free} libres de {total}" },
  "Total do PC": { en: "PC total", es: "Total del PC" },
  "Sistema e equipamento": { en: "System and hardware", es: "Sistema y equipamiento" },
  "Versão / build": { en: "Version / build", es: "Versión / build" },
  "Arquitetura": { en: "Architecture", es: "Arquitectura" },
  "Máquina / BIOS": { en: "Machine / BIOS", es: "Máquina / BIOS" },

  // Rodapé
  "A leitura usa WMI do Windows e chamadas do sistema. Nada é alterado nesta tela.": {
    en: "The reading uses Windows WMI and system calls. Nothing is changed on this screen.",
    es: "La lectura usa WMI de Windows y llamadas del sistema. No se cambia nada en esta pantalla.",
  },
  "No aplicativo Windows esta tela mostra os dados reais do seu PC.": {
    en: "In the Windows app this screen shows your PC's real data.",
    es: "En la aplicación de Windows esta pantalla muestra los datos reales de tu PC.",
  },
};
