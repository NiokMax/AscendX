#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

pub mod auth;
pub mod config;
pub mod creator_mode;
pub mod launch;
pub mod modrinth;
pub mod versions;
pub mod vulkan;

use eframe::egui::{self, Color32, Pos2, Rect, RichText, Stroke, Vec2};
use std::sync::{Arc, Mutex};
use tokio::runtime::Runtime;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum ClientTab {
    Home,
    Mods,
    CreatorMode,
    VulkanEngine,
}

const KNOWN_VERSIONS: &[&str] = &[
    "1.21.11", "1.21.5", "1.21.4", "1.21.1", "1.20.6", "1.20.4", "1.20.1", "1.19.4", "1.19.2",
    "1.18.2", "1.16.5", "1.12.2", "1.8.9", "1.7.10",
];

struct AscendXLauncherApp {
    rt: Runtime,
    tab: ClientTab,
    profile: config::ClientProfileState,
    offline_input: String,
    online_client_id: String,
    gpu_devices: Vec<vulkan::GpuAdapterSummary>,
    mod_query: String,
    mod_results: Vec<modrinth::ModrinthProject>,
    status_log: Arc<Mutex<String>>,
    all_versions: Arc<Mutex<Vec<String>>>,
    launching: Arc<Mutex<bool>>,
    custom_announcement: String,
    game_dir_input: String,
    java_path_input: String,
}

impl AscendXLauncherApp {
    fn new() -> Self {
        let rt = Runtime::new().expect("Failed to start Tokio runtime");
        let gpu_devices = vulkan::probe_vulkan_adapters();
        let profile = config::load_or_default();
        let all_versions = Arc::new(Mutex::new(
            KNOWN_VERSIONS.iter().map(|s| (*s).to_string()).collect(),
        ));
        let status_log = Arc::new(Mutex::new(format!(
            "Ready · Profile stored at {}",
            config::config_file_path().display()
        )));

        // Fetch full Mojang Piston Meta v2 catalog in background so every Java release & snapshot is selectable
        let versions_ref = Arc::clone(&all_versions);
        rt.spawn(async move {
            if let Ok(manifest) = versions::fetch_all_versions().await {
                let ids: Vec<String> = manifest.versions.into_iter().map(|v| v.id).collect();
                if !ids.is_empty() {
                    if let Ok(mut guard) = versions_ref.lock() {
                        *guard = ids;
                    }
                }
            }
        });

        let game_dir_input = config::game_data_dir(&profile).to_string_lossy().into_owned();
        let java_path_input = config::configured_java_path(&profile).unwrap_or_default();

        Self {
            rt,
            tab: ClientTab::Home,
            profile,
            offline_input: String::new(),
            online_client_id: String::new(),
            gpu_devices,
            mod_query: String::new(),
            mod_results: modrinth::featured_mods(),
            status_log,
            all_versions,
            launching: Arc::new(Mutex::new(false)),
            custom_announcement: String::new(),
            game_dir_input,
            java_path_input,
        }
    }

    fn set_status(&self, msg: String) {
        if let Ok(mut guard) = self.status_log.lock() {
            *guard = msg;
        }
    }

