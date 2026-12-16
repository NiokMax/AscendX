import { useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Copy,
  Globe,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  generateBrowserOfflineUuid,
  isValidMinecraftUsername,
  type AccountMode,
  type CameraPreset,
  type ClientInstance,
  type CosmeticLoadout,
  type MinecraftAccount,
  type SkinAnimationMode,
  type SkinLayerState,
} from '../../utils/clientLogic';
import { buildApiUrl } from '../../utils/apiBase';
import { SkinViewer3D } from './SkinViewer3D';

interface ProfileTabProps {
  accounts: MinecraftAccount[];
  activeAccount: MinecraftAccount;
  layers: SkinLayerState;
  cosmetics: CosmeticLoadout;
  instances: ClientInstance[];
  onSelectAccount: (id: string) => void;
  onAddAccount: (acc: MinecraftAccount) => void;
  onRemoveAccount: (id: string) => void;
  onSyncOnlineSkin: (acc: MinecraftAccount) => Promise<string>;
  onResetDefaultSkin: (id: string, style: 'steve' | 'alex') => void;
}

export function ProfileTab({
  accounts,
  activeAccount,
  layers,
  cosmetics,
  instances,
  onSelectAccount,
  onAddAccount,
  onRemoveAccount,
  onSyncOnlineSkin,
  onResetDefaultSkin,
}: ProfileTabProps) {
  const [anim, setAnim] = useState<SkinAnimationMode>(cosmetics.emote);
  const [cam, setCam] = useState<CameraPreset>('full');
  const [autoRotate, setAutoRotate] = useState(true);
  const [copiedUuid, setCopiedUuid] = useState(false);

  const [newName, setNewName] = useState('');
  const [newMode, setNewMode] = useState<AccountMode>('offline');
  const [newDefaultSkin, setNewDefaultSkin] = useState<'steve' | 'alex'>('steve');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalPlaytimeMin = instances.reduce((acc, i) => acc + i.playtimeMinutes, 0);
  const hours = Math.floor(totalPlaytimeMin / 60);
  const mins = totalPlaytimeMin % 60;

  const handleCopyUuid = async () => {
    try {
      await navigator.clipboard.writeText(activeAccount.uuid);
      setCopiedUuid(true);
      setTimeout(() => setCopiedUuid(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!isValidMinecraftUsername(trimmed)) {
      setFeedback('Username must be 3–16 valid characters (letters, numbers, underscores).');
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      let mode: AccountMode = newMode;
      let uuid = generateBrowserOfflineUuid(trimmed);
      let skinUrl: string | undefined;
      let capeUrl: string | undefined;
      let skinPreset: MinecraftAccount['skinPreset'] = newDefaultSkin;
      let modelType: 'classic' | 'slim' = newDefaultSkin === 'alex' ? 'slim' : 'classic';
      let note = `Created local offline profile "${trimmed}" (${modelType === 'slim' ? 'Alex' : 'Steve'} fallback).`;

      // Check Mojang profile if online mode selected, or auto-enrich local IGN skin if registered on Mojang
      const res = await fetch(buildApiUrl(`/api/minecraft/profile/${encodeURIComponent(trimmed)}`));
      if (res.ok) {
        const data = (await res.json()) as {
          foundOnline?: boolean;
          username?: string;
          onlineUuid?: string | null;
          offlineUuid?: string;
          modelType?: 'classic' | 'slim';
          skinDataUrl?: string | null;
          capeDataUrl?: string | null;
        };
        if (data.foundOnline && data.onlineUuid) {
          if (newMode === 'online') {
            uuid = data.onlineUuid;
            note = `Verified Mojang IGN "${data.username || trimmed}" · Live skin & UUID loaded.`;
          } else {
            note = `Added offline profile "${trimmed}" and fetched matching Mojang skin texture.`;
          }
          modelType = data.modelType === 'slim' ? 'slim' : 'classic';
          if (data.skinDataUrl) {
            skinUrl = data.skinDataUrl;
            skinPreset = 'custom';
          }
          if (data.capeDataUrl) {
            capeUrl = data.capeDataUrl;
          }
        } else if (newMode === 'online') {
          mode = 'offline';
          uuid = data.offlineUuid || uuid;
          note = `No Mojang account found for "${trimmed}" — added as Offline local profile with ${newDefaultSkin.toUpperCase()} skin.`;
        }
      }

      onAddAccount({
        id: `acc-${mode}-${Date.now()}`,
        username: trimmed,
        mode,
        uuid,
        skinPreset,
        skinUrl,
        capeUrl,
        modelType,
        capeEquipped: Boolean(capeUrl),
        lastUsedAt: new Date().toISOString().slice(0, 10),
      });
      setNewName('');
      setFeedback(note);
    } catch {
      setFeedback('Profile lookup unavailable; added local offline profile with default skin.');
      onAddAccount({
        id: `acc-offline-${Date.now()}`,
        username: trimmed,
        mode: 'offline',
        uuid: generateBrowserOfflineUuid(trimmed),
        skinPreset: newDefaultSkin,
        modelType: newDefaultSkin === 'alex' ? 'slim' : 'classic',
        capeEquipped: false,
        lastUsedAt: new Date().toISOString().slice(0, 10),
      });
      setNewName('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* FastClient / LabyMod-inspired Profile Banner */}
      <div className="rounded-2xl bg-[#15181F] border border-white/[0.08] overflow-hidden">
        <div
          className="h-28 w-full relative"
          style={{
            background:
              'linear-gradient(120deg, rgba(237,64,85,0.28) 0%, rgba(21,24,31,0.95) 55%, rgba(56,189,248,0.16) 100%)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#15181F] via-transparent to-transparent" />
        </div>

        <div className="px-6 pb-6 -mt-10 relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex items-end gap-4 min-w-0">
            <div className="w-20 h-20 rounded-2xl bg-[#0C0E12] border-2 border-[#ED4055] flex items-center justify-center font-display text-3xl text-[#F4F4F5] shrink-0 shadow-xl">
              {activeAccount.username.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 pb-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold text-[#F4F4F5] truncate">
                  {activeAccount.username}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    activeAccount.mode === 'online'
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : 'bg-[#20242D] text-[#9298A5]'
                  }`}
                >
                  {activeAccount.mode === 'online' ? 'Mojang Profile Lookup' : 'Local Offline Profile'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num text-[#9298A5]">
                <span className="truncate max-w-[290px]">{activeAccount.uuid}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyUuid()}
                  className="px-2 py-0.5 rounded bg-[#20242D] hover:bg-[#2a2f3a] text-[#F4F4F5] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedUuid ? <Check className="w-3 h-3 text-[#22C55E]" /> : <Copy className="w-3 h-3" />}
                  {copiedUuid ? 'Copied' : 'Copy UUID'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const msg = await onSyncOnlineSkin(activeAccount);
                setFeedback(msg);
                setBusy(false);
              }}
              className="px-3.5 py-2 rounded-lg bg-[#20242D] hover:bg-[#2a2f3a] border border-white/10 text-xs font-bold text-[#F4F4F5] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#ED4055] ${busy ? 'animate-spin' : ''}`} />
              Fetch Mojang Skin
            </button>
            <button
              type="button"
              onClick={() => onResetDefaultSkin(activeAccount.id, 'steve')}
              className="px-3 py-2 rounded-lg bg-[#0C0E12] border border-white/10 text-xs text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
            >
              Default Steve
            </button>
            <button
              type="button"
              onClick={() => onResetDefaultSkin(activeAccount.id, 'alex')}
              className="px-3 py-2 rounded-lg bg-[#0C0E12] border border-white/10 text-xs text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
            >
              Default Alex
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Full 3D Character & Pose Controls */}
        <div className="lg:col-span-5 rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F4F4F5]">Live 3D Character Preview</h3>
            <span className="text-[11px] font-mono-num text-[#9298A5]">
              {activeAccount.modelType === 'slim' ? '3px Slim' : '4px Classic'}
            </span>
          </div>

          <div className="rounded-xl bg-[#0C0E12] border border-white/[0.07] p-2">
            <SkinViewer3D
              skinUrl={activeAccount.skinUrl}
              capeUrl={activeAccount.capeUrl}
              defaultStyle={activeAccount.skinPreset === 'alex' ? 'alex' : 'steve'}
              modelType={activeAccount.modelType}
              layers={layers}
              cosmetics={cosmetics}
              animation={anim}
              cameraPreset={cam}
              autoRotate={autoRotate}
              lighting="studio"
              heightClassName="h-[360px]"
              showControlsBar
              onChangeAnimation={setAnim}
              onChangeCamera={setCam}
              onToggleAutoRotate={() => setAutoRotate((a) => !a)}
            />
          </div>
        </div>

        {/* Right: Account Vault + Stats & Local Milestones */}
        <div className="lg:col-span-7 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9298A5]">
                <Clock className="w-3.5 h-3.5 text-[#ED4055]" />
                Local Studio Time
              </div>
              <p className="font-mono-num text-xl font-bold text-[#F4F4F5]">
                {hours}h {mins}m
              </p>
            </div>
            <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9298A5]">
                <Award className="w-3.5 h-3.5 text-[#22C55E]" />
                Saved Instances
              </div>
              <p className="font-mono-num text-xl font-bold text-[#F4F4F5]">{instances.length}</p>
            </div>
            <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9298A5]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
                Account Mode
              </div>
              <p className="text-sm font-bold text-[#F4F4F5]">
                {activeAccount.mode === 'online' ? 'Mojang Lookup' : 'Offline UUID v3'}
              </p>
            </div>
          </div>

          {/* Account Switcher & Add Form */}
          <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#F4F4F5]">Account Switcher</h3>
              <span className="text-[11px] font-mono-num text-[#9298A5]">
                {accounts.length} profile(s)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {accounts.map((acc) => {
                const selected = acc.id === activeAccount.id;
                return (
                  <div
                    key={acc.id}
                    className={`rounded-lg bg-[#0C0E12] border p-3 flex items-center justify-between gap-2 ${
                      selected ? 'border-[#ED4055]' : 'border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectAccount(acc.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded bg-[#20242D] flex items-center justify-center shrink-0">
                        {acc.mode === 'online' ? (
                          <Globe className="w-4 h-4 text-[#22C55E]" />
                        ) : (
                          <HardDrive className="w-4 h-4 text-[#ED4055]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#F4F4F5] truncate">{acc.username}</p>
                        <p className="text-[10px] font-mono-num text-[#9298A5] uppercase">
                          {acc.mode} · {acc.modelType}
                        </p>
                      </div>
                    </button>
                    {accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveAccount(acc.id)}
                        aria-label={`Delete ${acc.username}`}
                        className="p-1.5 text-[#9298A5] hover:text-[#ED4055] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleCreateAccount} className="pt-3 border-t border-white/[0.08] space-y-3">
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setNewMode('offline')}
                  className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                    newMode === 'offline'
                      ? 'bg-[#ED4055]/18 border-[#ED4055] text-[#F4F4F5]'
                      : 'bg-[#0C0E12] border-white/10 text-[#9298A5]'
                  }`}
                >
                  Offline Local Profile
                </button>
                <button
                  type="button"
                  onClick={() => setNewMode('online')}
                  className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                    newMode === 'online'
                      ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#F4F4F5]'
                      : 'bg-[#0C0E12] border-white/10 text-[#9298A5]'
                  }`}
                >
                  Online Mojang Lookup
                </button>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  type="text"
                  maxLength={16}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Minecraft username (3–16 chars)..."
                  className="flex-1 min-w-0 rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-xs text-[#F4F4F5]"
                  required
                />
                <select
                  value={newDefaultSkin}
                  onChange={(e) => setNewDefaultSkin(e.target.value as 'steve' | 'alex')}
                  aria-label="Fallback default skin"
                  className="rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 text-xs text-[#F4F4F5]"
                >
                  <option value="steve">Fallback: Steve</option>
                  <option value="alex">Fallback: Alex</option>
                </select>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {busy ? 'Checking...' : 'Add'}
                </button>
              </div>

              {feedback && (
                <p className="text-xs text-[#22C55E]">{feedback}</p>
              )}

              <p className="text-[11px] text-[#9298A5]">
                Note: Official Microsoft MSA OAuth Device Code sign-in runs inside the native Windows desktop launcher when joining online-mode servers; this web workspace looks up public Mojang textures cleanly without storing credentials.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
