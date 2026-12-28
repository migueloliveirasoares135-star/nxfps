//! Perfil 3D de máximo desempenho, gravado onde o próprio Painel de Controle NVIDIA guarda:
//! as configurações de gerenciamento de definição (DRS) da `nvapi64.dll`. É o mesmo caminho que
//! o app da NVIDIA usa, então o resultado aparece no painel deles depois — nada de arquivo
//! paralelo que o cliente não consegue conferir.
//!
//! Antes de escrever qualquer chave guardamos o valor original em `%LOCALAPPDATA%\NXFPS`, e o
//! botão "Desfazer" devolve exatamente o que estava lá (ou apaga a chave, se ela não existia).
//!
//! AMD e Intel não têm API pública equivalente: as configurações da AMD ficam num blob binário
//! ofuscado do driver, e escrever nele pode quebrar a saída de vídeo da pessoa. Para essas placas
//! o painel detecta a marca e mostra o que ajustar manualmente, sem fingir que aplicou nada.
use crate::nvapi::{NvApi, Status, NVAPI_OK, ID_INITIALIZE, ID_UNLOAD};
use crate::progress;
use crate::pwsh;
use serde::Serialize;
use serde_json::{Map, Value};
use std::path::PathBuf;

/// `NvHandle` (sessão e perfil) é ponteiro no cabeçalho. Em x64 o driver escreve 8 bytes.
type Handle = usize;

const ID_CREATE_SESSION: u32 = 0x0694_D52E;
const ID_DESTROY_SESSION: u32 = 0xDAD9_CFF8;
const ID_LOAD_SETTINGS: u32 = 0x375D_BD6B;
const ID_SAVE_SETTINGS: u32 = 0xFCBC_7E14;
const ID_BASE_PROFILE: u32 = 0xDA84_66A0;
const ID_GET_SETTING: u32 = 0x73BF_8338;
const ID_SET_SETTING: u32 = 0x577D_D202;
const ID_DELETE_SETTING: u32 = 0xE4A2_6362;

/// `NVDRS_DWORD_TYPE` é o primeiro membro do enum e `NVDRS_CURRENT_PROFILE_LOCATION` o primeiro
/// da localização; as chaves deste painel são todas dword no perfil global.
const TYPE_DWORD: u32 = 0;
const LOCATION_CURRENT: u32 = 0;

/// `NVAPI_SETTING_NOT_FOUND`: a chave nunca foi escrita naquele perfil. Não é uma falha nossa,
/// e é o caso em que o "Desfazer" precisa apagar a chave em vez de devolver um valor.
const NOT_FOUND: Status = -160;

/// Nome fixo do enum público: `NvU16 settingName[2048]` = 4096 bytes.
const NAME_WORDS: usize = 2048;
/// A maior união é `NVDRS_BINARY_SETTING` (`u32` + `u8[4096]`) = 4100 bytes = exatamente 1025 u32.
/// Usar 4096 aqui encolheria a estrutura em 24 bytes e o driver devolveria -9 em toda chamada.
const VALUE_WORDS: usize = 1025;

#[repr(C)]
struct DrsSetting {
    version: u32,
    name: [u16; NAME_WORDS],
    id: u32,
    kind: u32,
    location: u32,
    is_current_predefined: i32,
    is_predefined_valid: i32,
    predefined: [u32; VALUE_WORDS],
    current: [u32; VALUE_WORDS],
}

/// `MAKE_NVAPI_VERSION(NVDRS_SETTING_V1, 1)` = `12320 | (1 << 16)` = `0x13020`.
const SETTING_VERSION: u32 = (std::mem::size_of::<DrsSetting>() as u32) | (1 << 16);

impl DrsSetting {
    fn blank() -> Self {
        // Tudo zero é estado válido aqui: a estrutura só tem inteiros e arrays de inteiros.
        unsafe { std::mem::zeroed() }
    }

