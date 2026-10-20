//! Controle de cor pelo curve ramp do adaptador de vídeo (SetDeviceGammaRamp).
//! É o caminho que funciona em NVIDIA, AMD e Intel sem instalar nada e sem depender de
//! driver específico. Guardamos a tabela original para o botão "Restaurar" voltar ao padrão.
use crate::pwsh;
use std::sync::Mutex;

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

#[derive(Clone)]
#[repr(C)]
struct GammaRamp {
    red: [u16; 256],
    green: [u16; 256],
    blue: [u16; 256],
}

// GetDC/ReleaseDC ficam em user32 e as ramps em gdi32: sem os `link` abaixo o binário não
// resolve os símbolos, porque o Rust só anexa kernel32 por padrão.
#[link(name = "user32")]
extern "system" {
    fn GetDC(hwnd: *mut core::ffi::c_void) -> *mut core::ffi::c_void;
    fn ReleaseDC(hwnd: *mut core::ffi::c_void, hdc: *mut core::ffi::c_void) -> i32;
}

#[link(name = "gdi32")]
extern "system" {
    fn GetDeviceGammaRamp(hdc: *mut core::ffi::c_void, ramp: *mut GammaRamp) -> i32;
    fn SetDeviceGammaRamp(hdc: *mut core::ffi::c_void, ramp: *mut GammaRamp) -> i32;
}

/// Tabela do Windows no momento em que o painel mexeu pela primeira vez.
static ORIGINAL: Mutex<Option<GammaRamp>> = Mutex::new(None);

fn linear_ramp() -> GammaRamp {
    let mut ramp = GammaRamp {
        red: [0; 256],
        green: [0; 256],
        blue: [0; 256],
    };
    for table in [&mut ramp.red, &mut ramp.green, &mut ramp.blue] {
        for (index, value) in table.iter_mut().enumerate() {
            *value = (index as u32 * 257) as u16;
        }
    }
    ramp
}

fn remember_original(hdc: *mut core::ffi::c_void) {
    let mut stored = ORIGINAL.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
    if stored.is_some() {
        return;
    }
    let mut ramp = linear_ramp();
    let read = unsafe { GetDeviceGammaRamp(hdc, &mut ramp) };
    if read != 0 {
        *stored = Some(ramp);
    }
}

/// curva = ((v - 0.5) * contraste + 0.5) ^ (1 / gama) * brilho, por canal
///
/// A saturação mistura cada canal em direção à luminância do próprio pixel: -100 vira
/// preto e branco, +100 exagera a distância até a cinza. É a mesma conta do vibrance do
/// driver, feita na tabela gamma porque o NVAPI/ADL não é aberto para aplicativos.
fn build_ramp(
    brightness: i32,
    contrast: i32,
    temperature: i32,
    gamma: i32,
    saturation: i32,
) -> GammaRamp {
    let brightness = brightness.clamp(-100, 100) as f64 / 100.0 * 0.45;
    let contrast = 1.0 + contrast.clamp(-100, 100) as f64 / 100.0 * 0.55;
    let temperature = temperature.clamp(-100, 100) as f64 / 100.0 * 0.22;
    let gamma = 1.0 + gamma.clamp(-100, 100) as f64 / 100.0 * 0.45;
    let saturation = 1.0 + saturation.clamp(-100, 100) as f64 / 100.0;

    let gains = [1.0 + temperature, 1.0, 1.0 - temperature];
    let weights = [0.2126, 0.7152, 0.0722];
    let mut ramp = linear_ramp();
    let mut channels = [
        &mut ramp.red[..],
        &mut ramp.green[..],
        &mut ramp.blue[..],
    ];

    for index in 0..256usize {
        let input = index as f64 / 255.0;
        let shaped =
            ((input - 0.5) * contrast + 0.5).max(0.001).powf(1.0 / gamma) * (1.0 + brightness);

        let mut tinted = [0f64; 3];
        for (channel, gain) in tinted.iter_mut().zip(gains.iter()) {
            *channel = shaped * gain;
        }
        let luma = weights
            .iter()
            .zip(tinted.iter())
            .map(|(weight, value)| weight * value)
            .sum::<f64>();

        for (slot, value) in channels.iter_mut().zip(tinted.iter()) {
            let mixed = luma + (value - luma) * saturation;
            slot[index] = (mixed.clamp(0.0, 1.0) * 65535.0).round() as u16;
        }
    }
    ramp
}

