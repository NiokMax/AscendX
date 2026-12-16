use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModrinthProject {
    pub slug: String,
    pub title: String,
    pub summary: String,
    pub downloads: u64,
}

#[derive(Debug, Deserialize)]
struct ModrinthSearchResponse {
    hits: Vec<ModrinthHit>,
}

#[derive(Debug, Deserialize)]
struct ModrinthHit {
    slug: String,
    title: String,
    description: String,
    downloads: u64,
}

#[derive(Debug, Deserialize)]
struct ModrinthVersion {
    files: Vec<ModrinthVersionFile>,
}

#[derive(Debug, Deserialize)]
struct ModrinthVersionFile {
    url: String,
    filename: String,
    primary: bool,
}

pub fn featured_mods() -> Vec<ModrinthProject> {
    vec![
        ModrinthProject {
            slug: "vulkanmod".to_string(),
            title: "VulkanMod".to_string(),
            summary: "Vulkan 1.3 renderer replacing OpenGL with async SPIR-V queues.".to_string(),
            downloads: 6_480_000,
        },
        ModrinthProject {
            slug: "fabric-api".to_string(),
            title: "Fabric API".to_string(),
            summary: "Lightweight core hooks for modern Fabric mods.".to_string(),
            downloads: 112_400_000,
        },
        ModrinthProject {
            slug: "sodium".to_string(),
            title: "Sodium".to_string(),
            summary: "Modern OpenGL rendering optimization mod.".to_string(),
            downloads: 78_500_000,
        },
        ModrinthProject {
            slug: "lithium".to_string(),
            title: "Lithium".to_string(),
            summary: "Tick, physics, and mob AI optimizations with zero vanilla side effects.".to_string(),
            downloads: 49_900_000,
        },
        ModrinthProject {
            slug: "ferrite-core".to_string(),
            title: "FerriteCore".to_string(),
            summary: "Reduces JVM blockstate memory footprint by up to 45%.".to_string(),
            downloads: 41_600_000,
        },
    ]
}

pub fn filter_local(query: &str) -> Vec<ModrinthProject> {
    let q = query.trim().to_lowercase();
    featured_mods()
        .into_iter()
        .filter(|m| q.is_empty() || m.title.to_lowercase().contains(&q) || m.summary.to_lowercase().contains(&q))
        .collect()
}

/// Queries Modrinth REST API v2 with game version & loader facets.
pub async fn search_modrinth(
    query: &str,
    game_version: &str,
    loader: &str,
) -> Result<Vec<ModrinthProject>, reqwest::Error> {
    let facets = format!("[[\"versions:{game_version}\"],[\"categories:{loader}\"]]");
    let http = reqwest::Client::builder()
        .user_agent("AscendX-Client/0.9.5 (contact@ascendx.mayurbg.in)")
        .build()?;
    let resp = http
        .get("https://api.modrinth.com/v2/search")
        .query(&[("query", query), ("facets", &facets), ("limit", "20")])
        .send()
        .await?
        .error_for_status()?
        .json::<ModrinthSearchResponse>()
        .await?;
    Ok(resp
        .hits
        .into_iter()
        .map(|h| ModrinthProject {
            slug: h.slug,
            title: h.title,
            summary: h.description,
            downloads: h.downloads,
        })
        .collect())
}

/// Downloads the matching mod .jar file from Modrinth into the instance's mods/ folder.
pub async fn download_mod_jar(
    slug: &str,
    game_version: &str,
    loader: &str,
    mods_dir: &Path,
) -> Result<String, String> {
    let http = reqwest::Client::builder()
        .user_agent("AscendX-Client/0.9.5 (contact@ascendx.mayurbg.in)")
        .build()
        .map_err(|e| e.to_string())?;
    let url = format!("https://api.modrinth.com/v2/project/{slug}/version");
    let versions: Vec<ModrinthVersion> = http
        .get(&url)
        .query(&[
            ("game_versions", format!("[\"{game_version}\"]")),
            ("loaders", format!("[\"{loader}\"]")),
        ])
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    let first = versions.into_iter().next().ok_or("No matching version found on Modrinth")?;
    let file = first
        .files
        .iter()
        .find(|f| f.primary)
        .or_else(|| first.files.first())
        .ok_or("No downloadable JAR attached")?;

    fs::create_dir_all(mods_dir).map_err(|e| e.to_string())?;
    let bytes = http
        .get(&file.url)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .bytes()
        .await
        .map_err(|e| e.to_string())?;
    fs::write(mods_dir.join(&file.filename), &bytes).map_err(|e| e.to_string())?;
    Ok(file.filename.clone())
}