    fn for_id(id: u32) -> Self {
        let mut setting = Self::blank();
        setting.version = SETTING_VERSION;
        setting.id = id;
        setting
    }

    fn with_value(id: u32, value: u32) -> Self {
        let mut setting = Self::for_id(id);
        setting.kind = TYPE_DWORD;
        setting.location = LOCATION_CURRENT;
        setting.current[0] = value;
        setting
    }

    fn value(&self) -> u32 {
        self.current[0]
    }
}

struct Target {
    id: u32,
    label: &'static str,
    value: u32,
    value_label: &'static str,
    note: &'static str,
    /// Nomes de todos os valores possíveis, para o painel dizer o que está ligado hoje em vez
    /// de mostrar um número solto.
    values: &'static [(u32, &'static str)],
}

/// As seis chaves que todo guia de FPS pede no Painel NVIDIA. IDs e valores conferidos um a um em
/// `NvApiDriverSettings.h`; os nomes vieram da leitura na placa real antes de qualquer escrita.
const TARGETS: [Target; 6] = [
    Target {
        id: 0x1057_EB71,
        label: "Modo de gerenciamento de energia",
        value: 1,
        value_label: "Máximo desempenho",
        note: "Segura o clock alto em vez de reduzir quando a carga cai.",
        values: &[
            (0, "Adaptativo"),
            (1, "Máximo desempenho"),
            (2, "Controlado pelo driver"),
            (3, "Desempenho consistente"),
            (4, "Consumo mínimo"),
            (5, "Energia ótima"),
        ],
    },
    Target {
        id: 0x20C1_221E,
        label: "Otimização em thread",
        value: 1,
        value_label: "Ativada",
        note: "Deixa o driver dividir o trabalho entre os núcleos da CPU.",
        values: &[(0, "Automático"), (1, "Ativada"), (2, "Desativada")],
    },
    Target {
        id: 0x00CE_2691,
        label: "Filtragem de textura - Qualidade",
        value: 0x14,
        value_label: "Desempenho máximo",
        note: "Troca a fidelidade do mipmapping por quadros por segundo.",
        values: &[
            (0xFFFF_FFF6, "Qualidade alta"),
            (0, "Qualidade"),
            (10, "Desempenho"),
            (20, "Desempenho máximo"),
        ],
    },
    Target {
        id: 0x0019_8FFF,
        label: "Cache de sombreadores",
        value: 1,
        value_label: "Ligado (driver)",
        note: "Reaproveita shaders compilados e reduz travada ao entrar num mapa novo.",
        values: &[(0, "Desligado"), (1, "Ligado (driver)")],
    },
    Target {
        id: 0x0064_B541,
        label: "Taxa de atualização preferida",
        value: 1,
        value_label: "Máxima disponível",
        note: "Usa o HZ máximo do monitor em vez de cair para 60 Hz.",
        values: &[(0, "Controle do aplicativo"), (1, "Máxima disponível")],
    },
    Target {
        id: 0x00A8_79CF,
        label: "Sincronização vertical",
        value: 0x0841_6747,
        value_label: "Desativada",
        note: "Tira a espera do quadro e reduz o atraso entre mouse e tela.",
        values: &[
            (0x6092_5292, "Passiva"),
            (0x0841_6747, "Desativada"),
            (0x4781_4940, "Ativada"),
            (0x3261_0244, "Ativada a cada 2 quadros"),
            (0x7127_1021, "Ativada a cada 3 quadros"),
            (0x1324_5256, "Ativada a cada 4 quadros"),
        ],
    },
];