fn write_ramp(ramp: &mut GammaRamp) -> Result<(), String> {
    let hdc = unsafe { GetDC(core::ptr::null_mut()) };
    if hdc.is_null() {
        return Err("Não foi possível falar com o adaptador de vídeo".to_string());
    }
    remember_original(hdc);
    let applied = unsafe { SetDeviceGammaRamp(hdc, ramp) };
    unsafe {
        ReleaseDC(core::ptr::null_mut(), hdc);
    }
    if applied == 0 {
        return Err("O driver de vídeo recusou a curva de cor".to_string());
    }
    Ok(())
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayCurve {
    pub brightness: i32,
    pub contrast: i32,
    pub temperature: i32,
    pub gamma: i32,
    pub saturation: i32,
}

#[tauri::command]
pub async fn get_display_info() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(|| pwsh::run_json(&pwsh::script(DISPLAY_SCRIPT)))
        .await
        .map_err(|_| "Não foi possível ler as configurações de tela".to_string())?
}

#[tauri::command]
pub fn set_display_curve(curve: DisplayCurve) -> Result<serde_json::Value, String> {
    let mut ramp = build_ramp(
        curve.brightness,
        curve.contrast,
        curve.temperature,
        curve.gamma,
        curve.saturation,
    );
    write_ramp(&mut ramp)?;
    Ok(serde_json::json!({
        "brightness": curve.brightness,
        "contrast": curve.contrast,
        "temperature": curve.temperature,
        "gamma": curve.gamma,
        "saturation": curve.saturation,
    }))
}

#[tauri::command]
pub fn reset_display_curve() -> Result<(), String> {
    let stored = ORIGINAL.lock().unwrap_or_else(|poisoned| poisoned.into_inner()).clone();
    let mut ramp = match stored {
        Some(ramp) => ramp,
        None => linear_ramp(),
    };
    write_ramp(&mut ramp)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Saturação no meio é a tabela neutra: sem isso o "Restaurar" não voltaria ao padrão.
    #[test]
    fn curva_neutral_deixa_a_tabela_linear() {
        let ramp = build_ramp(0, 0, 0, 0, 0);
        assert_eq!(ramp.red[7], 7 * 257);
        assert_eq!(ramp.blue[255], 65535);
    }

    /// -100 de saturação tem que deixar os três canais iguais em cada degrau, mesmo com a
    /// temperatura puxando o branco para um lado: é o preto-e-branco que a interface promete.
    #[test]
    fn saturacao_minima_desbota_de_verdade() {
        let colorido = build_ramp(0, 0, 40, 0, 0);
        assert_ne!(colorido.red[200], colorido.blue[200]);

        let ramp = build_ramp(0, 0, 40, 0, -100);
        for index in 0..256usize {
            assert_eq!(ramp.red[index], ramp.green[index]);
            assert_eq!(ramp.green[index], ramp.blue[index]);
        }
    }

    /// O ganho de temperatura empurra o azul para cima quando é negativo (tela fria).
    #[test]
    fn temperatura_muda_o_equilibrio_de_branco() {
        let warm = build_ramp(0, 0, 60, 0, 0);
        let cool = build_ramp(0, 0, -60, 0, 0);
        assert!(warm.red[200] > cool.red[200]);
        assert!(warm.blue[200] < cool.blue[200]);
    }
}
