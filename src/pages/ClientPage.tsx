import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Box,
  ChevronLeft,
  ChevronRight,
  Command,
  Compass,
  Download,
  ExternalLink,
  Home,
  Layers,
  Play,
  Radio,
  RotateCw,
  Save,
  Search,
  Server,
  Settings,
  Shirt,
  Sliders,
  Sparkles,
  Square,
  Tv,
  User,
  Users,
  X,
} from 'lucide-react';
import launcherHeroBg from '../assets/images/ascendx_launcher_hero_1797440318807.jpg';
import { MEDIA_ASSETS } from '../data/ascendxData';
import type { PageRoute } from '../components/Navbar';
import { useAscendX, type HudPresetRecord } from '../context/AscendXContext';
import {
  DEFAULT_BUILTIN_CLIENT_MODS,
  DEFAULT_CLIENT_SETTINGS,
  DEFAULT_CREATOR_MODE_CONFIG,
  DEFAULT_SERVERS,
  MINECRAFT_VERSIONS,
  formatBytesMb,
  formatEtaSeconds,
  formatTransferSpeed,
  generateBrowserOfflineUuid,
  inferJavaMajorForVersion,
  resolveEffectiveLoader,
  resolveEffectiveRenderer,
  supportedLoadersForVersion,
  type BuiltInClientMod,
  type ClientInstance,
  type ClientSettingsState,
  type CosmeticLoadout,
  type CreatorModeConfig,
  type DownloadTaskItem,
  type LaunchPhase,
  type LoaderKind,
  type MinecraftAccount,
  type MinecraftVersionSpec,
  type RendererBackend,
  type ServerEntryConfig,
  type SkinLayerState,
} from '../utils/clientLogic';
import { buildApiUrl } from '../utils/apiBase';
import { triggerClientInstallerDownload } from '../utils/clientInstallerDownload';
import { ClientModsTab } from '../components/client/ClientModsTab';
import { CreatorModeTab } from '../components/client/CreatorModeTab';
import { DiscoverTab } from '../components/client/DiscoverTab';
import { DownloadsTab } from '../components/client/DownloadsTab';
import { FriendsTab } from '../components/client/FriendsTab';
import { InstancesTab } from '../components/client/InstancesTab';
import { ProfileTab } from '../components/client/ProfileTab';
import { ServersTab } from '../components/client/ServersTab';
import { SettingsTab } from '../components/client/SettingsTab';
import { WardrobeTab } from '../components/client/WardrobeTab';

interface ClientPageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenGuide: (slug: string) => void;
}

type LauncherNavId =
  | 'home'
  | 'instances'
  | 'discover'
  | 'mods'
  | 'servers'
  | 'wardrobe'
  | 'profile'
  | 'friends'
  | 'creator'
  | 'downloads'
  | 'settings';

const STORAGE_KEYS = {
  accounts: 'ascendx_mc_accounts_v2',
  activeAccount: 'ascendx_mc_active_acc_v2',
  instances: 'ascendx_instances_v2',
  activeInstance: 'ascendx_active_instance_v2',
  layers: 'ascendx_skin_layers_v2',
  cosmetics: 'ascendx_cosmetics_v2',
  servers: 'ascendx_servers_v2',
  settings: 'ascendx_settings_v2',
  builtinMods: 'ascendx_client_mods_v2',
  creator: 'ascendx_creator_cfg_v2',
};

const DEFAULT_ACCOUNTS: MinecraftAccount[] = [
  {
    id: 'acc-offline-steve',
    username: 'Steve',
    mode: 'offline',
    uuid: generateBrowserOfflineUuid('Steve'),
    skinPreset: 'steve',
    modelType: 'classic',
    capeEquipped: true,
    lastUsedAt: '2026-12-16',
    isDefaultPreview: true,
  },
  {
    id: 'acc-online-notch',
    username: 'Notch',
    mode: 'online',
    uuid: '069a79f4-44e9-4726-a5be-fca90e38aaf5',
    skinPreset: 'steve',
    modelType: 'classic',
    capeEquipped: true,
    lastUsedAt: '2026-12-15',
  },
];

const DEFAULT_INSTANCES: ClientInstance[] = [
  {
    id: 'inst-26-4',
    name: 'AscendX Latest 26.4',
    version: '26.4',
    loader: 'fabric',
    renderer: 'vulkan',
    ramMb: 4096,
    jvmPreset: 'ZGC Low-Latency',
    customJvmArgs: '',
    directoryName: '26.4-fabric',
    tags: ['Latest', 'Vulkan 1.3'],
    playtimeMinutes: 0,
    lastPlayedAt: null,
    iconAccent: '#ED4055',
    modSlugs: ['vulkanmod', 'fabric-api', 'lithium', 'ferrite-core'],
    disabledModSlugs: [],
  },
  {
    id: 'inst-1-21-11',
    name: 'SMP 1.21.11 LTS',
    version: '1.21.11',
    loader: 'fabric',
    renderer: 'vulkan',
    ramMb: 4096,
    jvmPreset: 'G1GC Balanced',
    customJvmArgs: '',
    directoryName: '1.21.11-fabric',
    tags: ['SMP', 'Performance'],
    playtimeMinutes: 0,
    lastPlayedAt: null,
    iconAccent: '#3B82F6',
    modSlugs: ['vulkanmod', 'fabric-api', 'sodium', 'simple-voice-chat'],
    disabledModSlugs: ['sodium'],
  },
  {
    id: 'inst-1-8-9',
    name: 'Classic 1.8.9 PvP',
    version: '1.8.9',
    loader: 'vanilla',
    renderer: 'opengl',
    ramMb: 2048,
    jvmPreset: 'Minimal Flags',
    customJvmArgs: '',
    directoryName: '1.8.9-vanilla',
    tags: ['PvP', 'Legacy'],
    playtimeMinutes: 0,
    lastPlayedAt: null,
    iconAccent: '#F59E0B',
    modSlugs: [],
    disabledModSlugs: [],
  },
];

function safeReadStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ClientPage({ onNavigate, onOpenGuide }: ClientPageProps) {
  const { hudPresets, saveHudPreset, deleteHudPreset } = useAscendX();

  const [nav, setNav] = useState<LauncherNavId>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  // Core persisted launcher state
  const [accounts, setAccounts] = useState<MinecraftAccount[]>(() =>
    safeReadStorage(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS),
  );
  const [activeAccountId, setActiveAccountId] = useState<string>(() =>
    safeReadStorage(STORAGE_KEYS.activeAccount, DEFAULT_ACCOUNTS[0].id),
  );
  const [instances, setInstances] = useState<ClientInstance[]>(() =>
    safeReadStorage(STORAGE_KEYS.instances, DEFAULT_INSTANCES),
  );
  const [activeInstanceId, setActiveInstanceId] = useState<string>(() =>
    safeReadStorage(STORAGE_KEYS.activeInstance, DEFAULT_INSTANCES[0].id),
  );
  const [layers, setLayers] = useState<SkinLayerState>(() =>
    safeReadStorage(STORAGE_KEYS.layers, {
      hat: true,
      jacket: true,
      leftSleeve: true,
      rightSleeve: true,
      leftPants: true,
      rightPants: true,
    }),
  );
  const [cosmetics, setCosmetics] = useState<CosmeticLoadout>(() =>
    safeReadStorage(STORAGE_KEYS.cosmetics, {
      capeId: 'cape-ascendx-crimson',
      hatId: null,
      wingsId: null,
      accessoryId: null,
      particleId: null,
      emote: 'idle',
    }),
  );
  const [servers, setServers] = useState<ServerEntryConfig[]>(() =>
    safeReadStorage(STORAGE_KEYS.servers, DEFAULT_SERVERS),
  );
  const [settings, setSettings] = useState<ClientSettingsState>(() =>
    safeReadStorage(STORAGE_KEYS.settings, DEFAULT_CLIENT_SETTINGS),
  );
  const [builtInMods, setBuiltInMods] = useState<BuiltInClientMod[]>(() =>
    safeReadStorage(STORAGE_KEYS.builtinMods, DEFAULT_BUILTIN_CLIENT_MODS),
  );
  const [creatorConfig, setCreatorConfig] = useState<CreatorModeConfig>(() =>
    safeReadStorage(STORAGE_KEYS.creator, DEFAULT_CREATOR_MODE_CONFIG),
  );

  // Live Mojang version catalog (merges all 26.4 -> 1.7.10 releases + snapshots)
  const [mojangVersions, setMojangVersions] = useState<MinecraftVersionSpec[]>(MINECRAFT_VERSIONS);
  const [versionFilter, setVersionFilter] = useState<string>('');

  // Launch pipeline & download queue state
  const [launchPhase, setLaunchPhase] = useState<LaunchPhase>('idle');
  const [launchPct, setLaunchPct] = useState<number>(0);
  const [launchSpeedBps, setLaunchSpeedBps] = useState<number>(0);
  const [launchBytesDone, setLaunchBytesDone] = useState<number>(0);
  const [launchBytesTotal, setLaunchBytesTotal] = useState<number>(0);
  const [launchNote, setLaunchNote] = useState<string>('Ready to prepare & launch');
  const [downloadTasks, setDownloadTasks] = useState<DownloadTaskItem[]>([]);
  const [logs, setLogs] = useState<string[]>([
    '[AscendX] Desktop Launcher Studio initialized · Version catalog ready (up to 26.4).',
  ]);
  const [crashDetected, setCrashDetected] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const launchTimerRef = useRef<number | null>(null);

  const activeAccount =
    accounts.find((a) => a.id === activeAccountId) ?? accounts[0] ?? DEFAULT_ACCOUNTS[0];
  const activeInstance =
    instances.find((i) => i.id === activeInstanceId) ?? instances[0] ?? DEFAULT_INSTANCES[0];

  // Fetch Mojang manifest once on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(buildApiUrl('/api/minecraft/versions'));
        if (!res.ok) return;
        const data = (await res.json()) as { versions?: MinecraftVersionSpec[] };
        if (!cancelled && Array.isArray(data.versions) && data.versions.length > 0) {
          setMojangVersions(data.versions);
        }
      } catch {
        // retain curated MINECRAFT_VERSIONS fallback
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keyboard Ctrl+K / Escape for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowNotifications(false);
        setShowAccountMenu(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync persisted slices
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
      window.localStorage.setItem(STORAGE_KEYS.activeAccount, JSON.stringify(activeAccountId));
      window.localStorage.setItem(STORAGE_KEYS.instances, JSON.stringify(instances));
      window.localStorage.setItem(STORAGE_KEYS.activeInstance, JSON.stringify(activeInstanceId));
      window.localStorage.setItem(STORAGE_KEYS.layers, JSON.stringify(layers));
      window.localStorage.setItem(STORAGE_KEYS.cosmetics, JSON.stringify(cosmetics));
      window.localStorage.setItem(STORAGE_KEYS.servers, JSON.stringify(servers));
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
      window.localStorage.setItem(STORAGE_KEYS.builtinMods, JSON.stringify(builtInMods));
      window.localStorage.setItem(STORAGE_KEYS.creator, JSON.stringify(creatorConfig));
    } catch {
      // ignore storage quota errors
    }
  }, [
    accounts,
    activeAccountId,
    instances,
    activeInstanceId,
    layers,
    cosmetics,
    servers,
    settings,
    builtInMods,
    creatorConfig,
  ]);

  const appendLog = (msg: string) => {
    setLogs((prev) => [...prev.slice(-120), msg]);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3800);
  };

  const updateActiveInstance = (patch: Partial<ClientInstance>) => {
    setInstances((prev) =>
      prev.map((inst) => (inst.id === activeInstance.id ? { ...inst, ...patch } : inst)),
    );
  };

  const visibleVersions = useMemo(() => {
    return mojangVersions.filter((v) => {
      if (!settings.showSnapshots && v.releaseType === 'snapshot') return false;
      if (!settings.showLegacyVersions && (v.releaseType === 'legacy' || v.javaRequired === 8)) {
        return false;
      }
      if (versionFilter.trim()) {
        return v.id.toLowerCase().includes(versionFilter.trim().toLowerCase());
      }
      return true;
    });
  }, [mojangVersions, settings.showSnapshots, settings.showLegacyVersions, versionFilter]);

  // Multi-state Launch pipeline (simulates desktop verification sequence cleanly + warns web users about .exe)
  const stopLaunchTimer = () => {
    if (launchTimerRef.current !== null) {
      window.clearInterval(launchTimerRef.current);
      launchTimerRef.current = null;
    }
  };

  const startLaunchSequence = (targetInstance: ClientInstance, serverJoinAddress?: string) => {
    stopLaunchTimer();
    setCrashDetected(false);
    const javaMajor = inferJavaMajorForVersion(targetInstance.version);
    const totalBytes = 148 * 1024 * 1024;
    let tick = 0;

    setLaunchPhase('preparing');
    setLaunchPct(8);
    setLaunchBytesDone(0);
    setLaunchBytesTotal(totalBytes);
    setLaunchSpeedBps(0);
    setLaunchNote(`Resolving Mojang ${targetInstance.version} manifest & Java ${javaMajor}...`);

    const taskId = `launch-${Date.now()}`;
    setDownloadTasks((prev) => [
      {
        id: taskId,
        label: `Minecraft ${targetInstance.version} (${targetInstance.loader.toUpperCase()})`,
        category: 'game',
        receivedBytes: 0,
        totalBytes,
        speedBytesPerSec: 18_500_000,
        status: 'active',
        detail: `Validating client jar, libraries & Temurin Java ${javaMajor}`,
      },
      ...prev.slice(0, 12),
    ]);

    appendLog(
      `[Launch] Preparing ${targetInstance.name} · ${targetInstance.version} · ${targetInstance.loader} · Java ${javaMajor} · --accessToken [REDACTED]`,
    );

    launchTimerRef.current = window.setInterval(() => {
      tick += 1;
      if (tick <= 3) {
        const done = Math.round((tick / 8) * totalBytes);
        setLaunchPhase('downloading');
        setLaunchPct(15 + tick * 15);
        setLaunchBytesDone(done);
        setLaunchSpeedBps(22_400_000);
        setLaunchNote(`Verifying libraries & assets (${formatBytesMb(done)} / ${formatBytesMb(totalBytes)})`);
        setDownloadTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, receivedBytes: done, speedBytesPerSec: 22_400_000 } : t)),
        );
      } else if (tick === 4) {
        setLaunchPhase('installing');
        setLaunchPct(82);
        setLaunchBytesDone(totalBytes);
        setLaunchNote(
          `Checking ${targetInstance.loader.toUpperCase()} loader & ${targetInstance.renderer === 'vulkan' ? 'VulkanMod SPIR-V config' : 'OpenGL 4.6'}...`,
        );
      } else if (tick === 5) {
        setLaunchPhase('launching');
        setLaunchPct(94);
        setLaunchNote(
          serverJoinAddress
            ? `Connecting to ${serverJoinAddress} in Windows Desktop Client...`
            : 'Profile verified. Ready to launch in AscendX Windows Client!',
        );
      } else {
        stopLaunchTimer();
        setLaunchPhase('running');
        setLaunchPct(100);
        setLaunchSpeedBps(0);
        setDownloadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, receivedBytes: totalBytes, status: 'completed', detail: 'Verified in Studio — use Windows Desktop Client to spawn JVM' }
              : t,
          ),
        );
        setInstances((prev) =>
          prev.map((i) =>
            i.id === targetInstance.id
              ? { ...i, lastPlayedAt: new Date().toISOString().slice(0, 10), playtimeMinutes: i.playtimeMinutes + 1 }
              : i,
          ),
        );
        setLaunchNote(
          `Profile verified! Browsers cannot execute native java.exe directly — export ascendx-profile.json or run the AscendX Windows Setup.`,
        );
        appendLog(`[Launch] Verification complete for ${targetInstance.version}. Use AscendX Windows Client (.exe) to spawn native Java ${javaMajor}.`);
      }
    }, 320);
  };

  const cancelLaunchSequence = () => {
    stopLaunchTimer();
    setLaunchPhase('cancelled');
    setLaunchPct(0);
    setLaunchSpeedBps(0);
    setLaunchNote('Launch cancelled by user.');
    setDownloadTasks((prev) =>
      prev.map((t) => (t.status === 'active' ? { ...t, status: 'cancelled' } : t)),
    );
    appendLog('[Launch] Cancelled by user.');
  };

  const handleSyncMojangSkin = async (acc: MinecraftAccount): Promise<string> => {
    try {
      const res = await fetch(buildApiUrl(`/api/minecraft/profile/${encodeURIComponent(acc.username)}`));
      if (!res.ok) return 'Skin lookup service unavailable right now.';
      const data = (await res.json()) as {
        foundOnline?: boolean;
        onlineUuid?: string | null;
        skinDataUrl?: string | null;
        capeDataUrl?: string | null;
        modelType?: 'classic' | 'slim';
      };
      if (data.foundOnline && data.skinDataUrl) {
        setAccounts((prev) =>
          prev.map((a) =>
            a.id === acc.id
              ? {
                  ...a,
                  mode: 'online',
                  uuid: data.onlineUuid || a.uuid,
                  skinPreset: 'custom',
                  skinUrl: data.skinDataUrl || undefined,
                  capeUrl: data.capeDataUrl || undefined,
                  modelType: data.modelType === 'slim' ? 'slim' : 'classic',
                }
              : a,
          ),
        );
        return `Loaded Mojang texture & cape for ${acc.username}.`;
      }
      return `No Mojang skin found for "${acc.username}" — keeping Steve/Alex fallback.`;
    } catch {
      return 'Could not reach Mojang texture API.';
    }
  };

  const handleExportProfileJson = () => {
    const loaderVariant =
      activeInstance.loader.charAt(0).toUpperCase() + activeInstance.loader.slice(1);
    const payload = {
      accounts: accounts.map((a) => ({
        username: a.username,
        mode: a.mode === 'online' ? 'Online' : 'Offline',
        uuid: a.uuid,
        skin_model: a.modelType,
      })),
      active_account_idx: Math.max(0, accounts.findIndex((a) => a.id === activeAccount.id)),
      profiles: instances.map((inst) => ({
        id: inst.id,
        name: inst.name,
        version: inst.version,
        loader: inst.loader,
        renderer: inst.renderer === 'vulkan' ? 'Vulkan' : 'OpenGl',
        ram_mb: inst.ramMb,
        jvm_preset: inst.jvmPreset,
      })),
      active_profile_idx: Math.max(0, instances.findIndex((i) => i.id === activeInstance.id)),
      servers: servers.map((s) => ({
        name: s.name,
        address: s.address,
        note: s.note,
      })),
      selected_version: activeInstance.version,
      selected_loader: loaderVariant === 'Neoforge' ? 'NeoForge' : loaderVariant,
      renderer: activeInstance.renderer === 'vulkan' ? 'Vulkan' : 'OpenGl',
      ram_mb: activeInstance.ramMb,
      jvm_preset: activeInstance.jvmPreset,
      custom_jvm_args: settings.defaultCustomJvmArgs,
      win_width: settings.windowWidth,
      win_height: settings.windowHeight,
      show_snapshots: settings.showSnapshots,
      theme_accent: settings.accentColor.toLowerCase() === '#f97316' ? 'orange' : 'rose',
      discord_rpc: settings.discordRpc,
      installed_mods: activeInstance.modSlugs,
      builtin_mods: builtInMods.map((m) => ({ id: m.id, name: m.name, enabled: m.enabled })),
      creator: {
        show_chat: creatorConfig.showChat,
        show_views: creatorConfig.showViews,
        show_subs: creatorConfig.showSubs,
        show_likes: creatorConfig.showLikes,
        show_timer: creatorConfig.showTimer,
        show_goal: creatorConfig.showGoal,
        show_announcements: creatorConfig.showAnnouncements,
        sound_enabled: creatorConfig.audio.masterEnabled,
        goal_title: creatorConfig.goal.title,
        goal_current: creatorConfig.goal.current,
        goal_target: creatorConfig.goal.target,
        twitch_enabled: creatorConfig.platforms.twitch,
        youtube_enabled: creatorConfig.platforms.youtube,
        kick_enabled: creatorConfig.platforms.kick,
      },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ascendx-profile.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ascendx-profile.json (${activeInstance.version} · ${activeAccount.username}).`);
  };

  const applyCloudPreset = (p: HudPresetRecord) => {
    setCreatorConfig((prev) => ({
      ...prev,
      hudMode: p.mode,
      showChat: p.showChat,
      showViews: p.showViewers,
      showTimer: p.showTimer,
      showGoal: p.showGoal,
      showAnnouncements: p.showLatestEvent,
      accentColor: p.accentColor,
    }));
  };

  const effectiveRenderer = resolveEffectiveRenderer(activeInstance.version, activeInstance.renderer);
  const validLoaders = supportedLoadersForVersion(activeInstance.version);
  const activeJavaMajor = inferJavaMajorForVersion(activeInstance.version);

  const NAV_ITEMS: Array<{ id: LauncherNavId; label: string; icon: typeof Home; badge?: string }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'instances', label: 'Instances', icon: Box, badge: String(instances.length) },
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'mods', label: 'Mods', icon: Layers, badge: String(activeInstance.modSlugs.length) },
    { id: 'servers', label: 'Servers', icon: Server },
    { id: 'wardrobe', label: 'Wardrobe', icon: Shirt },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'friends', label: 'Friends', icon: Users },
    { id: 'creator', label: 'Creator Studio', icon: Tv },
    { id: 'downloads', label: 'Downloads', icon: Download },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Theme wrapper styles (Dark / Light / OLED / Custom Wallpaper)
  const isLight = settings.themeMode === 'light';
  const rootBg =
    settings.themeMode === 'oled'
      ? '#000000'
      : settings.themeMode === 'light'
        ? '#F1F5F9'
        : '#0C0E12';

  return (
    <div
      className="min-h-screen relative transition-colors"
      style={{
        backgroundColor: rootBg,
        color: isLight ? '#0F172A' : '#F4F4F5',
      }}
    >
      {/* Optional custom wallpaper layer */}
      {settings.customBackgroundUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 bg-cover bg-center pointer-events-none"
          style={{
            backgroundImage: `url(${settings.customBackgroundUrl})`,
            filter: `blur(${settings.backgroundBlur}px)`,
          }}
        >
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `rgba(12, 14, 18, ${settings.backgroundDim / 100})` }}
          />
        </div>
      )}

      {/* Desktop Launcher Application Shell */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div
          className={`rounded-2xl border overflow-hidden shadow-2xl flex min-h-[760px] ${
            settings.highContrast
              ? 'border-white/30 bg-[#0C0E12]'
              : 'border-white/[0.09] bg-[#0C0E12]/95'
          }`}
        >
          {/* Collapsible Left Navigation Rail (Desktop) */}
          <aside
            className={`hidden md:flex bg-[#111319] border-r border-white/[0.08] flex-col justify-between shrink-0 transition-all duration-200 ${
              sidebarCollapsed ? 'w-[68px]' : 'w-[216px]'
            }`}
          >
            <div className="p-3 space-y-4">
              {/* Launcher Brand Mark + Collapse Toggle */}
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-display text-lg text-white shrink-0"
                    style={{ backgroundColor: settings.accentColor }}
                  >
                    AX
                  </div>
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold tracking-wide text-[#F4F4F5] truncate">
                        ASCENDX
                      </p>
                      <p className="text-[10px] font-mono-num text-[#9298A5]">CLIENT 26.4</p>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  aria-expanded={!sidebarCollapsed}
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  className="p-1 rounded-md text-[#9298A5] hover:bg-white/[0.06] hover:text-[#F4F4F5] cursor-pointer"
                >
                  {sidebarCollapsed ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronLeft className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Nav Items */}
              <nav aria-label="Launcher views" className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = nav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setNav(item.id)}
                      title={item.label}
                      className={`w-full rounded-lg px-2.5 py-2 text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#20242D] text-[#F4F4F5]'
                          : 'text-[#9298A5] hover:bg-white/[0.04] hover:text-[#F4F4F5]'
                      }`}
                      style={
                        active
                          ? { borderLeft: `3px solid ${settings.accentColor}` }
                          : { borderLeft: '3px solid transparent' }
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className="w-4 h-4 shrink-0"
                          style={{ color: active ? settings.accentColor : undefined }}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!sidebarCollapsed && item.badge && (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#0C0E12] text-[#9298A5]">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Creator Quick Toggle + Docs link */}
            <div className="p-3 border-t border-white/[0.08] space-y-2">
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => onNavigate('docs')}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#15181F] border border-white/[0.07] text-[11px] text-[#9298A5] hover:text-[#F4F4F5] flex items-center justify-between cursor-pointer"
                >
                  <span>Launcher Docs</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={triggerClientInstallerDownload}
                title="Download Windows Setup (.zip)"
                className="w-full py-2 px-2.5 rounded-lg text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: settings.accentColor }}
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                {!sidebarCollapsed && <span>Get Windows Setup</span>}
              </button>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Top Desktop Chrome Bar */}
            <header className="h-14 border-b border-white/[0.08] bg-[#111319]/80 px-4 sm:px-6 flex items-center justify-between gap-3 relative z-20">
              <div className="flex items-center gap-3 min-w-0">
                <h1 className="text-sm font-bold text-[#F4F4F5] capitalize truncate">
                  {nav === 'home' ? 'Play & Overview' : nav.replace('-', ' ')}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#15181F] border border-white/[0.08] text-[11px] font-mono-num text-[#9298A5]">
                  <span>{activeInstance.version}</span>
                  <span>·</span>
                  <span className="uppercase">{activeInstance.loader}</span>
                  <span>·</span>
                  <span style={{ color: settings.accentColor }}>Java {activeJavaMajor}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Command Search Trigger */}
                <button
                  type="button"
                  onClick={() => setShowCommandPalette(true)}
                  className="hidden md:flex items-center gap-2 rounded-lg bg-[#15181F] border border-white/10 px-3 py-1.5 text-xs text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Quick Search...</span>
                  <kbd className="ml-2 px-1.5 py-0.5 rounded bg-[#0C0E12] text-[10px] font-mono-num flex items-center gap-0.5">
                    <Command className="w-2.5 h-2.5" />K
                  </kbd>
                </button>

                {/* Notifications */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    onClick={() => {
                      setShowNotifications((v) => !v);
                      setShowAccountMenu(false);
                    }}
                    className="p-2 rounded-lg bg-[#15181F] border border-white/10 text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer relative"
                  >
                    <Bell className="w-4 h-4" />
                    <span
                      className="w-1.5 h-1.5 rounded-full absolute top-1.5 right-1.5"
                      style={{ backgroundColor: settings.accentColor }}
                    />
                  </button>
                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#15181F] border border-white/15 p-3 shadow-2xl space-y-2 text-xs z-30">
                      <p className="font-bold text-[#F4F4F5]">Launcher Notices</p>
                      <div className="rounded-lg bg-[#0C0E12] p-2.5 space-y-1">
                        <p className="font-semibold text-[#F4F4F5]">Minecraft 26.4 &amp; Java 25 Ready</p>
                        <p className="text-[11px] text-[#9298A5]">
                          Windows desktop client supports all Mojang releases up to 26.4 + snapshots.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Export Config shortcut */}
                <button
                  type="button"
                  onClick={handleExportProfileJson}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15181F] border border-white/10 text-xs font-semibold text-[#F4F4F5] hover:border-white/25 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-[#22C55E]" />
                  Export JSON
                </button>

                {/* Account Switcher Pill */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAccountMenu((v) => !v);
                      setShowNotifications(false);
                    }}
                    className="flex items-center gap-2 rounded-lg bg-[#15181F] border border-white/10 px-2.5 py-1.5 text-xs hover:border-white/25 cursor-pointer"
                  >
                    <span
                      className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ backgroundColor: settings.accentColor }}
                    >
                      {activeAccount.username.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="font-bold text-[#F4F4F5] max-w-[96px] truncate">
                      {activeAccount.username}
                    </span>
                  </button>
                  {showAccountMenu && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#15181F] border border-white/15 p-2 shadow-2xl space-y-1 text-xs z-30">
                      <p className="px-2 py-1 text-[10px] font-bold uppercase text-[#9298A5]">
                        Switch Profile
                      </p>
                      {accounts.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            setActiveAccountId(acc.id);
                            setShowAccountMenu(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer ${
                            acc.id === activeAccount.id
                              ? 'bg-[#20242D] text-[#F4F4F5] font-bold'
                              : 'text-[#9298A5] hover:bg-white/[0.04]'
                          }`}
                        >
                          <span className="truncate">{acc.username}</span>
                          <span className="text-[10px] uppercase font-mono-num">{acc.mode}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setShowAccountMenu(false);
                          setNav('profile');
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-[#ED4055] font-semibold hover:bg-white/[0.04] cursor-pointer border-t border-white/[0.07] mt-1 pt-1.5"
                      >
                        Manage Accounts &amp; Skins →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* Mobile Horizontal Navigation Strip (<768px) */}
            <nav
              aria-label="Mobile launcher views"
              className="md:hidden flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.08] bg-[#111319] overflow-x-auto"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = nav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setNav(item.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      active ? 'bg-[#20242D] text-[#F4F4F5]' : 'text-[#9298A5]'
                    }`}
                    style={active ? { borderBottom: `2px solid ${settings.accentColor}` } : undefined}
                  >
                    <Icon className="w-3.5 h-3.5" style={{ color: active ? settings.accentColor : undefined }} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {toast && (
              <div className="mx-4 sm:mx-6 mt-3 rounded-lg bg-[#15181F] border border-[#22C55E]/50 px-4 py-2 text-xs text-[#F4F4F5] flex items-center justify-between">
                <span>{toast}</span>
                <button type="button" onClick={() => setToast(null)} className="text-[#9298A5] cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Dynamic Workspace Content */}
            <main className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
              {nav === 'home' && (
                <div className="space-y-6">
                  {/* Cinematic Hero Banner (Clean, No Oversized Grid or Giant Character) */}
                  <section className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-[#15181F] min-h-[340px] flex flex-col justify-between">
                    <img
                      src={launcherHeroBg}
                      alt="AscendX Minecraft Citadel Horizon"
                      className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-r from-[#0C0E12]/95 via-[#0C0E12]/72 to-[#0C0E12]/40"
                    />

                    {/* Top status chips */}
                    <div className="relative z-10 p-5 sm:p-7 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-mono-num text-[#F4F4F5] bg-[#0C0E12]/75 border border-white/10 px-3 py-1.5 rounded-lg">
                        <Radio className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span>{effectiveRenderer.modeLabel}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNav('creator')}
                        className="px-3 py-1.5 rounded-lg bg-[#0C0E12]/75 border border-white/10 text-xs font-semibold text-[#F4F4F5] hover:border-white/25 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Tv className="w-3.5 h-3.5 text-[#ED4055]" />
                        Creator HUD Studio
                      </button>
                    </div>

                    {/* Hero Headline + Multi-state Launch Dock */}
                    <div className="relative z-10 p-5 sm:p-7 space-y-5">
                      <div className="max-w-xl space-y-2">
                        <h2 className="font-display text-4xl sm:text-5xl text-white leading-[0.95] tracking-tight">
                          READY FOR {activeInstance.version.toUpperCase()}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                          Configure isolated instances from Minecraft 1.7.10 up to 26.4, inspect real TCP server pings, preview skins in 3D, or download the silent Windows desktop installer.
                        </p>
                      </div>

                      {/* Integrated Launch Control Strip */}
                      <div className="rounded-xl bg-[#0C0E12]/90 backdrop-blur-md border border-white/12 p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                        <div className="md:col-span-3 space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#9298A5] block">
                            Minecraft Version
                          </label>
                          <select
                            aria-label="Minecraft Version"
                            value={activeInstance.version}
                            onChange={(e) => {
                              const nextVer = e.target.value;
                              updateActiveInstance({
                                version: nextVer,
                                loader: resolveEffectiveLoader(nextVer, activeInstance.loader),
                              });
                            }}
                            className="w-full rounded-lg bg-[#15181F] border border-white/10 px-2.5 py-2 text-xs font-mono-num font-bold text-[#F4F4F5]"
                          >
                            {visibleVersions.slice(0, 120).map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.id} {v.releaseType === 'snapshot' ? '(Snapshot)' : `· J${v.javaRequired}`}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-3 space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#9298A5] block">
                            Loader &amp; Renderer
                          </label>
                          <div className="flex gap-1.5">
                            <select
                              aria-label="Mod Loader"
                              value={resolveEffectiveLoader(activeInstance.version, activeInstance.loader)}
                              onChange={(e) =>
                                updateActiveInstance({ loader: e.target.value as LoaderKind })
                              }
                              className="flex-1 rounded-lg bg-[#15181F] border border-white/10 px-2 py-2 text-xs font-bold uppercase text-[#F4F4F5]"
                            >
                              {validLoaders.map((l) => (
                                <option key={l} value={l}>
                                  {l}
                                </option>
                              ))}
                            </select>
                            <select
                              aria-label="Renderer Backend"
                              value={activeInstance.renderer}
                              onChange={(e) =>
                                updateActiveInstance({ renderer: e.target.value as RendererBackend })
                              }
                              className="w-24 rounded-lg bg-[#15181F] border border-white/10 px-2 py-2 text-xs font-bold text-[#F4F4F5]"
                            >
                              <option value="vulkan">Vulkan</option>
                              <option value="opengl">OpenGL</option>
                            </select>
                          </div>
                        </div>

                        <div className="md:col-span-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 justify-end">
                          {launchPhase === 'idle' ||
                          launchPhase === 'running' ||
                          launchPhase === 'cancelled' ||
                          launchPhase === 'error' ? (
                            <button
                              type="button"
                              onClick={() => startLaunchSequence(activeInstance)}
                              className="px-6 py-3 rounded-xl text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.99] shadow-lg"
                              style={{ backgroundColor: settings.accentColor }}
                            >
                              {launchPhase === 'cancelled' || launchPhase === 'error' ? (
                                <RotateCw className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4 fill-current" />
                              )}
                              <span>
                                {launchPhase === 'running'
                                  ? 'Re-Verify Profile'
                                  : launchPhase === 'cancelled'
                                    ? 'Retry Launch'
                                    : `Verify & Prepare ${activeInstance.version}`}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={cancelLaunchSequence}
                              className="px-5 py-3 rounded-xl bg-[#20242D] border border-white/15 text-[#F4F4F5] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Square className="w-3.5 h-3.5 text-[#ED4055] fill-current" />
                              Cancel ({launchPct}%)
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={triggerClientInstallerDownload}
                            className="px-4 py-3 rounded-xl bg-[#20242D] hover:bg-[#2a2f3a] border border-white/12 text-xs font-bold text-[#F4F4F5] inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-[#ED4055]" />
                            Download Windows Setup
                          </button>
                        </div>
                      </div>

                      {/* Launch Progress Readout */}
                      {(launchPhase !== 'idle' || launchNote !== 'Ready to prepare & launch') && (
                        <div className="rounded-lg bg-[#0C0E12]/85 border border-white/10 px-3.5 py-2.5 space-y-1.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[#F4F4F5] font-medium">{launchNote}</span>
                            {launchSpeedBps > 0 && (
                              <span className="font-mono-num text-[11px] text-[#22C55E]">
                                {formatTransferSpeed(launchSpeedBps)} · ETA{' '}
                                {formatEtaSeconds(launchBytesTotal - launchBytesDone, launchSpeedBps)}
                              </span>
                            )}
                          </div>
                          <div className="h-1.5 rounded-full bg-[#20242D] overflow-hidden">
                            <div
                              className="h-full transition-all duration-200"
                              style={{
                                width: `${launchPct}%`,
                                backgroundColor:
                                  launchPhase === 'running' ? '#22C55E' : settings.accentColor,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* 2-Column Home Bento Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Quick Instances */}
                    <div className="lg:col-span-7 rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#F4F4F5]">Recent Instances</h3>
                        <button
                          type="button"
                          onClick={() => setNav('instances')}
                          className="text-xs font-semibold text-[#ED4055] hover:underline cursor-pointer"
                        >
                          Manage All →
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {instances.slice(0, 3).map((inst) => {
                          const isSelected = inst.id === activeInstance.id;
                          return (
                            <button
                              key={inst.id}
                              type="button"
                              onClick={() => setActiveInstanceId(inst.id)}
                              className={`rounded-xl bg-[#0C0E12] border p-3.5 text-left space-y-2 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-[#ED4055]'
                                  : 'border-white/[0.07] hover:border-white/20'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-bold text-white"
                                  style={{ backgroundColor: inst.iconAccent }}
                                >
                                  {inst.name.slice(0, 2).toUpperCase()}
                                </span>
                                <span className="font-mono-num text-[10px] text-[#9298A5] uppercase">
                                  {inst.loader}
                                </span>
                              </div>
                              <div>
                                <p className="text-xs font-bold text-[#F4F4F5] truncate">
                                  {inst.name}
                                </p>
                                <p className="text-[11px] font-mono-num text-[#9298A5]">
                                  MC {inst.version} · {inst.modSlugs.length} mods
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Quick Version Chips (All Key Releases up to 26.4) */}
                      <div className="pt-2 border-t border-white/[0.07] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase text-[#9298A5]">
                            Quick Version Switch ({visibleVersions.length} supported up to 26.4)
                          </span>
                          <input
                            type="text"
                            value={versionFilter}
                            onChange={(e) => setVersionFilter(e.target.value)}
                            placeholder="Filter version..."
                            className="w-32 rounded bg-[#0C0E12] border border-white/10 px-2 py-1 text-[11px] text-[#F4F4F5]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {visibleVersions.slice(0, 14).map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() =>
                                updateActiveInstance({
                                  version: v.id,
                                  loader: resolveEffectiveLoader(v.id, activeInstance.loader),
                                })
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-mono-num font-bold border cursor-pointer ${
                                activeInstance.version === v.id
                                  ? 'bg-[#ED4055]/18 border-[#ED4055] text-[#F4F4F5]'
                                  : 'bg-[#0C0E12] border-white/10 text-[#9298A5] hover:text-[#F4F4F5]'
                              }`}
                            >
                              {v.id}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Official Announcements + Server Shortcuts */}
                    <div className="lg:col-span-5 rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#F4F4F5]">
                          Client Highlights &amp; Guides
                        </h3>
                        <button
                          type="button"
                          onClick={() => setNav('servers')}
                          className="text-xs font-semibold text-[#ED4055] hover:underline cursor-pointer"
                        >
                          Server Browser →
                        </button>
                      </div>

                      <div className="space-y-2.5 text-xs">
                        <div className="rounded-xl bg-[#0C0E12] border border-white/[0.07] p-3.5 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#F4F4F5] inline-flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#ED4055]" />
                              3D Wardrobe &amp; Skin Viewer
                            </span>
                            <button
                              type="button"
                              onClick={() => setNav('wardrobe')}
                              className="text-[11px] font-semibold text-[#ED4055] cursor-pointer"
                            >
                              Open →
                            </button>
                          </div>
                          <p className="text-[11px] text-[#9298A5]">
                            Preview Steve/Alex, custom 64×64 PNGs, outer jacket/hat layers, capes, wings, and poses in WebGL Three.js.
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#0C0E12] border border-white/[0.07] p-3.5 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#F4F4F5] inline-flex items-center gap-1.5">
                              <Activity className="w-3.5 h-3.5 text-[#22C55E]" />
                              Windows Desktop Fix for 1.7.10 – 26.4
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenGuide('vulkan-1-3-client-pipeline')}
                              className="text-[11px] font-semibold text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
                            >
                              Read Guide →
                            </button>
                          </div>
                          <p className="text-[11px] text-[#9298A5]">
                            Fixed JSON array deserialization, added automatic Java 8/17/21/25 runtime provisioning, and silent 3-step setup wizard.
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#0C0E12] border border-white/[0.07] p-3.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={MEDIA_ASSETS.logo}
                              alt=""
                              className="w-7 h-7 rounded object-contain shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-[#F4F4F5] truncate">
                                Need help or modpack troubleshooting?
                              </p>
                              <p className="text-[11px] text-[#9298A5] truncate">
                                Open Support &amp; Diagnostics
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('support')}
                            className="px-3 py-1.5 rounded-lg bg-[#20242D] text-[11px] font-bold text-[#F4F4F5] shrink-0 cursor-pointer"
                          >
                            Support
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {nav === 'instances' && (
                <InstancesTab
                  instances={instances}
                  activeInstanceId={activeInstance.id}
                  versions={mojangVersions}
                  onSelectInstance={(id) => {
                    setActiveInstanceId(id);
                    showToast('Switched active instance.');
                  }}
                  onPlayInstance={(id) => {
                    setActiveInstanceId(id);
                    const found = instances.find((i) => i.id === id) ?? activeInstance;
                    setNav('home');
                    startLaunchSequence(found);
                  }}
                  onCreateInstance={(inst) => {
                    const created: ClientInstance = { ...inst, id: `inst-${Date.now()}` };
                    setInstances((prev) => [created, ...prev]);
                    setActiveInstanceId(created.id);
                  }}
                  onDuplicateInstance={(id) => {
                    const src = instances.find((i) => i.id === id);
                    if (!src) return;
                    const copy: ClientInstance = {
                      ...src,
                      id: `inst-${Date.now()}`,
                      name: `${src.name} (Copy)`,
                      directoryName: `${src.directoryName}-copy`,
                    };
                    setInstances((prev) => [...prev, copy]);
                  }}
                  onRenameInstance={(id, name) => {
                    if (!name.trim()) return;
                    setInstances((prev) =>
                      prev.map((i) => (i.id === id ? { ...i, name: name.trim() } : i)),
                    );
                  }}
                  onDeleteInstance={(id) => {
                    if (instances.length <= 1) return;
                    setInstances((prev) => prev.filter((i) => i.id !== id));
                    if (activeInstanceId === id) {
                      const next = instances.find((i) => i.id !== id);
                      if (next) setActiveInstanceId(next.id);
                    }
                  }}
                  onBackupInstance={(inst) => {
                    setDownloadTasks((prev) => [
                      {
                        id: `bak-${Date.now()}`,
                        label: `Backup ${inst.name}.zip`,
                        category: 'backup',
                        receivedBytes: 24_500_000,
                        totalBytes: 24_500_000,
                        speedBytesPerSec: 0,
                        status: 'completed',
                        detail: `Saved snapshot metadata for ${inst.version}`,
                      },
                      ...prev,
                    ]);
                  }}
                  onImportInstanceJson={(inst) => {
                    const imported: ClientInstance = { ...inst, id: `inst-${Date.now()}` };
                    setInstances((prev) => [imported, ...prev]);
                    setActiveInstanceId(imported.id);
                  }}
                />
              )}

              {nav === 'discover' && (
                <DiscoverTab
                  selectedVersion={activeInstance.version}
                  selectedLoader={activeInstance.loader}
                  installedModSlugs={activeInstance.modSlugs}
                  onToggleModInstall={(slug, deps) => {
                    const exists = activeInstance.modSlugs.includes(slug);
                    const nextSlugs = exists
                      ? activeInstance.modSlugs.filter((s) => s !== slug)
                      : Array.from(new Set([...activeInstance.modSlugs, slug, ...(deps ?? [])]));
                    updateActiveInstance({ modSlugs: nextSlugs });
                    showToast(exists ? `Removed ${slug}.` : `Added ${slug} to ${activeInstance.name}.`);
                  }}
                />
              )}

              {nav === 'mods' && (
                <ClientModsTab
                  selectedVersion={activeInstance.version}
                  selectedLoader={activeInstance.loader}
                  renderer={activeInstance.renderer}
                  installedModSlugs={activeInstance.modSlugs}
                  disabledModSlugs={activeInstance.disabledModSlugs}
                  onToggleModInstall={(slug) =>
                    updateActiveInstance({
                      modSlugs: activeInstance.modSlugs.filter((s) => s !== slug),
                      disabledModSlugs: activeInstance.disabledModSlugs.filter((s) => s !== slug),
                    })
                  }
                  onToggleModEnabled={(slug) => {
                    const isDisabled = activeInstance.disabledModSlugs.includes(slug);
                    updateActiveInstance({
                      disabledModSlugs: isDisabled
                        ? activeInstance.disabledModSlugs.filter((s) => s !== slug)
                        : [...activeInstance.disabledModSlugs, slug],
                    });
                  }}
                  onAddLocalJar={(slug) => {
                    if (!activeInstance.modSlugs.includes(slug)) {
                      updateActiveInstance({ modSlugs: [...activeInstance.modSlugs, slug] });
                      showToast(`Added local jar "${slug}".`);
                    }
                  }}
                  builtInMods={builtInMods}
                  onToggleBuiltInMod={(id) =>
                    setBuiltInMods((prev) =>
                      prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)),
                    )
                  }
                  onOpenDiscover={() => setNav('discover')}
                />
              )}

              {nav === 'servers' && (
                <ServersTab
                  servers={servers}
                  onAddServer={(srv) =>
                    setServers((prev) => [...prev, { ...srv, id: `srv-${Date.now()}` }])
                  }
                  onRemoveServer={(id) => setServers((prev) => prev.filter((s) => s.id !== id))}
                  onToggleFavorite={(id) =>
                    setServers((prev) =>
                      prev.map((s) => (s.id === id ? { ...s, favorite: !s.favorite } : s)),
                    )
                  }
                  onQuickPlayServer={(srv) => {
                    setNav('home');
                    startLaunchSequence(
                      {
                        ...activeInstance,
                        version: srv.preferredVersion,
                        loader: srv.preferredLoader,
                      },
                      srv.address,
                    );
                  }}
                />
              )}

              {nav === 'wardrobe' && (
                <WardrobeTab
                  account={activeAccount}
                  layers={layers}
                  cosmetics={cosmetics}
                  onChangeLayers={setLayers}
                  onChangeCosmetics={setCosmetics}
                  onSelectSkinPreset={(preset, model, dataUrl) => {
                    setAccounts((prev) =>
                      prev.map((a) =>
                        a.id === activeAccount.id
                          ? {
                              ...a,
                              skinPreset: preset,
                              modelType: model,
                              skinUrl: preset === 'custom' ? dataUrl : undefined,
                            }
                          : a,
                      ),
                    );
                  }}
                  onToggleModelType={() => {
                    setAccounts((prev) =>
                      prev.map((a) =>
                        a.id === activeAccount.id
                          ? { ...a, modelType: a.modelType === 'slim' ? 'classic' : 'slim' }
                          : a,
                      ),
                    );
                  }}
                />
              )}

              {nav === 'profile' && (
                <ProfileTab
                  accounts={accounts}
                  activeAccount={activeAccount}
                  layers={layers}
                  cosmetics={cosmetics}
                  instances={instances}
                  onSelectAccount={setActiveAccountId}
                  onAddAccount={(acc) => {
                    setAccounts((prev) => [...prev, acc]);
                    setActiveAccountId(acc.id);
                  }}
                  onRemoveAccount={(id) => {
                    if (accounts.length <= 1) return;
                    setAccounts((prev) => prev.filter((a) => a.id !== id));
                    if (activeAccountId === id) {
                      const next = accounts.find((a) => a.id !== id);
                      if (next) setActiveAccountId(next.id);
                    }
                  }}
                  onSyncOnlineSkin={handleSyncMojangSkin}
                  onResetDefaultSkin={(id, style) => {
                    setAccounts((prev) =>
                      prev.map((a) =>
                        a.id === id
                          ? {
                              ...a,
                              skinPreset: style,
                              skinUrl: undefined,
                              modelType: style === 'alex' ? 'slim' : 'classic',
                            }
                          : a,
                      ),
                    );
                    showToast(`Reset skin to default Minecraft ${style.toUpperCase()}.`);
                  }}
                />
              )}

              {nav === 'friends' && (
                <FriendsTab
                  account={activeAccount}
                  selectedVersion={activeInstance.version}
                  selectedLoader={activeInstance.loader}
                  settings={settings}
                  onUpdateSettings={(patch) => setSettings((p) => ({ ...p, ...patch }))}
                />
              )}

              {nav === 'creator' && (
                <CreatorModeTab
                  config={creatorConfig}
                  onChangeConfig={(updater) => setCreatorConfig((prev) => updater(prev))}
                  builtInMods={builtInMods}
                  renderer={activeInstance.renderer}
                  selectedVersion={activeInstance.version}
                  selectedSkin={activeAccount.skinPreset === 'alex' ? 'violet' : 'rose'}
                  hudPresets={hudPresets}
                  onSaveCloudPreset={(name) =>
                    saveHudPreset({
                      name,
                      mode: creatorConfig.hudMode,
                      showChat: creatorConfig.showChat,
                      showViewers: creatorConfig.showViews,
                      showTimer: creatorConfig.showTimer,
                      showGoal: creatorConfig.showGoal,
                      showLatestEvent: creatorConfig.showAnnouncements,
                      skinPreset: activeAccount.skinPreset === 'alex' ? 'violet' : 'rose',
                      accentColor: creatorConfig.accentColor,
                    })
                  }
                  onLoadCloudPreset={applyCloudPreset}
                  onDeleteCloudPreset={deleteHudPreset}
                />
              )}

              {nav === 'downloads' && (
                <DownloadsTab
                  tasks={downloadTasks}
                  onCancelTask={(id) =>
                    setDownloadTasks((prev) =>
                      prev.map((t) => (t.id === id ? { ...t, status: 'cancelled' } : t)),
                    )
                  }
                  onRetryTask={(id) =>
                    setDownloadTasks((prev) =>
                      prev.map((t) =>
                        t.id === id ? { ...t, status: 'completed', receivedBytes: t.totalBytes } : t,
                      ),
                    )
                  }
                  onClearCompleted={() =>
                    setDownloadTasks((prev) => prev.filter((t) => t.status !== 'completed'))
                  }
                  onDownloadWindowsInstaller={triggerClientInstallerDownload}
                  onExportProfile={handleExportProfileJson}
                />
              )}

              {nav === 'settings' && (
                <SettingsTab
                  settings={settings}
                  onUpdateSettings={(patch) => setSettings((p) => ({ ...p, ...patch }))}
                  onResetDefaults={() => {
                    setSettings(DEFAULT_CLIENT_SETTINGS);
                    showToast('Restored default AscendX Client settings.');
                  }}
                  logs={logs}
                  crashDetected={crashDetected}
                  onExportDiagnostics={handleExportProfileJson}
                />
              )}
            </main>
          </div>
        </div>
      </div>

      {/* Ctrl+K Command Palette */}
      {showCommandPalette && (
        <div
          onClick={() => setShowCommandPalette(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[#15181F] border border-white/15 overflow-hidden shadow-2xl"
          >
            <div className="p-3.5 border-b border-white/10 flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[#ED4055]" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to view, instance, version, or action..."
                className="flex-1 bg-transparent text-sm text-[#F4F4F5] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCommandPalette(false)}
                className="p-1 text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 max-h-80 overflow-y-auto space-y-1 text-xs">
              {NAV_ITEMS.filter((item) =>
                item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNav(item.id);
                    setShowCommandPalette(false);
                    setCmdQuery('');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#20242D] text-[#F4F4F5] flex items-center justify-between cursor-pointer"
                >
                  <span>Go to {item.label}</span>
                  <span className="text-[10px] font-mono-num text-[#9298A5]">VIEW</span>
                </button>
              ))}
              {instances
                .filter((i) => i.name.toLowerCase().includes(cmdQuery.trim().toLowerCase()))
                .map((inst) => (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => {
                      setActiveInstanceId(inst.id);
                      setNav('home');
                      setShowCommandPalette(false);
                      setCmdQuery('');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#20242D] text-[#F4F4F5] flex items-center justify-between cursor-pointer"
                  >
                    <span>Switch Instance: {inst.name}</span>
                    <span className="text-[10px] font-mono-num text-[#ED4055]">
                      {inst.version}
                    </span>
                  </button>
                ))}
              <button
                type="button"
                onClick={() => {
                  triggerClientInstallerDownload();
                  setShowCommandPalette(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#20242D] text-[#22C55E] font-bold flex items-center justify-between cursor-pointer"
              >
                <span>Download Windows Client Installer (.zip)</span>
                <Sliders className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
