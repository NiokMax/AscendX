use rodio::{OutputStream, Sink, source::SineWave, Source};
use serde::{Deserialize, Serialize};
use std::time::Duration;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreatorModeConfig {
    pub show_chat: bool,
    pub show_views: bool,
    pub show_subs: bool,
    pub show_likes: bool,
    pub show_timer: bool,
    pub show_goal: bool,
    pub show_announcements: bool,
    pub sound_enabled: bool,
    pub sound_volume: f32,
    pub goal_title: String,
    pub goal_current: u32,
    pub goal_target: u32,
    pub twitch_enabled: bool,
    pub youtube_enabled: bool,
    pub kick_enabled: bool,
}

impl Default for CreatorModeConfig {
    fn default() -> Self {
        Self {
            show_chat: true,
            show_views: true,
            show_subs: true,
            show_likes: true,
            show_timer: true,
            show_goal: true,
            show_announcements: true,
            sound_enabled: true,
            sound_volume: 0.65,
            goal_title: "Sakura Subathon Milestone".to_string(),
            goal_current: 82,
            goal_target: 100,
            twitch_enabled: true,
            youtube_enabled: true,
            kick_enabled: true,
        }
    }
}

pub fn trigger_announcement_sound(cfg: &CreatorModeConfig) {
    if !cfg.sound_enabled || cfg.sound_volume <= 0.0 {
        return;
    }
    let vol = cfg.sound_volume.clamp(0.0, 1.0) * 0.25;
    std::thread::spawn(move || {
        if let Ok((_stream, handle)) = OutputStream::try_default() {
            if let Ok(sink) = Sink::try_new(&handle) {
                sink.set_volume(vol);
                for freq in [587.33_f32, 783.99, 987.77, 1174.66] {
                    sink.append(SineWave::new(freq).take_duration(Duration::from_millis(90)));
                }
                sink.sleep_until_end();
            }
        }
    });
}
