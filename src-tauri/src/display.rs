//! Informações da tela: resolução, taxa de atualização e o monitor que o Windows enxerga.
//!
//! O painel já mudou a cor por aqui escrevendo a tabela gamma do adaptador
//! (`SetDeviceGammaRamp`), mas isso foi tirado do produto: em placa NVIDIA a saturação agora vai
//! direto pelo Digital Vibrance do driver, e em AMD não havia como prometer um resultado. Sobrou
//! só a leitura, que não altera nada no PC do cliente.
use crate::pwsh;

const DISPLAY_SCRIPT: &str = r#"
$vc = @(Get-CimInstance Win32_VideoController)[0]
$name = ''
$mon = @(Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID -ErrorAction SilentlyContinue)
if ($mon.Count -gt 0 -and $mon[0].UserFriendlyName) {
  $name = (($mon[0].UserFriendlyName | Where-Object { $_ -ne 0 -and $_ -ne 65535 } | ForEach-Object { [char]$_ }) -join '').Trim()
}
[pscustomobject]@{
  width = [int]$vc.CurrentHorizontalResolution
  height = [int]$vc.CurrentVerticalResolution
  refreshHz = [int]$vc.CurrentRefreshRate
  bitsPerPel = [int]$vc.CurrentBitsPerPixel
  mode = $vc.VideoModeDescription
  gpu = $vc.Name
  monitor = $name
} | ConvertTo-Json -Compress
"#;

#[tauri::command]
pub async fn get_display_info() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(|| pwsh::run_json(&pwsh::script(DISPLAY_SCRIPT)))
        .await
        .map_err(|_| "Não foi possível ler as configurações de tela".to_string())?
}
