use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AccountMode {
    Online,
    Offline,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MinecraftAccount {
    pub username: String,
    pub mode: AccountMode,
    pub uuid: String,
    pub skin_preset: String,
    pub access_token: Option<String>,
}

impl MinecraftAccount {
    /// Deterministic Minecraft Offline UUID v3: MD5("OfflinePlayer:" + username)
    pub fn offline(username: &str, skin_preset: &str) -> Self {
        let clean = username.trim();
        let mut digest = md5::compute(format!("OfflinePlayer:{clean}")).0;
        digest[6] = (digest[6] & 0x0f) | 0x30;
        digest[8] = (digest[8] & 0x3f) | 0x80;
        let uuid = Uuid::from_bytes(digest).hyphenated().to_string();
        Self {
            username: clean.to_string(),
            mode: AccountMode::Offline,
            uuid,
            skin_preset: skin_preset.to_string(),
            access_token: None,
        }
    }

    pub fn online(username: String, uuid: String, access_token: String) -> Self {
        Self {
            username,
            mode: AccountMode::Online,
            uuid,
            skin_preset: "mojang-live".to_string(),
            access_token: Some(access_token),
        }
    }
}

#[derive(Debug, Deserialize)]
pub struct DeviceCodeResponse {
    pub user_code: String,
    pub device_code: String,
    pub verification_uri: String,
    pub expires_in: u64,
    pub interval: u64,
}

/// Starts Microsoft OAuth 2.0 Device Code authorization for online Minecraft Java accounts.
pub async fn request_microsoft_device_code(client_id: &str) -> Result<DeviceCodeResponse, reqwest::Error> {
    let http = reqwest::Client::new();
    http.post("https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode")
        .form(&[
            ("client_id", client_id),
            ("scope", "XboxLive.signin offline_access"),
        ])
        .send()
        .await?
        .error_for_status()?
        .json::<DeviceCodeResponse>()
        .await
}
