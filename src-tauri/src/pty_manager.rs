use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};

use serde_json::Value;
use tauri::{AppHandle, Emitter};

use crate::types::{BotEvent, BotInfo};

pub struct BotSession {
    pub info: BotInfo,
    pub session_id: Option<String>,
}

pub type SessionMap = Arc<Mutex<HashMap<String, BotSession>>>;

#[tauri::command]
pub fn create_bot(
    bot_id: String,
    bot_name: String,
    sessions: tauri::State<'_, SessionMap>,
) -> Result<BotInfo, String> {
    let info = BotInfo {
        id: bot_id.clone(),
        name: bot_name,
        status: "ready".to_string(),
    };
    sessions.lock().unwrap().insert(
        bot_id,
        BotSession {
            info: info.clone(),
            session_id: None,
        },
    );
    Ok(info)
}

#[tauri::command]
pub fn send_message(
    bot_id: String,
    message: String,
    sessions: tauri::State<'_, SessionMap>,
    app: AppHandle,
) -> Result<(), String> {
    let session_id = {
        let map = sessions.lock().unwrap();
        let session = map
            .get(&bot_id)
            .ok_or_else(|| format!("Bot {bot_id} not found"))?;
        session.session_id.clone()
    };

    let sessions_arc = sessions.inner().clone();
    let bot_id_clone = bot_id.clone();

    std::thread::spawn(move || {
        let mut cmd = Command::new("claude");
        cmd.arg("-p")
            .arg(&message)
            .arg("--output-format")
            .arg("stream-json")
            .arg("--verbose")
            .arg("--dangerously-skip-permissions");

        if let Some(ref sid) = session_id {
            cmd.arg("--resume").arg(sid);
        }

        cmd.stdout(Stdio::piped()).stderr(Stdio::null());

        if let Ok(path) = std::env::var("PATH") {
            cmd.env("PATH", path);
        }
        if let Ok(home) = std::env::var("HOME") {
            cmd.env("HOME", &home);
            cmd.current_dir(&home);
        }

        match cmd.spawn() {
            Ok(mut child) => {
                if let Some(stdout) = child.stdout.take() {
                    let reader = BufReader::new(stdout);
                    for line in reader.lines().flatten() {
                        if line.trim().is_empty() {
                            continue;
                        }
                        if let Ok(json) = serde_json::from_str::<Value>(&line) {
                            let event_type = json
                                .get("type")
                                .and_then(|t| t.as_str())
                                .unwrap_or("");

                            match event_type {
                                "assistant" => {
                                    if let Some(content) = json
                                        .get("message")
                                        .and_then(|m| m.get("content"))
                                        .and_then(|c| c.as_array())
                                    {
                                        for block in content {
                                            let block_type = block
                                                .get("type")
                                                .and_then(|t| t.as_str())
                                                .unwrap_or("");

                                            match block_type {
                                                "text" => {
                                                    if let Some(text) =
                                                        block.get("text").and_then(|t| t.as_str())
                                                    {
                                                        let _ = app.emit(
                                                            "bot_text",
                                                            BotEvent {
                                                                bot_id: bot_id_clone.clone(),
                                                                text: text.to_string(),
                                                            },
                                                        );
                                                    }
                                                }
                                                "tool_use" => {
                                                    let tool_name = block
                                                        .get("name")
                                                        .and_then(|n| n.as_str())
                                                        .unwrap_or("tool");
                                                    let _ = app.emit(
                                                        "bot_text",
                                                        BotEvent {
                                                            bot_id: bot_id_clone.clone(),
                                                            text: format!(
                                                                "\n[Using {tool_name}...]\n"
                                                            ),
                                                        },
                                                    );
                                                }
                                                _ => {}
                                            }
                                        }
                                    }
                                }
                                "result" => {
                                    // Capture session_id for --resume
                                    if let Some(sid) =
                                        json.get("session_id").and_then(|s| s.as_str())
                                    {
                                        if let Ok(mut map) = sessions_arc.lock() {
                                            if let Some(session) = map.get_mut(&bot_id_clone) {
                                                session.session_id = Some(sid.to_string());
                                            }
                                        }
                                    }
                                }
                                _ => {} // Ignore system/hook events
                            }
                        }
                    }
                }
                let _ = child.wait();
                let _ = app.emit(
                    "bot_done",
                    BotEvent {
                        bot_id: bot_id_clone,
                        text: String::new(),
                    },
                );
            }
            Err(e) => {
                let _ = app.emit(
                    "bot_text",
                    BotEvent {
                        bot_id: bot_id_clone.clone(),
                        text: format!("Error: {e}"),
                    },
                );
                let _ = app.emit(
                    "bot_done",
                    BotEvent {
                        bot_id: bot_id_clone,
                        text: String::new(),
                    },
                );
            }
        }
    });

    Ok(())
}

#[tauri::command]
pub fn list_bots(sessions: tauri::State<'_, SessionMap>) -> Vec<BotInfo> {
    sessions
        .lock()
        .unwrap()
        .values()
        .map(|s| s.info.clone())
        .collect()
}

#[tauri::command]
pub fn remove_bot(bot_id: String, sessions: tauri::State<'_, SessionMap>) -> Result<(), String> {
    sessions.lock().unwrap().remove(&bot_id);
    Ok(())
}