    fn draw_skin_preview(ui: &mut egui::Ui, skin_preset: &str, username: &str, mode: auth::AccountMode) {
        let (rect, _resp) = ui.allocate_exact_size(Vec2::new(200.0, 220.0), egui::Sense::hover());
        let p = ui.painter_at(rect);
        let accent = match skin_preset {
            "violet" => Color32::from_rgb(184, 164, 255),
            "frost" => Color32::from_rgb(131, 189, 255),
            _ => Color32::from_rgb(255, 135, 178),
        };
        let cx = rect.center().x;
        let top = rect.top() + 18.0;

        // Glow plinth
        p.circle_filled(Pos2::new(cx, rect.bottom() - 24.0), 42.0, accent.gamma_multiply(0.18));
        // Head
        p.rect_filled(Rect::from_center_size(Pos2::new(cx, top + 24.0), Vec2::new(42.0, 42.0)), 4.0, Color32::from_rgb(245, 212, 194));
        p.rect_stroke(Rect::from_center_size(Pos2::new(cx, top + 24.0), Vec2::new(42.0, 42.0)), 4.0, Stroke::new(1.5, accent));
        // Hair & eyes
        p.rect_filled(Rect::from_min_size(Pos2::new(cx - 21.0, top + 3.0), Vec2::new(42.0, 14.0)), 3.0, Color32::from_rgb(35, 25, 55));
        p.rect_filled(Rect::from_min_size(Pos2::new(cx - 12.0, top + 22.0), Vec2::new(6.0, 6.0)), 1.0, accent);
        p.rect_filled(Rect::from_min_size(Pos2::new(cx + 6.0, top + 22.0), Vec2::new(6.0, 6.0)), 1.0, accent);
        // Jacket torso
        p.rect_filled(Rect::from_center_size(Pos2::new(cx, top + 76.0), Vec2::new(46.0, 58.0)), 4.0, Color32::from_rgb(28, 22, 46));
        p.rect_stroke(Rect::from_center_size(Pos2::new(cx, top + 76.0), Vec2::new(46.0, 58.0)), 4.0, Stroke::new(1.5, accent));
        // Arms
        p.rect_filled(Rect::from_center_size(Pos2::new(cx - 33.0, top + 76.0), Vec2::new(16.0, 56.0)), 3.0, Color32::from_rgb(42, 33, 66));
        p.rect_filled(Rect::from_center_size(Pos2::new(cx + 33.0, top + 76.0), Vec2::new(16.0, 56.0)), 3.0, Color32::from_rgb(42, 33, 66));
        // Legs
        p.rect_filled(Rect::from_center_size(Pos2::new(cx - 12.0, top + 134.0), Vec2::new(20.0, 54.0)), 3.0, Color32::from_rgb(22, 18, 36));
        p.rect_filled(Rect::from_center_size(Pos2::new(cx + 12.0, top + 134.0), Vec2::new(20.0, 54.0)), 3.0, Color32::from_rgb(22, 18, 36));

        ui.label(
            RichText::new(format!("{username} ({mode:?}) · {} rig", skin_preset))
                .color(Color32::WHITE)
                .small(),
        );
    }
}

