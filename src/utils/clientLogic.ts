export type AccountMode = 'online' | 'offline';
export type LoaderKind = 'fabric' | 'neoforge' | 'forge' | 'quilt' | 'vanilla';
export type RendererBackend = 'vulkan' | 'opengl';
export type SoundPresetId = 'sakura-chime' | 'arcade-up' | 'crystal-ping' | 'neon-chord';
export type LauncherThemeMode = 'dark' | 'light' | 'oled' | 'custom';
export type SkinAnimationMode = 'idle' | 'walk' | 'run' | 'crouch' | 'wave' | 'jump';
export type CameraPreset = 'full' | 'upper' | 'front' | 'back';
export type LaunchPhase =
  | 'idle'
  | 'preparing'
  | 'downloading'
  | 'installing'
  | 'launching'
  | 'running'
  | 'cancelled'
  | 'error';

export type DiscoverProjectType = 'mod' | 'modpack' | 'resourcepack' | 'shader' | 'datapack';

export interface MinecraftAccount {
  id: string;
  username: string;
  mode: AccountMode;
  uuid: string;
  skinPreset: 'steve' | 'alex' | 'rose' | 'violet' | 'frost' | 'custom';
  skinUrl?: string;
  capeUrl?: string;
  modelType: 'classic' | 'slim';
  capeEquipped: boolean;
  lastUsedAt: string;
  isDefaultPreview?: boolean;
}

export interface MinecraftVersionSpec {
  id: string;
  family: string;
  releaseType: 'release' | 'legacy' | 'combat' | 'snapshot';
  javaRequired: 8 | 17 | 21 | 25;
  supportedLoaders: LoaderKind[];
  vulkanSupport: 'native-vulkanmod' | 'vulkanmod-legacy' | 'zink-bridge';
  notes: string;
  releaseTime?: string;
}

export interface ModrinthModEntry {
  slug: string;
  projectId: string;
  title: string;
  summary: string;
  author: string;
  categories: string[];
  downloads: number;
  loaders: LoaderKind[];
  gameVersions: string[];
  iconAccent: string;
  iconUrl?: string;
  projectType?: DiscoverProjectType;
  isVulkanCore?: boolean;
}

export interface BuiltInClientMod {
  id: string;
  name: string;
  category: 'HUD' | 'PvP' | 'Utility' | 'Camera';
  description: string;
  enabled: boolean;
  keybind?: string;
}

export interface CreatorModeConfig {
  hudMode: 'stream' | 'focus' | 'multi-chat';
  accentColor: string;
  showChat: boolean;
  showViews: boolean;
  showSubs: boolean;
  showLikes: boolean;
  showTimer: boolean;
  showGoal: boolean;
  showAnnouncements: boolean;
  showClientModsOnHud: boolean;
  platforms: {
    twitch: boolean;
    youtube: boolean;
    kick: boolean;
  };
  counters: {
    views: number;
    subs: number;
    likes: number;
  };
  goal: {
    title: string;
    metric: 'Subs' | 'Followers' | 'Likes' | 'Donations';
    current: number;
    target: number;
  };
  audio: {
    masterEnabled: boolean;
    volume: number;
    soundPreset: SoundPresetId;
    events: {
      subAlert: boolean;
      donationAlert: boolean;
      raidAlert: boolean;
      goalReached: boolean;
      chatMention: boolean;
    };
  };
}

export interface ClientInstance {
  id: string;
  name: string;
  version: string;
  loader: LoaderKind;
  renderer: RendererBackend;
  ramMb: number;
  jvmPreset: 'G1GC Balanced' | 'ZGC Low-Latency' | 'Minimal Flags';
  customJvmArgs: string;
  javaPathOverride?: string;
  directoryName: string;
  tags: string[];
  playtimeMinutes: number;
  lastPlayedAt: string | null;
  iconAccent: string;
  modSlugs: string[];
  disabledModSlugs: string[];
  notes?: string;
}

export interface SkinLayerState {
  hat: boolean;
  jacket: boolean;
  leftSleeve: boolean;
  rightSleeve: boolean;
  leftPants: boolean;
  rightPants: boolean;
}

export type CosmeticSlot = 'cape' | 'hat' | 'wings' | 'accessory' | 'emote' | 'particle';

export interface CosmeticLoadout {
  capeId: string | null;
  hatId: string | null;
  wingsId: string | null;
  accessoryId: string | null;
  particleId: string | null;
  emote: SkinAnimationMode;
}

export interface WardrobeCatalogItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  subtitle: string;
  accent: string;
  colorHex: string;
  inGameSupport: 'native-cape' | 'client-preview';
}

