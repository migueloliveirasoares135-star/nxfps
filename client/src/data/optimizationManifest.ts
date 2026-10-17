export type OptimizationAsset = { id: string; name: string; type: "bat" | "reg" | "ps1"; category: string; summary: string; risk: "alto" | "revisar"; status: "review"; requiresAdmin: boolean; restore: string; notes: string[]; sourcePath: string; sha256: string };

export const optimizationManifest: OptimizationAsset[] = [
  {
    "id": "01-limpar-residuos-bat",
    "name": "01 - %limpar residuos% .bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/01 - %limpar residuos% .bat",
    "sha256": "9812d96b16b82d44060f4da72a1ef6d49b0d7b25361c57ff9ff251c43027832c"
  },
  {
    "id": "02-fps-bat",
    "name": "02 - +FPS.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/02 - +FPS.bat",
    "sha256": "38246a758fa8562431f400092dd8507d11a2482c0e39cd58e3c91499e9edde2d"
  },
  {
    "id": "03-4-limpar-cache-de-navegador-bat",
    "name": "03 - 4 Limpar Cache de Navegador.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/03 - 4 Limpar Cache de Navegador.bat",
    "sha256": "a62aa8843d3abb7308ac89cf1d109bf47073949a8e6fa77f12fe4c98e4d08d6a"
  },
  {
    "id": "04-ajustes-de-bcd-cmd",
    "name": "04 - Ajustes de BCD.cmd",
    "type": "bat",
    "category": "Inicialização",
    "summary": "Altera parâmetros de inicialização do Windows (BCDEdit).",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/04 - Ajustes de BCD.cmd",
    "sha256": "472c10e6edde52f0ec5f3bcff9293cc71753dbc9314f5424957243827d69f43e"
  },
  {
    "id": "05-ajustes-uteis-do-windows-corrigido-bat",
    "name": "05 - Ajustes uteis do Windows - CORRIGIDO.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows.",
      "Contém comando PowerShell; revisão adicional necessária.",
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/05 - Ajustes uteis do Windows - CORRIGIDO.bat",
    "sha256": "4ef46b2cd515e5a22f594baec2379f361bd85d6ce75cdb34549fbd8d91322b59"
  },
  {
    "id": "06-arquivos-temporarios-bat",
    "name": "06 - ARQUIVOS TEMPORARIOS.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/06 - ARQUIVOS TEMPORARIOS.bat",
    "sha256": "aff91a4ea10ed45c89fd9f3a458750b6e8ef20fc1f183badc9f8146db96aa097"
  },
  {
    "id": "07-ativarotimizadorwindows-bat",
    "name": "07 - ativarotimizadorwindows.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/07 - ativarotimizadorwindows.bat",
    "sha256": "af0afd392d0fbb74f3ad502655e8ca2ba3693409883fd2678d2fc1ba5157cfad"
  },
  {
    "id": "08-better-connection-bat",
    "name": "08 - Better connection.bat",
    "type": "bat",
    "category": "Rede",
    "summary": "Aplica ajustes de rede, DNS ou parâmetros TCP/IP.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/08 - Better connection.bat",
    "sha256": "3cd9e3d07ea7f8e76866851e7b203f2218394795a42049fe05a1f2e7d0cc253f"
  },
  {
    "id": "09-boost-fps-bat",
    "name": "09 - BOOST FPS.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/09 - BOOST FPS.bat",
    "sha256": "9e94ccb828a7ff79439004f79a5815e50ea64edb74bbb58899a6988ab6d2739c"
  },
  {
    "id": "10-cache-windows-update-cmd",
    "name": "10 - Cache windows update.cmd",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Interage com o Windows Update."
    ],
    "sourcePath": "bat-cmd/10 - Cache windows update.cmd",
    "sha256": "6a0a6162d55b5d7bf0fcd0c277a9676723abad514835e15435afd83df1f1a53c"
  },
  {
    "id": "11-cache-leave-bat",
    "name": "11 - Cache.Leave.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/11 - Cache.Leave.bat",
    "sha256": "e0d757843483dadf7e2f51a526f8dbdfa2091e3a32133833535c0622ea082f84"
  },
  {
    "id": "12-clean-bat",
    "name": "12 - CLEAN.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/12 - CLEAN.bat",
    "sha256": "e5a234036ba73861e237aa23c9865b8443a3a15f6bb552cad81810818b8d3196"
  },
  {
    "id": "13-cleaner-pc-bat",
    "name": "13 - Cleaner PC.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/13 - Cleaner PC.bat",
    "sha256": "f822980f05002b3702e694a1180ca4a3c8f6873831948be28200d1316e850140"
  },
  {
    "id": "14-cleanpcandemulador-bat",
    "name": "14 - CleanPCandEmulador.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/14 - CleanPCandEmulador.bat",
    "sha256": "f16286562935a0bbccbe54b0cbc4c8f16455a9d727bb34348ff6754e0c11bb95"
  },
  {
    "id": "15-clear-dns-cache-ping-improve-cmd",
    "name": "15 - Clear DNS Cache (Ping Improve).cmd",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": [
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/15 - Clear DNS Cache (Ping Improve).cmd",
    "sha256": "ceea282669ffa42045c575cb3eaf84ac18265d13d12752222f7f48e25403feda"
  },
  {
    "id": "16-clear-temp-bat",
    "name": "16 - Clear Temp.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/16 - Clear Temp.bat",
    "sha256": "e0d757843483dadf7e2f51a526f8dbdfa2091e3a32133833535c0622ea082f84"
  },
  {
    "id": "17-clear-bat",
    "name": "17 - Clear.bat",
    "type": "bat",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/17 - Clear.bat",
    "sha256": "72b4a4ec88ee7be9fcb7da30af553821556db244b32df6907a9f6c0ea52bb2c5"
  },
  {
    "id": "18-deletar-arquivos-temporarios-bat",
    "name": "18 - Deletar Arquivos Temporarios.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/18 - Deletar Arquivos Temporarios.bat",
    "sha256": "aff91a4ea10ed45c89fd9f3a458750b6e8ef20fc1f183badc9f8146db96aa097"
  },
  {
    "id": "19-desativar-windows-update-bat",
    "name": "19 - Desativar Windows Update.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Interage com o Windows Update."
    ],
    "sourcePath": "bat-cmd/19 - Desativar Windows Update.bat",
    "sha256": "7020365fbf65de916f6e23ae57548eb146d3bff4ea479ef56cb6429c615ec9d0"
  },
  {
    "id": "20-desativar-servicos-bat",
    "name": "20 - Desativar_Servicos.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Pode alterar o estado de serviços do Windows."
    ],
    "sourcePath": "bat-cmd/20 - Desativar_Servicos.bat",
    "sha256": "686c3525d4564c5735ca0e1599b3771956f93dae557eeac371a508905455e879"
  },
  {
    "id": "21-eliminador-de-sujeira-do-pc-bat",
    "name": "21 - Eliminador De Sujeira do pc .bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/21 - Eliminador De Sujeira do pc .bat",
    "sha256": "1ecd324e43bd89042897191bc74926b45c26aea6f7b2df4e1bf4bbb8a356f49e"
  },
  {
    "id": "22-ethernet-bat",
    "name": "22 - Ethernet.bat",
    "type": "bat",
    "category": "Rede",
    "summary": "Aplica ajustes de rede, DNS ou parâmetros TCP/IP.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/22 - Ethernet.bat",
    "sha256": "981000b333d61b4cba5333ad73ed892b5b2d1b76171f7339a9b8d2e0918617b3"
  },
  {
    "id": "23-fps-boost-bat",
    "name": "23 - FPS BOOST.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows.",
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/23 - FPS BOOST.bat",
    "sha256": "5be5639f496f16b8c076c79dfbf4f1e09615fd028928d06ec6cf1ec10856fb0b"
  },
  {
    "id": "24-fps-cleaner-bat",
    "name": "24 - FPS Cleaner.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/24 - FPS Cleaner.bat",
    "sha256": "78b75517a623a9df098498351b3631de401abfcb12fc13fbf9b8f0e86ec24e79"
  },
  {
    "id": "25-gpeditfuncionando-setup-bat",
    "name": "25 - gpeditfuncionando Setup.bat",
    "type": "bat",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/25 - gpeditfuncionando Setup.bat",
    "sha256": "af0afd392d0fbb74f3ad502655e8ca2ba3693409883fd2678d2fc1ba5157cfad"
  },
  {
    "id": "26-internet-boost-1-cmd",
    "name": "26 - Internet boost 1.cmd",
    "type": "bat",
    "category": "Rede",
    "summary": "Aplica ajustes de rede, DNS ou parâmetros TCP/IP.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": [
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/26 - Internet boost 1.cmd",
    "sha256": "3c3918fd171b7e617b06d4974f6f9108205bb5c9cf231b119b695f7e3db931ef"
  },
  {
    "id": "27-internet-boost-2-bat",
    "name": "27 - Internet boost 2.bat",
    "type": "bat",
    "category": "Rede",
    "summary": "Aplica ajustes de rede, DNS ou parâmetros TCP/IP.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/27 - Internet boost 2.bat",
    "sha256": "9404790e54aea021b5e3e0316ca6ddf95eef0707e243a69d72d4c41532f7109f"
  },
  {
    "id": "28-limpador-de-cache-bat",
    "name": "28 - Limpador de Cache.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/28 - Limpador de Cache.bat",
    "sha256": "9812d96b16b82d44060f4da72a1ef6d49b0d7b25361c57ff9ff251c43027832c"
  },
  {
    "id": "29-limpar-a-pasta-temp-bat",
    "name": "29 - Limpar a pasta temp.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/29 - Limpar a pasta temp.bat",
    "sha256": "9812d96b16b82d44060f4da72a1ef6d49b0d7b25361c57ff9ff251c43027832c"
  },
  {
    "id": "30-limpar-arquivos-do-navegador-bat",
    "name": "30 - LIMPAR ARQUIVOS DO NAVEGADOR.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/30 - LIMPAR ARQUIVOS DO NAVEGADOR.bat",
    "sha256": "1850b9514a92187839faed1db17264bb24a13c4f391c890a9c3069ae9172d521"
  },
  {
    "id": "31-limpar-arquivos-temporarios-do-pc-bat",
    "name": "31 - Limpar arquivos temporarios do pc.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/31 - Limpar arquivos temporarios do pc.bat",
    "sha256": "03aacfc5afbf1229dc3387e12bd4f27792e6316911270c479f387a2d2920e083"
  },
  {
    "id": "32-limpar-cmd",
    "name": "32 - LIMPAR.cmd",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/32 - LIMPAR.cmd",
    "sha256": "b38e8bd6d8e834c047fc8cd73395b7c35c86b23b70877d88209fa77d0221b45f"
  },
  {
    "id": "33-limpeza-de-cache-bat",
    "name": "33 - Limpeza de Cache.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/33 - Limpeza de Cache.bat",
    "sha256": "7260015b844352cddcab94b3383cc5e30a594cb22bf5d575097297280f3bd7c5"
  },
  {
    "id": "34-limpeza-cmd",
    "name": "34 - Limpeza.cmd",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/34 - Limpeza.cmd",
    "sha256": "8ad2edc1aa6c9e52986e30a4bf344687a2b70c7b3ea623d4d8cd6503007b99a2"
  },
  {
    "id": "35-melhorar-internet-cmd",
    "name": "35 - Melhorar Internet.cmd",
    "type": "bat",
    "category": "Rede",
    "summary": "Aplica ajustes de rede, DNS ou parâmetros TCP/IP.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": [
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/35 - Melhorar Internet.cmd",
    "sha256": "309f9a11817cc5b0bfd1565e528493154c58c4c1743ae7b64c05c0dbaa8f28c4"
  },
  {
    "id": "36-memory-optmizer-bat",
    "name": "36 - Memory Optmizer.bat",
    "type": "bat",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/36 - Memory Optmizer.bat",
    "sha256": "3b18acb93fccfd90972b7743a6eb7049d0a4c8a4babdfb4a3cb6223e499f490d"
  },
  {
    "id": "37-shader-cache-temp-dns-gpu-bat",
    "name": "37 - Shader Cache Temp DNS GPU.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Contém comando PowerShell; revisão adicional necessária.",
      "Altera configurações de rede."
    ],
    "sourcePath": "bat-cmd/37 - Shader Cache Temp DNS GPU.bat",
    "sha256": "c8772f411e9f285e6d8a1430053d1a68d472a5609ac834557e4c40f2e342841e"
  },
  {
    "id": "38-arquivos-tempororios-2-bat",
    "name": "38 - Arquivos tempororios 2.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/38 - Arquivos tempororios 2.bat",
    "sha256": "702f59dd90233c3fad511451270a0a9957d471b10ce336614e84f2a32285a0b3"
  },
  {
    "id": "39-latencia-bcd-tweaks-cmd",
    "name": "39 - Latencia BCD Tweaks.cmd",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/39 - Latencia BCD Tweaks.cmd",
    "sha256": "fb86894d253a11de0ffb86ff2895e15cd302923c05f9769b53bca0075e28b1bb"
  },
  {
    "id": "40-limpeza-de-servioos-bat",
    "name": "40 - Limpeza De Servioos.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/40 - Limpeza De Servioos.bat",
    "sha256": "13417a9f8069db2ef364fceb14ae8f7fe8677b33233d5a875ae279d50376fd89"
  },
  {
    "id": "41-otimizar-a-memoria-bat",
    "name": "41 - Otimizar a memoria.bat",
    "type": "bat",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/41 - Otimizar a memoria.bat",
    "sha256": "3b18acb93fccfd90972b7743a6eb7049d0a4c8a4babdfb4a3cb6223e499f490d"
  },
  {
    "id": "42-cpu-maximo-desempenho-bat",
    "name": "42 - cpu maximo desempenho.bat",
    "type": "bat",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "bat-cmd/42 - cpu maximo desempenho.bat",
    "sha256": "03a009403904493c6e5f4e07bb37bf3cced40abb568141f56b275cd68eb85fd5"
  },
  {
    "id": "43-limpar-arquivos-temporarios-2-bat",
    "name": "43 - Limpar Arquivos Temporarios 2.bat",
    "type": "bat",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Altera parâmetros de inicialização do Windows."
    ],
    "sourcePath": "bat-cmd/43 - Limpar Arquivos Temporarios 2.bat",
    "sha256": "37e4920fffa18b71e1dbd1abf6a0667ad02c5357ae24ca2ad7ce588d075151d7"
  },
  {
    "id": "01-14-screen-save-active-reg",
    "name": "01 - 14. Screen Save Active.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/01 - 14. Screen Save Active.reg",
    "sha256": "4705a1e9c004931c66b106ac23c178fc41b89dc45ef9f7750c5f5976c9976555"
  },
  {
    "id": "02-15-cache-do-sistema-reg",
    "name": "02 - 15. Cache do sistema.reg",
    "type": "reg",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/02 - 15. Cache do sistema.reg",
    "sha256": "7cd6128da4a9dcc5b67897a0d420522bcb19002a5fa8938a5065de8b99135f70"
  },
  {
    "id": "03-3-diminuir-tempo-de-resposta-reg",
    "name": "03 - 3. Diminuir Tempo de Resposta.reg",
    "type": "reg",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/03 - 3. Diminuir Tempo de Resposta.reg",
    "sha256": "355a0efcd3362e0bb4783adbba57c22f7b86314a7ce17de3d2ed543333662f07"
  },
  {
    "id": "04-5-ajustes-de-registro-reg",
    "name": "04 - 5. Ajustes de Registro.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/04 - 5. Ajustes de Registro.reg",
    "sha256": "523786d8d27829b28a76157c76cf8dd00daf9ffcd74d136c1c4d3ea62bb77fa4"
  },
  {
    "id": "05-acelerar-interface-e-menu-iniciar-reg",
    "name": "05 - Acelerar Interface e Menu Iniciar.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/05 - Acelerar Interface e Menu Iniciar.reg",
    "sha256": "a20885cac7486bbad667e7c1fc2bdf3e3b8cb1159a20825390bc10937788a6e3"
  },
  {
    "id": "06-ajustes-diversos-para-jogos-reg",
    "name": "06 - Ajustes Diversos para Jogos.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/06 - Ajustes Diversos para Jogos.reg",
    "sha256": "21bf8e3db28858a4d6000753f4ac674b71a77fb5a6454fd45ae34aba77ad3d5c"
  },
  {
    "id": "07-ajustes-gerais-do-windows-reg",
    "name": "07 - Ajustes Gerais do Windows.reg",
    "type": "reg",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/07 - Ajustes Gerais do Windows.reg",
    "sha256": "5b1a2f772e1217cc68f259866f0a2e5c2ffb6fe60342737d299335bf338cbac6"
  },
  {
    "id": "08-ajustes-de-rede-do-systemprofile-reg",
    "name": "08 - Ajustes de Rede do SystemProfile.reg",
    "type": "reg",
    "category": "Limpeza",
    "summary": "Remove arquivos temporários ou caches específicos do Windows e aplicativos.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/08 - Ajustes de Rede do SystemProfile.reg",
    "sha256": "a9b894ddbeb40b726a4824184911f8a1fce26a17ab0b92d987716cb62333c89a"
  },
  {
    "id": "09-ajustes-de-energia-reg",
    "name": "09 - Ajustes de energia.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/09 - Ajustes de energia.reg",
    "sha256": "f7e83b0f271072e229097025e8657c71c1fa1a358fc6ea2dd9a0f1252bb04a03"
  },
  {
    "id": "10-ajustes-para-pc-com-pouca-ram-reg",
    "name": "10 - Ajustes para PC com Pouca RAM.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/10 - Ajustes para PC com Pouca RAM.reg",
    "sha256": "f32cb946428428d5e58e4722ebd4282d9f93c0b737d3b0f91e0a2de7b6f966ce"
  },
  {
    "id": "11-aumentar-capacidade-de-resposta-reg",
    "name": "11 - Aumentar Capacidade de Resposta.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/11 - Aumentar Capacidade de Resposta.reg",
    "sha256": "2fccb9dfe39e8c8658b015c077c702f2de5b2ebd89886b6d0ea2b9efde0e486c"
  },
  {
    "id": "12-aumentar-prioridade-da-gpu-e-renderizacao-reg",
    "name": "12 - Aumentar Prioridade da GPU e Renderizacao.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/12 - Aumentar Prioridade da GPU e Renderizacao.reg",
    "sha256": "6f3e74d3080bd82f8cad8db3a0823f428594be74da0af127587ea26b9b13b26e"
  },
  {
    "id": "13-aumente-a-capacidade-de-resposta-reg",
    "name": "13 - Aumente a capacidade de resposta.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/13 - Aumente a capacidade de resposta.reg",
    "sha256": "8271239151eb099fe94adae7de2072df32ebdb9838bbf667b83244e015501e63"
  },
  {
    "id": "14-configurar-escalonamento-de-baixa-latencia-reg",
    "name": "14 - Configurar Escalonamento de Baixa Latencia.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/14 - Configurar Escalonamento de Baixa Latencia.reg",
    "sha256": "3dc3347487ecb2ec7febb2cf2907e6069abcc6ac6db2463a1c656727e827184b"
  },
  {
    "id": "15-desativar-central-de-notificacoes-reg",
    "name": "15 - Desativar Central de Notificacoes.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/15 - Desativar Central de Notificacoes.reg",
    "sha256": "99de8b560e246e069dd29f5d12f99cadf6a67d7b1efa9731f0ea306f492ed69c"
  },
  {
    "id": "16-desativar-game-dvr-reg",
    "name": "16 - Desativar Game DVR.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/16 - Desativar Game DVR.reg",
    "sha256": "7b076097207b00ba3eb39a2bf6d00506f1302b992926d7a991c38b5056d4e505"
  },
  {
    "id": "17-desativar-page-combining-reg",
    "name": "17 - Desativar Page Combining.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/17 - Desativar Page Combining.reg",
    "sha256": "4d886b1cc37e7830c1c85ab34020bb63781d459e759225f12ba38ef24ce96862"
  },
  {
    "id": "18-desativar-power-throttling-reg",
    "name": "18 - Desativar Power Throttling.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/18 - Desativar Power Throttling.reg",
    "sha256": "e37848e938cb7bb4b9a4fb0037eb74d0dec9d673c8791c7c1a55b863da3e600f"
  },
  {
    "id": "19-desativar-gamedvr-appcapture-reg",
    "name": "19 - Desativar_GameDVR_AppCapture.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/19 - Desativar_GameDVR_AppCapture.reg",
    "sha256": "db53d2dc3511affc2140c85b17c61d19f7cbcc6e0383f77bbb5c80bab9448377"
  },
  {
    "id": "20-desativar-sugestoes-pesquisa-reg",
    "name": "20 - Desativar_Sugestoes_Pesquisa.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/20 - Desativar_Sugestoes_Pesquisa.reg",
    "sha256": "5e86458df1272c3b77f3324759f0fa482b052124df3f10c3c144100ae8380bde"
  },
  {
    "id": "21-destravar-fps-reg",
    "name": "21 - Destravar FPS.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/21 - Destravar FPS.reg",
    "sha256": "37abb6167613a97b0a21bd6613a090683e1b14332ff40c5df2648c380d0d27a7"
  },
  {
    "id": "22-12-irpstacksize-reg",
    "name": "22 - 12. IRPStackSize.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/22 - 12. IRPStackSize.reg",
    "sha256": "e4b8bf0893bf9262125a8062b20f648e952406a79fae58e868c03d4113c57d60"
  },
  {
    "id": "23-13-sizreqbuf-reg",
    "name": "23 - 13. SizReqBuf.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/23 - 13. SizReqBuf.reg",
    "sha256": "b4591c420dfdd5891756a3e565f3e963613bb6a044784fd159ad248240edb07f"
  },
  {
    "id": "24-monitor-latency-tolerance-reg",
    "name": "24 - Monitor Latency Tolerance.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/24 - Monitor Latency Tolerance.reg",
    "sha256": "e65a26fff4bf1307ac3295db0163094068f2d354b3a0ddf8e6df47438fe28aee"
  },
  {
    "id": "25-optimizer-memory-reg",
    "name": "25 - Optimizer memory.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/25 - Optimizer memory.reg",
    "sha256": "022fff39bed0d95acfdf21e4894f059359241db46d9e9af139407c9343593c35"
  },
  {
    "id": "26-otimizar-gpu-reg",
    "name": "26 - Otimizar GPU.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/26 - Otimizar GPU.reg",
    "sha256": "af14110da7cbf27f6104c811c5e15fb46b35938dfe2ef59922acbaea01166b12"
  },
  {
    "id": "27-power-throttling-off-reg",
    "name": "27 - Power Throttling Off.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/27 - Power Throttling Off.reg",
    "sha256": "69512bb34675a22cf34c187ce3b1279c36917f6caa332b1eaf04c9fec00b9d56"
  },
  {
    "id": "28-prioridade-maxima-para-jogos-reg",
    "name": "28 - Prioridade Maxima para Jogos.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/28 - Prioridade Maxima para Jogos.reg",
    "sha256": "253b1fe68ead0fc3d9772f88497226eab530e16f8ef2421dac04caf48e4664fc"
  },
  {
    "id": "29-prioridade-do-windows-para-programas-reg",
    "name": "29 - Prioridade do Windows para Programas.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/29 - Prioridade do Windows para Programas.reg",
    "sha256": "95b4278e923fd9e67a7fa1319ae813c20650cf95c27b7b0a9331be7a9a054339"
  },
  {
    "id": "30-reduzir-delay-reg",
    "name": "30 - Reduzir Delay.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/30 - Reduzir Delay.reg",
    "sha256": "5a0ac3ae65c28ca31d8cf2850e958f11503401aa079290db1c845fe1b1601db2"
  },
  {
    "id": "31-reduzir-input-lag-reg",
    "name": "31 - Reduzir Input Lag.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/31 - Reduzir Input Lag.reg",
    "sha256": "4746275d28a2a2bdf81786be1e0d82b855d18209b3d40d56f4c40b303ca84b51"
  },
  {
    "id": "32-gpu-mmcss-gamemode-priority-reg",
    "name": "32 - GPU MMCSS GameMode Priority.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/32 - GPU MMCSS GameMode Priority.reg",
    "sha256": "16f5e81f501fe0a0df9e9ed7ade64168ee26b7037a60599db6e4440184d425d7"
  },
  {
    "id": "33-gpu-scheduler-mode-reg",
    "name": "33 - GPU_SCHEDULER_MODE.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/33 - GPU_SCHEDULER_MODE.reg",
    "sha256": "27ca8f431c7b83c6e67aec22135401ba3b006b653821325cd3ba80404a0f9a20"
  },
  {
    "id": "34-overlaytestmode-5-reg",
    "name": "34 - OverlayTestMode_5.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/34 - OverlayTestMode_5.reg",
    "sha256": "9f0f288691325a6f05206bc93816d95f4bb066ad0d13488347b8736af083fdd1"
  },
  {
    "id": "35-win32priorit-26-reg",
    "name": "35 - Win32Priorit_26.reg",
    "type": "reg",
    "category": "Avançado",
    "summary": "Pacote de ajustes avançados aguardando análise individual.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": [
      "Nenhum comportamento especial foi liberado; arquivo permanece em revisão."
    ],
    "sourcePath": "reg/35 - Win32Priorit_26.reg",
    "sha256": "b3b666c157e8c46fe317e25e5182aa61c9ae0e1d6125edeff7a24326466e93d4"
  },
  {
    "id": "desativar-anuncios-e-sugestoes-bat",
    "name": "Desativar Anúncios e sugestoes.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Debloater apps/Debloater separados/Desativar Anúncios e sugestoes.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Anúncios e sugestoes.bat",
    "sha256": "4cd8c5adac9c0163fdd6bce01859c0316cea5c062bbe204b0ed11b91b0bd61fd"
  },
  {
    "id": "desativar-copilot-bat",
    "name": "Desativar Copilot.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Debloater apps/Debloater separados/Desativar Copilot.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Copilot.bat",
    "sha256": "dc653f76418d9767127d038bce9f4473e5cf6442d4e7417e01844f97cc278435"
  },
  {
    "id": "desativar-cortana-bat",
    "name": "Desativar Cortana.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Desativar Cortana.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Cortana.bat",
    "sha256": "daa30a9e4b4a62ad6e7430b66db0c7af6a3df9934ad0639b61f42e9d0426c11f"
  },
  {
    "id": "windows-3dbuilder-bat",
    "name": "Windows 3Dbuilder.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows 3Dbuilder.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows 3Dbuilder.bat",
    "sha256": "7d5ec1e5dec5d84272e7c1cd9a897d470e0544eea5da05027badf29e7f68bc17"
  },
  {
    "id": "windows-alarms-bat",
    "name": "Windows Alarms.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Alarms.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Alarms.bat",
    "sha256": "9f098bb76c5518845510d7343af41b322ce2e333f3a2383ae046a18e5a5e8706"
  },
  {
    "id": "windows-calendar-bat",
    "name": "Windows Calendar.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Calendar.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Calendar.bat",
    "sha256": "9a7d207543a733acdbc14eb4a969d0a8fb137a6f17666d959f3247e9a8cc23ea"
  },
  {
    "id": "windows-camera-bat",
    "name": "Windows Camera.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Camera.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Camera.bat",
    "sha256": "cd29ce382ffa45721df7bbb4de18627ba5fbf71df67809cf8a54f3ec57a72a6a"
  },
  {
    "id": "windows-getstarted-bat",
    "name": "Windows Getstarted.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Getstarted.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Getstarted.bat",
    "sha256": "a63084ba150c9a08b508de6362f1d01c0da266bd7f4dac9a11b968e2c9ea4034"
  },
  {
    "id": "windows-groove-bat",
    "name": "Windows Groove.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Groove.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Groove.bat",
    "sha256": "9dd1eafe9557eb91bc47e05717f2ca5604f951e976e28efb9ee315d18b004467"
  },
  {
    "id": "windows-messaging-bat",
    "name": "Windows Messaging.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Messaging.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Messaging.bat",
    "sha256": "832f5b63e66b3093d0ff6a351531aca7d70598c18536fd58bed4a221c9399e51"
  },
  {
    "id": "windows-music-bat",
    "name": "Windows Music.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Music.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Music.bat",
    "sha256": "f13b23a49fcd8c4506dd914cc98980d5fe4e40f1a7d8a8d850c873b40b3e9877"
  },
  {
    "id": "windows-news-bat",
    "name": "Windows News.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows News.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows News.bat",
    "sha256": "67b742c50535b3ee6a5747b3bcf58ca26ed933de60deb4a0daf6f44fe416a148"
  },
  {
    "id": "windows-officehub-bat",
    "name": "Windows Officehub.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Officehub.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Officehub.bat",
    "sha256": "88a2242a4e3572a27d4d413fc7dbf09164e502bd87b3abe756e22b93278097dd"
  },
  {
    "id": "windows-people-bat",
    "name": "Windows People.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows People.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows People.bat",
    "sha256": "238a1f59d073ee01097ddfd907a33fd4f878b50a5a499b39008dd0e774969324"
  },
  {
    "id": "windows-phone-bat",
    "name": "Windows Phone.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows Phone.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows Phone.bat",
    "sha256": "65188832b32990dbedba03f8f69eb665a9d3ccdba96c37ac3406ca8d2ebe70a4"
  },
  {
    "id": "windows-maps-bat",
    "name": "Windows maps.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/Debloater separados/Windows maps.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Windows maps.bat",
    "sha256": "199daff9673b4f6abcd538fa6619a14622307fa3669508a50a826571601636bc"
  },
  {
    "id": "remova-tudo-de-uma-vez-bat",
    "name": "REMOVA TUDO DE UMA VEZ.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/REMOVA TUDO DE UMA VEZ.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/REMOVA TUDO DE UMA VEZ.bat",
    "sha256": "b4a493675be97afcb974a7c315656e041c2a36c22ee4f0b9f8dd698b8eae82ba"
  },
  {
    "id": "reverta-os-debloaters-bat",
    "name": "REVERTA OS DEBLOATERS.bat",
    "type": "bat",
    "category": "Debloater",
    "summary": "Remove ou desativa aplicativos pré-instalados e telemetria do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Debloater apps/REVERTA OS DEBLOATERS.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/REVERTA OS DEBLOATERS.bat",
    "sha256": "6e5edae23b046637035a588db1ac333db2d43eb3b9e6f200fd8a8712638eaee1"
  },
  {
    "id": "remover-desativar-ia-windows-ps1",
    "name": "Remover_Desativar_IA_Windows.ps1",
    "type": "ps1",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Diminuir Processos do Windows/Remover_Desativar_IA_Windows.ps1. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "ps1/Remover_Desativar_IA_Windows.ps1",
    "sha256": "8b439a414c004b6374420bee60b990558a386385ce71f482f7f24fbbf0e405cd"
  },
  {
    "id": "svchost-automatico-jogos-bat",
    "name": "SvcHost_Automatico_Jogos.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Diminuir Processos do Windows/SvcHost_Automatico_Jogos.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/SvcHost_Automatico_Jogos.bat",
    "sha256": "7b4c5933e777e51305b913f1536091cc31ec0434801199a76a5ddd5df9a8a429"
  },
  {
    "id": "1-4gb-ram-reg",
    "name": "1. 4GB Ram.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/1. 4GB Ram.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/1. 4GB Ram.reg",
    "sha256": "e49d5df278fe85114e5f9c506a5d7d3e389ca6ef370f91178fd1a2213ea794b9"
  },
  {
    "id": "2-6gb-ram-reg",
    "name": "2. 6GB Ram.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/2. 6GB Ram.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/2. 6GB Ram.reg",
    "sha256": "b29c6ad498f931f8a2445fa1878860b6790abf23f06149dadff7c96e753ad487"
  },
  {
    "id": "3-8gb-ram-reg",
    "name": "3. 8GB Ram.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/3. 8GB Ram.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/3. 8GB Ram.reg",
    "sha256": "c914e8ed41a1155fb963ed6d1cabc8aec165d8d658372927fcfa6c9acf1b7bb2"
  },
  {
    "id": "4-12gb-ram-reg",
    "name": "4. 12GB Ram.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/4. 12GB Ram.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/4. 12GB Ram.reg",
    "sha256": "f5c0706401c460f284f765e73484da48e9ea1eb3785685b7c22aac44bea43025"
  },
  {
    "id": "5-16gb-ram-reg",
    "name": "5. 16GB Ram.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/5. 16GB Ram.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/5. 16GB Ram.reg",
    "sha256": "a27cf71bd1a628a48ea81aaca3f3665acdbbc77cce85c9a97ce4634ddb26f963"
  },
  {
    "id": "6-32gb-ram-reg",
    "name": "6. 32GB Ram.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/6. 32GB Ram.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/6. 32GB Ram.reg",
    "sha256": "5da427cbc48f441f1749c511bb68eb7b9c1cd41cb6f8f1f5e460b6d4ed70f60b"
  },
  {
    "id": "8-reset-to-default-reg",
    "name": "8. reset to Default.reg",
    "type": "reg",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/8. reset to Default.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/8. reset to Default.reg",
    "sha256": "dad928d8440299ef0976d64edfad61f66ed0ac28050ea33eb1cfb140b55d8681"
  },
  {
    "id": "limpar-cache-memoria-ram-bat",
    "name": "Limpar CACHE Memória RAM.bat",
    "type": "bat",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/Limpar CACHE Memória RAM.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Limpar CACHE Memória RAM.bat",
    "sha256": "23ce39da196016283d1188757e0879860c9e97a0b9248490175bcd783b741c8a"
  },
  {
    "id": "otimizar-memory-management-bat",
    "name": "Otimizar Memory Management.bat",
    "type": "bat",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: OtimizadorDeRam/Otimizar Memory Management.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Otimizar Memory Management.bat",
    "sha256": "ba064a2885836083c53e48f8097a22aad836a42f6d5a39e1cf848a3cbfd65a62"
  },
  {
    "id": "ram-pagefile-compression-diagnostic-bat",
    "name": "RAM - Pagefile Compression Diagnostic.bat",
    "type": "bat",
    "category": "Memória",
    "summary": "Aplica ajustes relacionados a memória e desempenho do sistema.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: OtimizadorDeRam/RAM - Pagefile Compression Diagnostic.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/RAM - Pagefile Compression Diagnostic.bat",
    "sha256": "3e54ae9f12eb1fbee2218ed986a51564b05f35d766d357d1fd0881c988eb66cf"
  },
  {
    "id": "instalar-plano-nxfps-bat",
    "name": "Instalar-Plano-nxFPS.bat",
    "type": "bat",
    "category": "Energia",
    "summary": "Instala ou aplica um plano de energia do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Plano de energia/Instalar-Plano-nxFPS.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Instalar-Plano-nxFPS.bat",
    "sha256": "389b3c0cc36f1759710ce7dcb532b4dbb71f01074fe69928254a26662dca4f02"
  },
  {
    "id": "ajustar-mascara-de-efeitos-visuais-do-usuario-bat",
    "name": "Ajustar Mascara de Efeitos Visuais do Usuario.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Ajustar Mascara de Efeitos Visuais do Usuario.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Ajustar Mascara de Efeitos Visuais do Usuario.bat",
    "sha256": "65cbccdfbce6fa0da697aa9c6d083e8e3068e34b7f53655c3fa89295b99908d0"
  },
  {
    "id": "desativar-bing-e-cortana-na-pesquisa-bat",
    "name": "Desativar Bing e Cortana na Pesquisa.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Desativar Bing e Cortana na Pesquisa.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Bing e Cortana na Pesquisa.bat",
    "sha256": "1b91aeae796ae3473d6fc2f978759e0db16e4d28cabc253703b3f05dc9a4f10e"
  },
  {
    "id": "desativar-cortana-por-politica-bat",
    "name": "Desativar Cortana por Politica.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Desativar Cortana por Politica.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Cortana por Politica.bat",
    "sha256": "37afe4422a69121f7fbe1f0431d52115e9cadeff35ecdd0852337fcbdcd95297"
  },
  {
    "id": "desativar-historico-de-atividades-bat",
    "name": "Desativar Historico de Atividades.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: Windows/Desativar Historico de Atividades.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Historico de Atividades.bat",
    "sha256": "1dfe193f01f0f09e38dc223e524e479090f7927eeedaf04bc532a3273985bd1e"
  },
  {
    "id": "desativar-historico-de-pesquisa-do-windows-bat",
    "name": "Desativar Historico de Pesquisa do Windows.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Desativar Historico de Pesquisa do Windows.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Historico de Pesquisa do Windows.bat",
    "sha256": "5e100c8d87b050a8a3d1ea27b7cf25b261f83463cb67fd189794fb86f87cbf2d"
  },
  {
    "id": "desativar-transparencia-do-windows-bat",
    "name": "Desativar Transparencia do Windows.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Desativar Transparencia do Windows.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Desativar Transparencia do Windows.bat",
    "sha256": "a8a0ca686c96915ff347a2c4caa36e3bc6a4a9008358b2cc33569d90fd4ff2a1"
  },
  {
    "id": "reduzir-efeitos-visuais-e-animacoes-do-windows-bat",
    "name": "Reduzir Efeitos Visuais e Animacoes do Windows.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Reduzir Efeitos Visuais e Animacoes do Windows.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Reduzir Efeitos Visuais e Animacoes do Windows.bat",
    "sha256": "0853a0048c3bf1b646020caa29dd14a3e951077fe5180eaed9ef585e445c59e3"
  },
  {
    "id": "reduzir-telemetria-do-windows-allowtelemetry-0-bat",
    "name": "Reduzir Telemetria do Windows - AllowTelemetry 0.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Reduzir Telemetria do Windows - AllowTelemetry 0.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Reduzir Telemetria do Windows - AllowTelemetry 0.bat",
    "sha256": "21d428ae2a7c382438f96a8be244fb169152f9cdffae290a32d0472737122e8b"
  },
  {
    "id": "sem-alteracoes-indexacao-bat",
    "name": "Sem Alteracoes - Indexacao.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Windows/Sem Alteracoes - Indexacao.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Sem Alteracoes - Indexacao.bat",
    "sha256": "bb66eb20dc72957d042f82cc0ec9f4b7565e53ed5053249d7559ee7146ede11c"
  },
  {
    "id": "05-input-devices-panel-bat",
    "name": "05 - Input Devices Panel.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/05 - Input Devices Panel.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/05 - Input Devices Panel.bat",
    "sha256": "d14770aaa0eaed88617d2f421ba8419aee254e2f0c6b1ae66a10b03303642fc1"
  },
  {
    "id": "3-inputlag-tweaks-bat",
    "name": "3. InputLag Tweaks.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/3. InputLag Tweaks.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/3. InputLag Tweaks.bat",
    "sha256": "6216aa0d6bbf352412104c63284251ea7a69e38b05ddc49373b8e7931d542c19"
  },
  {
    "id": "inputlag-do-mouse-bat",
    "name": "Inputlag do Mouse.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/Inputlag do Mouse.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Inputlag do Mouse.bat",
    "sha256": "ea677f095ff1fde6b1161e9fdae8c62fdf4cbeff23313610527229e9fc7bbf50"
  },
  {
    "id": "resposta-do-houver-do-mouse-bat",
    "name": "Resposta do Houver do Mouse.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/Resposta do Houver do Mouse.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Resposta do Houver do Mouse.bat",
    "sha256": "4192675867e89d0972ab9d21d8c383fbdd719df30f2d01dd1c0467b0573c9620"
  },
  {
    "id": "resposta-do-teclado-bat",
    "name": "Resposta do Teclado.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/Resposta do Teclado.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Resposta do Teclado.bat",
    "sha256": "cbfa7e8ad3bbf5c8b772b361f271448087db9df2439128e683ab0f0e51072887"
  },
  {
    "id": "teclas-de-aderencia-bat",
    "name": "Teclas de Aderencia.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/Teclas de Aderencia.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Teclas de Aderencia.bat",
    "sha256": "153767d67fdc581ea3df2eb41b8a329e45d3f53276b1df93bd32b1f06aeba45a"
  },
  {
    "id": "teclas-de-alternancia-bat",
    "name": "Teclas de Alternancia.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/Teclas de Alternancia.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Teclas de Alternancia.bat",
    "sha256": "d7e7ffec8823480c5903478858037c927323391de036a17165dd22416a69a280"
  },
  {
    "id": "bcdedit1-cmd",
    "name": "bcdedit1.cmd",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/bcdedit1.cmd. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/bcdedit1.cmd",
    "sha256": "48e776d244334f7a9a9adba16eed1269aad361e553fbe7c01788364e691c0856"
  },
  {
    "id": "bcdedit2tick-cmd",
    "name": "bcdedit2tick.cmd",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/cmd/bcdedit2tick.cmd. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/bcdedit2tick.cmd",
    "sha256": "b17490ddaff92d1160fba16ade97482be037d0bec1db4b9545064839f1c97436"
  },
  {
    "id": "01-mouse-acceleration-off-reg",
    "name": "01 - Mouse Acceleration OFF.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/01 - Mouse Acceleration OFF.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/01 - Mouse Acceleration OFF.reg",
    "sha256": "8e7cb062cf94364deda5fcd1bb805b7f9ef6ffcabca555174dc67a87e23c0ae7"
  },
  {
    "id": "02-keyboard-response-fast-reg",
    "name": "02 - Keyboard Response Fast.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/02 - Keyboard Response Fast.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/02 - Keyboard Response Fast.reg",
    "sha256": "9f82fae05fcbc12579c5fac17aafbb292e8fe2b30d48ca1aaa3ecc4fad5bf003"
  },
  {
    "id": "03-mouse-trails-off-reg",
    "name": "03 - Mouse Trails OFF.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/03 - Mouse Trails OFF.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/03 - Mouse Trails OFF.reg",
    "sha256": "29a95ba49dde153db9583a43f3940fa657fcb9d6d4ea640326547af9796f1ab9"
  },
  {
    "id": "04-mouse-hover-fast-reg",
    "name": "04 - Mouse Hover Fast.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/04 - Mouse Hover Fast.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/04 - Mouse Hover Fast.reg",
    "sha256": "83fabe60a527194282ef60e2a887520114dbecec4b5d802348f375ec062f8dac"
  },
  {
    "id": "1-globaltimerresolution-reg",
    "name": "1. GlobalTimerResolution.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/1. GlobalTimerResolution.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/1. GlobalTimerResolution.reg",
    "sha256": "79c6a088f316f2df59ab2c85c560557d3458d3b8540518c7785ac71ee1abcca9"
  },
  {
    "id": "2-remove-mouse-acceleration-reg",
    "name": "2. Remove Mouse Acceleration.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/2. Remove Mouse Acceleration.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/2. Remove Mouse Acceleration.reg",
    "sha256": "02b123f2b806fc62ae38ce003b0ab5df7ad81ceb57e4e51f50f8b84485b4966c"
  },
  {
    "id": "input1-reg",
    "name": "input1.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/input1.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/input1.reg",
    "sha256": "0fd1aa693b23667450db65177c0f56466f0b70de89e5936040597dadf0733824"
  },
  {
    "id": "input2-reg",
    "name": "input2.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/input2.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/input2.reg",
    "sha256": "e21ee7c60ad8347ed8dc8f69dbbb17ffa3457a9a99a942ceb6de2d7f5cf77286"
  },
  {
    "id": "input3-reg",
    "name": "input3.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/input3.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/input3.reg",
    "sha256": "d629ed6a9be6ac6f607c4cffe32a05df308e8a48182a1d3cfac7a74edbfad0cd"
  },
  {
    "id": "input4-reg",
    "name": "input4.reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/input4.reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/input4.reg",
    "sha256": "b9ea47fbf61b6dbe26ebd4b0db96773f516411ac9c345e735122b72c91b2a0c4"
  },
  {
    "id": "menos-flags-reg",
    "name": "menos flags .reg",
    "type": "reg",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: Zero InputLag/1. -inputlag/regedit/menos flags .reg. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "reg/menos flags .reg",
    "sha256": "e2521594adb8fa6cf5c067e8182ef12e4fbce26d837c56adb0003d15f1d5a8b7"
  },
  {
    "id": "ativar-servicoes-bat",
    "name": "ativar serviçoes.bat",
    "type": "bat",
    "category": "Windows",
    "summary": "Altera componentes, serviços ou políticas do Windows.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: ativar serviçoes.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/ativar serviçoes.bat",
    "sha256": "17d9ca2617aea5644939b5261dcac612d59e8ad9355c1eca6de1c370fb3c9fd8"
  },
  {
    "id": "gta-exe-high-performance-gpu-bat",
    "name": "GTA EXE High Performance GPU.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/GTA V/GTA EXE High Performance GPU.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/GTA EXE High Performance GPU.bat",
    "sha256": "14b2ca8012222ae30e40d0275233c9287a5d837f9f5ce6d8e73b4fe3d14dd4b1"
  },
  {
    "id": "gta-fullscreen-optimization-off-per-exe-bat",
    "name": "GTA Fullscreen Optimization OFF per EXE.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/GTA V/GTA Fullscreen Optimization OFF per EXE.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/GTA Fullscreen Optimization OFF per EXE.bat",
    "sha256": "ee38554cc92d73946eab4355b00d0a87bf2ac8519dc1e2beb54b3ee65f531ced"
  },
  {
    "id": "gta5-process-high-priority-bat",
    "name": "GTA5 Process High Priority.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/GTA V/GTA5 Process High Priority.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/GTA5 Process High Priority.bat",
    "sha256": "18e661d52113c9080616c1db521c9e455cd3fd5f748f9f00333a45caa0e0e113"
  },
  {
    "id": "rockstar-launcher-above-normal-bat",
    "name": "Rockstar Launcher Above Normal.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/GTA V/Rockstar Launcher Above Normal.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Rockstar Launcher Above Normal.bat",
    "sha256": "10bd27f2569e333a674dcc71580ec692f09ed457b109b01c9150637cd76bfacb"
  },
  {
    "id": "02-clean-fivem-main-cache-bat",
    "name": "02 - Clean FiveM Main Cache.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/bat/02 - Clean FiveM Main Cache.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/02 - Clean FiveM Main Cache.bat",
    "sha256": "03674b491547c6cdc377ab9c9887e4f5f9f5585509130f7d9aab1b23ca0929d4"
  },
  {
    "id": "03-clean-fivem-server-cache-bat",
    "name": "03 - Clean FiveM Server Cache.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/bat/03 - Clean FiveM Server Cache.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/03 - Clean FiveM Server Cache.bat",
    "sha256": "2245e4c378faad98e59b4e80a620459f1cc7d5caead300bc3724125872d3c9f7"
  },
  {
    "id": "04-clean-fivem-logs-and-crashes-bat",
    "name": "04 - Clean FiveM Logs and Crashes.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/bat/04 - Clean FiveM Logs and Crashes.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/04 - Clean FiveM Logs and Crashes.bat",
    "sha256": "245ff36abe64e58564f89f7f71264efe41c61ced4c00086f9979e9a27ad61f13"
  },
  {
    "id": "05-open-fivem-data-folder-bat",
    "name": "05 - Open FiveM Data Folder.bat",
    "type": "bat",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": false,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/bat/05 - Open FiveM Data Folder.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/05 - Open FiveM Data Folder.bat",
    "sha256": "bb5774c49695834fbff79bf51ec62220fdc2ea6e04714dfb2aaf583574e2530b"
  },
  {
    "id": "nxfps-prioridade-alta-fivem-ps1",
    "name": "nxFPS_Prioridade_Alta_FiveM.ps1",
    "type": "ps1",
    "category": "Jogos e latência",
    "summary": "Altera configurações relacionadas a jogos, latência, GPU ou prioridade.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: fivem +fps/nxFPS_Prioridade_Alta_FiveM.ps1. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "ps1/nxFPS_Prioridade_Alta_FiveM.ps1",
    "sha256": "fbb3542c31a38e5be8635da880313f435ac7621977a1ac191b83fbfdf104ff5e"
  },
  {
    "id": "ajustar-o-tempo-de-inatividade-do-hd-bat",
    "name": "Ajustar o Tempo de Inatividade do HD.bat",
    "type": "bat",
    "category": "Armazenamento",
    "summary": "Aplica otimizações de disco, TRIM e manutenção de HDD/SSD.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: otimizar hd e ssd/HDD/Ajustar o Tempo de Inatividade do HD.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Ajustar o Tempo de Inatividade do HD.bat",
    "sha256": "e2df761fa8184b835ad24bfec359d3fb2a3656cdca1e95ff764e25cd828515e8"
  },
  {
    "id": "hdd-bat",
    "name": "HDD.bat",
    "type": "bat",
    "category": "Armazenamento",
    "summary": "Aplica otimizações de disco, TRIM e manutenção de HDD/SSD.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: otimizar hd e ssd/HDD/HDD.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/HDD.bat",
    "sha256": "94fd62e88e9cd8c519d1b14d6f406390fb94b2aaf3fa8d7c3b4367f140d51c78"
  },
  {
    "id": "habilitar-trim-bat",
    "name": "Habilitar TRIM.bat",
    "type": "bat",
    "category": "Armazenamento",
    "summary": "Aplica otimizações de disco, TRIM e manutenção de HDD/SSD.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: otimizar hd e ssd/SSD/Outras otimizaçoes para SSD/Habilitar TRIM.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/Habilitar TRIM.bat",
    "sha256": "b2d6ebf04f36c0a635f8654e2a869cf14a1f18569f488430818cebb43c1dd804"
  },
  {
    "id": "nexus-ssd-trim-optimize-chkdsk-bat",
    "name": "NEXUS SSD - TRIM Optimize CHKDSK.bat",
    "type": "bat",
    "category": "Armazenamento",
    "summary": "Aplica otimizações de disco, TRIM e manutenção de HDD/SSD.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: otimizar hd e ssd/SSD/Outras otimizaçoes para SSD/NEXUS SSD - TRIM Optimize CHKDSK.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/NEXUS SSD - TRIM Optimize CHKDSK.bat",
    "sha256": "1e7a9fe3a5dea527023b10f1f71c676b2ea85278148ef01d408aa89ee51e19fd"
  },
  {
    "id": "reverter-otimizacoes-para-ssd-bat",
    "name": "REVERTER otimizaçoes para SSD.bat",
    "type": "bat",
    "category": "Armazenamento",
    "summary": "Aplica otimizações de disco, TRIM e manutenção de HDD/SSD.",
    "risk": "alto",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Backup necessário antes de aplicar",
    "notes": ["Origem: otimizar hd e ssd/SSD/Outras otimizaçoes para SSD/REVERTER otimizaçoes para SSD.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/REVERTER otimizaçoes para SSD.bat",
    "sha256": "9a333aae114e5c6fbda7c33fcb012e2cc0193a7d0dd22a7acf04e16374849814"
  },
  {
    "id": "ssd-bat",
    "name": "SSD.bat",
    "type": "bat",
    "category": "Armazenamento",
    "summary": "Aplica otimizações de disco, TRIM e manutenção de HDD/SSD.",
    "risk": "revisar",
    "status": "review",
    "requiresAdmin": true,
    "restore": "Revisão necessária",
    "notes": ["Origem: otimizar hd e ssd/SSD/Outras otimizaçoes para SSD/SSD.bat. Aguardando revisão humana do conteúdo e do requisito de administrador."],
    "sourcePath": "bat-cmd/SSD.bat",
    "sha256": "8374ca45f04d73f587bc4625413e2c3af686f108dbc276e543b2afea0af30baa"
  }
];
