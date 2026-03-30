mod pty_manager;
mod types;

use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use pty_manager::SessionMap;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let sessions: SessionMap = Arc::new(Mutex::new(HashMap::new()));

    tauri::Builder::default()
        .manage(sessions)
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            pty_manager::create_bot,
            pty_manager::send_message,
            pty_manager::list_bots,
            pty_manager::remove_bot,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