export interface ServerEntryConfig {
  id: string;
  name: string;
  address: string;
  preferredVersion: string;
  preferredLoader: LoaderKind;
  favorite: boolean;
  note: string;
}

export interface ServerStatusResult {
  online: boolean;
  address: string;
  latencyMs: number | null;
  playersOnline: number | null;
  playersMax: number | null;
  versionName: string | null;
  motd: string | null;
  favicon: string | null;
  checkedAt: string;
  error?: string;
}

export interface DownloadTaskItem {
  id: string;
  label: string;
  category: 'runtime' | 'game' | 'mod' | 'resource' | 'backup';
  receivedBytes: number;
  totalBytes: number;
  speedBytesPerSec: number;
  status: 'queued' | 'active' | 'completed' | 'cancelled' | 'error';
  detail: string;
}

export interface ClientSettingsState {
  themeMode: LauncherThemeMode;
  accentColor: string;
  customBackgroundUrl: string | null;
  backgroundBlur: number;
  backgroundDim: number;
  compactMode: boolean;
  sidebarCollapsed: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
  discordRpc: boolean;
  discordShowServer: boolean;
  discordShowVersion: boolean;
  autoCloseLauncher: boolean;
  showSnapshots: boolean;
  showLegacyVersions: boolean;
  concurrentDownloads: number;
  windowWidth: number;
  windowHeight: number;
  fullscreenLaunch: boolean;
  defaultRamMb: number;
  defaultJvmPreset: 'G1GC Balanced' | 'ZGC Low-Latency' | 'Minimal Flags';
  defaultCustomJvmArgs: string;
  gameDataDir: string;
  javaOverridePath: string;
  checkUpdatesOnStart: boolean;
  telemetryOptIn: boolean;
}

export function isValidMinecraftUsername(name: string): boolean {
  return /^[a-zA-Z0-9_]{3,16}$/.test(name.trim());
}

export function generateOfflineMinecraftUuid(username: string): string {
  return generateBrowserOfflineUuid(username);
}