/// O equivalente que existe no software da AMD. Não escrevemos nada aqui: é o mapa do caminho,
/// com o nome que aparece na tela do cliente.
const AMD_STEPS: [&str; 8] = [
    "Abra o AMD Software: Adrenalin Edition (Alt + R) e vá em Jogar > Gráficos.",
    "Em Espera pela Sincronização Vertical, escolha Sempre desativada. Se o monitor tiver FreeSync, ative o FreeSync no monitor e no Adrenalin e limite o FPS 3 abaixo da taxa de atualização.",
    "Ative o Radeon Anti-Lag e desative o Radeon Chill e o Radeon Boost.",
    "Em Filtro anisotrópico use 16x e em Qualidade de filtro de textura escolha Desempenho. Deixe Antialiasing, Morphological AA e Tessellation em Configurações do aplicativo.",
    "Ative a Otimização de Formato de Superfície. Desative o Radeon Image Sharpening para o máximo de FPS; se preferir nitidez, use 80%.",
    "Em Desempenho > Sintonização, use Padrão ou Automático, mantenha o limite de energia em 0% e só aplique overclock/undervolt depois de testar estabilidade.",
    "Em Exibição, confirme a resolução nativa e a maior taxa de atualização do monitor. Se o jogo roda na resolução nativa, desative o Escalonamento de GPU.",
    "No Windows, ative o Modo de Jogo e a Aceleração de GPU por Hardware (HAGS). Em notebook, defina o jogo como Alto desempenho em Configurações > Vídeo > Gráficos.",
];

type FnInitialize = unsafe extern "C" fn() -> Status;
type FnUnload = unsafe extern "C" fn() -> Status;
type FnCreateSession = unsafe extern "C" fn(*mut Handle) -> Status;
type FnSessionOp = unsafe extern "C" fn(Handle) -> Status;
type FnBaseProfile = unsafe extern "C" fn(Handle, *mut Handle) -> Status;
type FnGetSetting = unsafe extern "C" fn(Handle, Handle, u32, *mut DrsSetting) -> Status;
type FnSetSetting = unsafe extern "C" fn(Handle, Handle, *mut DrsSetting) -> Status;
type FnDeleteSetting = unsafe extern "C" fn(Handle, Handle, u32) -> Status;

struct Drs {
    initialize: FnInitialize,
    unload: FnUnload,
    create_session: FnCreateSession,
    destroy_session: FnSessionOp,
    load_settings: FnSessionOp,
    save_settings: FnSessionOp,
    base_profile: FnBaseProfile,
    get_setting: FnGetSetting,
    set_setting: FnSetSetting,
    delete_setting: FnDeleteSetting,
    _api: NvApi,
}

impl Drs {
    fn open() -> Result<Self, String> {
        let api = NvApi::load()?;
        Ok(Drs {
            initialize: api.function(ID_INITIALIZE, "inicialização NVAPI")?,
            unload: api.function(ID_UNLOAD, "descarregamento NVAPI")?,
            create_session: api.function(ID_CREATE_SESSION, "criar sessão de perfil 3D")?,
            destroy_session: api.function(ID_DESTROY_SESSION, "fechar sessão de perfil 3D")?,
            load_settings: api.function(ID_LOAD_SETTINGS, "carregar as definições 3D")?,
            save_settings: api.function(ID_SAVE_SETTINGS, "salvar as definições 3D")?,
            base_profile: api.function(ID_BASE_PROFILE, "ler as Configurações Globais")?,
            get_setting: api.function(ID_GET_SETTING, "ler uma definição 3D")?,
            set_setting: api.function(ID_SET_SETTING, "gravar uma definição 3D")?,
            delete_setting: api.function(ID_DELETE_SETTING, "remover uma definição 3D")?,
            _api: api,
        })
    }

    /// Abre a sessão sobre o perfil global — o "Configurações Globais" do painel da NVIDIA.
    fn session(&self) -> Result<(Handle, Handle), String> {
        check(unsafe { (self.initialize)() }, "A NVAPI recusou a inicialização")?;
        let mut session: Handle = 0;
        if let Err(error) = check(
            unsafe { (self.create_session)(&mut session) },
            "Não foi possível abrir o perfil 3D",
        ) {
            self.unload();
            return Err(error);
        }
        let outcome = (|| -> Result<Handle, String> {
            check(
                unsafe { (self.load_settings)(session) },
                "O driver não deixou carregar as definições 3D",
            )?;
            let mut profile: Handle = 0;
            check(
                unsafe { (self.base_profile)(session, &mut profile) },
                "Este driver não tem Configurações Globais",
            )?;
            if profile == 0 {
                return Err("O perfil global veio vazio".to_string());
            }
            Ok(profile)
        })();
        if outcome.is_err() {
            unsafe { (self.destroy_session)(session) };
            self.unload();
        }
        outcome.map(|profile| (session, profile))
    }

