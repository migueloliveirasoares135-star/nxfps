//! Digital Vibrance da NVIDIA — é exatamente o que o VibranceGUI faz por baixo: carrega a
//! `nvapi64.dll` que já vem com o driver, resolve as funções pela tabela de interfaces e escreve
//! o nível de saturação no próprio driver. Não instalamos nem distribuímos nada do VibranceGUI;
//! usamos a API do driver, então funciona em qualquer PC com GeForce/RTX sem dependência externa.
//!
//! AMD e Intel não têm essa chamada: nesses casos o painel continua usando a curva de cor.
use serde::Serialize;
use std::ffi::c_void;
use std::path::Path;

#[link(name = "kernel32")]
extern "system" {
    fn LoadLibraryW(path: *const u16) -> *mut c_void;
    fn GetProcAddress(module: *mut c_void, name: *const i8) -> *mut c_void;
}

type Status = i32;
/// `NvDisplayHandle` é declarado como ponteiro no cabeçalho da NVAPI. Em x64 o driver escreve 8
/// bytes, então ler isso num `u32` corromperia a pilha.
type Display = usize;

const NVAPI_OK: Status = 0;
const ID_INITIALIZE: u32 = 0x0150_E828;
const ID_UNLOAD: u32 = 0x0D22_BDD7_Eu32;
const ID_ENUM_DISPLAY: u32 = 0x9ABD_D40D;
const ID_GET_DVC: u32 = 0x4085_DE45;
const ID_SET_LEVEL: u32 = 0x1724_09B4;

#[repr(C)]
#[derive(Default, Clone, Copy)]
struct DvcInfo {
    version: u32,
    // O cabeçalho público da NVAPI lista maxLevel primeiro, mas na GTX 960 real o driver escreve
    // o nível vivo logo depois da versão: gravamos 10, outro processo leu 10 nesse campo, e os
    // dois seguintes ficaram parados em 0 e 63 (mínimo e máximo). Inverter essa ordem faria o
    // painel mostrar e gravar valores errados sem nenhum erro visível.
    current_level: i32,
    min_level: i32,
    max_level: i32,
}

impl DvcInfo {
    fn new() -> Self {
        // O cabeçalho monta a versão como (tamanho da estrutura << 16) | 1; sem isso o driver
        // devolve NVAPI_INVALID_ARGUMENT e nada é lido.
        DvcInfo {
            version: (std::mem::size_of::<DvcInfo>() as u32) | 0x0001_0000,
            ..DvcInfo::default()
        }
    }
}

type FnInitialize = unsafe extern "C" fn() -> Status;
type FnUnload = unsafe extern "C" fn() -> Status;
type FnEnumDisplay = unsafe extern "C" fn(u32, *mut Display) -> Status;
type FnGetDvc = unsafe extern "C" fn(Display, u32, *mut DvcInfo) -> Status;
type FnSetLevel = unsafe extern "C" fn(Display, u32, i32) -> Status;

struct NvApi {
    initialize: FnInitialize,
    unload: FnUnload,
    enum_display: FnEnumDisplay,
    get_dvc: FnGetDvc,
    set_level: FnSetLevel,
}

fn symbol(module: *mut c_void, name: &[u8]) -> Result<*mut c_void, String> {
    let pointer = unsafe { GetProcAddress(module, name.as_ptr() as *const i8) };
    if pointer.is_null() {
        return Err("A NVAPI do driver não expõe esta função".to_string());
    }
    Ok(pointer)
}

fn resolve<T>(module: *mut c_void, exported: &[u8], id: u32, label: &str) -> Result<T, String> {
    let raw = symbol(module, exported)?;
    // `nvapi_QueryInterface` é a única porta de entrada: os endereços das funções mudam com o
    // driver, mas o identificador de 32 bits abaixo é estável desde as primeiras versões da NVAPI.
    let query: unsafe extern "C" fn(u32) -> *mut c_void = unsafe { std::mem::transmute_copy(&raw) };
    let pointer = unsafe { query(id) };
    if pointer.is_null() {
        return Err(format!("O driver não tem {label}"));
    }
    Ok(unsafe { std::mem::transmute_copy(&pointer) })
}

impl NvApi {
    /// Carrega por chamada, sem estado global: a NVAPI não é documentada como thread-safe e o
    /// painel usa isto dentro de `spawn_blocking`.
    fn load() -> Result<Self, String> {
        if !Path::new(r"C:\Windows\System32\nvapi64.dll").is_file() {
            return Err("Digital Vibrance exige placa NVIDIA".to_string());
        }
        let wide: Vec<u16> = "nvapi64.dll".encode_utf16().chain(std::iter::once(0)).collect();
        let module = unsafe { LoadLibraryW(wide.as_ptr()) };
        if module.is_null() {
            return Err("Não foi possível abrir a NVAPI do driver".to_string());
        }
        Ok(NvApi {
            initialize: resolve(module, b"nvapi_QueryInterface\0", ID_INITIALIZE, "inicialização NVAPI")?,
            unload: resolve(module, b"nvapi_QueryInterface\0", ID_UNLOAD, "descarregamento NVAPI")?,
            enum_display: resolve(module, b"nvapi_QueryInterface\0", ID_ENUM_DISPLAY, "enumeração de telas")?,
            get_dvc: resolve(module, b"nvapi_QueryInterface\0", ID_GET_DVC, "leitura do Digital Vibrance")?,
            set_level: resolve(module, b"nvapi_QueryInterface\0", ID_SET_LEVEL, "gravação do Digital Vibrance")?,
        })
    }

