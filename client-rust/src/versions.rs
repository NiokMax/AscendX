use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LoaderKind {
    Vanilla,
    Fabric,
    Quilt,
    Forge,
    NeoForge,
}

#[derive(Debug, Clone, Deserialize)]
pub struct PistonManifest {
    pub latest: LatestVersions,
    pub versions: Vec<PistonVersionEntry>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct LatestVersions {
    pub release: String,
    pub snapshot: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct PistonVersionEntry {
    pub id: String,
    #[serde(rename = "type")]
    pub release_type: String,
    pub url: String,
    pub sha1: String,
}

/// Fetches the complete Mojang Piston Meta v2 version catalog covering every Java version & snapshot up to latest (26.4+).
pub async fn fetch_all_versions() -> Result<PistonManifest, reqwest::Error> {
    reqwest::get("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json")
        .await?
        .error_for_status()?
        .json::<PistonManifest>()
        .await
}

pub fn recommended_java_major(version_id: &str) -> u8 {
    let v = version_id.trim();
    if v.starts_with("26.") || v.starts_with("26w") || v == "26" {
        return 25;
    }
    if v.starts_with("25w") {
        return 21;
    }
    if v.starts_with("1.7")
        || v.starts_with("1.8")
        || v.starts_with("1.9")
        || v.starts_with("1.10")
        || v.starts_with("1.11")
        || v.starts_with("1.12")
        || v.starts_with("1.13")
        || v.starts_with("1.14")
        || v.starts_with("1.15")
        || v.starts_with("1.16")
    {
        return 8;
    }
    if v.starts_with("1.17")
        || v.starts_with("1.18")
        || v.starts_with("1.19")
        || v == "1.20"
        || v == "1.20.1"
        || v == "1.20.2"
        || v == "1.20.3"
        || v == "1.20.4"
    {
        return 17;
    }
    21
}
