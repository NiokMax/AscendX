import { useState } from 'react';
import {
  Bell,
  Eye,
  Heart,
  Plus,
  Save,
  ThumbsUp,
  Trash2,
  Tv,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CARDS, MEDIA_ASSETS } from '../../data/ascendxData';
import type { HudPresetRecord } from '../../context/AscendXContext';
import type { SkinPresetId } from '../MinecraftAvatar';
import {
  computeGoalProgress,
  type BuiltInClientMod,
  type CreatorModeConfig,
  type RendererBackend,
  type SoundPresetId,
} from '../../utils/clientLogic';
import { SOUND_PRESETS, playCreatorSound } from '../../utils/soundEffects';

interface CreatorModeTabProps {
  config: CreatorModeConfig;
  onChangeConfig: (updater: (prev: CreatorModeConfig) => CreatorModeConfig) => void;
  builtInMods: BuiltInClientMod[];
  renderer: RendererBackend;
  selectedVersion: string;
  selectedSkin: SkinPresetId;
  hudPresets: HudPresetRecord[];
  onSaveCloudPreset: (name: string) => Promise<boolean>;
  onLoadCloudPreset: (preset: HudPresetRecord) => void;
  onDeleteCloudPreset: (id: string) => Promise<void>;
}

const SAMPLE_CHAT = [
  {
    platform: 'Twitch' as const,
    key: 'twitch' as const,
    color: '#A78BFA',
    user: 'SoraKitsune',
    cardId: 'mizuki',
    msg: 'Vulkan 1.3 frame pacing looks crisp today!',
  },
  {
    platform: 'YouTube' as const,
    key: 'youtube' as const,
    color: '#ED4055',
    user: 'KaedeBuilds',
    cardId: 'ren',
    msg: 'Sub goal is almost reached — keep going!',
  },
  {
    platform: 'Kick' as const,
    key: 'kick' as const,
    color: '#22C55E',
    user: 'TakuPvP',
    cardId: 'akiro',
    msg: 'Exported the 26.4 Fabric profile!',
  },
];

function SwitchRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0C0E12] border border-white/[0.08] px-3 py-2">
      <span className="text-xs text-[#F4F4F5] truncate">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
          checked ? 'bg-[#ED4055] justify-end' : 'bg-[#20242D] justify-start'
        }`}
      >
        <span className="w-4 h-4 rounded-full bg-white block" />
      </button>
    </div>
  );
}

export function CreatorModeTab({
  config,
  onChangeConfig,
  builtInMods,
  renderer,
  selectedVersion,
  hudPresets,
  onSaveCloudPreset,
  onLoadCloudPreset,
  onDeleteCloudPreset,
}: CreatorModeTabProps) {
  const [liveAlert, setLiveAlert] = useState('Stream Alert Audio Preview Ready');
  const [customAnnouncement, setCustomAnnouncement] = useState('');
  const [presetName, setPresetName] = useState('');
  const [alertPulseKey, setAlertPulseKey] = useState(0);

  const getAvatarUrl = (cardId: string) =>
    CARDS.find((c) => c.id === cardId)?.image ?? MEDIA_ASSETS.logo;

  const goalStats = computeGoalProgress(config.goal.current, config.goal.target);
  const visibleChat = SAMPLE_CHAT.filter((line) => config.platforms[line.key]);
  const hasKeystrokes = builtInMods.some((m) => m.id === 'keystrokes' && m.enabled);
  const hasCoords = builtInMods.some((m) => m.id === 'coordinates' && m.enabled);
  const hasCps = builtInMods.some((m) => m.id === 'cps-counter' && m.enabled);
  const hasSprint = builtInMods.some((m) => m.id === 'togglesprint' && m.enabled);

  const fireAnnouncement = (
    message: string,
    eventType: keyof CreatorModeConfig['audio']['events'],
  ) => {
    setLiveAlert(message);
    setAlertPulseKey((k) => k + 1);
    const eventAllowed = config.audio.events[eventType];
    playCreatorSound(
      config.audio.soundPreset,
      config.audio.volume,
      config.audio.masterEnabled && eventAllowed,
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Stream HUD Overlay Preview */}
      <div className="lg:col-span-7 space-y-4">
        <div
          className="relative rounded-xl overflow-hidden border border-white/[0.1] min-h-[430px] p-5 flex flex-col justify-between bg-cover bg-center"
          style={{ backgroundImage: `url(${MEDIA_ASSETS.minecraftWorld})` }}
        >
          <div className="absolute inset-0 bg-[#0C0E12]/45 pointer-events-none" />

          {/* Top Bar */}
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-2.5">
            <div className="rounded-lg bg-[#0C0E12]/90 border border-white/12 px-3 py-1.5 font-mono-num text-xs flex flex-wrap items-center gap-2">
              <span className="text-[#22C55E] font-bold">
                {renderer === 'vulkan' ? 'Vulkan 1.3 Preview' : 'OpenGL 4.6 Preview'}
              </span>
              <span className="text-white/25">|</span>
              <span className="text-[#F4F4F5]">{selectedVersion}</span>
              {config.showTimer && (
                <>
                  <span className="text-white/25">|</span>
                  <span style={{ color: config.accentColor }}>LIVE OVERLAY</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {config.showViews && (
                <div className="rounded-lg bg-[#0C0E12]/90 border border-white/12 px-3 py-1.5 font-mono-num text-xs flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" style={{ color: config.accentColor }} />
                  <span className="text-[#F4F4F5] font-bold">
                    {config.counters.views.toLocaleString()}
                  </span>
                  <span className="text-[#9298A5] text-[10px]">VIEWS</span>
                </div>
              )}
              {config.showSubs && (
                <div className="rounded-lg bg-[#0C0E12]/90 border border-white/12 px-3 py-1.5 font-mono-num text-xs flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span className="text-[#F4F4F5] font-bold">
                    {config.counters.subs.toLocaleString()}
                  </span>
                  <span className="text-[#9298A5] text-[10px]">SUBS</span>
                </div>
              )}
              {config.showLikes && (
                <div className="rounded-lg bg-[#0C0E12]/90 border border-white/12 px-3 py-1.5 font-mono-num text-xs flex items-center gap-1.5">
                  <ThumbsUp className="w-3.5 h-3.5 text-[#22C55E]" />
                  <span className="text-[#F4F4F5] font-bold">
                    {config.counters.likes.toLocaleString()}
                  </span>
                  <span className="text-[#9298A5] text-[10px]">LIKES</span>
                </div>
              )}
            </div>
          </div>

          {/* Center HUD + Alert */}
          <div className="relative z-10 flex items-center justify-between gap-4 my-4">
            {config.showClientModsOnHud ? (
              <div className="space-y-2 text-[10px] font-mono-num">
                {hasCoords && (
                  <div className="rounded-lg bg-[#0C0E12]/88 border border-white/12 px-2.5 py-1.5 text-[#F4F4F5]">
                    XYZ: <strong>-248 / 71 / 814</strong> · Cherry Grove
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {hasKeystrokes && (
                    <div className="rounded-lg bg-[#0C0E12]/88 border border-white/12 p-1.5 grid grid-cols-3 gap-1 w-20 text-center text-[9px] font-bold">
                      <span />
                      <span
                        className="rounded py-0.5 text-white"
                        style={{ backgroundColor: config.accentColor }}
                      >
                        W
                      </span>
                      <span />
                      <span className="rounded bg-white/10 py-0.5 text-white">A</span>
                      <span className="rounded bg-white/10 py-0.5 text-white">S</span>
                      <span className="rounded bg-white/10 py-0.5 text-white">D</span>
                    </div>
                  )}
                  <div className="space-y-1">
                    {hasCps && (
                      <div className="rounded bg-[#0C0E12]/88 border border-white/12 px-2 py-0.5 text-white">
                        CPS Overlay
                      </div>
                    )}
                    {hasSprint && (
                      <div className="rounded bg-[#0C0E12]/88 border border-white/12 px-2 py-0.5 text-[#22C55E]">
                        [Sprint Toggled]
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div />
            )}

            {config.showAnnouncements && config.hudMode !== 'focus' && (
              <div
                key={alertPulseKey}
                className="rounded-xl bg-[#0C0E12]/92 border px-4 py-2.5 text-xs font-semibold text-[#F4F4F5] flex items-center gap-2.5 shadow-xl max-w-sm"
                style={{ borderColor: `${config.accentColor}99` }}
              >
                <Bell className="w-4 h-4 shrink-0" style={{ color: config.accentColor }} />
                <span>{liveAlert}</span>
                {config.audio.masterEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#9298A5] shrink-0" />
                )}
              </div>
            )}
          </div>

          {/* Bottom Unified Chat & Goal */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            {config.showChat && config.hudMode !== 'focus' ? (
              <div className="sm:col-span-7 rounded-xl bg-[#0C0E12]/90 border border-white/12 p-3 space-y-2 text-xs">
                {visibleChat.length === 0 ? (
                  <p className="text-[11px] text-[#9298A5]">
                    Enable at least one platform to preview multi-chat formatting.
                  </p>
                ) : (
                  visibleChat.map((line) => (
                    <div key={line.user} className="flex items-center gap-2 leading-snug">
                      <img
                        src={getAvatarUrl(line.cardId)}
                        alt=""
                        className="w-5 h-5 rounded-full object-cover object-top border border-white/20 shrink-0"
                      />
                      <p className="min-w-0 truncate">
                        <span
                          className="font-mono-num font-bold mr-1.5"
                          style={{ color: line.color }}
                        >
                          [{line.platform}]
                        </span>
                        <span className="font-bold text-[#F4F4F5] mr-1">{line.user}:</span>
                        <span className="text-[#9298A5]">{line.msg}</span>
                      </p>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="sm:col-span-7" />
            )}

            {config.showGoal && (
              <div className="sm:col-span-5 rounded-xl bg-[#0C0E12]/90 border border-white/12 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#F4F4F5] truncate">{config.goal.title}</span>
                  <span className="font-mono-num shrink-0" style={{ color: config.accentColor }}>
                    {config.goal.current} / {config.goal.target} {config.goal.metric}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#20242D] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${goalStats.pct}%`, backgroundColor: config.accentColor }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono-num text-[#9298A5]">
                  <span>{goalStats.pct}% complete</span>
                  <span>{goalStats.reached ? 'Goal reached' : `${goalStats.remaining} left`}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Event Test Strip */}
        <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9298A5]">
              Test Overlay Events &amp; Chimes
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextSubs = config.counters.subs + 1;
                  const nextGoal = config.goal.metric === 'Subs' ? config.goal.current + 1 : config.goal.current;
                  onChangeConfig((p) => ({
                    ...p,
                    counters: { ...p.counters, subs: nextSubs },
                    goal: { ...p.goal, current: nextGoal },
                  }));
                  fireAnnouncement(
                    nextGoal >= config.goal.target
                      ? `Goal reached: ${config.goal.title}!`
                      : `New Subscriber #${nextSubs}!`,
                    nextGoal >= config.goal.target ? 'goalReached' : 'subAlert',
                  );
                }}
                className="px-3 py-1.5 rounded-lg bg-[#ED4055]/15 border border-[#ED4055]/50 text-xs font-bold text-[#F4F4F5] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#ED4055]" />
                +1 Sub
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig((p) => ({
                    ...p,
                    counters: { ...p.counters, likes: p.counters.likes + 25 },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#20242D] border border-white/10 text-xs text-[#22C55E] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5" />
                +25 Likes
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig((p) => ({
                    ...p,
                    counters: { ...p.counters, views: p.counters.views + 50 },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#20242D] border border-white/10 text-xs text-[#60A5FA] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Tv className="w-3.5 h-3.5" />
                +50 Views
              </button>
            </div>
          </div>

          <form
            className="flex flex-wrap sm:flex-nowrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = customAnnouncement.trim() || 'Stream Announcement: Boss Raid starting!';
              fireAnnouncement(text, 'donationAlert');
              setCustomAnnouncement('');
            }}
          >
            <input
              type="text"
              value={customAnnouncement}
              onChange={(e) => setCustomAnnouncement(e.target.value)}
              placeholder="Custom announcement message..."
              className="flex-1 min-w-0 rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-xs text-[#F4F4F5]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#ED4055] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Bell className="w-3.5 h-3.5" />
              Announce
            </button>
          </form>
        </div>
      </div>

      {/* Right: HUD Configuration */}
      <div className="lg:col-span-5 rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#9298A5]">HUD Mode</p>
          <div className="grid grid-cols-3 gap-2">
            {(['stream', 'focus', 'multi-chat'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeConfig((p) => ({ ...p, hudMode: m }))}
                className={`py-2 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                  config.hudMode === m
                    ? 'bg-[#ED4055]/18 border-[#ED4055] text-[#F4F4F5]'
                    : 'bg-[#0C0E12] border-white/10 text-[#9298A5]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#9298A5]">
            Overlay Modules
          </p>
          <div className="grid grid-cols-2 gap-2">
            <SwitchRow
              label="Multi-Chat Feed"
              checked={config.showChat}
              onToggle={() => onChangeConfig((p) => ({ ...p, showChat: !p.showChat }))}
            />
            <SwitchRow
              label="Live Viewers"
              checked={config.showViews}
              onToggle={() => onChangeConfig((p) => ({ ...p, showViews: !p.showViews }))}
            />
            <SwitchRow
              label="Subscribers"
              checked={config.showSubs}
              onToggle={() => onChangeConfig((p) => ({ ...p, showSubs: !p.showSubs }))}
            />
            <SwitchRow
              label="Likes Counter"
              checked={config.showLikes}
              onToggle={() => onChangeConfig((p) => ({ ...p, showLikes: !p.showLikes }))}
            />
            <SwitchRow
              label="Session Timer"
              checked={config.showTimer}
              onToggle={() => onChangeConfig((p) => ({ ...p, showTimer: !p.showTimer }))}
            />
            <SwitchRow
              label="Goal Progress"
              checked={config.showGoal}
              onToggle={() => onChangeConfig((p) => ({ ...p, showGoal: !p.showGoal }))}
            />
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-white/[0.08]">
          <p className="text-xs font-bold uppercase tracking-wider text-[#9298A5]">
            Goal &amp; Audio Alerts
          </p>
          <input
            type="text"
            value={config.goal.title}
            onChange={(e) =>
              onChangeConfig((p) => ({ ...p, goal: { ...p.goal, title: e.target.value } }))
            }
            aria-label="Goal title"
            className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-xs text-[#F4F4F5]"
          />
          <div className="grid grid-cols-3 gap-2 text-xs">
            <select
              value={config.goal.metric}
              onChange={(e) =>
                onChangeConfig((p) => ({
                  ...p,
                  goal: { ...p.goal, metric: e.target.value as CreatorModeConfig['goal']['metric'] },
                }))
              }
              className="rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 text-[#F4F4F5]"
            >
              <option value="Subs">Subs</option>
              <option value="Followers">Followers</option>
              <option value="Likes">Likes</option>
              <option value="Donations">Donations</option>
            </select>
            <input
              type="number"
              min={0}
              value={config.goal.current}
              onChange={(e) =>
                onChangeConfig((p) => ({
                  ...p,
                  goal: { ...p.goal, current: Math.max(0, Number(e.target.value) || 0) },
                }))
              }
              className="rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 font-mono-num text-[#F4F4F5]"
            />
            <input
              type="number"
              min={1}
              value={config.goal.target}
              onChange={(e) =>
                onChangeConfig((p) => ({
                  ...p,
                  goal: { ...p.goal, target: Math.max(1, Number(e.target.value) || 1) },
                }))
              }
              className="rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 font-mono-num text-[#F4F4F5]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <select
              value={config.audio.soundPreset}
              onChange={(e) =>
                onChangeConfig((p) => ({
                  ...p,
                  audio: { ...p.audio, soundPreset: e.target.value as SoundPresetId },
                }))
              }
              className="rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 text-[#F4F4F5]"
            >
              {SOUND_PRESETS.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => playCreatorSound(config.audio.soundPreset, config.audio.volume, true)}
              className="rounded-lg bg-[#20242D] border border-white/10 text-xs font-bold text-[#22C55E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Test Chime
            </button>
          </div>
        </div>

        {/* Cloud Preset Save */}
        <form
          className="flex items-center gap-2 pt-2 border-t border-white/[0.08]"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await onSaveCloudPreset(presetName);
            if (ok) setPresetName('');
          }}
        >
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Preset name (e.g. SMP Live)"
            className="flex-1 rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-xs text-[#F4F4F5]"
            required
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#ED4055] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
        </form>

        {hudPresets.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
            {hudPresets.map((p) => (
              <div
                key={p.id}
                className="rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onLoadCloudPreset(p)}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <p className="text-xs font-bold text-[#F4F4F5] truncate">{p.name}</p>
                  <p className="font-mono-num text-[10px] text-[#9298A5] uppercase">
                    {p.mode} · {p.skinPreset}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteCloudPreset(p.id)}
                  aria-label={`Delete preset ${p.name}`}
                  className="p-1.5 text-[#9298A5] hover:text-[#ED4055] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
