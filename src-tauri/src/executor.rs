use serde::{Deserialize, Serialize};

const MANIFEST_JSON: &str = include_str!("../resources/optimizations/manifest.json");

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OptimizationAsset {
    pub id: String,
    pub name: String,
    #[serde(rename = "type")]
    pub asset_type: String,
    pub category: String,
    pub requires_admin: bool,
    pub approved: bool,
    pub source_path: String,
    pub sha256: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Manifest {
    version: u32,
    execution_policy: String,
    items: Vec<OptimizationAsset>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OptimizationPlan {
    pub id: String,
    pub name: String,
    pub category: String,
    pub requires_admin: bool,
    pub source_path: String,
    pub sha256: String,
    pub execution_allowed: bool,
    pub message: String,
}

fn manifest() -> Result<Manifest, String> {
    serde_json::from_str(MANIFEST_JSON).map_err(|_| "Manifesto de otimizações inválido".to_string())
}

fn find_asset(id: &str) -> Result<OptimizationAsset, String> {
    if id.trim().is_empty() || id.len() > 160 || id.contains('/') || id.contains('\\') || id.contains("..") {
        return Err("Identificador de otimização inválido".to_string());
    }
    let data = manifest()?;
    data.items
        .into_iter()
        .find(|item| item.id == id)
        .ok_or_else(|| "Otimização não está presente no manifesto autorizado".to_string())
}

#[tauri::command]
pub fn prepare_optimization(id: String) -> Result<OptimizationPlan, String> {
    let data = manifest()?;
    let asset = find_asset(&id)?;
    let execution_allowed = asset.approved && data.execution_policy == "allow-approved";
    let message = if execution_allowed {
        "Otimização aprovada; backup e confirmação ainda são obrigatórios".to_string()
    } else {
        "Otimização bloqueada até revisão e aprovação do administrador".to_string()
    };
    Ok(OptimizationPlan {
        id: asset.id,
        name: asset.name,
        category: asset.category,
        requires_admin: asset.requires_admin,
        source_path: asset.source_path,
        sha256: asset.sha256,
        execution_allowed,
        message,
    })
}

#[tauri::command]
pub fn apply_optimization(id: String) -> Result<OptimizationPlan, String> {
    let plan = prepare_optimization(id)?;
    if !plan.execution_allowed {
        return Err(plan.message);
    }
    // Intentionally no process execution yet. The next implementation must:
    // 1) create a Windows restore point / scoped registry backup;
    // 2) verify the resource hash again;
    // 3) show native confirmation;
    // 4) run only the exact allowlisted resource;
    // 5) persist an audit record and a rollback artifact.
    Err("Executor em modo seguro: backup e rollback ainda não foram implementados".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn manifest_embutido_e_valido() {
        let data = manifest().expect("manifest.json deve ser lido sem erro");
        assert_eq!(data.execution_policy, "deny-until-approved");
        assert!(!data.items.is_empty());
        assert!(data.items.iter().all(|item| !item.approved));
    }

    #[test]
    fn id_com_caminho_e_rejeitado() {
        assert!(find_asset("../segredo").is_err());
        assert!(find_asset("a/b").is_err());
        assert!(find_asset("").is_err());
    }
}
