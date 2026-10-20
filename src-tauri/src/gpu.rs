//! Uso e temperatura da placa de vídeo.
//!
//! Em NVIDIA usamos o `nvidia-smi.exe` que o próprio driver instala em System32: ele devolve os
//! mesmos números que o Gerenciador de Tarefas mostra, sem DLL privada e sem import table nova.
//! Sem ele (AMD/Intel ou driver antigo) o uso vem dos contadores de GPU Engine do Windows, os
//! mesmos que o Gerenciador soma, e a temperatura fica explicitamente indisponível — nada de 0 °C
//! inventado na tela do cliente.
use crate::pwsh;
use std::process::Command;

const NVIDIA_QUERY: &str =
    "--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,fan.speed";
const NVIDIA_FORMAT: &str = "--format=csv,noheader,nounits";

/// "NVIDIA GeForce GTX 960, 1, 37, 372, 4096, 51" em uma única chamada: cada `nvidia-smi`
/// custa algumas centenas de milissegudos conversando com o driver, e isso roda a cada 4 s.
fn nvidia_status() -> Option<serde_json::Value> {
    let root = std::env::var("SystemRoot").ok()?;
    let exe = format!("{}\\System32\\nvidia-smi.exe", root);
    if !std::path::Path::new(&exe).exists() {
        return None;
    }

    let mut command = Command::new(&exe);
    command
        .args([NVIDIA_QUERY, NVIDIA_FORMAT])
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::null());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(pwsh::CREATE_NO_WINDOW);
    }

    let output = command.output().ok()?;
    if !output.status.success() {
        return None;
    }
    let line = String::from_utf8_lossy(&output.stdout)
        .lines()
        .next()?
        .trim()
        .to_string();
    let mut fields = line.split(',').map(|field| field.trim());
    let name = fields.next()?.to_string();
    let number = |field: Option<&str>| field.and_then(|text| text.parse::<f64>().ok()).unwrap_or(-1.0);
    let percent = number(Some(fields.next()?));
    let temp_c = number(Some(fields.next()?));
    let mem_used = number(Some(fields.next()?));
    let mem_total = number(Some(fields.next()?));
    let fan = fields.next().map_or(-1.0, |text| text.parse::<f64>().unwrap_or(-1.0));

    if percent < 0.0 {
        return None;
    }

    Some(serde_json::json!({
        "vendor": "NVIDIA",
        "name": name,
        "percent": percent,
        "tempC": temp_c,
        "memUsedMb": mem_used,
        "memTotalMb": mem_total,
        "fanPercent": fan,
        "source": "nvidia-smi",
    }))
}

/// Uma linha de PowerShell: soma os motores de cada tipo e devolve o maior, que é o que o
/// Gerenciador de Tarefas escreve no nó "GPU". Temperatura não existe nesses contadores.
const WINDOWS_GPU_SCRIPT: &str = r#"
$engines = @(Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine)
$best = 0.0
foreach ($group in ($engines | Group-Object { if ($_.Name -match 'engtype_(\w+)') { $Matches[1] } else { 'outro' } })) {
  $sum = ($group.Group | ForEach-Object { [double]$_.UtilizationPercentage } | Measure-Object -Sum).Sum
  if ($sum -gt $best) { $best = $sum }
}
$name = (Get-CimInstance -ClassName Win32_VideoController | Select-Object -First 1).Name
$gpu = @{ vendor = 'Windows'; name = $name; percent = [math]::Round($best, 1); tempC = -1; memUsedMb = -1; memTotalMb = -1; fanPercent = -1; source = 'desempenho' }
$gpu | ConvertTo-Json -Compress
"#;

fn windows_status() -> Option<serde_json::Value> {
    pwsh::run_json(&pwsh::script(WINDOWS_GPU_SCRIPT)).ok()
}

#[tauri::command]
pub async fn get_gpu_status() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(|| match nvidia_status().or_else(windows_status) {
        Some(value) => Ok(value),
        None => Err("Este PC não expõe uso da placa de vídeo para o painel".to_string()),
    })
    .await
    .map_err(|_| "Não foi possível ler a placa de vídeo".to_string())?
}
