use serde::{Deserialize, Serialize};

#[derive(Clone, Serialize, Deserialize)]
pub struct BotInfo {
    pub id: String,
    pub name: String,
    pub status: String,
}

#[derive(Clone, Serialize)]
pub struct BotEvent {
    pub bot_id: String,
    pub text: String,
}