    fn close(&self, session: Handle) {
        unsafe {
            (self.destroy_session)(session);
        }
        self.unload();
    }

    fn unload(&self) {
        unsafe {
            (self.unload)();
        }
    }

    fn read(&self, session: Handle, profile: Handle, id: u32) -> Result<DrsSetting, Status> {
        let mut setting = DrsSetting::for_id(id);
        let code = unsafe { (self.get_setting)(session, profile, id, &mut setting) };
        if code == NVAPI_OK {
            Ok(setting)
        } else {
            Err(code)
        }
    }

    fn write(&self, session: Handle, profile: Handle, setting: &mut DrsSetting) -> Result<(), String> {
        check(
            unsafe { (self.set_setting)(session, profile, setting) },
            "O driver recusou a nova definição",
        )
    }

    fn remove(&self, session: Handle, profile: Handle, id: u32) -> Result<(), String> {
        check(
            unsafe { (self.delete_setting)(session, profile, id) },
            "Não foi possível apagar a definição",
        )
    }

    fn save(&self, session: Handle) -> Result<(), String> {
        check(unsafe { (self.save_settings)(session) }, "O driver não salvou o perfil")
    }
}

fn check(code: Status, message: &str) -> Result<(), String> {
    if code == NVAPI_OK {
        Ok(())
    } else {
        Err(format!("{message} (código {code})"))
    }
}

