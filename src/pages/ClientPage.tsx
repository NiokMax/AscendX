import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  Download,
  Maximize2,
  Save,
  Trash2,
  Tv,
  X,
} from '../lib/lucideIcons';
import {
  CARDS,
  CLIENT_FEATURES,
  LAUNCHER_CAPTURES,
  MEDIA_ASSETS,
} from '../data/ascendxData';
import type { PageRoute } from '../components/Navbar';
import { useAscendX, type HudPresetRecord } from '../context/AscendXContext';
import { MinecraftAvatar, type SkinPresetId } from '../components/MinecraftAvatar';
import {
  EDITORIAL_EASE,
  ParallaxHeroBackdrop,
  ScrollReveal,
} from '../components/MotionPrimitives';

interface ClientPageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenGuide: (slug: string) => void;
}

const SAMPLE_CHAT = [
  {
    platform: 'Twitch',
    color: '#c79bff',
    user: 'SoraKitsune',
    cardId: 'mizuki',
    msg: 'Those Moon Court shaders look buttery!',
  },
  {
    platform: 'YouTube',
    color: '#ff7b9c',
    user: 'KaedeBuilds',
    cardId: 'ren',
    msg: '240 FPS while recording AV1 is wild',
  },
  {
    platform: 'Kick',
    color: '#80dfbd',
    user: 'TakuPvP',
    cardId: 'akiro',
    msg: 'Drop the Fabric modpack code in Discord!',
  },
];

