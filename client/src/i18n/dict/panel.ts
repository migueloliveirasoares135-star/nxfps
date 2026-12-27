import type { TranslationDictionary } from "../translations";

// ClientPanel: navegação, topbar, notificações, rodapé e tela Início.
export const panelTranslations: TranslationDictionary = {
  // Navegação (chaves internas das abas)
  "Início": { en: "Home", es: "Inicio" },
  "Otimização": { en: "Optimization", es: "Optimización" },
  "Limpeza de Temporários": { en: "Temporary Files Cleanup", es: "Limpieza de Temporales" },
  "Display": { en: "Display", es: "Pantalla" },
  "Jogos": { en: "Games", es: "Juegos" },
  "Serviços": { en: "Services", es: "Servicios" },
  "Inicialização": { en: "Startup", es: "Inicialización" },
  "Informações do PC": { en: "PC Info", es: "Información del PC" },
  "Atualizações": { en: "Updates", es: "Actualizaciones" },
  "Licença": { en: "License", es: "Licencia" },
  "Configurações": { en: "Settings", es: "Configuración" },

  // Filtros do inventário
  "Todas": { en: "All", es: "Todas" },
  "Ligados": { en: "Enabled", es: "Activados" },
  "Bloqueados": { en: "Blocked", es: "Bloqueados" },

  // Topbar, notificações, rodapé
  "Abrir menu": { en: "Open menu", es: "Abrir menú" },
  "Notificações": { en: "Notifications", es: "Notificaciones" },
  "Limpar": { en: "Clear", es: "Limpiar" },
  "Nada por aqui ainda. As mensagens aparecem quando você analisa, limpa ou ativa alguma coisa.": {
    en: "Nothing here yet. Messages appear when you analyze, clean or enable something.",
    es: "Nada por aquí todavía. Los mensajes aparecen cuando analizas, limpias o activas algo.",
  },
  "Conectado": { en: "Connected", es: "Conectado" },
  "Versão {version}": { en: "Version {version}", es: "Versión {version}" },
  "Seu PC no máximo desempenho": { en: "Your PC at peak performance", es: "Tu PC al máximo rendimiento" },

  // Início
  "PAINEL DE OTIMIZAÇÃO": { en: "OPTIMIZATION PANEL", es: "PANEL DE OPTIMIZACIÓN" },
  "Olá, bem-vindo ao": { en: "Hello, welcome to", es: "Hola, bienvenido a" },
  "Otimize seu PC e alcance o máximo de desempenho": {
    en: "Optimize your PC and get the most performance",
    es: "Optimiza tu PC y alcanza el máximo rendimiento",
  },
  "nos seus jogos e aplicativos.": { en: "in your games and apps.", es: "en tus juegos y aplicaciones." },
  "Licença ativa": { en: "License active", es: "Licencia activa" },
  "DIAGNÓSTICO": { en: "DIAGNOSTICS", es: "DIAGNÓSTICO" },
  "Analisar PC": { en: "Analyze PC", es: "Analizar PC" },
  "Leitura real de CPU, vídeo, memória e disco.": {
    en: "Real reading of CPU, graphics, memory and disk.",
    es: "Lectura real de CPU, gráfica, memoria y disco.",
  },
  "Com índice e recomendações.": { en: "With a score and recommendations.", es: "Con índice y recomendaciones." },
  "Leitura concluída": { en: "Scan complete", es: "Lectura completada" },
  "STATUS DO SISTEMA": { en: "SYSTEM STATUS", es: "ESTADO DEL SISTEMA" },
  "Sistema identificado": { en: "System identified", es: "Sistema identificado" },
  "Lendo o sistema": { en: "Reading the system", es: "Leyendo el sistema" },
  "Local": { en: "Local", es: "Local" },
  "Preview": { en: "Preview", es: "Vista previa" },
  "Processador": { en: "Processor", es: "Procesador" },
  "Memória": { en: "Memory", es: "Memoria" },
  "Placa de vídeo": { en: "Graphics card", es: "Tarjeta gráfica" },
  "SUA LICENÇA": { en: "YOUR LICENSE", es: "TU LICENCIA" },
  "{cpu} · {ram} GB de RAM": { en: "{cpu} · {ram} GB RAM", es: "{cpu} · {ram} GB de RAM" },
  "Válida até {date}": { en: "Valid until {date}", es: "Válida hasta {date}" },
  "Acesso vitalício · sem expiração": {
    en: "Lifetime access · no expiration",
    es: "Acceso de por vida · sin caducidad",
  },
  "Nenhuma key ativa": { en: "No active key", es: "Ninguna key activa" },
  "Ver detalhes": { en: "View details", es: "Ver detalles" },
  "SAÚDE DO PC": { en: "PC HEALTH", es: "SALUD DEL PC" },
  "de 100": { en: "out of 100", es: "de 100" },
  "sem nota": { en: "no score", es: "sin nota" },
  "Conferindo o PC agora…": { en: "Checking the PC now…", es: "Comprobando el PC ahora…" },
  "A primeira rodada mede o PC antes e depois.": {
    en: "The first run measures the PC before and after.",
    es: "La primera pasada mide el PC antes y después.",
  },
  "Antes {before} · agora {now}. {status}": {
    en: "Before {before} · now {now}. {status}",
    es: "Antes {before} · ahora {now}. {status}",
  },
  "Tudo em dia.": { en: "Everything up to date.", es: "Todo al día." },
  "{count} de {total} fora do lugar.": {
    en: "{count} of {total} out of place.",
    es: "{count} de {total} fuera de lugar.",
  },
  "{count} de {total} itens fora do lugar.": {
    en: "{count} of {total} items out of place.",
    es: "{count} de {total} elementos fuera de lugar.",
  },
  "Ver conferência": { en: "View check", es: "Ver comprobación" },
  "Conferir agora": { en: "Check now", es: "Comprobar ahora" },
  "Meça e apague só o que é descartável.": {
    en: "Measure and delete only what's disposable.",
    es: "Mide y borra solo lo que es desechable.",
  },
  "Diagnóstico, temporários e serviços em uma passada.": {
    en: "Diagnostics, temporary files and services in one pass.",
    es: "Diagnóstico, temporales y servicios en una pasada.",
  },
  "Painel 3D em máximo desempenho e Digital Vibrance.": {
    en: "3D panel at maximum performance and Digital Vibrance.",
    es: "Panel 3D a máximo rendimiento y Digital Vibrance.",
  },
  "Aplicativos de Inicialização": { en: "Startup Apps", es: "Aplicaciones de Inicio" },
  "Desative o que você quer que não abra junto com o PC.": {
    en: "Disable whatever you don't want opening with the PC.",
    es: "Desactiva lo que no quieras que se abra con el PC.",
  },
  "O NXFPS aplica apenas recomendações reversíveis e seguras. Revise os detalhes antes de alterar configurações avançadas.": {
    en: "NXFPS applies only safe, reversible recommendations. Review the details before changing advanced settings.",
    es: "NXFPS aplica solo recomendaciones reversibles y seguras. Revisa los detalles antes de cambiar configuraciones avanzadas.",
  },
  "Ver relatório": { en: "View report", es: "Ver informe" },
  "Análise concluída": { en: "Analysis complete", es: "Análisis completado" },
  "Análise real do PC": { en: "Real PC analysis", es: "Análisis real del PC" },
  "Sistema online.": { en: "System online.", es: "Sistema en línea." },
  "Nenhum risco crítico encontrado.": { en: "No critical risks found.", es: "No se encontró ningún riesgo crítico." },
  "{cpu} lido direto do Windows.": {
    en: "{cpu} read directly from Windows.",
    es: "{cpu} leído directamente de Windows.",
  },
  "Abrindo o Discord NXFPS": { en: "Opening the NXFPS Discord", es: "Abriendo el Discord de NXFPS" },
  "Entrou no servidor? Abra um ticket em #abrir-ticket.": {
    en: "Joined the server? Open a ticket in #abrir-ticket.",
    es: "¿Ya estás en el servidor? Abre un ticket en #abrir-ticket.",
  },
  "Atualização disponível": { en: "Update available", es: "Actualización disponible" },
  "Atualizar": { en: "Update", es: "Actualizar" },
  "Falha ao instalar a atualização": { en: "Failed to install the update", es: "Error al instalar la actualización" },
};
