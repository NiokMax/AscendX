use ash::vk;
use serde::{Deserialize, Serialize};
use std::ffi::CStr;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum RendererBackend {
    Vulkan,
    OpenGl,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum VulkanPresentMode {
    Mailbox,
    Fifo,
    Immediate,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuAdapterSummary {
    pub name: String,
    pub device_type: String,
    pub api_version: String,
}

/// Enumerates real Vulkan 1.x physical devices via ash when a Vulkan ICD is present.
pub fn probe_vulkan_adapters() -> Vec<GpuAdapterSummary> {
    let Ok(entry) = (unsafe { ash::Entry::load() }) else {
        return vec![GpuAdapterSummary {
            name: "No Vulkan ICD detected (OpenGL fallback ready)".to_string(),
            device_type: "Software/Fallback".to_string(),
            api_version: "OpenGL 4.6".to_string(),
        }];
    };

    let app_info = vk::ApplicationInfo::default()
        .application_name(c"AscendX Client")
        .api_version(vk::API_VERSION_1_3);
    let create_info = vk::InstanceCreateInfo::default().application_info(&app_info);

    let Ok(instance) = (unsafe { entry.create_instance(&create_info, None) }) else {
        return Vec::new();
    };

    let devices = unsafe { instance.enumerate_physical_devices() }.unwrap_or_default();
    let summaries = devices
        .into_iter()
        .map(|pd| {
            let props = unsafe { instance.get_physical_device_properties(pd) };
            let raw_name = unsafe { CStr::from_ptr(props.device_name.as_ptr()) };
            let major = vk::api_version_major(props.api_version);
            let minor = vk::api_version_minor(props.api_version);
            GpuAdapterSummary {
                name: raw_name.to_string_lossy().into_owned(),
                device_type: format!("{:?}", props.device_type),
                api_version: format!("Vulkan {major}.{minor}"),
            }
        })
        .collect();

    unsafe { instance.destroy_instance(None) };
    summaries
}

pub fn build_vulkanmod_options_json(present_mode: VulkanPresentMode, chunk_threads: u8) -> serde_json::Value {
    let mode_num = match present_mode {
        VulkanPresentMode::Mailbox => 1,
        VulkanPresentMode::Fifo => 2,
        VulkanPresentMode::Immediate => 0,
    };
    serde_json::json!({
        "presentMode": mode_num,
        "chunkBuilderThreads": chunk_threads.clamp(1, 16),
        "indirectDraw": true,
        "entityCulling": true,
        "spirvCache": true
    })
}