export function ClientPage({ onNavigate, onOpenGuide }: ClientPageProps) {
  const { hudPresets, saveHudPreset, deleteHudPreset, reduceMotion } = useAscendX();

  const [selectedSkin, setSelectedSkin] = useState<SkinPresetId>('rose');
  const [hudMode, setHudMode] = useState<'stream' | 'focus' | 'multi-chat'>('stream');
  const [showChat, setShowChat] = useState(true);
  const [showViewers, setShowViewers] = useState(true);
  const [showTimer, setShowTimer] = useState(true);
  const [showGoal, setShowGoal] = useState(true);
  const [showLatestEvent, setShowLatestEvent] = useState(true);
  const [accentColor, setAccentColor] = useState('#ff87b2');
  const [presetName, setPresetName] = useState('');
  const [liveAlert, setLiveAlert] = useState<string>('MiraLantern subscribed for 6 months!');

  const [activeShotIdx, setActiveShotIdx] = useState(0);
  const [lightboxShotIdx, setLightboxShotIdx] = useState<number | null>(null);

  const activeCapture = LAUNCHER_CAPTURES[activeShotIdx] ?? LAUNCHER_CAPTURES[0];

  const applyPreset = (p: HudPresetRecord) => {
    setHudMode(p.mode);
    setShowChat(p.showChat);
    setShowViewers(p.showViewers);
    setShowTimer(p.showTimer);
    setShowGoal(p.showGoal);
    setShowLatestEvent(p.showLatestEvent);
    setSelectedSkin(p.skinPreset);
    setAccentColor(p.accentColor);
  };

  const getAvatarUrl = (cardId: string) =>
    CARDS.find((c) => c.id === cardId)?.image ?? MEDIA_ASSETS.logo;

  return (
    <div>
      {/* Dusk Forest Parallax Hero + 3D Skin Turntable */}
      <section className="relative overflow-hidden border-b border-white/10">
        <ParallaxHeroBackdrop
          imageUrl={MEDIA_ASSETS.clientForest}
          opacityClass="opacity-92"
          positionClass="bg-center"
          disabled={reduceMotion}
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#100d19]/96 via-[#100d19]/80 to-[#100d19]/30 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1240px] mx-auto px-5 sm:px-8 py-16 sm:py-22 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
              className="ax-kicker-violet"
            >
              Rust Desktop Launcher · Minecraft Java Edition 1.21.11
            </motion.p>
            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: EDITORIAL_EASE }}
              className="font-display text-5xl sm:text-6xl lg:text-7xl text-white leading-[0.9]"
            >
              MINECRAFT.
              <br />
              <span className="text-[#b8a4ff]">REIMAGINED.</span>
            </motion.h1>
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: EDITORIAL_EASE }}
              className="text-sm sm:text-base text-[#e6dff2] leading-relaxed max-w-xl"
            >
              Built in Rust to stay under 40 MB idle, manage Temurin Java 21 automatically,
              resolve Modrinth dependencies, and bring Twitch, YouTube &amp; Kick Creator Mode
              overlays directly into OpenGL.
            </motion.p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('downloads')}
                className="ax-btn-violet px-6 py-3 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Join Early Access
              </button>
              <button
                type="button"
                onClick={() => onOpenGuide('getting-started')}
                className="ax-btn-outline px-5 py-3 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                Read Setup Guide
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 ax-surface rounded-2xl p-6 flex flex-col items-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#b8a4ff] mb-1">
              3D Skin Studio Turntable
            </p>
            <MinecraftAvatar selectedSkin={selectedSkin} onSelectSkin={setSelectedSkin} />
          </div>
        </div>
      </section>

      {/* Interactive Creator Mode HUD Simulator with Real Minecraft Gameplay Backdrop */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16">
        <ScrollReveal disabled={reduceMotion}>
          <div className="mb-7">
            <p className="ax-kicker">Interactive Simulator</p>
            <h2 className="mt-1.5 font-display text-4xl sm:text-5xl text-white">
              Creator Mode HUD &amp; Cloud Preset Sync
            </h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Simulated Game Screen using real world_63150c2f.webp gameplay capture */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className="relative rounded-2xl overflow-hidden border border-white/15 min-h-[390px] p-5 flex flex-col justify-between bg-cover bg-center shadow-2xl"
              style={{ backgroundImage: `url(${MEDIA_ASSETS.minecraftWorld})` }}
            >
              <div className="absolute inset-0 bg-[#0d0917]/30 pointer-events-none" />

              {/* Top HUD Row */}
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="rounded-xl bg-[#100d19]/85 backdrop-blur-md border border-white/15 px-3.5 py-2 font-mono-num text-xs shadow-lg">
                  <span className="text-[#80dfbd] font-bold">240 FPS</span>
                  <span className="text-white/30 mx-2">|</span>
                  <span className="text-white">14ms</span>
                  {showTimer && (
                    <>
                      <span className="text-white/30 mx-2">|</span>
                      <span style={{ color: accentColor }}>01:42:18 LIVE</span>
                    </>
                  )}
                </div>

                {showViewers && (
                  <div className="rounded-xl bg-[#100d19]/85 backdrop-blur-md border border-white/15 px-3.5 py-2 font-mono-num text-xs flex items-center gap-2 shadow-lg">
                    <Tv className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    <span className="text-white font-bold">1,428 viewers</span>
                    <span className="text-[#a99ec0] uppercase text-[10px]">{hudMode}</span>
                  </div>
                )}
              </div>

              {/* Alert Toast */}
              {showLatestEvent && hudMode !== 'focus' && (
                <div
                  className="relative z-10 self-center rounded-xl bg-[#100d19]/92 backdrop-blur-md border px-4 py-2.5 text-xs font-semibold text-white flex items-center gap-2 shadow-xl"
                  style={{ borderColor: `${accentColor}99` }}
                >
                  <Bell className="w-4 h-4" style={{ color: accentColor }} />
                  <span>{liveAlert}</span>
                </div>
              )}

              {/* Bottom Chat & Sub Goal */}
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                {showChat && hudMode !== 'focus' ? (
                  <div className="sm:col-span-8 rounded-xl bg-[#100d19]/88 backdrop-blur-md border border-white/15 p-3 space-y-2 text-xs shadow-lg">
                    {SAMPLE_CHAT.map((line) => (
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
                          <span className="font-bold text-white mr-1">{line.user}:</span>
                          <span className="text-[#e6dff2]">{line.msg}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="sm:col-span-8" />
                )}

                {showGoal && (
                  <div className="sm:col-span-4 rounded-xl bg-[#100d19]/88 backdrop-blur-md border border-white/15 p-3 space-y-1.5 shadow-lg">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-white">Sub Goal</span>
                      <span className="font-mono-num" style={{ color: accentColor }}>
                        82 / 100
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/12 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: '82%', backgroundColor: accentColor }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                'MiraLantern subscribed for 6 months!',
                'TakuPvP raided with 84 viewers!',
                'KaedeBuilds gifted 5 subs!',
              ].map((msg) => (
                <button
                  key={msg}
                  type="button"
                  onClick={() => setLiveAlert(msg)}
                  className="px-3 py-1.5 rounded-lg bg-[#171226] border border-white/12 text-xs text-[#cfc8de] hover:text-white cursor-pointer"
                >
                  Trigger: {msg.split(' ')[0]} Alert
                </button>
              ))}
            </div>
          </div>

          {/* Controls & Cloud Presets */}
          <div className="lg:col-span-5 ax-surface rounded-2xl p-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#b8adc9]">HUD Mode</p>
              <div className="grid grid-cols-3 gap-2">
                {(['stream', 'focus', 'multi-chat'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setHudMode(m)}
                    className={`py-2 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                      hudMode === m
                        ? 'bg-[#ff87b2]/15 border-[#ff87b2] text-white'
                        : 'bg-[#130e20] border-white/12 text-[#cfc8de]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                { label: 'Multi-Chat Feed', val: showChat, set: setShowChat },
                { label: 'Viewer Counter', val: showViewers, set: setShowViewers },
                { label: 'Stream Timer', val: showTimer, set: setShowTimer },
                { label: 'Sub Goal Bar', val: showGoal, set: setShowGoal },
                { label: 'Live Alert Toast', val: showLatestEvent, set: setShowLatestEvent },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center gap-2 rounded-lg bg-[#130e20] border border-white/10 px-3 py-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.val}
                    onChange={(e) => item.set(e.target.checked)}
                    className="accent-[#ff87b2]"
                  />
                  <span className="text-[#e6dff2]">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <label className="text-xs font-bold uppercase tracking-wider text-[#b8adc9]">
                Accent
              </label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-10 h-8 rounded bg-transparent border border-white/15 cursor-pointer"
              />
              <span className="font-mono-num text-xs text-[#e6dff2]">{accentColor}</span>
            </div>

            <form
              className="flex items-center gap-2 pt-2 border-t border-white/10"
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await saveHudPreset({
                  name: presetName,
                  mode: hudMode,
                  showChat,
                  showViewers,
                  showTimer,
                  showGoal,
                  showLatestEvent,
                  skinPreset: selectedSkin,
                  accentColor,
                });
                if (ok) setPresetName('');
              }}
            >
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name (e.g. Boss Fight Focus)"
                className="flex-1 rounded-lg bg-[#130e20] border border-white/15 px-3 py-2 text-xs text-white placeholder-[#8f84a8]"
                required
              />
              <button
                type="submit"
                className="ax-btn-primary px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            </form>

            {hudPresets.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#a99ec0]">
                  Saved Cloud Presets ({hudPresets.length})
                </p>
                {hudPresets.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg bg-[#130e20] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => applyPreset(p)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-bold text-white truncate">{p.name}</p>
                      <p className="font-mono-num text-[10px] text-[#a99ec0] uppercase">
                        {p.mode} · {p.skinPreset}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteHudPreset(p.id)}
                      aria-label={`Delete preset ${p.name}`}
                      className="p-1.5 text-[#a99ec0] hover:text-[#ff87b2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Real Development Captures Gallery — 6 Authentic Rust Launcher Screenshots */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16">
        <div className="ax-surface rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="ax-kicker-violet">Development Captures</p>
              <h2 className="mt-1 font-display text-3xl sm:text-5xl text-white leading-[0.94]">
                Inside The Rust Launcher
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {LAUNCHER_CAPTURES.map((shot, idx) => (
                <button
                  key={shot.id}
                  type="button"
                  aria-pressed={activeShotIdx === idx}
                  onClick={() => setActiveShotIdx(idx)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    activeShotIdx === idx
                      ? 'bg-[#b8a4ff]/15 border-[#b8a4ff] text-white'
                      : 'bg-[#130e20] border-white/12 text-[#cfc8de] hover:text-white'
                  }`}
                >
                  {shot.title}
                </button>
              ))}
            </div>
          </div>

          {/* Active Large Capture with Click-to-Zoom */}
          <figure className="space-y-3">
            <button
              type="button"
              onClick={() => setLightboxShotIdx(activeShotIdx)}
              aria-label={`Inspect ${activeCapture.title} full screen`}
              className="group relative block w-full rounded-xl overflow-hidden border border-white/15 bg-[#0c0914] cursor-zoom-in text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8a4ff]"
            >
              <img
                src={activeCapture.image}
                alt={`AscendX Client — ${activeCapture.title}`}
                className="w-full h-auto max-h-[560px] object-cover object-top transition-transform duration-500 group-hover:scale-[1.015]"
              />
              <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-[#100d19]/85 backdrop-blur-md border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5 text-[#b8a4ff]" />
                Inspect Full Capture
              </span>
            </button>
            <figcaption className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#cfc8de]">
              <span>
                <strong className="text-white">{activeCapture.title}:</strong>{' '}
                {activeCapture.caption}
              </span>
              <span className="font-mono-num text-[#b8a4ff] shrink-0">{activeCapture.tag}</span>
            </figcaption>
          </figure>

          {/* Filmstrip Thumbnail Row */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {LAUNCHER_CAPTURES.map((shot, idx) => (
              <button
                key={shot.id}
                type="button"
                onClick={() => setActiveShotIdx(idx)}
                className={`rounded-lg overflow-hidden border transition-all cursor-pointer ${
                  activeShotIdx === idx
                    ? 'border-[#ff87b2] ring-1 ring-[#ff87b2]'
                    : 'border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={shot.image}
                  alt={shot.title}
                  loading="lazy"
                  className="w-full aspect-video object-cover object-top"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Client Features Grid */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16">
        <ScrollReveal disabled={reduceMotion}>
          <div className="mb-7">
            <p className="ax-kicker">Core Modules</p>
            <h2 className="mt-1.5 font-display text-4xl sm:text-5xl text-white">
              Six Built-In Client Systems
            </h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CLIENT_FEATURES.map((feat, idx) => (
            <ScrollReveal key={feat.index} delay={idx * 0.05} disabled={reduceMotion}>
              <article className="ax-surface rounded-2xl p-6 h-full flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num text-[#ff87b2] font-bold">{feat.index}</span>
                    <span className="font-mono-num text-[#b8a4ff]">{feat.status}</span>
                  </div>
                  <h3 className="font-display text-3xl text-white">{feat.title}</h3>
                  <p className="text-xs sm:text-sm text-[#cfc8de] leading-relaxed">
                    {feat.summary}
                  </p>
                  <p className="text-[11px] text-[#9d92b5]">{feat.note}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenGuide(feat.guideSlug)}
                    className="text-xs font-bold text-[#ff87b2] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Open Guide
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxShotIdx(idx % LAUNCHER_CAPTURES.length)}
                    className="text-[11px] font-mono-num text-[#b8a4ff] hover:text-white cursor-pointer"
                  >
                    View Capture →
                  </button>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Fullscreen Lightbox Dialog for Launcher Captures */}
      <AnimatePresence>
        {lightboxShotIdx !== null && LAUNCHER_CAPTURES[lightboxShotIdx] && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            onClick={() => setLightboxShotIdx(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl w-full ax-surface rounded-2xl p-4 sm:p-5 space-y-3 relative"
            >
              <button
                type="button"
                aria-label="Close capture preview"
                onClick={() => setLightboxShotIdx(null)}
                className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-[#100d19]/85 text-white hover:bg-[#ff87b2] hover:text-[#100d19] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={LAUNCHER_CAPTURES[lightboxShotIdx].image}
                alt={LAUNCHER_CAPTURES[lightboxShotIdx].title}
                className="w-full h-auto max-h-[75vh] object-contain rounded-xl bg-[#0c0914]"
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                <div>
                  <p className="font-display text-2xl text-white">
                    {LAUNCHER_CAPTURES[lightboxShotIdx].title}
                  </p>
                  <p className="text-xs text-[#cfc8de]">
                    {LAUNCHER_CAPTURES[lightboxShotIdx].caption}
                  </p>
                </div>
                <span className="font-mono-num text-xs text-[#b8a4ff] shrink-0">
                  {LAUNCHER_CAPTURES[lightboxShotIdx].tag}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