impl eframe::App for AscendXLauncherApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        let mut visuals = egui::Visuals::dark();
        visuals.panel_fill = Color32::from_rgb(16, 13, 25);
        visuals.window_fill = Color32::from_rgb(20, 16, 33);
        ctx.set_visuals(visuals);

        let rose = Color32::from_rgb(255, 135, 178);
        let violet = Color32::from_rgb(184, 164, 255);
        let mint = Color32::from_rgb(128, 223, 189);

        egui::TopBottomPanel::top("ax_topbar").show(ctx, |ui| {
            ui.horizontal(|ui| {
                ui.label(RichText::new("ASCENDX CLIENT").color(rose).strong().size(16.0));
                ui.separator();
                for (tab, label) in [
                    (ClientTab::Home, "Home & Accounts"),
                    (ClientTab::Mods, "Mods (Modrinth & HUD)"),
                    (ClientTab::CreatorMode, "Creator Mode"),
                    (ClientTab::VulkanEngine, "Vulkan & Launch"),
                ] {
                    if ui.selectable_label(self.tab == tab, label).clicked() {
                        self.tab = tab;
                    }
                }
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    if ui.button("Save Config").clicked() {
                        let _ = config::save_profile(&self.profile);
                        self.set_status("Saved profile configuration to disk.".into());
                    }
                });
            });
        });

        egui::TopBottomPanel::bottom("ax_statusbar").show(ctx, |ui| {
            let msg = self.status_log.lock().map(|g| g.clone()).unwrap_or_default();
            ui.horizontal(|ui| {
                ui.label(RichText::new(msg).color(mint).small());
            });
        });

        egui::CentralPanel::default().show(ctx, |ui| match self.tab {
            ClientTab::Home => {
                ui.columns(2, |cols| {
                    // Left column: Account Skin & Play Button
                    cols[0].heading(RichText::new("Active Account & Play").color(violet));
                    if let Some(acc) = self.profile.accounts.get(self.profile.active_account_idx).cloned() {
                        Self::draw_skin_preview(&mut cols[0], &acc.skin_preset, &acc.username, acc.mode);
                        cols[0].label(RichText::new(format!("UUID: {}", acc.uuid)).small().monospace());
                    }
                    cols[0].separator();
                    let is_busy = self.launching.lock().map(|g| *g).unwrap_or(false);
                    if cols[0]
                        .add_enabled(
                            !is_busy,
                            egui::Button::new(
                                RichText::new(format!(
                                    "PLAY MINECRAFT {} ({:?})",
                                    self.profile.selected_version, self.profile.renderer
                                ))
                                .color(Color32::from_rgb(16, 13, 25))
                                .strong(),
                            )
                            .fill(rose)
                            .min_size(Vec2::new(220.0, 38.0)),
                        )
                        .clicked()
                    {
                        if let Some(acc) = self.profile.accounts.get(self.profile.active_account_idx).cloned() {
                            let plan = launch::build_launch_plan(
                                &acc,
                                &self.profile.selected_version,
                                self.profile.selected_loader,
                                self.profile.renderer,
                                self.profile.present_mode,
                                &self.profile.installed_mods,
                                self.profile.ram_mb,
                                config::game_data_dir(&self.profile),
                                config::configured_java_path(&self.profile),
                            );
                            let busy_ref = Arc::clone(&self.launching);
                            let status_ref = Arc::clone(&self.status_log);
                            let threads = self.profile.chunk_threads;
                            if let Ok(mut b) = busy_ref.lock() {
                                *b = true;
                            }
                            self.set_status(format!(
                                "Preparing {} ({:?}) via Mojang & Java {}...",
                                plan.version_id, plan.renderer, plan.java_major
                            ));
                            self.rt.spawn(async move {
                                let res = launch::prepare_and_spawn_minecraft(&acc, &plan, threads).await;
                                if let Ok(mut s) = status_ref.lock() {
                                    *s = match res {
                                        Ok(child) => format!("Minecraft running (PID {}) in {}", child.id(), plan.game_dir.display()),
                                        Err(e) => format!("Launch halted: {e}"),
                                    };
                                }
                                if let Ok(mut b) = busy_ref.lock() {
                                    *b = false;
                                }
                            });
                        }
                    }

                    // Right column: Account Switcher + Version Matrix
                    cols[1].heading(RichText::new("Online & Offline Accounts").color(rose));
                    for (idx, acc) in self.profile.accounts.iter().enumerate() {
                        let selected = idx == self.profile.active_account_idx;
                        if cols[1].selectable_label(selected, format!("{} ({:?})", acc.username, acc.mode)).clicked() {
                            self.profile.active_account_idx = idx;
                            let _ = config::save_profile(&self.profile);
                        }
                    }
                    cols[1].horizontal(|ui| {
                        ui.text_edit_singleline(&mut self.offline_input);
                        if ui.button("Add Offline").clicked() && self.offline_input.trim().len() >= 3 {
                            self.profile.accounts.push(auth::MinecraftAccount::offline(&self.offline_input, "rose"));
                            self.profile.active_account_idx = self.profile.accounts.len() - 1;
                            self.offline_input.clear();
                            let _ = config::save_profile(&self.profile);
                        }
                    });
                    cols[1].horizontal(|ui| {
                        ui.label("MSA Client ID:");
                        ui.text_edit_singleline(&mut self.online_client_id);
                        if ui.button("Microsoft Login").clicked() && !self.online_client_id.trim().is_empty() {
                            let cid = self.online_client_id.trim().to_string();
                            let status_ref = Arc::clone(&self.status_log);
                            self.rt.spawn(async move {
                                match auth::request_microsoft_device_code(&cid).await {
                                    Ok(dc) => {
                                        let _ = open::that(&dc.verification_uri);
                                        if let Ok(mut s) = status_ref.lock() {
                                            *s = format!("Enter Microsoft code {} at {}", dc.user_code, dc.verification_uri);
                                        }
                                    }
                                    Err(e) => {
                                        if let Ok(mut s) = status_ref.lock() {
                                            *s = format!("Microsoft auth error: {e}");
                                        }
                                    }
                                }
                            });
                        }
                    });

                    cols[1].separator();
                    cols[1].heading(RichText::new("Version, Loader & Renderer").color(violet));
                    let versions = self.all_versions.lock().map(|g| g.clone()).unwrap_or_default();
                    egui::ComboBox::from_label("Minecraft Version")
                        .selected_text(&self.profile.selected_version)
                        .show_ui(&mut cols[1], |ui| {
                            egui::ScrollArea::vertical().max_height(220.0).show(ui, |ui| {
                                for v in versions.iter().take(120) {
                                    ui.selectable_value(&mut self.profile.selected_version, v.clone(), v);
                                }
                            });
                        });
                    cols[1].horizontal(|ui| {
                        for loader in [
                            versions::LoaderKind::Vanilla,
                            versions::LoaderKind::Fabric,
                            versions::LoaderKind::NeoForge,
                            versions::LoaderKind::Forge,
                            versions::LoaderKind::Quilt,
                        ] {
                            ui.selectable_value(&mut self.profile.selected_loader, loader, format!("{loader:?}"));
                        }
                    });
                    cols[1].horizontal(|ui| {
                        ui.selectable_value(&mut self.profile.renderer, vulkan::RendererBackend::Vulkan, "Vulkan 1.3 (VulkanMod)");
                        ui.selectable_value(&mut self.profile.renderer, vulkan::RendererBackend::OpenGl, "OpenGL 4.6");
                    });
                    cols[1].add(egui::Slider::new(&mut self.profile.ram_mb, 2048..=16384).text("RAM (MB)"));
                });
            }
            ClientTab::Mods => {
                ui.heading(RichText::new("Modrinth Browser & Built-In Client Mods").color(violet));
                ui.horizontal(|ui| {
                    ui.text_edit_singleline(&mut self.mod_query);
                    if ui.button("Search Modrinth").clicked() {
                        self.mod_results = modrinth::filter_local(&self.mod_query);
                    }
                });
                egui::ScrollArea::vertical().max_height(240.0).show(ui, |ui| {
                    for m in &self.mod_results {
                        let installed = self.profile.installed_mods.contains(&m.slug);
                        ui.horizontal(|ui| {
                            ui.label(RichText::new(&m.title).strong());
                            ui.label(RichText::new(&m.summary).small());
                            if ui.button(if installed { "Remove" } else { "Install" }).clicked() {
                                if installed {
                                    self.profile.installed_mods.retain(|s| s != &m.slug);
                                } else {
                                    self.profile.installed_mods.push(m.slug.clone());
                                }
                                let _ = config::save_profile(&self.profile);
                            }
                        });
                    }
                });
                ui.separator();
                ui.heading(RichText::new("Built-In HUD & PvP Modules").color(rose));
                for b in &mut self.profile.builtin_mods {
                    ui.checkbox(&mut b.enabled, &b.name);
                }
            }
            ClientTab::CreatorMode => {
                ui.heading(RichText::new("Creator Mode — Live Overlay, Goals & Audio Alerts").color(rose));
                let cfg = &mut self.profile.creator;
                ui.columns(2, |cols| {
                    cols[0].checkbox(&mut cfg.show_chat, "Show Unified Multi-Chat");
                    cols[0].checkbox(&mut cfg.twitch_enabled, "  Twitch Chat");
                    cols[0].checkbox(&mut cfg.youtube_enabled, "  YouTube Chat");
                    cols[0].checkbox(&mut cfg.kick_enabled, "  Kick Chat");
                    cols[0].checkbox(&mut cfg.show_views, "Show Live Viewers");
                    cols[0].checkbox(&mut cfg.show_subs, "Show Subscribers Count");
                    cols[0].checkbox(&mut cfg.show_likes, "Show Likes Count");
                    cols[0].checkbox(&mut cfg.show_timer, "Show Stream Timer");

                    cols[1].checkbox(&mut cfg.show_goal, "Show Goal Progress Bar");
                    cols[1].horizontal(|ui| {
                        ui.label("Goal:");
                        ui.text_edit_singleline(&mut cfg.goal_title);
                    });
                    cols[1].add(egui::Slider::new(&mut cfg.goal_current, 0..=1000).text("Current"));
                    cols[1].add(egui::Slider::new(&mut cfg.goal_target, 1..=1000).text("Target"));
                    cols[1].checkbox(&mut cfg.show_announcements, "Show Announcements");
                    cols[1].checkbox(&mut cfg.sound_enabled, "Enable Custom Alert Sounds");
                    cols[1].add(egui::Slider::new(&mut cfg.sound_volume, 0.0..=1.0).text("Volume"));
                    cols[1].horizontal(|ui| {
                        ui.text_edit_singleline(&mut self.custom_announcement);
                        if ui.button("Test Alert & Sound").clicked() {
                            creator_mode::trigger_announcement_sound(cfg);
                            self.set_status(if self.custom_announcement.trim().is_empty() {
                                "Triggered Creator Mode announcement alert + sound.".into()
                            } else {
                                format!("Announcement: {}", self.custom_announcement.trim())
                            });
                        }
                    });
                });
            }
            ClientTab::VulkanEngine => {
                ui.heading(RichText::new("Vulkan 1.3 Hardware & Swapchain Settings").color(violet));
                for gpu in &self.gpu_devices {
                    ui.label(format!("{} · {} ({})", gpu.name, gpu.device_type, gpu.api_version));
                }
                ui.separator();
                ui.horizontal(|ui| {
                    ui.selectable_value(&mut self.profile.present_mode, vulkan::VulkanPresentMode::Mailbox, "Mailbox");
                    ui.selectable_value(&mut self.profile.present_mode, vulkan::VulkanPresentMode::Fifo, "FIFO (V-Sync)");
                    ui.selectable_value(&mut self.profile.present_mode, vulkan::VulkanPresentMode::Immediate, "Immediate");
                });
                ui.add(egui::Slider::new(&mut self.profile.chunk_threads, 1..=16).text("Async Chunk Threads"));
                ui.separator();
                ui.heading(RichText::new("Install & Game Storage Paths").color(rose));
                ui.horizontal(|ui| {
                    ui.label("Minecraft Game Folder:");
                    ui.text_edit_singleline(&mut self.game_dir_input);
                });
                ui.horizontal(|ui| {
                    ui.label("Java 21 Binary (optional):");
                    ui.text_edit_singleline(&mut self.java_path_input);
                });
                if ui.button("Apply Storage Paths").clicked() {
                    let g = self.game_dir_input.trim().to_string();
                    let j = self.java_path_input.trim().to_string();
                    self.profile.custom_game_dir = if g.is_empty() { None } else { Some(g) };
                    self.profile.custom_java_path = if j.is_empty() { None } else { Some(j) };
                    let _ = config::save_profile(&self.profile);
                    self.set_status("Saved custom Minecraft Game Folder & Java path.".into());
                }
            }
        });
    }
}

fn main() -> eframe::Result<()> {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([1080.0, 720.0])
            .with_min_inner_size([860.0, 580.0]),
        ..Default::default()
    };
    eframe::run_native(
        "AscendX Client",
        options,
        Box::new(|_cc| Ok(Box::new(AscendXLauncherApp::new()))),
    )
}
