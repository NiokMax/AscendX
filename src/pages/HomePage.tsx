import { motion } from 'motion/react';
import {
  ArrowRight,
  Cloud,
  ExternalLink,
  Link2,
  Shield,
  Sparkles,
  Swords,
  Tv,
  Users,
} from 'lucide-react';
import { CARDS, DISCORD_INVITE_URL, MEDIA_ASSETS } from '../data/ascendxData';
import type { PageRoute } from '../components/Navbar';
import { useAscendX } from '../context/AscendXContext';
import { CardVisual } from '../components/CardVisual';
import {
  EDITORIAL_EASE,
  ParallaxHeroBackdrop,
  SakuraPetals,
  ScrollReveal,
  TiltCard,
} from '../components/MotionPrimitives';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenBotTab: (tab: string) => void;
}

export function HomePage({ onNavigate, onOpenBotTab }: HomePageProps) {
  const { user, account, discordStatus, connectDiscord, reduceMotion } = useAscendX();

  const ren = CARDS.find((c) => c.id === 'ren') ?? CARDS[0];
  const yuaSakura = CARDS.find((c) => c.id === 'yua-sakura') ?? CARDS[1];
  const akiro = CARDS.find((c) => c.id === 'akiro') ?? CARDS[2];

  return (
    <div>
      {/* Full-bleed moonrise sakura hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <ParallaxHeroBackdrop
          imageUrl={MEDIA_ASSETS.heroMoonrise}
          opacityClass="opacity-95"
          positionClass="bg-right lg:bg-center"
          disabled={reduceMotion}
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#100d19]/96 via-[#100d19]/78 to-[#100d19]/22 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#100d19] via-transparent to-[#100d19]/45 pointer-events-none"
          aria-hidden="true"
        />
        <SakuraPetals disabled={reduceMotion} />

        <div className="relative z-10 max-w-[1240px] mx-auto px-5 sm:px-8 pt-20 pb-24 sm:pt-28 sm:pb-32">
          <div className="max-w-2xl space-y-6">
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
              className="ax-kicker"
            >
              AscendX Ecosystem · Discord Bot &amp; Minecraft Client
            </motion.p>

            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: EDITORIAL_EASE }}
              className="font-display text-6xl sm:text-7xl lg:text-[86px] text-white leading-[0.88] tracking-tight"
            >
              ASCEND<span className="text-[#ff87b2]">X</span>
              <br />
              <span className="font-marker text-[#ff87b2] inline-block -rotate-2 mt-2 text-5xl sm:text-6xl lg:text-[72px] drop-shadow-[0_10px_28px_rgba(255,135,178,0.35)]">
                RISE ABOVE.
              </span>
            </motion.h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16, ease: EDITORIAL_EASE }}
              className="text-base sm:text-lg text-[#e6dff2] leading-relaxed max-w-xl"
            >
              A growing ecosystem of gaming, community, and content creation tools — collect
              103 anime lore cards in Discord, launch Minecraft Java with Rust speed and Creator
              Mode HUDs, and sync everything to one cloud vault.
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease: EDITORIAL_EASE }}
              className="flex flex-wrap items-center gap-3.5 pt-2"
            >
              <button
                type="button"
                onClick={() => onOpenBotTab('crates')}
                className="ax-btn-primary px-6 py-3.5 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                Explore AscendX Bot
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('client')}
                className="ax-btn-violet px-6 py-3.5 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                AscendX Client
              </button>
              <button
                type="button"
                onClick={() => onOpenBotTab('connect')}
                className="ax-btn-outline px-5 py-3.5 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-[#ff87b2]" />
                {discordStatus.connected && discordStatus.user
                  ? `@${discordStatus.user.username}`
                  : 'Link Discord Bot'}
              </button>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.34 }}
              className="pt-4 flex flex-wrap items-center gap-x-7 gap-y-2 text-xs text-[#cfc8de] font-semibold"
            >
              <span>103 Lore Cards · 7 Collections</span>
              <span className="text-white/25">/</span>
              <span>Rust Launcher · Java 21</span>
              <span className="text-white/25">/</span>
              <span>262 Bot Commands · Discord Host</span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Two Flagship Products — tactile 3D TiltCards */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16 sm:pt-20">
        <ScrollReveal disabled={reduceMotion}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="ax-kicker">Our Products</p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl text-white leading-[0.94]">
                Built For Discord &amp; Minecraft
              </h2>
            </div>
            <p className="text-sm text-[#b8adc9] max-w-md">
              Everything you unlock in the bot, configure in Creator Mode, or vote on in the
              roadmap lives under your shared AscendX Cloud Account.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          {/* AscendX Bot Card */}
          <ScrollReveal disabled={reduceMotion} delay={0.05}>
            <TiltCard
              maxTilt={5}
              glareColor="rgba(255, 135, 178, 0.2)"
              disabled={reduceMotion}
              className="h-full rounded-2xl"
            >
              <article className="ax-surface rounded-2xl p-6 sm:p-8 h-full flex flex-col justify-between gap-8 group">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="ax-kicker">01 · Discord RPG &amp; Vault</p>
                    <span className="font-mono-num text-xs text-[#ff87b2] font-bold">
                      103 Cards · 19 Packs &amp; Crates
                    </span>
                  </div>
                  <h3 className="font-display text-4xl sm:text-5xl text-white leading-[0.92]">
                    AscendX Bot
                  </h3>
                  <p className="text-sm text-[#d4cfe1] leading-relaxed">
                    An anime collection and progression RPG for Discord. Roll six crates, collect
                    seven factions, hunt 1-in-1,000,000 Prismatic &amp; Eclipse foils, and sync
                    your profile card via Discord OAuth2.
                  </p>
                </div>

                {/* Authentic fanned 3-card preview deck: Ren, Yua Sakura, Akiro */}
                <div className="relative h-60 sm:h-68 flex items-center justify-center my-1">
                  <div className="w-32 sm:w-36 -mr-10 -rotate-12 translate-y-3 transition-transform duration-500 group-hover:-rotate-[16deg] group-hover:-translate-x-3">
                    <CardVisual card={ren} compact />
                  </div>
                  <div className="w-36 sm:w-40 z-10 transition-transform duration-500 group-hover:-translate-y-2.5 group-hover:scale-[1.03]">
                    <CardVisual card={yuaSakura} finish="Sakura Bloom" compact />
                  </div>
                  <div className="w-32 sm:w-36 -ml-10 rotate-12 translate-y-3 transition-transform duration-500 group-hover:rotate-[16deg] group-hover:translate-x-3">
                    <CardVisual card={akiro} compact />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onOpenBotTab('crates')}
                    className="ax-btn-primary px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    Explore Bot &amp; Crates
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-4">
                    <a
                      href={DISCORD_INVITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-[#ff87b2] hover:text-white inline-flex items-center gap-1 transition-colors"
                    >
                      Invite Bot
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onOpenBotTab('connect')}
                      className="text-xs font-bold text-[#d4cfe1] hover:text-white transition-colors cursor-pointer"
                    >
                      Host &amp; Link →
                    </button>
                  </div>
                </div>
              </article>
            </TiltCard>
          </ScrollReveal>

          {/* AscendX Client Card */}
          <ScrollReveal disabled={reduceMotion} delay={0.12}>
            <TiltCard
              maxTilt={5}
              glareColor="rgba(184, 164, 255, 0.22)"
              disabled={reduceMotion}
              className="h-full rounded-2xl"
            >
              <article className="ax-surface rounded-2xl p-6 sm:p-8 h-full flex flex-col justify-between gap-8 group relative overflow-hidden">
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-22 pointer-events-none transition-transform duration-700 group-hover:scale-105"
                  style={{ backgroundImage: `url(${MEDIA_ASSETS.clientForest})` }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-b from-[#171226]/90 via-[#171226]/70 to-[#120d1e]/95 pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="ax-kicker-violet">02 · Minecraft Java Edition</p>
                    <span className="font-mono-num text-xs text-[#b8a4ff] font-bold">
                      Rust · Fabric 1.21.11
                    </span>
                  </div>
                  <h3 className="font-display text-4xl sm:text-5xl text-white leading-[0.92]">
                    AscendX Client
                  </h3>
                  <p className="text-sm text-[#d4cfe1] leading-relaxed">
                    A lightweight Minecraft client for players and creators. Isolates worlds,
                    provisions Temurin Java 21, integrates Modrinth, and overlays Twitch, YouTube
                    &amp; Kick live chat directly inside OpenGL.
                  </p>
                </div>

                {/* Authentic Minecraft player showcase + Creator HUD telemetry */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 flex items-center justify-center relative">
                    <div
                      className="absolute bottom-1 w-28 h-8 rounded-full ax-plinth opacity-85"
                      aria-hidden="true"
                    />
                    <img
                      src={MEDIA_ASSETS.playerRose}
                      alt="AscendX Client Rose Player Skin"
                      loading="lazy"
                      className="relative z-10 h-52 object-contain drop-shadow-[0_18px_28px_rgba(8,5,18,0.92)] transition-transform duration-500 group-hover:-translate-y-1.5"
                    />
                  </div>
                  <div className="sm:col-span-7 rounded-xl bg-[#130e20]/90 border border-[#b8a4ff]/25 p-4 space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-num text-[#80dfbd] font-bold">
                        240 FPS · OpenGL 4.6
                      </span>
                      <span className="font-mono-num text-[#ff87b2] font-bold">
                        CREATOR HUD
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-black/35 border border-white/10 p-2.5">
                        <p className="text-[10px] uppercase tracking-wider text-[#a99ec0]">Viewers</p>
                        <p className="font-mono-num text-base font-bold text-white mt-0.5">1,428</p>
                      </div>
                      <div className="rounded-lg bg-black/35 border border-white/10 p-2.5">
                        <p className="text-[10px] uppercase tracking-wider text-[#a99ec0]">Launcher</p>
                        <p className="font-mono-num text-base font-bold text-[#b8a4ff] mt-0.5">38 MB</p>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#cfc8de] font-mono-num truncate">
                      [Twitch] SoraKitsune: clean Moon Court HUD!
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onNavigate('client')}
                    className="ax-btn-violet px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    Explore Client &amp; 3D Studio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('downloads')}
                    className="text-xs font-bold text-[#b8a4ff] hover:text-white transition-colors cursor-pointer"
                  >
                    Downloads &amp; Captures →
                  </button>
                </div>
              </article>
            </TiltCard>
          </ScrollReveal>
        </div>
      </section>

      {/* Cloud Ecosystem Capabilities */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-20">
        <ScrollReveal disabled={reduceMotion}>
          <div className="mb-8">
            <p className="ax-kicker">Cloud-Backed Architecture</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl text-white leading-[0.94]">
              One Persistent Identity Across Every Surface
            </h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Cloud,
              accent: '#ff87b2',
              title: 'Live Cloud Vault',
              body: 'Every crate pull, daily 250 AC stipend, favorite card, and XP level syncs in real time with Firestore.',
              action: () => onOpenBotTab('cards'),
              cta: 'Open Vault',
            },
            {
              icon: Tv,
              accent: '#b8a4ff',
              title: 'Synced HUD Presets',
              body: 'Design Stream, Focus, and Multi-Chat layouts in the browser and save them directly to your account.',
              action: () => onNavigate('client'),
              cta: 'Configure HUD',
            },
            {
              icon: Users,
              accent: '#80dfbd',
              title: 'Clans & Leaderboards',
              body: 'Found public AscendX Clans, display your linked @discord handle on the ladder, and climb 12 divisions.',
              action: () => onOpenBotTab('clans'),
              cta: 'Browse Clans',
            },
            {
              icon: Shield,
              accent: '#ffd97d',
              title: 'Verified Discord Host',
              body: 'Express server verifies Ed25519 Discord signatures and binds your identity with read-only OAuth2.',
              action: () => onOpenBotTab('connect'),
              cta: 'Test Bot Host',
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.title} delay={idx * 0.06} disabled={reduceMotion}>
                <div className="ax-surface rounded-2xl p-6 h-full flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center border border-white/10"
                      style={{ backgroundColor: `${item.accent}18`, color: item.accent }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-2xl text-white">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#cfc8de] leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={item.action}
                    className="text-xs font-bold uppercase tracking-wider text-white hover:text-[#ff87b2] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {item.cta}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Discord Bot Link & Live Session Banner */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-20">
        <ScrollReveal disabled={reduceMotion}>
          <div className="ax-surface rounded-2xl p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7 border-[#ff87b2]/30">
            <div className="space-y-2.5 max-w-2xl">
              <p className="ax-kicker flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                Discord Bot Hosting &amp; OAuth2 Linking
              </p>
              <h2 className="font-display text-3xl sm:text-5xl text-white leading-[0.94]">
                Link Your Discord Account To AscendX
              </h2>
              <p className="text-sm text-[#d4cfe1] leading-relaxed">
                {user
                  ? `Signed in as ${account.displayName} (Lv.${account.level} ${account.division} · ${account.acBalance.toLocaleString()} AC). Connect Discord to mirror your identity between the website and slash commands.`
                  : 'Connect your Discord account with one click or try our live slash command sandbox directly on the AscendX Bot page.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {!discordStatus.connected ? (
                <button
                  type="button"
                  onClick={() => void connectDiscord()}
                  className="ax-btn-primary px-6 py-3 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <Link2 className="w-4 h-4" />
                  Login with Discord
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenBotTab('connect')}
                  className="ax-btn-primary px-6 py-3 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  Open Bot Sandbox
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="ax-btn-outline px-5 py-3 rounded-xl text-sm cursor-pointer"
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
