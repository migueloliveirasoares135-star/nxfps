use sha2::{Digest, Sha256};

/// Identificador estável deste computador: SHA-256 do MachineGuid do Windows (com salt do app).
/// O valor bruto nunca sai da máquina; o servidor só recebe o hash.
#[tauri::command]
pub fn get_hwid() -> Result<String, String> {
    let machine_id = machine_uid::get()
        .map_err(|_| "Não foi possível identificar este computador".to_string())?;
    let mut hasher = Sha256::new();
    hasher.update(b"nxfps-hwid-v1:");
    hasher.update(machine_id.as_bytes());
    let digest = hasher.finalize();
    let hex: String = digest.iter().take(16).map(|byte| format!("{:02X}", byte)).collect();
    Ok(format!("NXF-{hex}"))
}