export function formatUuidFromHex(hex32: string): string {
  const h = hex32.replace(/[^0-9a-f]/gi, '').toLowerCase().padEnd(32, '0').slice(0, 32);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/**
 * Infers required Java major runtime dynamically for any Mojang version ID
 * (covering Mojang 26.x -> Java 25, 1.20.5–1.21.11 -> Java 21, 1.17–1.20.4 -> Java 17, <=1.16.5 -> Java 8).
 */
export function inferJavaMajorForVersion(versionId: string): 8 | 17 | 21 | 25 {
  const v = versionId.trim();
  if (/^26(\.|\-|$)/.test(v) || /^26w/i.test(v)) return 25;
  if (/^25w/i.test(v)) return 21;
  const match = /^1\.(\d+)(?:\.(\d+))?/.exec(v);
  if (match) {
    const minor = Number(match[1]);
    const patch = Number(match[2] ?? 0);
    if (minor >= 21) return 21;
    if (minor === 20 && patch >= 5) return 21;
    if (minor >= 17) return 17;
    return 8;
  }
  if (/^\d{2}w\d{2}[a-z]$/i.test(v)) {
    const yr = Number(v.slice(0, 2));
    if (yr >= 26) return 25;
    if (yr >= 24) return 21;
    if (yr >= 21) return 17;
    return 8;
  }
  return 21;
}

export function supportedLoadersForVersion(
  versionId: string,
  releaseType: 'release' | 'legacy' | 'combat' | 'snapshot' = 'release',
): LoaderKind[] {
  const v = versionId.trim();
  if (releaseType === 'snapshot' || /-(rc|pre)\d*/i.test(v) || /^\d{2}w/i.test(v)) {
    return ['fabric', 'vanilla'];
  }
  if (/^26\./.test(v)) {
    return ['fabric', 'neoforge', 'quilt', 'vanilla'];
  }
  const match = /^1\.(\d+)(?:\.(\d+))?/.exec(v);
  if (match) {
    const minor = Number(match[1]);
    const patch = Number(match[2] ?? 0);
    if (minor >= 21) {
      return minor === 21 && patch >= 11
        ? ['fabric', 'neoforge', 'quilt', 'vanilla']
        : ['fabric', 'neoforge', 'quilt', 'forge', 'vanilla'];
    }
    if (minor === 20) {
      return patch >= 2
        ? ['fabric', 'neoforge', 'quilt', 'forge', 'vanilla']
        : ['fabric', 'forge', 'quilt', 'neoforge', 'vanilla'];
    }
    if (minor >= 18) return ['fabric', 'forge', 'quilt', 'vanilla'];
    if (minor >= 14) return ['fabric', 'forge', 'vanilla'];
    return ['forge', 'vanilla'];
  }
  return ['fabric', 'vanilla'];
}

export const MINECRAFT_VERSIONS: MinecraftVersionSpec[] = [
  {
    id: '26.4',
    family: '26.x Drop Series',
    releaseType: 'release',
    javaRequired: 25,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'Latest Mojang Release · Java 25 runtime & Fabric 0.20+',
  },
  {
    id: '26.3',
    family: '26.x Drop Series',
    releaseType: 'release',
    javaRequired: 25,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: '26.x Spring Drop · Java 25 & VulkanMod native',
  },
  {
    id: '26.1.2',
    family: '26.x Drop Series',
    releaseType: 'release',
    javaRequired: 25,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: '26.x Initial Drop · Java 25 & VulkanMod native',
  },
  {
    id: '1.21.11',
    family: '1.21 Tricky Trials+',
    releaseType: 'release',
    javaRequired: 21,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: '1.21 LTS · Full VulkanMod 0.5+ & Fabric/NeoForge parity',
  },
  {
    id: '1.21.5',
    family: '1.21 Tricky Trials+',
    releaseType: 'release',
    javaRequired: 21,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'forge', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'Spring to Life · Async Vulkan chunk meshing & Sodium 0.6+',
  },
  {
    id: '1.21.4',
    family: '1.21 Tricky Trials+',
    releaseType: 'release',
    javaRequired: 21,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'forge', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'The Garden Awakens · Recommended SMP & Creator profile',
  },
  {
    id: '1.21.1',
    family: '1.21 Tricky Trials+',
    releaseType: 'release',
    javaRequired: 21,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'forge', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'High modpack coverage · NeoForge & Fabric flagship release',
  },
  {
    id: '1.20.6',
    family: '1.20 Trails & Tales',
    releaseType: 'release',
    javaRequired: 21,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'forge', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'Armored Paws · Native Java 21 Generational ZGC support',
  },
  {
    id: '1.20.4',
    family: '1.20 Trails & Tales',
    releaseType: 'release',
    javaRequired: 17,
    supportedLoaders: ['fabric', 'neoforge', 'quilt', 'forge', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'Stable SMP & Crystal PvP release',
  },
  {
    id: '1.20.1',
    family: '1.20 Trails & Tales',
    releaseType: 'release',
    javaRequired: 17,
    supportedLoaders: ['fabric', 'forge', 'quilt', 'neoforge', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'Most modded 1.20 release · Huge modpack ecosystem',
  },
  {
    id: '1.19.4',
    family: '1.19 Wild Update',
    releaseType: 'release',
    javaRequired: 17,
    supportedLoaders: ['fabric', 'forge', 'quilt', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'Display entities & VulkanMod 0.3 LTS',
  },
  {
    id: '1.19.2',
    family: '1.19 Wild Update',
    releaseType: 'release',
    javaRequired: 17,
    supportedLoaders: ['fabric', 'forge', 'quilt', 'vanilla'],
    vulkanSupport: 'vulkanmod-legacy',
    notes: 'Classic modded 1.19 release',
  },
  {
    id: '1.18.2',
    family: '1.18 Caves & Cliffs',
    releaseType: 'release',
    javaRequired: 17,
    supportedLoaders: ['fabric', 'forge', 'quilt', 'vanilla'],
    vulkanSupport: 'vulkanmod-legacy',
    notes: 'Earliest native VulkanMod branch',
  },
  {
    id: '1.16.5',
    family: '1.16 Nether Update',
    releaseType: 'combat',
    javaRequired: 8,
    supportedLoaders: ['fabric', 'forge', 'vanilla'],
    vulkanSupport: 'zink-bridge',
    notes: 'Speedrun & Nether modpacks · Mesa Zink Vulkan bridge',
  },
  {
    id: '1.12.2',
    family: '1.12 World of Color',
    releaseType: 'legacy',
    javaRequired: 8,
    supportedLoaders: ['forge', 'vanilla'],
    vulkanSupport: 'zink-bridge',
    notes: 'Golden Forge era · Temurin Java 8 + optional Zink Vulkan bridge',
  },
  {
    id: '1.8.9',
    family: '1.8 Bountiful Update',
    releaseType: 'combat',
    javaRequired: 8,
    supportedLoaders: ['forge', 'vanilla'],
    vulkanSupport: 'zink-bridge',
    notes: 'Classic 1.8 PvP · High-FPS OpenGL / Zink fast path',
  },
  {
    id: '1.7.10',
    family: '1.7 Update That Changed the World',
    releaseType: 'legacy',
    javaRequired: 8,
    supportedLoaders: ['forge', 'vanilla'],
    vulkanSupport: 'zink-bridge',
    notes: 'Classic Forge packs & legacy PVP',
  },
  {
    id: '26.4.1-rc-4',
    family: 'Snapshots',
    releaseType: 'snapshot',
    javaRequired: 25,
    supportedLoaders: ['fabric', 'vanilla'],
    vulkanSupport: 'native-vulkanmod',
    notes: 'Latest 26.4.x Release Candidate · Java 25 runtime',
  },
];

export const CURATED_MODRINTH_MODS: ModrinthModEntry[] = [
  {
    slug: 'vulkanmod',
    projectId: 'JYQHz6u1',
    title: 'VulkanMod',
    summary:
      'Replaces Minecraft’s OpenGL renderer with Vulkan 1.3 command buffers, async chunk meshing, and SPIR-V pipelines.',
    author: 'xCollateral',
    categories: ['optimization', 'vulkan', 'utility'],
    downloads: 6480000,
    loaders: ['fabric', 'quilt'],
    gameVersions: ['26.4', '26.3', '26.1.2', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2'],
    iconAccent: '#ED4055',
    projectType: 'mod',
    isVulkanCore: true,
  },
  {
    slug: 'fabric-api',
    projectId: 'P7dR8mSH',
    title: 'Fabric API',
    summary: 'Core hooks and compatibility layer required by Fabric mods across modern versions.',
    author: 'modmuss50',
    categories: ['library', 'utility'],
    downloads: 112400000,
    loaders: ['fabric'],
    gameVersions: ['26.4', '26.3', '26.1.2', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5', '26.4.1-rc-4'],
    iconAccent: '#94A3B8',
    projectType: 'mod',
  },
  {
    slug: 'sodium',
    projectId: 'AANobbMI',
    title: 'Sodium',
    summary: 'Modern rendering engine and client-side OpenGL optimization mod for ultra-smooth frame pacing.',
    author: 'jellysquid3',
    categories: ['optimization'],
    downloads: 78500000,
    loaders: ['fabric', 'neoforge', 'quilt'],
    gameVersions: ['26.4', '26.3', '26.1.2', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5'],
    iconAccent: '#22C55E',
    projectType: 'mod',
  },
  {
    slug: 'iris',
    projectId: 'YL57xq9U',
    title: 'Iris Shaders',
    summary: 'Open-source shader pack loader built to work cleanly alongside Sodium performance optimizations.',
    author: 'coderbot',
    categories: ['shaders', 'optimization'],
    downloads: 43200000,
    loaders: ['fabric', 'neoforge', 'quilt'],
    gameVersions: ['26.4', '26.3', '26.1.2', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2'],
    iconAccent: '#60A5FA',
    projectType: 'mod',
  },
  {
    slug: 'lithium',
    projectId: 'gvQqBUqZ',
    title: 'Lithium',
    summary: 'No-compromise general-purpose optimization mod improving tick speed, AI, and physics.',
    author: 'jellysquid3',
    categories: ['optimization'],
    downloads: 49900000,
    loaders: ['fabric', 'neoforge', 'quilt'],
    gameVersions: ['26.4', '26.3', '26.1.2', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5'],
    iconAccent: '#F59E0B',
    projectType: 'mod',
  },
  {
    slug: 'immediatelyfast',
    projectId: '5ZwdcRci',
    title: 'ImmediatelyFast',
    summary: 'Speeds up immediate-mode GUI, HUD, text, and entity rendering overhead.',
    author: 'RK_01',
    categories: ['optimization'],
    downloads: 29800000,
    loaders: ['fabric', 'neoforge', 'forge', 'quilt'],
    gameVersions: ['26.4', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
    iconAccent: '#ED4055',
    projectType: 'mod',
  },
  {
    slug: 'ferrite-core',
    projectId: 'uXXizFIs',
    title: 'FerriteCore',
    summary: 'Reduces Minecraft JVM memory usage by up to 45% across large modpacks and custom worlds.',
    author: 'malte0811',
    categories: ['optimization'],
    downloads: 41600000,
    loaders: ['fabric', 'neoforge', 'forge', 'quilt'],
    gameVersions: ['26.4', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5'],
    iconAccent: '#A78BFA',
    projectType: 'mod',
  },
  {
    slug: 'entityculling',
    projectId: 'NNAgCjsB',
    title: 'Entity Culling',
    summary: 'Skips rendering hidden entities and block entities behind solid walls via async path tracing.',
    author: 'tr7zw',
    categories: ['optimization'],
    downloads: 38400000,
    loaders: ['fabric', 'neoforge', 'forge', 'quilt'],
    gameVersions: ['26.4', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5'],
    iconAccent: '#34D399',
    projectType: 'mod',
  },
  {
    slug: 'simple-voice-chat',
    projectId: '9eGKb6K1',
    title: 'Simple Voice Chat',
    summary: 'Proximity voice chat with studio push-to-talk, Opus audio, and creator stream ducking.',
    author: 'henkelmax',
    categories: ['social', 'utility'],
    downloads: 34200000,
    loaders: ['fabric', 'neoforge', 'forge', 'quilt'],
    gameVersions: ['26.4', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5', '1.12.2'],
    iconAccent: '#60A5FA',
    projectType: 'mod',
  },
  {
    slug: 'modmenu',
    projectId: 'mOgUt4GM',
    title: 'Mod Menu',
    summary: 'Clean in-game list of loaded Fabric/Quilt mods with search, badges, and config screens.',
    author: 'Prospector',
    categories: ['utility'],
    downloads: 52100000,
    loaders: ['fabric', 'quilt'],
    gameVersions: ['26.4', '1.21.11', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5'],
    iconAccent: '#FBBF24',
    projectType: 'mod',
  },
  {
    slug: 'replaymod',
    projectId: 'Nv2fQJo5',
    title: 'ReplayMod',
    summary: 'Record SMP sessions in lightweight packet captures and render cinematic 4K timelapses.',
    author: 'Johni0702',
    categories: ['social', 'utility'],
    downloads: 12900000,
    loaders: ['fabric', 'forge'],
    gameVersions: ['1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5', '1.12.2', '1.8.9'],
    iconAccent: '#ED4055',
    projectType: 'mod',
  },
  {
    slug: 'xaeros-minimap',
    projectId: '1bokaNcj',
    title: "Xaero's Minimap",
    summary: 'Chunk-synced biome minimap, death waypoints, and clean corner frame styling.',
    author: 'xaero96',
    categories: ['utility'],
    downloads: 28700000,
    loaders: ['fabric', 'neoforge', 'forge'],
    gameVersions: ['26.4', '1.21.11', '1.21.5', '1.21.4', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5', '1.12.2', '1.8.9'],
    iconAccent: '#34D399',
    projectType: 'mod',
  },
];

export const DEFAULT_BUILTIN_CLIENT_MODS: BuiltInClientMod[] = [
  {
    id: 'keystrokes',
    name: 'Keystrokes',
    category: 'HUD',
    description: 'Live WASD, Spacebar, LMB, and RMB press visualizer with customizable AscendX accent highlight.',
    enabled: true,
    keybind: 'RShift',
  },
  {
    id: 'cps-counter',
    name: 'CPS Counter',
    category: 'PvP',
    description: 'Zero-latency left & right click-per-second readout.',
    enabled: true,
  },
  {
    id: 'fps-ping',
    name: 'FPS & Ping',
    category: 'HUD',
    description: 'Frametime pacing, Vulkan or OpenGL backend badge, and server latency display.',
    enabled: true,
  },
  {
    id: 'coordinates',
    name: 'Coordinates & Biome',
    category: 'HUD',
    description: 'Compact X/Y/Z, facing cardinal direction, and Nether portal coordinate divider.',
    enabled: true,
  },
  {
    id: 'togglesprint',
    name: 'ToggleSprint / Sneak',
    category: 'PvP',
    description: 'Hold-free sprint lock and safe sneak indicator on HUD.',
    enabled: true,
    keybind: 'Ctrl',
  },
  {
    id: 'armor-hud',
    name: 'Armor & Durability HUD',
    category: 'HUD',
    description: 'Displays equipped armor pieces with durability percentage indicators.',
    enabled: true,
  },
  {
    id: 'potion-hud',
    name: 'Potion Status HUD',
    category: 'HUD',
    description: 'Compact timers for Speed, Strength, Fire Resistance, and Regen.',
    enabled: false,
  },
  {
    id: 'zoom',
    name: 'Smooth Optic Zoom',
    category: 'Camera',
    description: 'Scroll-adjustable spyglass zoom with smooth mouse sensitivity scaling.',
    enabled: true,
    keybind: 'C',
  },
  {
    id: 'fullbright',
    name: 'Fullbright Gamma',
    category: 'Utility',
    description: 'Boost cave and night visibility without altering server lighting.',
    enabled: false,
    keybind: 'G',
  },
  {
    id: 'freelook',
    name: '360° Freelook',
    category: 'Camera',
    description: 'Inspect behind your character while sprinting or bridging cleanly.',
    enabled: true,
    keybind: 'V',
  },
  {
    id: 'crosshair',
    name: 'Custom Crosshair',
    category: 'PvP',
    description: 'Crisp pixel-aligned reticle with dynamic hit confirmation.',
    enabled: false,
  },
  {
    id: 'waypoints',
    name: 'World Waypoints',
    category: 'Utility',
    description: 'Save per-world home, Stronghold, and End city coordinates locally.',
    enabled: true,
    keybind: 'M',
  },
];

export const DEFAULT_CREATOR_MODE_CONFIG: CreatorModeConfig = {
  hudMode: 'stream',
  accentColor: '#ED4055',
  showChat: true,
  showViews: true,
  showSubs: true,
  showLikes: true,
  showTimer: true,
  showGoal: true,
  showAnnouncements: true,
  showClientModsOnHud: true,
  platforms: {
    twitch: true,
    youtube: true,
    kick: true,
  },
  counters: {
    views: 0,
    subs: 0,
    likes: 0,
  },
  goal: {
    title: 'Stream Goal',
    metric: 'Subs',
    current: 0,
    target: 100,
  },
  audio: {
    masterEnabled: true,
    volume: 65,
    soundPreset: 'sakura-chime',
    events: {
      subAlert: true,
      donationAlert: true,
      raidAlert: true,
      goalReached: true,
      chatMention: false,
    },
  },
};

export const WARDROBE_ITEMS: WardrobeCatalogItem[] = [
  {
    id: 'cape-ascendx-crimson',
    slot: 'cape',
    name: 'AscendX Crimson Banner',
    subtitle: 'Local 3D preview · Requires Optifine/Capes mod in-game',
    accent: '#ED4055',
    colorHex: '#ED4055',
    inGameSupport: 'native-cape',
  },
  {
    id: 'cape-obsidian-eclipse',
    slot: 'cape',
    name: 'Obsidian Eclipse',
    subtitle: 'Dark slate weave · Local preview',
    accent: '#64748B',
    colorHex: '#1E293B',
    inGameSupport: 'native-cape',
  },
  {
    id: 'cape-cherry-grove',
    slot: 'cape',
    name: 'Cherry Grove Dusk',
    subtitle: 'Blossom gradient · Local preview',
    accent: '#F472B6',
    colorHex: '#9D174D',
    inGameSupport: 'native-cape',
  },
  {
    id: 'cape-emerald-elytra',
    slot: 'cape',
    name: 'Warden Core Cape',
    subtitle: 'Deep cyan resonance · Local preview',
    accent: '#22D3EE',
    colorHex: '#0E7490',
    inGameSupport: 'native-cape',
  },
  {
    id: 'hat-crimson-crown',
    slot: 'hat',
    name: 'AscendX Crown',
    subtitle: '3D voxel tiara · Wardrobe preview only',
    accent: '#F59E0B',
    colorHex: '#F59E0B',
    inGameSupport: 'client-preview',
  },
  {
    id: 'hat-sakura-halo',
    slot: 'hat',
    name: 'Crimson Orbit Halo',
    subtitle: 'Floating ring · Wardrobe preview only',
    accent: '#ED4055',
    colorHex: '#ED4055',
    inGameSupport: 'client-preview',
  },
  {
    id: 'hat-visor-hud',
    slot: 'hat',
    name: 'Cyber Optifine Visor',
    subtitle: 'Slim voxel visor · Wardrobe preview only',
    accent: '#38BDF8',
    colorHex: '#38BDF8',
    inGameSupport: 'client-preview',
  },
  {
    id: 'wings-valkyrie-white',
    slot: 'wings',
    name: 'Cloud Valkyrie Wings',
    subtitle: 'Animated back wings · Wardrobe preview only',
    accent: '#F4F4F5',
    colorHex: '#E4E4E7',
    inGameSupport: 'client-preview',
  },
  {
    id: 'wings-crimson-seraph',
    slot: 'wings',
    name: 'Crimson Seraph Wings',
    subtitle: 'AscendX signature wings · Wardrobe preview only',
    accent: '#ED4055',
    colorHex: '#ED4055',
    inGameSupport: 'client-preview',
  },
  {
    id: 'wings-shadow-dragon',
    slot: 'wings',
    name: 'Ender Dragon Wings',
    subtitle: 'Obsidian membrane · Wardrobe preview only',
    accent: '#8B5CF6',
    colorHex: '#3B0764',
    inGameSupport: 'client-preview',
  },
  {
    id: 'acc-shoulder-fox',
    slot: 'accessory',
    name: 'Shoulder Fox Badge',
    subtitle: 'Voxel shoulder crest · Wardrobe preview only',
    accent: '#FB923C',
    colorHex: '#EA580C',
    inGameSupport: 'client-preview',
  },
  {
    id: 'acc-crimson-scarf',
    slot: 'accessory',
    name: 'Crimson Vanguard Scarf',
    subtitle: 'Neck collar mesh · Wardrobe preview only',
    accent: '#ED4055',
    colorHex: '#BE123C',
    inGameSupport: 'client-preview',
  },
  {
    id: 'part-heart-orbit',
    slot: 'particle',
    name: 'Crimson Ember Sparks',
    subtitle: '3D studio orbit motes · Preview only',
    accent: '#ED4055',
    colorHex: '#ED4055',
    inGameSupport: 'client-preview',
  },
  {
    id: 'part-snow-drift',
    slot: 'particle',
    name: 'Frost Crystal Motes',
    subtitle: '3D studio ice drift · Preview only',
    accent: '#93C5FD',
    colorHex: '#93C5FD',
    inGameSupport: 'client-preview',
  },
];

export const DEFAULT_SERVERS: ServerEntryConfig[] = [
  {
    id: 'srv-hypixel',
    name: 'Hypixel Network',
    address: 'mc.hypixel.net',
    preferredVersion: '1.8.9',
    preferredLoader: 'vanilla',
    favorite: true,
    note: 'PvP & SkyBlock Network',
  },
  {
    id: 'srv-mcci',
    name: 'MCC Island',
    address: 'play.mccisland.net',
    preferredVersion: '1.21.4',
    preferredLoader: 'fabric',
    favorite: true,
    note: 'Modern Fabric Mini-Games',
  },
  {
    id: 'srv-minemen',
    name: 'Minemen Club',
    address: 'minemen.club',
    preferredVersion: '1.8.9',
    preferredLoader: 'vanilla',
    favorite: false,
    note: 'Competitive Practice Duels',
  },
  {
    id: 'srv-donut',
    name: 'DonutSMP',
    address: 'donutsmp.net',
    preferredVersion: '1.21.4',
    preferredLoader: 'fabric',
    favorite: false,
    note: 'Crystal SMP & Economy',
  },
];

export const DEFAULT_CLIENT_SETTINGS: ClientSettingsState = {
  themeMode: 'dark',
  accentColor: '#ED4055',
  customBackgroundUrl: null,
  backgroundBlur: 4,
  backgroundDim: 55,
  compactMode: false,
  sidebarCollapsed: false,
  reduceMotion: false,
  highContrast: false,
  discordRpc: true,
  discordShowServer: true,
  discordShowVersion: true,
  autoCloseLauncher: false,
  showSnapshots: false,
  showLegacyVersions: true,
  concurrentDownloads: 6,
  windowWidth: 1280,
  windowHeight: 720,
  fullscreenLaunch: false,
  defaultRamMb: 4096,
  defaultJvmPreset: 'G1GC Balanced',
  defaultCustomJvmArgs: '',
  gameDataDir: '%LOCALAPPDATA%\\AscendX\\game-data',
  javaOverridePath: '',
  checkUpdatesOnStart: true,
  telemetryOptIn: false,
};

export function resolveEffectiveRenderer(
  versionId: string,
  preferred: RendererBackend,
): {
  activeBackend: RendererBackend;
  modeLabel: string;
  compatible: boolean;
  reason: string;
} {
  const spec = MINECRAFT_VERSIONS.find((v) => v.id === versionId);
  if (preferred === 'opengl') {
    return {
      activeBackend: 'opengl',
      modeLabel: 'OpenGL 4.6 + Sodium/Iris',
      compatible: true,
      reason: 'Full shader pack & legacy mod compatibility',
    };
  }
  const javaReq = spec ? spec.javaRequired : inferJavaMajorForVersion(versionId);
  const support = spec
    ? spec.vulkanSupport
    : javaReq >= 21
      ? 'native-vulkanmod'
      : javaReq >= 17
        ? 'vulkanmod-legacy'
        : 'zink-bridge';

  if (support === 'native-vulkanmod') {
    return {
      activeBackend: 'vulkan',
      modeLabel: 'Vulkan 1.3 · VulkanMod Native',
      compatible: true,
      reason: 'Direct VkCommandBuffer chunk submission & SPIR-V shader cache',
    };
  }
  if (support === 'vulkanmod-legacy') {
    return {
      activeBackend: 'vulkan',
      modeLabel: 'Vulkan 1.3 · VulkanMod LTS',
      compatible: true,
      reason: 'Supported via VulkanMod LTS branch for 1.18–1.19',
    };
  }
  return {
    activeBackend: 'vulkan',
    modeLabel: 'Vulkan 1.3 · Mesa Zink Bridge',
    compatible: true,
    reason: `Translates ${versionId} OpenGL calls onto hardware Vulkan queue`,
  };
}

export function resolveEffectiveLoader(versionId: string, preferred: LoaderKind): LoaderKind {
  const spec = MINECRAFT_VERSIONS.find((v) => v.id === versionId);
  const supported = spec ? spec.supportedLoaders : supportedLoadersForVersion(versionId);
  if (supported.includes(preferred)) return preferred;
  return supported[0] ?? 'vanilla';
}

export function filterModrinthCatalog(
  mods: ModrinthModEntry[],
  opts: {
    query?: string;
    versionId?: string;
    loader?: LoaderKind;
    category?: string;
  },
): ModrinthModEntry[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  const cat = (opts.category ?? 'all').toLowerCase();

  return mods.filter((mod) => {
    if (opts.versionId && opts.versionId !== 'all' && !mod.gameVersions.includes(opts.versionId)) {
      return false;
    }
    if (opts.loader && opts.loader !== 'vanilla' && !mod.loaders.includes(opts.loader)) {
      return false;
    }
    if (cat !== 'all' && !mod.categories.some((c) => c.toLowerCase() === cat)) {
      return false;
    }
    if (q) {
      const hay = `${mod.title} ${mod.slug} ${mod.summary} ${mod.author}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeGoalProgress(current: number, target: number): {
  pct: number;
  remaining: number;
  reached: boolean;
} {
  const safeTarget = Math.max(1, Math.round(Number.isFinite(target) ? target : 1));
  const safeCurrent = Math.max(0, Math.round(Number.isFinite(current) ? current : 0));
  const pct = Math.min(100, Math.round((safeCurrent / safeTarget) * 100));
  return {
    pct,
    remaining: Math.max(0, safeTarget - safeCurrent),
    reached: safeCurrent >= safeTarget,
  };
}

export function formatDownloadCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

export function formatBytesMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTransferSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0.0 MB/s';
  if (bytesPerSec < 1024 * 1024) return `${Math.round(bytesPerSec / 1024)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
}

export function formatEtaSeconds(remainingBytes: number, bytesPerSec: number): string {
  if (!Number.isFinite(remainingBytes) || !Number.isFinite(bytesPerSec) || bytesPerSec <= 0 || remainingBytes <= 0) {
    return '--';
  }
  const sec = Math.max(1, Math.ceil(remainingBytes / bytesPerSec));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

/**
 * Redacts sensitive tokens (--accessToken, Bearer tokens, session IDs)
 * before logs are displayed or exported.
 */
export function redactSensitiveLogText(raw: string): string {
  return raw
    .replace(/(--accessToken\s+)(?:"[^"]*"|\S+)/gi, '$1[REDACTED]')
    .replace(/("access_token"\s*:\s*)"[^"]*"/gi, '$1"[REDACTED]"')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[REDACTED]');
}

export function isValidMinecraftPngDimensions(width: number, height: number): boolean {
  return width === 64 && (height === 64 || height === 32);
}

export function detectSlimModelFromAlpha(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): 'classic' | 'slim' {
  if (width !== 64 || height !== 64 || rgba.length < 64 * 64 * 4) return 'classic';
  // Classic right arm outer side occupies x=54..55, y=20..31; Slim skins leave x=54..55 transparent
  for (let y = 20; y < 32; y++) {
    for (let x = 54; x <= 55; x++) {
      const alpha = rgba[(y * width + x) * 4 + 3];
      if (alpha > 0) return 'classic';
    }
  }
  return 'slim';
}

export function generateBrowserOfflineUuid(username: string): string {
  const input = `OfflinePlayer:${username.trim()}`;
  const bytes = new TextEncoder().encode(input);
  const digest = md5Bytes(bytes);
  digest[6] = (digest[6] & 0x0f) | 0x30;
  digest[8] = (digest[8] & 0x3f) | 0x80;
  const hex = Array.from(digest)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return formatUuidFromHex(hex);
}

function md5Bytes(data: Uint8Array): Uint8Array {
  const origLen = data.length;
  const bitLen = origLen * 8;
  const paddedLen = Math.ceil((origLen + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[origLen] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLen >>> 0, true);
  view.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = [
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
    0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
  ];

  for (let offset = 0; offset < paddedLen; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      const dTemp = D;
      D = C;
      C = B;
      const sum = (A + F + K[i] + M[g]) >>> 0;
      B = (B + ((sum << s[i]) | (sum >>> (32 - s[i])))) >>> 0;
      A = dTemp;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}
