import { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Image as ImageIcon,
  Palette,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  redactSensitiveLogText,
  type ClientSettingsState,
  type LauncherThemeMode,
} from '../../utils/clientLogic';

interface SettingsTabProps {
  settings: ClientSettingsState;
  onUpdateSettings: (patch: Partial<ClientSettingsState>) => void;
  onResetDefaults: () => void;
  logs: string[];
  crashDetected: boolean;
  onExportDiagnostics: () => void;
}

const CATEGORIES = [
  { id: 'general', label: 'General & Updates' },
  { id: 'appearance', label: 'Appearance & Themes' },
  { id: 'java', label: 'Java & Performance' },
  { id: 'downloads', label: 'Downloads & Network' },
  { id: 'discord', label: 'Discord RPC' },
  { id: 'logs', label: 'Privacy & Logs' },
  { id: 'about', label: 'About & Keybinds' },
] as const;

type SettingsCategory = (typeof CATEGORIES)[number]['id'];

const ACCENT_PRESETS = ['#ED4055', '#F97316', '#3B82F6', '#10B981', '#8B5CF6'];

export function SettingsTab({
  settings,
  onUpdateSettings,
  onResetDefaults,
  logs,
  crashDetected,
  onExportDiagnostics,
}: SettingsTabProps) {
  const [cat, setCat] = useState<SettingsCategory>('appearance');
  const [search, setSearch] = useState('');
  const [copiedLogs, setCopiedLogs] = useState(false);

  const redactedLines = logs.map((line) => redactSensitiveLogText(line));

  const matchesSearch = (label: string) =>
    !search.trim() || label.toLowerCase().includes(search.trim().toLowerCase());

  const handleUploadWallpaper = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSettings({ themeMode: 'custom', customBackgroundUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Categorized Rail */}
      <div className="lg:col-span-3 rounded-xl bg-[#15181F] border border-white/[0.08] p-3 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#9298A5] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter settings..."
            className="w-full rounded-lg bg-[#0C0E12] border border-white/10 pl-8 pr-2.5 py-1.5 text-xs text-[#F4F4F5]"
          />
        </div>

        <nav className="space-y-1 pt-1">
          {CATEGORIES.filter((c) => matchesSearch(c.label)).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                cat === c.id
                  ? 'bg-[#ED4055]/18 text-[#F4F4F5] border-l-2 border-[#ED4055]'
                  : 'text-[#9298A5] hover:bg-white/[0.04] hover:text-[#F4F4F5]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onResetDefaults}
          className="w-full mt-2 py-2 rounded-lg bg-[#0C0E12] border border-white/10 text-[11px] font-semibold text-[#9298A5] hover:text-[#ED4055] cursor-pointer"
        >
          Reset All Defaults
        </button>
      </div>

      {/* Right: Category Panels */}
      <div className="lg:col-span-9 rounded-xl bg-[#15181F] border border-white/[0.08] p-6 space-y-5">
        {cat === 'general' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#F4F4F5]">General &amp; Version Visibility</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
                <span>Show Snapshot &amp; RC Builds (e.g. 26.4.1-rc-4)</span>
                <input
                  type="checkbox"
                  checked={settings.showSnapshots}
                  onChange={(e) => onUpdateSettings({ showSnapshots: e.target.checked })}
                  className="accent-[#ED4055]"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
                <span>Show Legacy Versions (1.7.10 – 1.16.5)</span>
                <input
                  type="checkbox"
                  checked={settings.showLegacyVersions}
                  onChange={(e) => onUpdateSettings({ showLegacyVersions: e.target.checked })}
                  className="accent-[#ED4055]"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
                <span>Hide Launcher While Playing Minecraft</span>
                <input
                  type="checkbox"
                  checked={settings.autoCloseLauncher}
                  onChange={(e) => onUpdateSettings({ autoCloseLauncher: e.target.checked })}
                  className="accent-[#ED4055]"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
                <span>Check for Client Updates on Start</span>
                <input
                  type="checkbox"
                  checked={settings.checkUpdatesOnStart}
                  onChange={(e) => onUpdateSettings({ checkUpdatesOnStart: e.target.checked })}
                  className="accent-[#ED4055]"
                />
              </label>
            </div>
          </div>
        )}

        {cat === 'appearance' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#ED4055]" />
              <h3 className="text-base font-bold text-[#F4F4F5]">
                Appearance, Themes &amp; Custom Wallpaper
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {(
                [
                  { id: 'dark', label: 'AscendX Dark', desc: '#0C0E12 / #15181F' },
                  { id: 'oled', label: 'OLED Black', desc: 'True #000000' },
                  { id: 'light', label: 'Clean Light', desc: 'High clarity slate' },
                  { id: 'custom', label: 'Custom Wallpaper', desc: 'Image + Blur/Dim' },
                ] as Array<{ id: LauncherThemeMode; label: string; desc: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ themeMode: t.id })}
                  className={`rounded-xl bg-[#0C0E12] border p-3 text-left cursor-pointer ${
                    settings.themeMode === t.id ? 'border-[#ED4055]' : 'border-white/10'
                  }`}
                >
                  <p className="font-bold text-[#F4F4F5]">{t.label}</p>
                  <p className="text-[10px] text-[#9298A5]">{t.desc}</p>
                </button>
              ))}
            </div>

            <div className="space-y-2 text-xs">
              <span className="text-[#9298A5] block">Accent Highlight Color</span>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onUpdateSettings({ accentColor: c })}
                    className={`w-7 h-7 rounded-lg border cursor-pointer ${
                      settings.accentColor.toLowerCase() === c.toLowerCase()
                        ? 'border-white scale-110'
                        : 'border-white/15'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Accent ${c}`}
                  />
                ))}
                <input
                  type="color"
                  value={settings.accentColor}
                  onChange={(e) => onUpdateSettings({ accentColor: e.target.value })}
                  aria-label="Custom accent hex"
                  className="w-9 h-7 rounded bg-transparent border border-white/15 cursor-pointer"
                />
              </div>
            </div>

            {/* Custom Wallpaper Upload */}
            <div className="rounded-xl bg-[#0C0E12] border border-white/10 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#ED4055]" />
                  <span className="font-bold text-[#F4F4F5]">Custom Launcher Wallpaper</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-lg bg-[#ED4055] text-white font-bold cursor-pointer">
                    Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleUploadWallpaper(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {settings.customBackgroundUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ customBackgroundUrl: null, themeMode: 'dark' })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#20242D] text-[#9298A5] hover:text-[#F4F4F5] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="space-y-1">
                  <span className="text-[#9298A5] flex justify-between">
                    <span>Background Blur</span>
                    <strong className="font-mono-num text-[#F4F4F5]">{settings.backgroundBlur}px</strong>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={settings.backgroundBlur}
                    onChange={(e) => onUpdateSettings({ backgroundBlur: Number(e.target.value) })}
                    className="w-full accent-[#ED4055]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#9298A5] flex justify-between">
                    <span>Background Dimming</span>
                    <strong className="font-mono-num text-[#F4F4F5]">{settings.backgroundDim}%</strong>
                  </span>
                  <input
                    type="range"
                    min={20}
                    max={90}
                    value={settings.backgroundDim}
                    onChange={(e) => onUpdateSettings({ backgroundDim: Number(e.target.value) })}
                    className="w-full accent-[#ED4055]"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
                <span>Compact Layout</span>
                <input
                  type="checkbox"
                  checked={settings.compactMode}
                  onChange={(e) => onUpdateSettings({ compactMode: e.target.checked })}
                  className="accent-[#ED4055]"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
                <span>Reduce Motion</span>
                <input
                  type="checkbox"
                  checked={settings.reduceMotion}
                  onChange={(e) => onUpdateSettings({ reduceMotion: e.target.checked })}
                  className="accent-[#ED4055]"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
                <span>High Contrast Borders</span>
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => onUpdateSettings({ highContrast: e.target.checked })}
                  className="accent-[#ED4055]"
                />
              </label>
            </div>
          </div>
        )}

        {cat === 'java' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#F4F4F5]">Java Runtime &amp; JVM Performance</h3>
            <p className="text-[#9298A5]">
              AscendX automatically picks Eclipse Temurin Java 8 (1.7–1.16), Java 17 (1.17–1.20.4), Java 21 (1.20.5–1.21.11), or Java 25 (Mojang 26.x releases including 26.4).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[#9298A5] block">Default Memory Allocation ({settings.defaultRamMb} MB)</span>
                <input
                  type="range"
                  min={2048}
                  max={16384}
                  step={512}
                  value={settings.defaultRamMb}
                  onChange={(e) => onUpdateSettings({ defaultRamMb: Number(e.target.value) })}
                  className="w-full accent-[#ED4055]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9298A5] block">GC Preset</span>
                <select
                  value={settings.defaultJvmPreset}
                  onChange={(e) =>
                    onUpdateSettings({
                      defaultJvmPreset: e.target.value as ClientSettingsState['defaultJvmPreset'],
                    })
                  }
                  className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5]"
                >
                  <option value="G1GC Balanced">G1GC Balanced</option>
                  <option value="ZGC Low-Latency">ZGC Low-Latency (Java 21/25)</option>
                  <option value="Minimal Flags">Minimal Flags</option>
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[#9298A5] block">Custom JVM Arguments</span>
                <input
                  type="text"
                  value={settings.defaultCustomJvmArgs}
                  onChange={(e) => onUpdateSettings({ defaultCustomJvmArgs: e.target.value })}
                  placeholder="-XX:+AlwaysPreTouch -XX:+UseStringDeduplication"
                  className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 font-mono-num text-[#F4F4F5]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9298A5] block">Game Data Storage Root</span>
                <input
                  type="text"
                  value={settings.gameDataDir}
                  onChange={(e) => onUpdateSettings({ gameDataDir: e.target.value })}
                  className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 font-mono-num text-[#F4F4F5]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9298A5] block">Game Window Resolution</span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={settings.windowWidth}
                    onChange={(e) => onUpdateSettings({ windowWidth: Number(e.target.value) || 1280 })}
                    className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 font-mono-num text-[#F4F4F5]"
                  />
                  <input
                    type="number"
                    value={settings.windowHeight}
                    onChange={(e) => onUpdateSettings({ windowHeight: Number(e.target.value) || 720 })}
                    className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 font-mono-num text-[#F4F4F5]"
                  />
                </div>
              </label>
            </div>
          </div>
        )}

        {cat === 'downloads' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#F4F4F5]">Downloads &amp; Network</h3>
            <label className="block space-y-1">
              <span className="text-[#9298A5] flex justify-between">
                <span>Concurrent Asset Connections</span>
                <strong className="font-mono-num text-[#F4F4F5]">{settings.concurrentDownloads} threads</strong>
              </span>
              <input
                type="range"
                min={2}
                max={12}
                value={settings.concurrentDownloads}
                onChange={(e) => onUpdateSettings({ concurrentDownloads: Number(e.target.value) })}
                className="w-full accent-[#ED4055]"
              />
            </label>
            <p className="text-[#9298A5]">
              All Mojang jars, libraries, and asset indexes are verified against SHA-1 checksums before launch.
            </p>
          </div>
        )}

        {cat === 'discord' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#F4F4F5]">Discord Rich Presence</h3>
            <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
              <span>Enable Native Discord IPC Rich Presence</span>
              <input
                type="checkbox"
                checked={settings.discordRpc}
                onChange={(e) => onUpdateSettings({ discordRpc: e.target.checked })}
                className="accent-[#ED4055]"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/10 p-3 cursor-pointer">
              <span>Display Minecraft Version in Activity</span>
              <input
                type="checkbox"
                checked={settings.discordShowVersion}
                onChange={(e) => onUpdateSettings({ discordShowVersion: e.target.checked })}
                className="accent-[#ED4055]"
              />
            </label>
          </div>
        )}

        {cat === 'logs' && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#ED4055]" />
                <h3 className="text-base font-bold text-[#F4F4F5]">
                  Privacy &amp; Redacted Launch Logs
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(redactedLines.join('\n'));
                      setCopiedLogs(true);
                      setTimeout(() => setCopiedLogs(false), 1600);
                    } catch {
                      // ignore
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#20242D] text-[#F4F4F5] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {copiedLogs ? 'Copied' : 'Copy Redacted'}
                </button>
                <button
                  type="button"
                  onClick={onExportDiagnostics}
                  className="px-3 py-1.5 rounded-lg bg-[#ED4055] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Export Diagnostics
                </button>
              </div>
            </div>

            {crashDetected && (
              <div className="rounded-lg bg-[#ED4055]/15 border border-[#ED4055]/50 p-3 flex items-center gap-2 text-[#F4F4F5]">
                <AlertTriangle className="w-4 h-4 text-[#ED4055] shrink-0" />
                <span>Crash pattern detected in latest log stream. Sensitive access tokens were automatically redacted.</span>
              </div>
            )}

            <pre className="rounded-xl bg-[#0C0E12] border border-white/10 p-3.5 max-h-60 overflow-auto font-mono-num text-[11px] text-[#9298A5] leading-relaxed">
              {redactedLines.length > 0 ? redactedLines.join('\n') : '[AscendX] Ready — launch actions append redacted diagnostics here.'}
            </pre>
          </div>
        )}

        {cat === 'about' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#F4F4F5]">About AscendX Client &amp; Keybinds</h3>
            <p className="text-[#9298A5] leading-relaxed">
              AscendX Client combines a Vulkan 1.3 + OpenGL launcher pipeline, isolated Modrinth instance storage, 3D Minecraft skin wardrobe, real TCP multiplayer ping, and native Windows Setup Wizard delivery.
            </p>
            <div className="rounded-xl bg-[#0C0E12] border border-white/10 divide-y divide-white/[0.06]">
              {[
                ['Command Palette / Search', 'Ctrl + K'],
                ['Close Active Dialog', 'Escape'],
                ['Reset 3D Skin Camera', 'Double-Click Stage'],
                ['In-Game Zoom / Freelook', 'C / V'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[#9298A5]">{k}</span>
                  <kbd className="px-2 py-0.5 rounded bg-[#20242D] text-[#F4F4F5] font-mono-num text-[11px]">
                    {v}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
