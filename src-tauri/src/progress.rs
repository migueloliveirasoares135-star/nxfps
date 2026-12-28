//! Progresso e sinal de "Parar" compartilhados pelos lotes que rodam no Windows.
//!
//! Os scripts elevados (otimizações, serviços e limpeza) gravam `{ done, total, stopped }`
//! em `nxfps-apply.progress` depois de cada item e conferem `nxfps-stop-optimize.flag` antes
//! do próximo. A interface lê o progresso pelo comando `read_apply_progress` e grava o sinal
//! pelo comando `cancel_optimization`.
use serde::Serialize;
use std::path::PathBuf;

const STOP_NAME: &str = "nxfps-stop-optimize.flag";
const PROGRESS_NAME: &str = "nxfps-apply.progress";

#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplyProgress {
    pub done: usize,
    pub total: usize,
    pub stopped: bool,
}

pub fn stop_path() -> PathBuf {
    std::env::temp_dir().join(STOP_NAME)
}

/// Um "Parar" de uma ação anterior não pode encerrar a próxima antes de ela começar.
/// Também apaga o progresso antigo para a tela não abrir já em 100%.
pub fn clear() {
    clear_stop();
    let _ = std::fs::remove_file(std::env::temp_dir().join(PROGRESS_NAME));
}

pub fn clear_stop() {
    let _ = std::fs::remove_file(stop_path());
}

/// Botão "Parar": o próximo item do lote não roda e o script encerra o restante.
pub fn request_stop() {
    let _ = std::fs::write(stop_path(), b"1");
}

/// O lote confere este sinal antes de cada item.
pub fn stop_requested() -> bool {
    stop_path().exists()
}

/// Grava o andamento de uma ação que roda no próprio processo Rust (o perfil 3D).
/// Os scripts PowerShell gravam o mesmo JSON pelo `Set-Content`.
pub fn publish(done: usize, total: usize, stopped: bool) {
    let payload = serde_json::json!({ "done": done, "total": total, "stopped": stopped });
    let _ = std::fs::write(
        std::env::temp_dir().join(PROGRESS_NAME),
        payload.to_string(),
    );
}

pub fn read() -> ApplyProgress {
    let text =
        std::fs::read_to_string(std::env::temp_dir().join(PROGRESS_NAME)).unwrap_or_default();
    // O Set-Content -Encoding UTF8 do Windows PowerShell grava BOM; o parser JSON não aceita.
    let clean = text.trim_start_matches('\u{FEFF}').trim();
    let value: serde_json::Value = serde_json::from_str(clean).unwrap_or(serde_json::Value::Null);
    ApplyProgress {
        done: value.get("done").and_then(serde_json::Value::as_u64).unwrap_or(0) as usize,
        total: value.get("total").and_then(serde_json::Value::as_u64).unwrap_or(0) as usize,
        stopped: value.get("stopped").and_then(serde_json::Value::as_bool).unwrap_or(false),
    }
}

#[tauri::command]
pub fn read_apply_progress() -> ApplyProgress {
    read()
}