fn value_label(target: &Target, value: u32) -> String {
    target
        .values
        .iter()
        .find(|(known, _)| *known == value)
        .map(|(_, name)| (*name).to_string())
        .unwrap_or_else(|| format!("Valor {value}"))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Item {
    label: String,
    note: String,
    current: String,
    wanted: String,
    applied: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileStatus {
    vendor: String,
    gpu_name: String,
    available: bool,
    items: Vec<Item>,
    applied_count: usize,
    can_undo: bool,
    amd_steps: Vec<String>,
    reason: String,
    /// true quando o usuário apertou "Parar" antes de terminar a gravação das chaves.
    stopped: bool,
}

fn collect_items(drs: &Drs, session: Handle, profile: Handle) -> Vec<Item> {
    TARGETS
        .iter()
        .map(|target| {
            // Comparar o número lido, não o rótulo: se o offset do valor estivesse errado a chave
            // ficaria marcada como aplicada ou não por sorte, e o painel mentiria.
            let (current, applied) = match drs.read(session, profile, target.id) {
                Ok(setting) => (
                    value_label(target, setting.value()),
                    setting.value() == target.value,
                ),
                Err(_) => ("Padrão do driver".to_string(), false),
            };
            Item {
                label: target.label.to_string(),
                note: target.note.to_string(),
                wanted: target.value_label.to_string(),
                current,
                applied,
            }
        })
        .collect()
}

fn has_backup() -> bool {
    // Qualquer chave guardada já habilita o Desfazer: se só uma das seis precisou mudar, o
    // backup tem uma entrada e mesmo assim ela precisa poder voltar atrás.
    !read_backup().is_empty()
}

fn status_of(items: Vec<Item>, vendor: String, gpu_name: String, stopped: bool) -> ProfileStatus {
    let applied_count = items.iter().filter(|item| item.applied).count();
    ProfileStatus {
        vendor,
        gpu_name,
        available: true,
        applied_count,
        can_undo: has_backup(),
        amd_steps: Vec::new(),
        reason: String::new(),
        items,
        stopped,
    }
}

fn unavailable_status(vendor: String, gpu_name: String, reason: String) -> ProfileStatus {
    let amd_steps = if vendor == "amd" {
        AMD_STEPS.iter().map(|step| step.to_string()).collect()
    } else {
        Vec::new()
    };
    ProfileStatus {
        vendor,
        gpu_name,
        available: false,
        items: Vec::new(),
        applied_count: 0,
        can_undo: has_backup(),
        amd_steps,
        reason,
        stopped: false,
    }
}

/// Lê o perfil global e devolve o retrato do que está ligado agora. Placa que não é NVIDIA nem
/// chega a tentar: uma `nvapi64.dll` sobrada do driver antigo mostraria chaves de uma placa que a
/// pessoa não tem.
fn read_status(vendor: String, gpu_name: String) -> ProfileStatus {
    if vendor != "nvidia" {
        let reason = match vendor.as_str() {
            "amd" => "Em placa AMD o painel mostra o caminho: as chaves do driver ficam num blob fechado.".to_string(),
            "intel" => "Em placa Intel o painel 3D automático não existe; use o centro de controladores dela.".to_string(),
            _ => "Este PC não tem uma placa NVIDIA detectável para o perfil 3D".to_string(),
        };
        return unavailable_status(vendor, gpu_name, reason);
    }
    let drs = match Drs::open() {
        Ok(drs) => drs,
        Err(reason) => return unavailable_status(vendor, gpu_name, reason),
    };
    let pair = match drs.session() {
        Ok(pair) => pair,
        Err(reason) => return unavailable_status(vendor, gpu_name, reason),
    };
    let (session, profile) = pair;
    let items = collect_items(&drs, session, profile);
    drs.close(session);
    status_of(items, vendor, gpu_name, false)
}

fn backup_path() -> Result<PathBuf, String> {
    let base = std::env::var("LOCALAPPDATA")
        .map(PathBuf::from)
        .map_err(|_| "Não foi possível achar a pasta local do usuário".to_string())?;
    Ok(base.join("NXFPS").join("gpu-profile.json"))
}

fn read_backup() -> Map<String, Value> {
    let Ok(path) = backup_path() else { return Map::new() };
    let Ok(text) = std::fs::read_to_string(path) else { return Map::new() };
    match serde_json::from_str::<Value>(&text) {
        Ok(root) => root
            .get("settings")
            .and_then(Value::as_object)
            .cloned()
            .unwrap_or_default(),
        _ => Map::new(),
    }
}

fn write_backup(settings: &Map<String, Value>) -> Result<(), String> {
    let path = backup_path()?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|_| "Não foi possível criar a pasta de segurança do painel".to_string())?;
    }
    let document = serde_json::json!({ "version": 1, "settings": settings });
    std::fs::write(&path, document.to_string())
        .map_err(|_| "Não foi possível guardar o backup das configurações 3D".to_string())
}

const VENDOR_SCRIPT: &str = r#"
$vcs = @(Get-CimInstance Win32_VideoController | Select-Object Name, PNPDeviceID)
$pick = $null
foreach ($ven in @('VEN_10DE','VEN_1002','VEN_8086')) {
  foreach ($v in $vcs) {
    if ($v.PNPDeviceID -match $ven) { $pick = $v; break }
  }
  if ($pick) { break }
}
if (-not $pick -and $vcs.Count -gt 0) { $pick = $vcs[0] }
$vendor = 'outro'
if ($pick) {
  if ($pick.PNPDeviceID -match 'VEN_10DE') { $vendor = 'nvidia' }
  elseif ($pick.PNPDeviceID -match 'VEN_1002') { $vendor = 'amd' }
  elseif ($pick.PNPDeviceID -match 'VEN_8086') { $vendor = 'intel' }
}
@{ vendor = $vendor; name = $pick.Name } | ConvertTo-Json -Compress
"#;

