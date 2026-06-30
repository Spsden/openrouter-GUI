//! OpenRouter Toy — Tauri backend.
//!
//! The backend is intentionally thin: it only owns secure, local
//! persistence of the user's configuration (API key + last settings).
//! All streaming/metrics work happens in the frontend via `fetch` SSE.
//!
//! Config is stored as a JSON file inside the OS-specific app config dir:
//!   - macOS: ~/Library/Application Support/com.openrouter.toy/config.json
//!   - Linux: ~/.config/com.openrouter.toy/config.json
//!   - Windows: %APPDATA%\com.openrouter.toy\config.json

use std::fs;
use tauri::Manager;

#[tauri::command]
fn load_config(app: tauri::AppHandle, file_name: String) -> Result<String, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("failed to resolve config dir: {e}"))?;

    fs::create_dir_all(&dir)
        .map_err(|e| format!("failed to create config dir '{dir_display}': {e}", dir_display = dir.display()))?;

    let path = dir.join(&file_name);
    if path.exists() {
        fs::read_to_string(&path)
            .map_err(|e| format!("failed to read '{}': {e}", path.display()))
    } else {
        // First launch — return empty string so the frontend applies defaults.
        Ok(String::new())
    }
}

#[tauri::command]
fn save_config(
    app: tauri::AppHandle,
    file_name: String,
    payload: String,
) -> Result<(), String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("failed to resolve config dir: {e}"))?;

    fs::create_dir_all(&dir)
        .map_err(|e| format!("failed to create config dir '{dir_display}': {e}", dir_display = dir.display()))?;

    let path = dir.join(&file_name);

    // Write atomically: temp file + rename to avoid corrupting config on crash.
    let tmp = dir.join(format!("{file_name}.tmp"));
    fs::write(&tmp, &payload)
        .map_err(|e| format!("failed to write '{}': {e}", tmp.display()))?;
    fs::rename(&tmp, &path)
        .map_err(|e| format!("failed to finalize '{}': {e}", path.display()))?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![load_config, save_config])
        .run(tauri::generate_context!())
        .expect("error while running OpenRouter Toy");
}
