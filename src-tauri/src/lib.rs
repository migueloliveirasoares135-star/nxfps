mod display;
mod executor;
mod games;
mod gpu;
mod gpu_profile;
mod hwid;
mod maintenance;
mod nvapi;
mod progress;
mod pwsh;
mod services;
mod settings;
mod startup;
mod support;
mod system;
mod vibrance;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            executor::prepare_optimization,
            executor::apply_optimizations,
            executor::cancel_optimization,
            progress::read_apply_progress,
            executor::undo_optimizations,
            executor::count_approved_optimizations,
            executor::read_tuning_state,
            hwid::get_hwid,
            system::get_system_info,
            system::get_live_usage,
            gpu::get_gpu_status,
            services::list_services,
            services::fix_services,
            display::get_display_info,
            vibrance::vibrance_status,
            vibrance::set_vibrance,
            gpu_profile::gpu_profile_status,
            gpu_profile::gpu_profile_apply,
            gpu_profile::gpu_profile_undo,
            games::get_fivem_info,
            games::launch_fivem,
            games::clear_fivem_cache,
            maintenance::scan_temp_files,
            maintenance::clean_temp_files,
            startup::list_startup_apps,
            startup::set_startup_app,
            settings::get_autostart,
            settings::set_autostart,
            settings::create_restore_point,
            support::open_support
        ])
        .run(tauri::generate_context!())
        .expect("error while running NXFPS application");
}