fn vendor_info() -> (String, String) {
    let Ok(value) = pwsh::run_json(&pwsh::script(VENDOR_SCRIPT)) else {
        return (String::from("outro"), String::new());
    };
    (
        value
            .get("vendor")
            .and_then(Value::as_str)
            .unwrap_or("outro")
            .to_string(),
        value
            .get("name")
            .and_then(Value::as_str)
            .unwrap_or_default()
            .to_string(),
    )
}

#[tauri::command]
pub async fn gpu_profile_status() -> Result<ProfileStatus, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let (vendor, gpu_name) = vendor_info();
        Ok(read_status(vendor, gpu_name))
    })
    .await
    .map_err(|_| "Não foi possível ler o perfil 3D".to_string())?
}

/// Grava as seis chaves no perfil global. Antes de qualquer escrita o backup original é levado
/// para o disco, porque um erro no meio do caminho não pode custar a configuração do cliente.
#[tauri::command]
pub async fn gpu_profile_apply() -> Result<ProfileStatus, String> {
    tauri::async_runtime::spawn_blocking(|| {
        progress::clear();
        let outcome = (|| -> Result<ProfileStatus, String> {
            let (vendor, gpu_name) = vendor_info();
            if vendor != "nvidia" {
                return Err("O ajuste automático do painel 3D existe só em placa NVIDIA".to_string());
            }
            let drs = Drs::open()?;
            let (session, profile) = drs.session()?;
            let result = (|| -> Result<(Vec<Item>, bool), String> {
                let mut backup = read_backup();
                let mut pending: Vec<&Target> = Vec::new();
                for target in &TARGETS {
                    let current = match drs.read(session, profile, target.id) {
                        Ok(setting) => setting.value(),
                        Err(code) if code == NOT_FOUND => {
                            backup
                                .entry(target.id.to_string())
                                .or_insert_with(|| serde_json::json!({ "had": false }));
                            pending.push(target);
                            continue;
                        }
                        Err(_) => continue,
                    };
                    if current == target.value {
                        continue;
                    }
                    backup.entry(target.id.to_string()).or_insert_with(|| {
                        serde_json::json!({ "had": true, "value": current })
                    });
                    pending.push(target);
                }
                if !backup.is_empty() {
                    write_backup(&backup)?;
                }
                // Uma chave recusada não derrama as outras: o painel mostra o que entrou de verdade.
                // "Parar" encerra antes da próxima chave; o que já entrou fica salvo no backup.
                let total = pending.len();
                progress::publish(0, total, false);
                let mut done = 0usize;
                let mut stopped = false;
                for target in &pending {
                    if progress::stop_requested() {
                        stopped = true;
                        break;
                    }
                    let mut setting = DrsSetting::with_value(target.id, target.value);
                    let _ = drs.write(session, profile, &mut setting);
                    done += 1;
                    progress::publish(done, total, false);
                }
                progress::publish(done, total, stopped);
                drs.save(session)?;
                Ok((collect_items(&drs, session, profile), stopped))
            })();
            let outcome = match result {
                Ok((items, stopped)) => Ok(status_of(items, vendor, gpu_name, stopped)),
                Err(reason) => Err(reason),
            };
            drs.close(session);
            outcome
        })();
        progress::clear_stop();
        outcome
    })
    .await
    .map_err(|_| "Não foi possível aplicar o perfil 3D".to_string())?
}

