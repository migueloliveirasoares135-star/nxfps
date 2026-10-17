use tauri_plugin_opener::OpenerExt;

/// URL fixa no código: a tela não consegue pedir para abrir um endereço arbitrário.
const SUPPORT_URL: &str = "https://discord.gg/PPv6nBhJzC";

#[tauri::command]
pub fn open_support(app: tauri::AppHandle) -> Result<(), String> {
    app.opener()
        .open_url(SUPPORT_URL, None::<&str>)
        .map_err(|_| "Não foi possível abrir o suporte".to_string())
}
