use crate::auth::{AccountMode, MinecraftAccount};
use crate::creator_mode::CreatorModeConfig;
use crate::versions::LoaderKind;
use crate::vulkan::{RendererBackend, VulkanPresentMode};
use directories::{BaseDirs, ProjectDirs};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuiltInModToggle {
    pub id: String,
    pub name: String,
    pub enabled: bool,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct InstallPathsManifest {
    #[serde(default)]
    pub launcher_dir: Option<String>,
    #[serde(default)]
    pub game_data_dir: Option<String>,
    #[serde(default)]
    pub java_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClientProfileState {
    pub accounts: Vec<MinecraftAccount>,
    pub active_account_idx: usize,
    pub selected_version: String,
    pub selected_loader: LoaderKind,
    pub renderer: RendererBackend,
    pub present_mode: VulkanPresentMode,
    pub chunk_threads: u8,
    pub ram_mb: u32,
    pub installed_mods: Vec<String>,
    pub builtin_mods: Vec<BuiltInModToggle>,
    pub creator: CreatorModeConfig,
    #[serde(default)]
    pub custom_game_dir: Option<String>,
    #[serde(default)]
    pub custom_java_path: Option<String>,
}

impl Default for ClientProfileState {
    fn default() -> Self {
        let paths = load_install_paths();
        Self {
            accounts: vec![MinecraftAccount {
                username: "SoraKitsune".to_string(),
                mode: AccountMode::Offline,
                uuid: MinecraftAccount::offline("SoraKitsune", "rose").uuid,
                skin_preset: "rose".to_string(),
                access_token: None,
            }],
            active_account_idx: 0,
            selected_version: "1.21.11".to_string(),
            selected_loader: LoaderKind::Fabric,
            renderer: RendererBackend::Vulkan,
            present_mode: VulkanPresentMode::Mailbox,
            chunk_threads: 6,
            ram_mb: 4096,
            installed_mods: vec![
                "vulkanmod".to_string(),
                "fabric-api".to_string(),
                "lithium".to_string(),
                "ferrite-core".to_string(),
            ],
            builtin_mods: vec![
                BuiltInModToggle { id: "keystrokes".into(), name: "Keystrokes".into(), enabled: true },
                BuiltInModToggle { id: "cps-counter".into(), name: "CPS Counter".into(), enabled: true },
                BuiltInModToggle { id: "fps-ping".into(), name: "FPS & Ping".into(), enabled: true },
                BuiltInModToggle { id: "coordinates".into(), name: "Coordinates".into(), enabled: true },
                BuiltInModToggle { id: "togglesprint".into(), name: "ToggleSprint".into(), enabled: true },
                BuiltInModToggle { id: "armor-hud".into(), name: "ArmorHUD".into(), enabled: true },
                BuiltInModToggle { id: "zoom".into(), name: "Smooth Zoom".into(), enabled: true },
                BuiltInModToggle { id: "freelook".into(), name: "360° Freelook".into(), enabled: true },
            ],
            creator: CreatorModeConfig::default(),
            custom_game_dir: paths.game_data_dir,
            custom_java_path: paths.java_path,
        }
    }
}

pub fn load_install_paths() -> InstallPathsManifest {
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            let local_manifest = exe_dir.join("install-paths.json");
            if let Ok(raw) = fs::read_to_string(local_manifest) {
                if let Ok(parsed) = serde_json::from_str::<InstallPathsManifest>(&raw) {
                    return parsed;
                }
            }
        }
    }
    let data_manifest = app_data_dir().join("install-paths.json");
    if let Ok(raw) = fs::read_to_string(data_manifest) {
        if let Ok(parsed) = serde_json::from_str::<InstallPathsManifest>(&raw) {
            return parsed;
        }
    }
    InstallPathsManifest::default()
}

pub fn app_data_dir() -> PathBuf {
    if let Some(proj) = ProjectDirs::from("in", "mayurbg", "AscendXClient") {
        let dir = proj.data_local_dir().to_path_buf();
        let _ = fs::create_dir_all(&dir);
        return dir;
    }
    let fallback = PathBuf::from(".ascendx-client");
    let _ = fs::create_dir_all(&fallback);
    fallback
}

pub fn default_game_data_dir() -> PathBuf {
    if let Some(base) = BaseDirs::new() {
        let dir = base.data_dir().join(".ascendx-minecraft");
        let _ = fs::create_dir_all(&dir);
        return dir;
    }
    app_data_dir()
}

pub fn game_data_dir(profile: &ClientProfileState) -> PathBuf {
    if let Some(ref custom) = profile.custom_game_dir {
        let trimmed = custom.trim();
        if !trimmed.is_empty() {
            let p = PathBuf::from(trimmed);
            let _ = fs::create_dir_all(&p);
            return p;
        }
    }
    let paths = load_install_paths();
    if let Some(ref from_installer) = paths.game_data_dir {
        let trimmed = from_installer.trim();
        if !trimmed.is_empty() {
            let p = PathBuf::from(trimmed);
            let _ = fs::create_dir_all(&p);
            return p;
        }
    }
    default_game_data_dir()
}

pub fn configured_java_path(profile: &ClientProfileState) -> Option<String> {
    if let Some(ref custom) = profile.custom_java_path {
        let trimmed = custom.trim();
        if !trimmed.is_empty() {
            return Some(trimmed.to_string());
        }
    }
    load_install_paths()
        .java_path
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

pub fn config_file_path() -> PathBuf {
    app_data_dir().join("ascendx-profile.json")
}

pub fn load_or_default() -> ClientProfileState {
    let path = config_file_path();
    let paths = load_install_paths();
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(mut parsed) = serde_json::from_str::<ClientProfileState>(&raw) {
            if parsed.custom_game_dir.is_none() {
                parsed.custom_game_dir = paths.game_data_dir;
            }
            if parsed.custom_java_path.is_none() {
                parsed.custom_java_path = paths.java_path;
            }
            return parsed;
        }
    }
    ClientProfileState::default()
}

pub fn save_profile(state: &ClientProfileState) -> Result<(), String> {
    let path = config_file_path();
    let json = serde_json::to_string_pretty(state).map_err(|e| e.to_string())?;
    fs::write(path, json).map_err(|e| e.to_string())
}

pub fn import_profile_from_file(path: &PathBuf) -> Result<ClientProfileState, String> {
    let raw = fs::read_to_string(path).map_err(|e| e.to_string())?;
    serde_json::from_str::<ClientProfileState>(&raw).map_err(|e| e.to_string())
}