/// Volta cada chave para o valor guardado; as que o painel criou são apagadas do perfil, que é
/// exatamente o estado que o Painel NVIDIA mostrava antes do clique.
#[tauri::command]
pub async fn gpu_profile_undo() -> Result<ProfileStatus, String> {
    tauri::async_runtime::spawn_blocking(|| {
        progress::clear();
        let outcome = (|| -> Result<ProfileStatus, String> {
            let (vendor, gpu_name) = vendor_info();
            let backup = read_backup();
            if backup.is_empty() {
                return Err("O painel não alterou nenhuma configuração 3D neste PC".to_string());
            }
            let drs = Drs::open()?;
            let (session, profile) = drs.session()?;
            let result = (|| -> Result<(Vec<Item>, bool), String> {
                let total = TARGETS
                    .iter()
                    .filter(|target| backup.contains_key(&target.id.to_string()))
                    .count();
                progress::publish(0, total, false);
                let mut done = 0usize;
                let mut stopped = false;
                for target in &TARGETS {
                    let Some(entry) = backup.get(&target.id.to_string()) else { continue };
                    if progress::stop_requested() {
                        stopped = true;
                        break;
                    }
                    if entry.get("had").and_then(Value::as_bool).unwrap_or(false) {
                        let value = entry.get("value").and_then(Value::as_u64).unwrap_or_default() as u32;
                        let mut setting = DrsSetting::with_value(target.id, value);
                        drs.write(session, profile, &mut setting)?;
                    } else {
                        // Não existia antes: apagar é o único jeito de voltar ao padrão real.
                        let _ = drs.remove(session, profile, target.id);
                    }
                    done += 1;
                    progress::publish(done, total, false);
                }
                progress::publish(done, total, stopped);
                drs.save(session)?;
                // Interrompido no meio: mantém o backup para o Desfazer continuar valendo.
                if !stopped {
                    if let Ok(path) = backup_path() {
                        let _ = std::fs::remove_file(path);
                    }
                }
                Ok((collect_items(&drs, session, profile), stopped))
            })();
            let outcome = match result {
                Ok((items, stopped)) => Ok(status_of(items, vendor, gpu_name, stopped)),
                Err(reason) => Err(reason),
            };
            drs.close(session);
            outcome
        })();
        progress::clear_stop();
        outcome
    })
    .await
    .map_err(|_| "Não foi possível desfazer o perfil 3D".to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn layout_da_estrutura_bate_com_a_sonda() {
        // A sonda na máquina real passou com 12320 e 0x13020; um campo a mais ou a menos faz o
        // driver devolver -9 em toda chamada e o painel inteiro parecer quebrado.
        assert_eq!(std::mem::size_of::<DrsSetting>(), 12320);
        assert_eq!(SETTING_VERSION, 0x13020);
        assert_eq!(std::mem::offset_of!(DrsSetting, id), 4100);
        assert_eq!(std::mem::offset_of!(DrsSetting, current), 8220);
    }

    #[test]
    fn cada_alvo_tem_nome_na_propria_tabela() {
        for target in &TARGETS {
            assert!(
                target
                    .values
                    .iter()
                    .any(|(value, name)| *value == target.value && *name == target.value_label),
                "{} aponta para um valor sem nome",
                target.label
            );
        }
    }

    #[test]
    fn escreve_e_le_na_mesma_posicao() {
        let mut setting = DrsSetting::with_value(0x1057_EB71, 1);
        assert_eq!(setting.version, 0x13020);
        assert_eq!(setting.value(), 1);
        assert_eq!(setting.kind, TYPE_DWORD);
        assert_eq!(setting.location, LOCATION_CURRENT);
        setting.current[0] = 0x14;
        assert_eq!(setting.value(), 0x14);
    }

    #[test]
    fn valor_desconhecido_nao_inventa_nome() {
        let target = &TARGETS[0];
        assert_eq!(value_label(target, 1), "Máximo desempenho");
        assert_eq!(value_label(target, 77), "Valor 77");
    }

    #[test]
    fn plano_amd_cobre_os_ajustes_principais() {
        // O texto é a única entrega da AMD: se um passo sumir numa edição, o painel continua
        // dizendo "plano recomendado" e o cliente fica sem a recomendação de verdade.
        let joined = AMD_STEPS.join(" ").to_lowercase();
        for term in [
            "anti-lag",
            "chill",
            "sincronização vertical",
            "filtro anisotrópico",
            "sintonização",
            "freesync",
        ] {
            assert!(joined.contains(term), "plano AMD sem {term}");
        }
    }
}
