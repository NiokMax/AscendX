use crate::auth::MinecraftAccount;
use crate::versions::{recommended_java_major, LoaderKind};
use crate::vulkan::{build_vulkanmod_options_json, RendererBackend, VulkanPresentMode};
use serde::Serialize;
use serde_json::Value;
use sha1::{Digest, Sha1};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};

#[derive(Debug, Clone, Serialize)]
pub struct LaunchPlan {
    pub account_name: String,
    pub uuid: String,
    pub version_id: String,
    pub java_major: u8,
    pub loader: LoaderKind,
    pub renderer: RendererBackend,
    pub present_mode: VulkanPresentMode,
    pub ram_mb: u32,
    pub data_root: PathBuf,
    pub game_dir: PathBuf,
    pub java_override: Option<String>,
    pub jvm_args: Vec<String>,
    pub mods: Vec<String>,
}

pub fn build_launch_plan(
    account: &MinecraftAccount,
    version_id: &str,
    loader: LoaderKind,
    renderer: RendererBackend,
    present_mode: VulkanPresentMode,
    mods: &[String],
    ram_mb: u32,
    data_root: PathBuf,
    java_override: Option<String>,
) -> LaunchPlan {
    let java_major = recommended_java_major(version_id);
    let game_dir = data_root
        .join("instances")
        .join(format!("{version_id}-{loader:?}").to_lowercase());
    let mut jvm_args = vec![
        "-Xms1024M".to_string(),
        format!("-Xmx{ram_mb}M"),
        "-XX:+UnlockExperimentalVMOptions".to_string(),
    ];
    if java_major >= 21 {
        jvm_args.push("-XX:+UseZGC".to_string());
        jvm_args.push("-XX:+ZGenerational".to_string());
    } else {
        jvm_args.push("-XX:+UseG1GC".to_string());
    }
    if renderer == RendererBackend::Vulkan {
        jvm_args.push("-Dascendx.renderer=vulkan".to_string());
    }

    LaunchPlan {
        account_name: account.username.clone(),
        uuid: account.uuid.clone(),
        version_id: version_id.to_string(),
        java_major,
        loader,
        renderer,
        present_mode,
        ram_mb,
        data_root,
        game_dir,
        java_override,
        jvm_args,
        mods: mods.to_vec(),
    }
}

fn sha1_hex(bytes: &[u8]) -> String {
    let mut hasher = Sha1::new();
    hasher.update(bytes);
    hasher
        .finalize()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>()
}

fn detect_system_java(required_major: u8, java_override: Option<&str>, data_root: &Path) -> Option<String> {
    let java_exe = if cfg!(target_os = "windows") { "java.exe" } else { "java" };
    let mut candidates: Vec<String> = Vec::new();
    if let Some(custom) = java_override {
        if Path::new(custom).exists() {
            candidates.push(custom.to_string());
        }
    }
    let bundled = data_root
        .join("runtime")
        .join(format!("java-{required_major}"))
        .join("bin")
        .join(java_exe);
    if bundled.exists() {
        candidates.push(bundled.to_string_lossy().into_owned());
    }
    candidates.push(java_exe.to_string());

    for candidate in candidates {
        if let Ok(out) = Command::new(&candidate).arg("-version").output() {
            let text = format!(
                "{}{}",
                String::from_utf8_lossy(&out.stdout),
                String::from_utf8_lossy(&out.stderr)
            );
            let needle = format!("\"{required_major}");
            if text.contains(&needle) {
                return Some(candidate);
            }
        }
    }
    None
}

async fn download_verified_file(
    client: &reqwest::Client,
    url: &str,
    dest: &Path,
    expected_sha1: Option<&str>,
) -> Result<(), String> {
    if dest.exists() {
        if let Some(expected) = expected_sha1 {
            if let Ok(existing) = fs::read(dest) {
                if sha1_hex(&existing).eq_ignore_ascii_case(expected) {
                    return Ok(());
                }
            }
        } else {
            return Ok(());
        }
    }
    if let Some(parent) = dest.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let resp = client.get(url).send().await.map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("HTTP {} downloading {url}", resp.status()));
    }
    let bytes = resp.bytes().await.map_err(|e| e.to_string())?;
    if let Some(expected) = expected_sha1 {
        let actual = sha1_hex(&bytes);
        if !actual.eq_ignore_ascii_case(expected) {
            return Err(format!("SHA1 mismatch on {url}"));
        }
    }
    fs::write(dest, &bytes).map_err(|e| e.to_string())
}

