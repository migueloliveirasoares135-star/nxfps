mod executor;
mod hwid;
mod support;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            executor::prepare_optimization,
            executor::apply_optimization,
            hwid::get_hwid,
            support::open_support
        ])
        .run(tauri::generate_context!())
        .expect("error while running NXFPS application");
}
