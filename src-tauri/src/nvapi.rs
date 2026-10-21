//! Carregamento comum da NVAPI, a DLL que o próprio driver NVIDIA instala em
//! `C:\Windows\System32`. Só `nvapi_QueryInterface` é exportada por nome: todo o resto é endereçado
//! por um identificador de 32 bits que a NVIDIA publica em `nvapi_interface.h`, e esses números
//! mudam de memória para memória, nunca de versão para versão.
//!
//! Os identificadores usados aqui foram baixados do repositório oficial `NVIDIA/nvapi` e conferidos
//! um a um contra o header; nada veio de memória.
#![cfg(windows)]
use std::ffi::c_void;
use std::path::Path;

#[link(name = "kernel32")]
extern "system" {
    fn LoadLibraryW(path: *const u16) -> *mut c_void;
    fn GetProcAddress(module: *mut c_void, name: *const i8) -> *mut c_void;
}

pub type Status = i32;
pub const NVAPI_OK: Status = 0;

pub const ID_INITIALIZE: u32 = 0x0150_E828;
pub const ID_UNLOAD: u32 = 0x0D22_BDD7_Eu32;

pub struct NvApi {
    module: *mut c_void,
}

impl NvApi {
    /// Carrega por chamada, sem estado global: a NVAPI não é documentada como thread-safe e o
    /// painel usa isto dentro de `spawn_blocking`.
    pub fn load() -> Result<Self, String> {
        if !Path::new(r"C:\Windows\System32\nvapi64.dll").is_file() {
            return Err("Digital Vibrance e perfil 3D exigem placa NVIDIA".to_string());
        }
        let wide: Vec<u16> = "nvapi64.dll".encode_utf16().chain(std::iter::once(0)).collect();
        let module = unsafe { LoadLibraryW(wide.as_ptr()) };
        if module.is_null() {
            return Err("Não foi possível abrir a NVAPI do driver".to_string());
        }
        Ok(NvApi { module })
    }

    /// Resolve uma função da NVAPI. `exported` é quase sempre `nvapi_QueryInterface`: o ponteiro
    /// devolvido por ela já é a função pedida, e `transmute_copy` aceita qualquer assinatura porque
    /// o chamador é quem declara o type alias.
    pub fn function<T>(&self, id: u32, label: &str) -> Result<T, String> {
        let raw = unsafe { GetProcAddress(self.module, b"nvapi_QueryInterface\0".as_ptr() as *const i8) };
        if raw.is_null() {
            return Err("A NVAPI do driver não expõe nvapi_QueryInterface".to_string());
        }
        let query: unsafe extern "C" fn(u32) -> *mut c_void = unsafe { std::mem::transmute_copy(&raw) };
        let pointer = unsafe { query(id) };
        if pointer.is_null() {
            return Err(format!("O driver não tem {label}"));
        }
        Ok(unsafe { std::mem::transmute_copy(&pointer) })
    }
}