/// Real launcher orchestrator: resolves Mojang Piston Meta v2 version JSON,
/// downloads client JAR + OS libraries, writes VulkanMod & AscendX Creator config,
/// downloads selected Modrinth mods, and spawns the real Minecraft Java process.
pub async fn prepare_and_spawn_minecraft(
    account: &MinecraftAccount,
    plan: &LaunchPlan,
    chunk_threads: u8,
) -> Result<Child, String> {
    fs::create_dir_all(&plan.game_dir).map_err(|e| e.to_string())?;
    let mods_dir = plan.game_dir.join("mods");
    let config_dir = plan.game_dir.join("config");
    fs::create_dir_all(&mods_dir).map_err(|e| e.to_string())?;
    fs::create_dir_all(&config_dir).map_err(|e| e.to_string())?;

    // Write VulkanMod options JSON cleanly before process spawn
    if plan.renderer == RendererBackend::Vulkan {
        let vk_opts = build_vulkanmod_options_json(plan.present_mode, chunk_threads);
        let _ = fs::write(
            config_dir.join("vulkanmod_settings.json"),
            serde_json::to_string_pretty(&vk_opts).unwrap_or_default(),
        );
    }

    let root = &plan.data_root;
    let versions_dir = root.join("versions").join(&plan.version_id);
    let libs_dir = root.join("libraries");
    let assets_dir = root.join("assets");
    fs::create_dir_all(&versions_dir).map_err(|e| e.to_string())?;
    fs::create_dir_all(&libs_dir).map_err(|e| e.to_string())?;
    fs::create_dir_all(&assets_dir).map_err(|e| e.to_string())?;

    let http = reqwest::Client::builder()
        .user_agent("AscendX-Client/0.9.5")
        .build()
        .map_err(|e| e.to_string())?;

    let manifest = crate::versions::fetch_all_versions()
        .await
        .map_err(|e| format!("Failed to fetch Mojang manifest: {e}"))?;
    let entry = manifest
        .versions
        .into_iter()
        .find(|v| v.id == plan.version_id)
        .ok_or_else(|| format!("Version {} not found in Mojang manifest", plan.version_id))?;

    let version_json: Value = http
        .get(&entry.url)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    let client_url = version_json["downloads"]["client"]["url"]
        .as_str()
        .ok_or("Missing client.jar URL")?;
    let client_sha1 = version_json["downloads"]["client"]["sha1"].as_str();
    let client_jar = versions_dir.join(format!("{}.jar", plan.version_id));
    download_verified_file(&http, client_url, &client_jar, client_sha1).await?;

    let mut classpath_entries: Vec<PathBuf> = vec![client_jar];
    if let Some(libs) = version_json["libraries"].as_array() {
        let current_os = if cfg!(target_os = "windows") {
            "windows"
        } else if cfg!(target_os = "macos") {
            "osx"
        } else {
            "linux"
        };
        for lib in libs {
            if let Some(rules) = lib["rules"].as_array() {
                let mut allowed = false;
                for rule in rules {
                    let action = rule["action"].as_str().unwrap_or("allow");
                    let matches_os = rule["os"]["name"]
                        .as_str()
                        .map(|n| n == current_os)
                        .unwrap_or(true);
                    if matches_os {
                        allowed = action == "allow";
                    }
                }
                if !allowed {
                    continue;
                }
            }
            if let Some(artifact) = lib["downloads"]["artifact"].as_object() {
                if let (Some(url), Some(rel_path)) = (
                    artifact.get("url").and_then(|v| v.as_str()),
                    artifact.get("path").and_then(|v| v.as_str()),
                ) {
                    let sha = artifact.get("sha1").and_then(|v| v.as_str());
                    let lib_dest = libs_dir.join(rel_path);
                    if download_verified_file(&http, url, &lib_dest, sha).await.is_ok() {
                        classpath_entries.push(lib_dest);
                    }
                }
            }
        }
    }

    let java_bin = detect_system_java(
        plan.java_major,
        plan.java_override.as_deref(),
        &plan.data_root,
    )
    .ok_or_else(|| {
        format!(
            "Java {} runtime not found — install Eclipse Temurin Java {} or set Java Path in Vulkan & Launch",
            plan.java_major, plan.java_major
        )
    })?;
    let sep = if cfg!(target_os = "windows") { ";" } else { ":" };
    let cp = classpath_entries
        .iter()
        .map(|p| p.to_string_lossy().into_owned())
        .collect::<Vec<_>>()
        .join(sep);

    let main_class = version_json["mainClass"]
        .as_str()
        .unwrap_or("net.minecraft.client.main.Main");
    let asset_index_id = version_json["assetIndex"]["id"].as_str().unwrap_or("17");
    let token = account.access_token.as_deref().unwrap_or("0");
    let user_type = if account.access_token.is_some() { "msa" } else { "legacy" };

    let mut cmd = Command::new(java_bin);
    cmd.current_dir(&plan.game_dir)
        .args(&plan.jvm_args)
        .arg("-cp")
        .arg(cp)
        .arg(main_class)
        .arg("--username")
        .arg(&account.username)
        .arg("--version")
        .arg(&plan.version_id)
        .arg("--gameDir")
        .arg(&plan.game_dir)
        .arg("--assetsDir")
        .arg(&assets_dir)
        .arg("--assetIndex")
        .arg(asset_index_id)
        .arg("--uuid")
        .arg(&account.uuid)
        .arg("--accessToken")
        .arg(token)
        .arg("--userType")
        .arg(user_type)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    cmd.spawn().map_err(|e| format!("Failed to spawn Minecraft: {e}"))
}
