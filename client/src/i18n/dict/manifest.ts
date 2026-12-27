import type { TranslationDictionary } from "../translations";

// Textos do catálogo de otimizações (optimizationManifest.ts). Nomes de arquivo não entram aqui.
// Categorias, resumos, restauração e observações são exibidos com t().
export const manifestTranslations: TranslationDictionary = {
  // Categorias
  "Limpeza": { en: "Cleanup", es: "Limpieza" },
  "Windows": { en: "Windows", es: "Windows" },
  "Avançado": { en: "Advanced", es: "Avanzado" },
  "Debloater": { en: "Debloater", es: "Debloater" },
  "Rede": { en: "Network", es: "Red" },
  "Memória": { en: "Memory", es: "Memoria" },
  "Jogos e latência": { en: "Games and latency", es: "Juegos y latencia" },
  "Energia": { en: "Power", es: "Energía" },
  "Armazenamento": { en: "Storage", es: "Almacenamiento" },
  "Input e latência": { en: "Input and latency", es: "Input y latencia" },

  // Resumos
  "Remove arquivos temporários ou caches específicos do Windows e aplicativos.": {
    en: "Removes temporary files or specific caches from Windows and apps.",
    es: "Elimina archivos temporales o cachés específicas de Windows y aplicaciones.",
  },
  "Altera componentes, serviços ou políticas do Windows.": {
    en: "Changes Windows components, services or policies.",
    es: "Cambia componentes, servicios o políticas de Windows.",
  },
  "Aplica ajustes de rede, DNS ou parâmetros TCP/IP.": {
    en: "Applies network, DNS or TCP/IP settings.",
    es: "Aplica ajustes de red, DNS o parámetros TCP/IP.",
  },
  "Pacote de ajustes avançados aguardando análise individual.": {
    en: "Bundle of advanced tweaks awaiting individual review.",
    es: "Paquete de ajustes avanzados en espera de análisis individual.",
  },
  "Aplica ajustes relacionados a memória e desempenho do sistema.": {
    en: "Applies settings related to memory and system performance.",
    es: "Aplica ajustes relacionados con la memoria y el rendimiento del sistema.",
  },
  "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.": {
    en: "Changes settings related to games, latency, GPU or priority.",
    es: "Cambia configuraciones relacionadas con juegos, latencia, GPU o prioridad.",
  },
  "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.": {
    en: "Removes or disables preinstalled apps and Windows telemetry.",
    es: "Elimina o desactiva aplicaciones preinstaladas y la telemetría de Windows.",
  },
  "Instala ou aplica um plano de energia do Windows.": {
    en: "Installs or applies a Windows power plan.",
    es: "Instala o aplica un plan de energía de Windows.",
  },
  "Aplica otimizações de disco, TRIM e manutenção de HDD/SSD.": {
    en: "Applies disk, TRIM and HDD/SSD maintenance optimizations.",
    es: "Aplica optimizaciones de disco, TRIM y mantenimiento de HDD/SSD.",
  },
  "Reduz o atraso e a repetição do teclado no Windows.": {
    en: "Reduces keyboard delay and repeat rate in Windows.",
    es: "Reduce el retraso y la repetición del teclado en Windows.",
  },
  "Deixa o teclado sem atraso e na velocidade máxima.": {
    en: "Sets the keyboard to no delay and maximum speed.",
    es: "Deja el teclado sin retraso y a velocidad máxima.",
  },
  "Aumenta a fila de eventos do teclado no driver.": {
    en: "Increases the keyboard event queue in the driver.",
    es: "Aumenta la cola de eventos del teclado en el controlador.",
  },
  "Desativa o atalho das Teclas de Aderência.": {
    en: "Disables the Sticky Keys shortcut.",
    es: "Desactiva el atajo de las Teclas de Filtro.",
  },
  "Desativa o atalho das Teclas de Alternância.": {
    en: "Disables the Toggle Keys shortcut.",
    es: "Desactiva el atajo de las Teclas de Alternancia.",
  },
  "Impede o Windows de suspender dispositivos USB.": {
    en: "Stops Windows from suspending USB devices.",
    es: "Impide que Windows suspenda los dispositivos USB.",
  },
  "Desliga a aceleração do mouse.": {
    en: "Turns off mouse acceleration.",
    es: "Desactiva la aceleración del ratón.",
  },
  "Aumenta a fila de eventos do mouse no driver.": {
    en: "Increases the mouse event queue in the driver.",
    es: "Aumenta la cola de eventos del ratón en el controlador.",
  },
  "Ajusta a separação de prioridade do Windows para resposta mais estável.": {
    en: "Tweaks Windows priority separation for a more stable response.",
    es: "Ajusta la separación de prioridad de Windows para una respuesta más estable.",
  },
  "Fixa a sensibilidade do mouse em 10 sem aceleração.": {
    en: "Locks mouse sensitivity at 10 with no acceleration.",
    es: "Fija la sensibilidad del ratón en 10 sin aceleración.",
  },
  "Reduz o tempo de hover do mouse e ajusta a energia do dispositivo.": {
    en: "Reduces mouse hover time and adjusts device power.",
    es: "Reduce el tiempo de hover del ratón y ajusta la energía del dispositivo.",
  },
  "Sobe a prioridade do FiveM e desliga o Game DVR.": {
    en: "Raises FiveM priority and turns off Game DVR.",
    es: "Sube la prioridad de FiveM y desactiva Game DVR.",
  },
  "Ajusta os timers do Windows pelo BCD; exige reinício.": {
    en: "Tweaks Windows timers via BCD; requires a restart.",
    es: "Ajusta los temporizadores de Windows mediante BCD; requiere reinicio.",
  },
  "Ajusta o TCP pelo netsh.": {
    en: "Tweaks TCP via netsh.",
    es: "Ajusta TCP mediante netsh.",
  },
  "Troca o plano de energia ativo pelo powercfg.": {
    en: "Switches the active power plan via powercfg.",
    es: "Cambia el plan de energía activo mediante powercfg.",
  },
  "Desliga o Game DVR no registro do usuário para reduzir gravação em segundo plano.": {
    en: "Turns off Game DVR in the user registry to reduce background recording.",
    es: "Desactiva Game DVR en el registro del usuario para reducir la grabación en segundo plano.",
  },
  "Ativa a fluidez de jogos do Windows (FpsAll, GameFluidity e status de FPS em HKCU).": {
    en: "Enables Windows game fluidity (FpsAll, GameFluidity and FPS status in HKCU).",
    es: "Activa la fluidez de juegos de Windows (FpsAll, GameFluidity y estado de FPS en HKCU).",
  },
  "Define SystemResponsiveness=10 para dar mais tempo de CPU a jogos e multimídia (HKLM).": {
    en: "Sets SystemResponsiveness=10 to give more CPU time to games and multimedia (HKLM).",
    es: "Define SystemResponsiveness=10 para dar más tiempo de CPU a juegos y multimedia (HKLM).",
  },
  "Define a prioridade das tarefas de jogos no SystemProfile para 6 (HKLM).": {
    en: "Sets the priority of game tasks in SystemProfile to 6 (HKLM).",
    es: "Define la prioridad de las tareas de juegos en SystemProfile en 6 (HKLM).",
  },
  "Ativa RmGpsPsEnablePerCpuCoreDpc nas chaves do driver NVIDIA; só tem efeito em placas NVIDIA.": {
    en: "Enables RmGpsPsEnablePerCpuCoreDpc in the NVIDIA driver keys; only takes effect on NVIDIA cards.",
    es: "Activa RmGpsPsEnablePerCpuCoreDpc en las claves del controlador NVIDIA; solo tiene efecto en tarjetas NVIDIA.",
  },
  "Zera os Flags de Teclas de Aderência, MouseKeys, Resposta do Teclado e Teclas de Alternância (HKCU).": {
    en: "Clears the Sticky Keys, MouseKeys, Keyboard Response and Toggle Keys Flags (HKCU).",
    es: "Pone a cero los Flags de Teclas de Filtro, MouseKeys, Respuesta del Teclado y Teclas de Alternancia (HKCU).",
  },
  "Zera filtros de teclado e ajusta a repetição (AutoRepeatRate 13 / AutoRepeatDelay 200) em HKCU.": {
    en: "Clears keyboard filters and adjusts repeat (AutoRepeatRate 13 / AutoRepeatDelay 200) in HKCU.",
    es: "Pone a cero los filtros de teclado y ajusta la repetición (AutoRepeatRate 13 / AutoRepeatDelay 200) en HKCU.",
  },

  // Restauração
  "Revisão necessária": { en: "Review required", es: "Revisión necesaria" },
  "Ajuste de configuração: não escreve chave de registro, então não há backup para desfazer.": {
    en: "Configuration tweak: does not write a registry key, so there is no backup to undo.",
    es: "Ajuste de configuración: no escribe una clave del registro, así que no hay copia de seguridad para deshacer.",
  },
  "Troca o plano de energia ativo. Nada é apagado, mas o painel não guarda o plano que estava antes.": {
    en: "Switches the active power plan. Nothing is deleted, but the panel does not save the previous plan.",
    es: "Cambia el plan de energía activo. No se borra nada, pero el panel no guarda el plan anterior.",
  },
  "Backup das chaves afetadas é criado antes de aplicar": {
    en: "Backup of affected keys is created before applying",
    es: "Se crea una copia de las claves afectadas antes de aplicar",
  },
  "Backup da chave Control\\Power é exportado antes de aplicar; Desfazer reimporta o valor anterior.": {
    en: "The Control\\Power key is exported before applying; Undo reimports the previous value.",
    es: "La clave Control\\Power se exporta antes de aplicar; Deshacer reimporta el valor anterior.",
  },
  "Backup das chaves afetadas antes de aplicar; em placa AMD/Intel ele não entra na passada automática.": {
    en: "Backup of affected keys before applying; on AMD/Intel cards it is skipped in the automatic pass.",
    es: "Copia de las claves afectadas antes de aplicar; en tarjeta AMD/Intel no entra en la pasada automática.",
  },
  "Backup das chaves afetadas antes de aplicar.": {
    en: "Backup of affected keys before applying.",
    es: "Copia de las claves afectadas antes de aplicar.",
  },
  "Backup da chave GraphicsDrivers antes de aplicar; Desfazer reimporta o valor anterior.": {
    en: "The GraphicsDrivers key is backed up before applying; Undo reimports the previous value.",
    es: "La clave GraphicsDrivers se guarda antes de aplicar; Deshacer reimporta el valor anterior.",
  },
  "Sem desfazer pelo painel: o app volta se você instalar de novo pela Microsoft Store.": {
    en: "No undo from the panel: the app comes back if you install it again from the Microsoft Store.",
    es: "Sin deshacer desde el panel: la app vuelve si la instalas de nuevo desde Microsoft Store.",
  },
  "Sem desfazer pelo painel: as políticas de IA e os pacotes removidos não voltam com esta rodada.": {
    en: "No undo from the panel: AI policies and removed packages do not come back with this run.",
    es: "Sin deshacer desde el panel: las políticas de IA y los paquetes eliminados no vuelven con esta pasada.",
  },
  "Escreve SvcHostSplitThresholdInKB de acordo com a RAM. A chave é exportada para o backup antes de aplicar.": {
    en: "Writes SvcHostSplitThresholdInKB according to RAM. The key is exported to the backup before applying.",
    es: "Escribe SvcHostSplitThresholdInKB según la RAM. La clave se exporta a la copia antes de aplicar.",
  },
  "Cria e ativa o plano nxFPS MAXIMO. O painel não guarda o plano que estava ativo antes; o Windows mantém o plano antigo na lista para você voltar nele.": {
    en: "Creates and activates the nxFPS MAXIMO plan. The panel does not save the previously active plan; Windows keeps the old plan in the list so you can switch back.",
    es: "Crea y activa el plan nxFPS MAXIMO. El panel no guarda el plan que estaba activo antes; Windows mantiene el plan antiguo en la lista para que vuelvas a él.",
  },
  "Só muda a prioridade do processo aberto. Volta ao normal quando você fecha o FiveM.": {
    en: "Only changes the running process priority. Returns to normal when you close FiveM.",
    es: "Solo cambia la prioridad del proceso abierto. Vuelve a la normalidad cuando cierras FiveM.",
  },
  "Muda o tempo de inatividade do disco no plano ativo. O painel não guarda o valor que estava antes.": {
    en: "Changes disk idle time in the active plan. The panel does not save the previous value.",
    es: "Cambia el tiempo de inactividad del disco en el plan activo. El panel no guarda el valor anterior.",
  },
  "Devolve as flags do sistema de arquivos para o padrão do Windows.": {
    en: "Restores file system flags to the Windows default.",
    es: "Devuelve los flags del sistema de archivos al valor predeterminado de Windows.",
  },
  "Muda uma flag do sistema de arquivos. O painel não guarda o valor anterior.": {
    en: "Changes one file system flag. The panel does not save the previous value.",
    es: "Cambia un flag del sistema de archivos. El panel no guarda el valor anterior.",
  },
  "Muda flags do sistema de arquivos. O painel não guarda os valores anteriores.": {
    en: "Changes file system flags. The panel does not save the previous values.",
    es: "Cambia flags del sistema de archivos. El panel no guarda los valores anteriores.",
  },
  "Ajusta a resposta do teclado. A chave HKCU é exportada para o backup antes de aplicar.": {
    en: "Tweaks keyboard response. The HKCU key is exported to the backup before applying.",
    es: "Ajusta la respuesta del teclado. La clave HKCU se exporta a la copia antes de aplicar.",
  },
  "Ajusta atraso e velocidade do teclado. A chave HKCU é exportada para o backup antes de aplicar.": {
    en: "Tweaks keyboard delay and speed. The HKCU key is exported to the backup before applying.",
    es: "Ajusta el retraso y la velocidad del teclado. La clave HKCU se exporta a la copia antes de aplicar.",
  },
  "Muda o tamanho da fila do teclado no driver. A chave HKLM é exportada para o backup antes de aplicar.": {
    en: "Changes the keyboard queue size in the driver. The HKLM key is exported to the backup before applying.",
    es: "Cambia el tamaño de la cola del teclado en el controlador. La clave HKLM se exporta a la copia antes de aplicar.",
  },
  "Desativa o atalho das Teclas de Aderência. A chave HKCU é exportada para o backup antes de aplicar.": {
    en: "Disables the Sticky Keys shortcut. The HKCU key is exported to the backup before applying.",
    es: "Desactiva el atajo de las Teclas de Filtro. La clave HKCU se exporta a la copia antes de aplicar.",
  },
  "Desativa o atalho das Teclas de Alternância. A chave HKCU é exportada para o backup antes de aplicar.": {
    en: "Disables the Toggle Keys shortcut. The HKCU key is exported to the backup before applying.",
    es: "Desactiva el atajo de las Teclas de Alternancia. La clave HKCU se exporta a la copia antes de aplicar.",
  },
  "Desliga a suspensão seletiva USB. A chave HKLM é exportada para o backup antes de aplicar.": {
    en: "Turns off USB selective suspend. The HKLM key is exported to the backup before applying.",
    es: "Desactiva la suspensión selectiva USB. La clave HKLM se exporta a la copia antes de aplicar.",
  },
  "Desliga a aceleração do mouse. A chave HKCU é exportada para o backup antes de aplicar.": {
    en: "Turns off mouse acceleration. The HKCU key is exported to the backup before applying.",
    es: "Desactiva la aceleración del ratón. La clave HKCU se exporta a la copia antes de aplicar.",
  },
  "Muda o tamanho da fila do mouse no driver. A chave HKLM é exportada para o backup antes de aplicar.": {
    en: "Changes the mouse queue size in the driver. The HKLM key is exported to the backup before applying.",
    es: "Cambia el tamaño de la cola del ratón en el controlador. La clave HKLM se exporta a la copia antes de aplicar.",
  },
  "Muda a separação de prioridade do Windows. A chave HKLM é exportada para o backup antes de aplicar.": {
    en: "Changes the Windows priority separation. The HKLM key is exported to the backup before applying.",
    es: "Cambia la separación de prioridad de Windows. La clave HKLM se exporta a la copia antes de aplicar.",
  },
  "Ajusta a sensibilidade do mouse. A chave HKCU é exportada para o backup antes de aplicar.": {
    en: "Tweaks mouse sensitivity. The HKCU key is exported to the backup before applying.",
    es: "Ajusta la sensibilidad del ratón. La clave HKCU se exporta a la copia antes de aplicar.",
  },
  "Muda o tempo de hover do mouse e um valor do plano de energia ativo. Este script PowerShell não gera backup de registro, então não há desfazer para ele.": {
    en: "Changes mouse hover time and one value in the active power plan. This PowerShell script does not create a registry backup, so there is no undo for it.",
    es: "Cambia el tiempo de hover del ratón y un valor del plan de energía activo. Este script de PowerShell no genera copia del registro, así que no hay deshacer para él.",
  },
  "Prioridade do FiveM e Game DVR. As chaves HKLM e HKCU são exportadas para o backup antes de aplicar.": {
    en: "FiveM priority and Game DVR. The HKLM and HKCU keys are exported to the backup before applying.",
    es: "Prioridad de FiveM y Game DVR. Las claves HKLM y HKCU se exportan a la copia antes de aplicar.",
  },
  "Backup das chaves afetadas é criado antes de aplicar. Em placas AMD/Intel o valor não altera o desempenho.": {
    en: "A backup of affected keys is created before applying. On AMD/Intel cards the value does not change performance.",
    es: "Se crea una copia de las claves afectadas antes de aplicar. En tarjetas AMD/Intel el valor no cambia el rendimiento.",
  },

  // Observações
  "Usa takeown, rd, que o painel não aplica sem revisão.": {
    en: "Uses takeown, rd, which the panel does not apply without review.",
    es: "Usa takeown, rd, que el panel no aplica sin revisión.",
  },
  "Usa dism, que o painel não aplica sem revisão.": {
    en: "Uses dism, which the panel does not apply without review.",
    es: "Usa dism, que el panel no aplica sin revisión.",
  },
  "Contém comandos que o painel não reconhece.": {
    en: "Contains commands the panel does not recognize.",
    es: "Contiene comandos que el panel no reconoce.",
  },
  "Altera configurações de rede.": {
    en: "Changes network settings.",
    es: "Cambia configuraciones de red.",
  },
  "Usa rd, net, taskkill, gpupdate, que o painel não aplica sem revisão.": {
    en: "Uses rd, net, taskkill, gpupdate, which the panel does not apply without review.",
    es: "Usa rd, net, taskkill, gpupdate, que el panel no aplica sin revisión.",
  },
  "Usa sc, net, taskkill, que o painel não aplica sem revisão.": {
    en: "Uses sc, net, taskkill, which the panel does not apply without review.",
    es: "Usa sc, net, taskkill, que el panel no aplica sin revisión.",
  },
  "Cada comando deste arquivo foi conferido um por um antes desta versão.": {
    en: "Every command in this file was checked one by one before this version.",
    es: "Cada comando de este archivo se comprobó uno por uno antes de esta versión.",
  },
  "Grava LowLatencyScalingPercentage=100 em Control\\Power: o gerenciador de energia deixa o escalonamento de baixa latência no máximo. Antes o arquivo não tinha a chave-mãe e o Windows não gravava nada.": {
    en: "Writes LowLatencyScalingPercentage=100 under Control\\Power: the power manager sets low-latency scaling to maximum. Previously the file lacked the parent key and Windows wrote nothing.",
    es: "Escribe LowLatencyScalingPercentage=100 en Control\\Power: el administrador de energía deja el escalado de baja latencia al máximo. Antes el archivo no tenía la clave principal y Windows no escribía nada.",
  },
  "Grava LowLatencyScalingPercentage=100 em Control\\Power: o gerenciador de energia deixa o escalonamento de baixa latencia no maximo. Antes o arquivo nao tinha a chave-mae e o Windows nao gravava nada.": {
    en: "Writes LowLatencyScalingPercentage=100 under Control\\Power: the power manager sets low-latency scaling to maximum. Previously the file lacked the parent key and Windows wrote nothing.",
    es: "Escribe LowLatencyScalingPercentage=100 en Control\\Power: el administrador de energía deja el escalado de baja latencia al máximo. Antes el archivo no tenía la clave principal y Windows no escribía nada.",
  },
  "Escreve RmGpsPsEnablePerCpuCoreDpc nas chaves do driver NVIDIA (nvlddmkm). Em placa AMD ou Intel o painel pula este arquivo na rodada automática.": {
    en: "Writes RmGpsPsEnablePerCpuCoreDpc in the NVIDIA driver keys (nvlddmkm). On AMD or Intel cards the panel skips this file in the automatic pass.",
    es: "Escribe RmGpsPsEnablePerCpuCoreDpc en las claves del controlador NVIDIA (nvlddmkm). En tarjeta AMD o Intel el panel omite este archivo en la pasada automática.",
  },
  "Ajustes do Windows que valem para qualquer placa: agendamento de GPU por hardware (HwSchMode), GPU Priority do MMCSS, MPO e Game DVR.": {
    en: "Windows tweaks that work on any card: hardware GPU scheduling (HwSchMode), MMCSS GPU Priority, MPO and Game DVR.",
    es: "Ajustes de Windows que valen para cualquier tarjeta: programación de GPU por hardware (HwSchMode), GPU Priority del MMCSS, MPO y Game DVR.",
  },
  "Liga o agendamento de GPU por hardware (HwSchMode=2) em AMD, NVIDIA e Intel. A variável GPU_SCHEDULER_MODE, que o Windows não lê, foi removida.": {
    en: "Turns on hardware GPU scheduling (HwSchMode=2) on AMD, NVIDIA and Intel. The GPU_SCHEDULER_MODE variable, which Windows does not read, was removed.",
    es: "Activa la programación de GPU por hardware (HwSchMode=2) en AMD, NVIDIA e Intel. La variable GPU_SCHEDULER_MODE, que Windows no lee, se eliminó.",
  },
  "Toca em inicialização ou em chaves sensíveis do Windows.": {
    en: "Touches startup entries or sensitive Windows keys.",
    es: "Toca el inicio o claves sensibles de Windows.",
  },
  "Usa remove-appxpackage, que o painel não aplica sem revisão.": {
    en: "Uses remove-appxpackage, which the panel does not apply without review.",
    es: "Usa remove-appxpackage, que el panel no aplica sin revisión.",
  },
  "Em builds que marcam o People como NonRemovable a remoção sempre falhava; agora o pacote protegido é pulado e o script sai com 0.": {
    en: "On builds that mark People as NonRemovable, removal always failed; now the protected package is skipped and the script exits with 0.",
    es: "En compilaciones que marcan People como NonRemovable, la eliminación siempre fallaba; ahora se omite el paquete protegido y el script sale con 0.",
  },
  "Remove os pacotes do Copilot e desativa políticas/serviços de IA. Apps removidos voltam pela Microsoft Store; as políticas de IA não são reimportadas pelo botão Desfazer.": {
    en: "Removes Copilot packages and disables AI policies/services. Removed apps can be reinstalled from the Microsoft Store; AI policies are not reimported by the Undo button.",
    es: "Elimina los paquetes de Copilot y desactiva políticas/servicios de IA. Las apps eliminadas vuelven desde Microsoft Store; las políticas de IA no se reimportan con el botón Deshacer.",
  },
  "Grava SvcHostSplitThresholdInKB como o tamanho exato da RAM em KB (4 GB = 4194304, 16 GB = 16777216). Na rodada completa o executor o coloca por último para o valor exato valer sobre o perfil fixo.": {
    en: "Writes SvcHostSplitThresholdInKB as the exact RAM size in KB (4 GB = 4194304, 16 GB = 16777216). In the full run the executor places it last so the exact value overrides the fixed profile.",
    es: "Escribe SvcHostSplitThresholdInKB como el tamaño exacto de la RAM en KB (4 GB = 4194304, 16 GB = 16777216). En la pasada completa el ejecutor lo coloca al final para que el valor exacto prevalezca sobre el perfil fijo.",
  },
  "Usa bcdedit, que o painel não aplica sem revisão.": {
    en: "Uses bcdedit, which the panel does not apply without review.",
    es: "Usa bcdedit, que el panel no aplica sin revisión.",
  },
  "Usa rd, sc, net, que o painel não aplica sem revisão.": {
    en: "Uses rd, sc, net, which the panel does not apply without review.",
    es: "Usa rd, sc, net, que el panel no aplica sin revisión.",
  },
  "Usa rd, que o painel não aplica sem revisão.": {
    en: "Uses rd, which the panel does not apply without review.",
    es: "Usa rd, que el panel no aplica sin revisión.",
  },
  "Usa sc, net, schtasks, powercfg e outros, que o painel não aplica sem revisão.": {
    en: "Uses sc, net, schtasks, powercfg and others, which the panel does not apply without review.",
    es: "Usa sc, net, schtasks, powercfg y otros, que el panel no aplica sin revisión.",
  },
  "Sobe a prioridade do FiveM e desliga o Game DVR; não mexe nos gráficos do jogo.": {
    en: "Raises FiveM priority and turns off Game DVR; does not touch in-game graphics.",
    es: "Sube la prioridad de FiveM y desactiva Game DVR; no toca los gráficos del juego.",
  },
  "Usa powercfg, que o painel não aplica sem revisão.": {
    en: "Uses powercfg, which the panel does not apply without review.",
    es: "Usa powercfg, que el panel no aplica sin revisión.",
  },
  "Ajuste do pacote nxFPS para latência da GPU NVIDIA (RmGpsPsEnablePerCpuCoreDpc). Em placas AMD/Intel essas chaves não têm efeito.": {
    en: "nxFPS pack tweak for NVIDIA GPU latency (RmGpsPsEnablePerCpuCoreDpc). On AMD/Intel cards these keys have no effect.",
    es: "Ajuste del paquete nxFPS para la latencia de GPU NVIDIA (RmGpsPsEnablePerCpuCoreDpc). En tarjetas AMD/Intel estas claves no tienen efecto.",
  },
};
