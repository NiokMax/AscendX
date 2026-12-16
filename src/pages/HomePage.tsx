import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ExternalLink, Link2, Swords } from '../lib/lucideIcons';
import { CARDS, DISCORD_INVITE_URL, MEDIA_ASSETS, RARITY_TIERS } from '../data/ascendxData';
import type { PageRoute } from '../components/Navbar';
import { useAscendX } from '../context/AscendXContext';
import { CardVisual } from '../components/CardVisual';
import { LiveBotLeaderboard } from '../components/LiveBotLeaderboard';
import {
  EDITORIAL_EASE,
  MarqueeTrack,
  ParallaxHeroBackdrop,
  SakuraPetals,
  ScrollParallax,
  ScrollReveal,
  SlideReveal,
  TiltCard,
} from '../components/MotionPrimitives';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenBotTab: (tab: string) => void;
}

const HERO_FEATURE_IDS = ['yua-sakura', 'mizuki', 'ren', 'akiro'];
const MARQUEE_CARD_IDS = [
  'mizuki',
  'yua-sakura',
  'ren',
  'akiro',
  'vesper',
  'io',
  'koharu',
  'daigo',
  'selene',
  'kuro',
  'alba',
  'nyx',
];

export function HomePage({ onNavigate, onOpenBotTab }: HomePageProps) {
  const { user, account, discordStatus, connectDiscord, reduceMotion } = useAscendX();
  const [heroCardIdx, setHeroCardIdx] = useState(0);

  const heroCards = HERO_FEATURE_IDS.map((id) => CARDS.find((c) => c.id === id) ?? CARDS[0]);
  const activeHeroCard = heroCards[heroCardIdx] ?? heroCards[0];

  const marqueeCards = MARQUEE_CARD_IDS.map(
    (id) => CARDS.find((c) => c.id === id) ?? CARDS[0],
  );

  const ren = CARDS.find((c) => c.id === 'ren') ?? CARDS[0];
  const yuaSakura = CARDS.find((c) => c.id === 'yua-sakura') ?? CARDS[1];
  const akiro = CARDS.find((c) => c.id === 'akiro') ?? CARDS[2];

  return (
    <div>
      {/* Editorial Full-Bleed Hero with Parallax Backdrop + Interactive Card Showcase */}
      <section className="relative overflow-hidden border-b border-white/10">
        <ParallaxHeroBackdrop
          imageUrl={MEDIA_ASSETS.heroMoonrise}
          opacityClass="opacity-90"
          positionClass="bg-right lg:bg-center"
          disabled={reduceMotion}
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0c0a12]/97 via-[#0c0a12]/80 to-[#0c0a12]/35 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0c0a12] via-transparent to-[#0c0a12]/45 pointer-events-none"
          aria-hidden="true"
        />
        <SakuraPetals disabled={reduceMotion} />

        <div className="relative z-10 max-w-[1240px] mx-auto px-5 sm:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left editorial column */}
          <div className="lg:col-span-7 space-y-6">
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
              className="ax-kicker"
            >
              AscendX Ecosystem · Discord Bot &amp; Minecraft Client
            </motion.p>

            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.06, ease: EDITORIAL_EASE }}
              className="font-display text-6xl sm:text-7xl lg:text-[88px] text-white leading-[0.87] tracking-tight"
            >
              ASCEND<span className="text-[#ff82b0]">X</span>
              <br />
              <span className="font-marker text-[#ff82b0] inline-block -rotate-2 mt-2 text-5xl sm:text-6xl lg:text-[70px]">
                RISE ABOVE.
              </span>
            </motion.h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.56, delay: 0.14, ease: EDITORIAL_EASE }}
              className="text-base sm:text-lg text-[#ded7eb] leading-relaxed max-w-xl"
            >
              Collect 103 original anime lore cards in Discord, climb live server and global
              standings, and launch Minecraft Java with a fast Rust desktop client and Creator Mode
              HUDs — all tied to one account.
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.22, ease: EDITORIAL_EASE }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <button
                type="button"
                onClick={() => onOpenBotTab('crates')}
                className="ax-btn-primary px-6 py-3.5 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                Explore AscendX Bot
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('client')}
                className="ax-btn-outline px-5 py-3.5 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                AscendX Client
              </button>
              <button
                type="button"
                onClick={() => onOpenBotTab('leaderboard')}
                className="px-4 py-3.5 text-sm font-bold text-[#ded7eb] hover:text-[#ff82b0] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Live Standings
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.3 }}
              className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#b8b0c9] font-medium"
            >
              <span>103 Lore Cards · 7 Collections</span>
              <span aria-hidden="true" className="text-white/20">/</span>
              <span>Minecraft 1.7 – 26.4 · Java 8–25</span>
              <span aria-hidden="true" className="text-white/20">/</span>
              <span>
                {discordStatus.gateway.status === 'online'
                  ? `${discordStatus.gateway.botTag || 'AscendX Bot'} live in ${discordStatus.gateway.guildCount} servers`
                  : 'Live Discord Bot & Web Sync'}
              </span>
            </motion.div>
          </div>

          {/* Right column: Interactive Parallax Card Spotlight */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-5">
            <ScrollParallax offset={22} disabled={reduceMotion} className="w-full max-w-[300px]">
              <TiltCard
                maxTilt={9}
                glareColor="rgba(255, 145, 190, 0.24)"
                disabled={reduceMotion}
                className="w-full"
              >
                <div className="relative">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeHeroCard.id}
                      initial={reduceMotion ? false : { opacity: 0, x: 24, rotate: 2 }}
                      animate={{ opacity: 1, x: 0, rotate: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, x: -24, rotate: -2 }}
                      transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
                    >
                      <CardVisual
                        card={activeHeroCard}
                        finish={heroCardIdx === 0 ? 'Sakura Bloom' : undefined}
                        onClick={() => onOpenBotTab('cards')}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </TiltCard>
            </ScrollParallax>

            {/* Tactile Card Selector */}
            <div
              role="tablist"
              aria-label="Featured character cards"
              className="flex items-center gap-2"
            >
              {heroCards.map((c, idx) => {
                const active = idx === heroCardIdx;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setHeroCardIdx(idx)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-[#ff82b0]/16 border-[#ff82b0]/60 text-white'
                        : 'bg-[#14111d]/75 border-white/10 text-[#a59bb9] hover:text-white hover:border-white/25'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Smooth Continuous Moving Showcase Ribbon (GPU Marquee) */}
      <section
        aria-label="AscendX Character Codex Ribbon"
        className="border-b border-white/[0.07] bg-[#09070e] py-7 overflow-hidden"
      >
        <MarqueeTrack durationSec={46} disabled={reduceMotion}>
          {marqueeCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onOpenBotTab('cards')}
              className="group flex items-center gap-3.5 pr-6 pl-2 py-2 rounded-xl bg-[#13101c] border border-white/[0.08] hover:border-[#ff82b0]/45 transition-colors cursor-pointer shrink-0 text-left"
            >
              <div className="w-12 h-14 rounded-lg overflow-hidden shrink-0 bg-[#181326]">
                <img
                  src={card.image}
                  alt={card.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-[50%_20%] scale-[1.48] transition-transform duration-300 group-hover:scale-[1.56]"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg text-white leading-none">{card.name}</p>
                <p className="text-[11px] text-[#9f95b5] mt-1 whitespace-nowrap">
                  {card.faction} · {(RARITY_TIERS[card.tier] ?? RARITY_TIERS[0]).name}
                </p>
              </div>
            </button>
          ))}
        </MarqueeTrack>
      </section>

      {/* Chapter 01 & 02 — Asymmetric Editorial Showcases */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-20 sm:pt-24 space-y-24">
        {/* Chapter 01: AscendX Bot */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <SlideReveal from="left" disabled={reduceMotion} className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-3 text-xs text-[#a99ec0]">
              <span className="ax-kicker">01. Discord RPG &amp; Vault</span>
            </div>
            <h2 className="font-display text-4xl sm:text-5xl text-white leading-[0.92]">
              AscendX Bot
            </h2>
            <p className="text-sm sm:text-base text-[#cbc3db] leading-relaxed">
              An anime collection and progression RPG built for active Discord servers. Roll six
              crates across seven lore factions, chase 1-in-1,000,000 Prismatic and Eclipse foils,
              rally clans against world raid bosses, and sync your profile with OAuth2.
            </p>
            <dl className="grid grid-cols-3 gap-4 py-4 border-y border-white/10">
              <div>
                <dt className="text-[11px] text-[#968cad]">Lore Cards</dt>
                <dd className="font-mono-num text-xl font-bold text-white mt-0.5">103</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#968cad]">Slash Groups</dt>
                <dd className="font-mono-num text-xl font-bold text-[#ff82b0] mt-0.5">76</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#968cad]">Foil Finishes</dt>
                <dd className="font-mono-num text-xl font-bold text-white mt-0.5">12</dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onOpenBotTab('crates')}
                className="ax-btn-primary px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Crates &amp; Vault
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#ff82b0] hover:text-white inline-flex items-center gap-1 transition-colors"
              >
                Invite to Server
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => onOpenBotTab('connect')}
                className="text-xs font-bold text-[#cbc3db] hover:text-white transition-colors cursor-pointer"
              >
                Discord Link &amp; Sandbox →
              </button>
            </div>
          </SlideReveal>

          <SlideReveal from="right" delay={0.08} disabled={reduceMotion} className="lg:col-span-7">
            <TiltCard
              maxTilt={5}
              glareColor="rgba(255, 130, 176, 0.16)"
              disabled={reduceMotion}
              className="rounded-2xl"
            >
              <div className="ax-surface rounded-2xl p-6 sm:p-10 group relative overflow-hidden">
                <div className="relative h-64 sm:h-76 flex items-center justify-center">
                  <div className="w-32 sm:w-40 -mr-10 -rotate-12 translate-y-4 transition-transform duration-500 group-hover:-rotate-[17deg] group-hover:-translate-x-4">
                    <CardVisual card={ren} compact />
                  </div>
                  <div className="w-38 sm:w-46 z-10 transition-transform duration-500 group-hover:-translate-y-3 group-hover:scale-[1.03]">
                    <CardVisual card={yuaSakura} finish="Sakura Bloom" compact />
                  </div>
                  <div className="w-32 sm:w-40 -ml-10 rotate-12 translate-y-4 transition-transform duration-500 group-hover:rotate-[17deg] group-hover:translate-x-4">
                    <CardVisual card={akiro} compact />
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9a90b0]">
                  <span>Fanned Codex Preview · Ren, Yua Sakura &amp; Akiro</span>
                  <span className="font-mono-num text-[#ff82b0]">ax&lt;pull · /pull</span>
                </div>
              </div>
            </TiltCard>
          </SlideReveal>
        </div>

        {/* Chapter 02: AscendX Client (Reversed Asymmetric Layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-10 border-t border-white/10">
          <SlideReveal from="left" disabled={reduceMotion} className="lg:col-span-7 order-2 lg:order-1">
            <TiltCard
              maxTilt={5}
              glareColor="rgba(182, 164, 255, 0.18)"
              disabled={reduceMotion}
              className="rounded-2xl"
            >
              <div className="ax-surface rounded-2xl p-6 sm:p-8 group relative overflow-hidden">
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-25 pointer-events-none transition-transform duration-700 group-hover:scale-105"
                  style={{ backgroundImage: `url(${MEDIA_ASSETS.clientForest})` }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#120e1b] via-[#120e1b]/65 to-[#120e1b]/45 pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  <div className="sm:col-span-5 flex items-center justify-center relative py-2">
                    <div
                      className="absolute bottom-2 w-28 h-7 rounded-full ax-plinth opacity-80"
                      aria-hidden="true"
                    />
                    <img
                      src={MEDIA_ASSETS.playerRose}
                      alt="AscendX Client Rose Player Skin"
                      loading="lazy"
                      decoding="async"
                      className="relative z-10 h-56 object-contain drop-shadow-[0_18px_28px_rgba(8,5,18,0.92)] transition-transform duration-500 group-hover:-translate-y-2"
                    />
                  </div>
                  <div className="sm:col-span-7 rounded-xl bg-[#0e0b16]/90 border border-white/10 p-5 space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-num text-[#7ce0bc] font-bold">342 FPS · Vulkan 1.3</span>
                      <span className="font-mono-num text-[#b6a4ff]">Creator HUD</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs border-y border-white/8 py-3">
                      <div>
                        <p className="text-[11px] text-[#9a90b0]">Live Viewers</p>
                        <p className="font-mono-num text-lg font-bold text-white mt-0.5">1,428</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#9a90b0]">Accounts</p>
                        <p className="font-mono-num text-lg font-bold text-[#b6a4ff] mt-0.5">Online &amp; Offline</p>
                      </div>
                    </div>
                    <p className="text-xs text-[#cbc3db] font-mono-num truncate">
                      [Twitch] SoraKitsune: clean Moon Court HUD!
                    </p>
                  </div>
                </div>
              </div>
            </TiltCard>
          </SlideReveal>

          <SlideReveal from="right" delay={0.08} disabled={reduceMotion} className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <span className="ax-kicker-violet">02. Minecraft Java Edition</span>
            <h2 className="font-display text-4xl sm:text-5xl text-white leading-[0.92]">
              AscendX Client
            </h2>
            <p className="text-sm sm:text-base text-[#cbc3db] leading-relaxed">
              A lightweight Rust desktop launcher built for smooth frame pacing across every
              Minecraft version. Supports Online Microsoft &amp; Offline accounts, Vulkan 1.3 or
              OpenGL, a Modrinth mods browser, and full Creator Mode chat, goals, views, subs,
              likes &amp; announcement sound controls.
            </p>
            <dl className="grid grid-cols-3 gap-4 py-4 border-y border-white/10">
              <div>
                <dt className="text-[11px] text-[#968cad]">Renderer</dt>
                <dd className="font-mono-num text-lg font-bold text-white mt-0.5">Vulkan 1.3</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#968cad]">Versions</dt>
                <dd className="font-mono-num text-lg font-bold text-[#b6a4ff] mt-0.5">1.7 – 26.4</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#968cad]">Footprint</dt>
                <dd className="font-mono-num text-lg font-bold text-white mt-0.5">38 MB</dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('client')}
                className="ax-btn-violet px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                Open 3D Skin &amp; HUD Studio
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('downloads')}
                className="text-xs font-bold text-[#b6a4ff] hover:text-white transition-colors cursor-pointer"
              >
                Downloads &amp; Captures →
              </button>
            </div>
          </SlideReveal>
        </div>
      </section>

      {/* Live Discord Bot Leaderboard Section (Real-Time Connected!) */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-24">
        <div className="border-t border-white/10 pt-16">
          <ScrollReveal disabled={reduceMotion}>
            <LiveBotLeaderboard
              variant="compact"
              reduceMotion={reduceMotion}
              onViewFull={() => onOpenBotTab('leaderboard')}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* Editorial Numbered Architecture Ledger (Replaces generic 4-card icon grid) */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-24">
        <div className="border-t border-white/10 pt-16">
          <ScrollReveal disabled={reduceMotion}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="ax-kicker">Unified Identity</p>
                <h2 className="mt-2 font-display text-3xl sm:text-5xl text-white leading-[0.94]">
                  Everything Syncs Under One Account
                </h2>
              </div>
              <p className="text-sm text-[#a99ec0] max-w-md">
                No split profiles or duplicate progress — your cards, HUD layouts, Discord handle,
                and community votes travel with you.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-white/10">
            {[
              {
                num: '01',
                title: 'Live Cloud Vault',
                body: 'Crate pulls, daily 350 AC stipends, favorite cards, and division rank stay synced in real time across web and bot.',
                action: () => onOpenBotTab('cards'),
                cta: 'Inspect Vault',
              },
              {
                num: '02',
                title: 'Creator Mode HUD Presets',
                body: 'Arrange Stream, Focus, and Multi-Chat overlays in the browser studio and save layouts directly to your account.',
                action: () => onNavigate('client'),
                cta: 'Open HUD Studio',
              },
              {
                num: '03',
                title: 'Clans & Live Discord Ladder',
                body: 'Found public AscendX Clans, track real server XP boards, and coordinate hits against weekly World Raid bosses.',
                action: () => onOpenBotTab('clans'),
                cta: 'Browse Clans',
              },
              {
                num: '04',
                title: 'Discord Account Link & Sandbox',
                body: 'Connect your Discord identity with read-only OAuth2 to sync your card vault, Profile Studio, and leaderboard.',
                action: () => onOpenBotTab('connect'),
                cta: 'Link Discord',
              },
            ].map((item, idx) => (
              <SlideReveal
                key={item.num}
                from={idx % 2 === 0 ? 'left' : 'right'}
                delay={idx * 0.05}
                distance={22}
                disabled={reduceMotion}
                className={`border-b border-white/10 py-8 ${
                  idx % 2 === 0 ? 'md:pr-10 md:border-r' : 'md:pl-10'
                }`}
              >
                <div className="group flex flex-col justify-between h-full gap-5">
                  <div className="space-y-2.5">
                    <span className="font-mono-num text-xs font-bold text-[#ff82b0]">
                      {item.num}.
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#b8b0c9] leading-relaxed max-w-md">
                      {item.body}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={item.action}
                    className="self-start text-xs font-bold text-white hover:text-[#ff82b0] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </SlideReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Editorial Conversion Strip */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-20">
        <ScrollReveal disabled={reduceMotion}>
          <div className="ax-surface rounded-2xl p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div className="space-y-2.5 max-w-2xl">
              <p className="ax-kicker">Discord OAuth2 Linking</p>
              <h2 className="font-display text-3xl sm:text-5xl text-white leading-[0.94]">
                Link Your Discord Account To AscendX
              </h2>
              <p className="text-sm text-[#cbc3db] leading-relaxed">
                {user
                  ? `Signed in as ${account.displayName} (Lv.${account.level} ${account.division} · ${account.acBalance.toLocaleString()} AC). Connect Discord to highlight your live rank on the leaderboard and mirror slash commands.`
                  : 'Bind your Discord identity in one click to highlight your rank on the live standings or test commands in the sandbox.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {!discordStatus.connected ? (
                <button
                  type="button"
                  onClick={() => void connectDiscord()}
                  className="ax-btn-primary px-6 py-3 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Link2 className="w-4 h-4" />
                  Login with Discord
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenBotTab('connect')}
                  className="ax-btn-primary px-6 py-3 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Swords className="w-4 h-4" />
                  Open Bot Sandbox
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="ax-btn-outline px-5 py-3 rounded-lg text-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                Vote on Roadmap
              </button>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