    fn begin(&self) -> Result<(), String> {
        match unsafe { (self.initialize)() } {
            NVAPI_OK => Ok(()),
            code => Err(format!("A NVAPI recusou a inicialização (código {code})")),
        }
    }

    fn end(&self) {
        unsafe {
            (self.unload)();
        }
    }

    fn displays(&self) -> Vec<Display> {
        let mut found = Vec::new();
        for index in 0..8u32 {
            let mut handle: Display = 0;
            match unsafe { (self.enum_display)(index, &mut handle) } {
                NVAPI_OK if handle != 0 => found.push(handle),
                _ => break,
            }
        }
        found
    }

    fn info(&self, display: Display) -> Result<DvcInfo, String> {
        let mut info = DvcInfo::new();
        match unsafe { (self.get_dvc)(display, 0, &mut info) } {
            NVAPI_OK => Ok(info),
            code => Err(format!("Não foi possível ler o Digital Vibrance (código {code})")),
        }
    }

    fn set(&self, display: Display, level: i32) -> Result<(), String> {
        match unsafe { (self.set_level)(display, 0, level) } {
            NVAPI_OK => Ok(()),
            code => Err(format!("O driver não aplicou a saturação (código {code})")),
        }
    }
}

fn percent_from(level: i32, min: i32, max: i32) -> i32 {
    if max <= min {
        return 0;
    }
    let span = (max - min) as f64;
    ((level - min) as f64 * 100.0 / span).round().clamp(0.0, 100.0) as i32
}

fn level_from(percent: i32, min: i32, max: i32) -> i32 {
    let percent = percent.clamp(0, 100) as f64;
    (min as f64 + (max - min) as f64 * percent / 100.0).round() as i32
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VibranceStatus {
    pub available: bool,
    pub percent: i32,
    pub min_level: i32,
    pub max_level: i32,
    pub reason: String,
}

fn read_status() -> VibranceStatus {
    let unavailable = |reason: String| VibranceStatus {
        available: false,
        percent: 0,
        min_level: 0,
        max_level: 0,
        reason,
    };
    let Ok(api) = NvApi::load() else {
        return unavailable("Digital Vibrance exige placa NVIDIA".to_string());
    };
    if api.begin().is_err() {
        return unavailable("A NVAPI do driver não pôde ser iniciada".to_string());
    }
    let first = api.displays().into_iter().next();
    let status = match first.and_then(|display| api.info(display).ok()) {
        Some(info) => VibranceStatus {
            available: true,
            percent: percent_from(info.current_level, info.min_level, info.max_level),
            min_level: info.min_level,
            max_level: info.max_level,
            reason: String::new(),
        },
        None => unavailable("O driver não expôs o Digital Vibrance desta tela".to_string()),
    };
    api.end();
    status
}

#[tauri::command]
pub async fn vibrance_status() -> Result<VibranceStatus, String> {
    tauri::async_runtime::spawn_blocking(read_status)
        .await
        .map_err(|_| "A leitura da saturação não pôde ser terminada".to_string())
}

/// Escreve o nível em todas as telas ativas: se mudasse só uma, o painel mostraria um valor que
/// a segunda tela do cliente ignoraria. Devolve a leitura que o driver acabou de fazer, então o
/// slider se corrige sozinho quando a placa não aceita o pedido inteiro.
#[tauri::command]
pub async fn set_vibrance(percent: i32) -> Result<VibranceStatus, String> {
    let percent = percent.clamp(0, 100);
    tauri::async_runtime::spawn_blocking(move || {
        let api = NvApi::load()?;
        api.begin()?;
        let displays = api.displays();
        let result = (|| -> Result<VibranceStatus, String> {
            let mut done: Option<VibranceStatus> = None;
            for display in &displays {
                // Tela sem Digital Vibrance (monitor analógico, hub) não pode derramar as outras.
                let Ok(info) = api.info(*display) else { continue };
                let level = level_from(percent, info.min_level, info.max_level);
                if api.set(*display, level).is_err() {
                    continue;
                }
                let after = api.info(*display).unwrap_or(info);
                done.get_or_insert(VibranceStatus {
                    available: true,
                    percent: percent_from(after.current_level, after.min_level, after.max_level),
                    min_level: after.min_level,
                    max_level: after.max_level,
                    reason: String::new(),
                });
            }
            match done {
                Some(status) => Ok(status),
                None => Err("O driver de vídeo recusou o Digital Vibrance desta tela".to_string()),
            }
        })();
        api.end();
        result
    })
    .await
    .map_err(|_| "A saturação não pôde ser aplicada".to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn versao_da_estrutura_bate_com_a_sonda() {
        // A sonda na máquina real leu 0x10010: tamanho (16) com a versão 1 deslocada 16 bits.
        assert_eq!(DvcInfo::new().version, 0x10010);
        assert_eq!(std::mem::size_of::<DvcInfo>(), 16);
    }

    #[test]
    fn porcentagem_espe_lha_niveis_do_driver() {
        assert_eq!(level_from(100, 0, 63), 63);
        assert_eq!(level_from(0, 0, 63), 0);
        assert_eq!(level_from(50, 0, 63), 32);
        assert_eq!(percent_from(63, 0, 63), 100);
        assert_eq!(percent_from(0, 0, 63), 0);
        assert_eq!(percent_from(31, 0, 63), 49);
    }

    #[test]
    fn fora_da_faixa_nao_muda_nada() {
        assert_eq!(level_from(-40, 0, 63), 0);
        assert_eq!(level_from(400, 0, 63), 63);
    }

    #[test]
    fn intervalo_degenerado_devolve_zero() {
        assert_eq!(percent_from(5, 3, 3), 0);
    }
}
