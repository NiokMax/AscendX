import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calculator,
  Check,
  Coins,
  Copy,
  Crown,
  ExternalLink,
  Gift,
  Heart,
  Link2,
  MousePointerClick,
  Search,
  Sparkles,
  Swords,
  Terminal,
  Trophy,
  Users,
  X,
} from '../lib/lucideIcons';
import {
  ALL_CARD_SOURCES,
  BOT_COMMANDS,
  BOT_RELEASES,
  CARDS,
  CARD_SERIES,
  CRATES,
  DISCORD_INVITE_URL,
  DIVISIONS,
  FINISHES,
  MEDIA_ASSETS,
  MILESTONE_PACKS,
  RARITY_TIERS,
  type CardDefinition,
} from '../data/ascendxData';
import { CURRENT_SEASON_NAME } from '../data/seasonConfig';
import { useAscendX } from '../context/AscendXContext';
import { CardVisual } from '../components/CardVisual';
import { DiscordBotHub } from '../components/DiscordBotHub';
import { AdminPanel } from '../components/AdminPanel';
import { LiveBotLeaderboard } from '../components/LiveBotLeaderboard';
import type { PageRoute } from '../components/Navbar';
import {
  calculateCardOdds,
  calculateLevelAndDivision,
  canClaimDaily,
  formatPercent,
  type CratePullResult,
} from '../utils/gameLogic';
import {
  EDITORIAL_EASE,
  ParallaxHeroBackdrop,
  SakuraPetals,
  ScrollReveal,
} from '../components/MotionPrimitives';

type BotTabId =
  | 'overview'
  | 'cards'
  | 'crates'
  | 'profile'
  | 'leaderboard'
  | 'clans'
  | 'commands'
  | 'connect'
  | 'admin';

const PUBLIC_BOT_TABS: { id: BotTabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'cards', label: 'Cards & Vault (103)' },
  { id: 'crates', label: 'Crates & Odds' },
  { id: 'profile', label: 'Profile Studio' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'clans', label: 'Clans' },
  { id: 'commands', label: `Commands (${BOT_COMMANDS.length})` },
  { id: 'connect', label: 'Discord Link' },
];

interface BotPageProps {
  initialTab?: string;
  onNavigate: (page: PageRoute) => void;
}

export function BotPage({ initialTab = 'overview' }: BotPageProps) {
  const {
    user,
    isOwner,
    account,
    inventory,
    leaderboard,
    myPublicProfile,
    clans,
    discordStatus,
    reduceMotion,
    cursorEnabled,
    toggleReduceMotion,
    toggleCursor,
    signInWithGoogle,
    openCrate,
    claimDailyAc,
    toggleCardFavorite,
    saveProfileStudio,
    createClan,
    joinClan,
  } = useAscendX();

  const BOT_TABS = useMemo(
    () => (isOwner ? [...PUBLIC_BOT_TABS, { id: 'admin' as BotTabId, label: 'Admin Panel' }] : PUBLIC_BOT_TABS),
    [isOwner],
  );

  const resolvedInitial = BOT_TABS.some((t) => t.id === initialTab)
    ? (initialTab as BotTabId)
    : 'overview';
  const [activeTab, setActiveTab] = useState<BotTabId>(resolvedInitial);
  const [tabSlideDir, setTabSlideDir] = useState<number>(1);
  const [leaderboardSource, setLeaderboardSource] = useState<'bot' | 'web'>('bot');

  const selectTab = (nextTab: BotTabId) => {
    const prevIdx = BOT_TABS.findIndex((t) => t.id === activeTab);
    const nextIdx = BOT_TABS.findIndex((t) => t.id === nextTab);
    setTabSlideDir(nextIdx >= prevIdx ? 1 : -1);
    setActiveTab(nextTab);
  };

  useEffect(() => {
    if (BOT_TABS.some((t) => t.id === initialTab)) {
      setActiveTab(initialTab as BotTabId);
    }
  }, [BOT_TABS, initialTab]);

  useEffect(() => {
    if (activeTab === 'admin' && !isOwner) {
      setActiveTab('overview');
    }
  }, [activeTab, isOwner]);

  // Cards & Vault state
  const [seriesFilter, setSeriesFilter] = useState<string>('All');
  const [rarityFilter, setRarityFilter] = useState<number>(-1);
  const [cardSearch, setCardSearch] = useState('');
  const [selectedCardModal, setSelectedCardModal] = useState<CardDefinition | null>(null);

  // Crates & Odds state
  const [pullBusy, setPullBusy] = useState(false);
  const [lastPull, setLastPull] = useState<CratePullResult | null>(null);
  const [oddsSourceId, setOddsSourceId] = useState<string>('mythic');
  const [oddsCardId, setOddsCardId] = useState<string>('mizuki');
  const [oddsFinishName, setOddsFinishName] = useState<string>('Sakura Bloom');

  // Profile Studio state
  const [studioName, setStudioName] = useState(myPublicProfile.displayName);
  const [studioTitle, setStudioTitle] = useState(myPublicProfile.title);
  const [studioBanner, setStudioBanner] = useState<'Moonrise' | 'Night' | 'Dawn'>(
    myPublicProfile.banner,
  );
  const [studioPortrait, setStudioPortrait] = useState(myPublicProfile.portraitCardId);
  const [studioFeatured, setStudioFeatured] = useState(myPublicProfile.featuredCardId);
  const [studioEffect, setStudioEffect] = useState<'Sakura' | 'Orbit' | 'None'>(
    myPublicProfile.effect,
  );
  const [studioFrame, setStudioFrame] = useState<'Circle' | 'Diamond' | 'Square'>(
    myPublicProfile.frame,
  );
  const [studioAccent, setStudioAccent] = useState(myPublicProfile.accentColor);
  const [studioPublic, setStudioPublic] = useState(myPublicProfile.isPublic);

  useEffect(() => {
    setStudioName(myPublicProfile.displayName);
    setStudioTitle(myPublicProfile.title);
    setStudioBanner(myPublicProfile.banner);
    setStudioPortrait(myPublicProfile.portraitCardId);
    setStudioFeatured(myPublicProfile.featuredCardId);
    setStudioEffect(myPublicProfile.effect);
    setStudioFrame(myPublicProfile.frame);
    setStudioAccent(myPublicProfile.accentColor);
    setStudioPublic(myPublicProfile.isPublic);
  }, [myPublicProfile]);

  // Clans form state
  const [clanName, setClanName] = useState('');
  const [clanTag, setClanTag] = useState('');
  const [clanMotto, setClanMotto] = useState('');

  // Commands search & section state
  const [cmdSearch, setCmdSearch] = useState('');
  const [cmdCategory, setCmdCategory] = useState<string>('All');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const levelProgress = calculateLevelAndDivision(account.xp);
  const currentDivisionObj =
    DIVISIONS.find((d) => d.name === levelProgress.division) ?? DIVISIONS[0];
  const dailyAvailable = canClaimDaily(
    account.lastDailyClaim,
    new Date().toISOString().slice(0, 10),
  );

  const ownedCardIds = useMemo(() => new Set(inventory.map((i) => i.cardId)), [inventory]);

  const spotlightCards = useMemo(() => {
    const ids = ['mizuki', 'yua-sakura', 'akiro', 'io'];
    return ids
      .map((id) => CARDS.find((c) => c.id === id))
      .filter((c): c is CardDefinition => Boolean(c));
  }, []);

  const filteredCards = useMemo(() => {
    return CARDS.filter((card) => {
      if (seriesFilter === 'Owned' && !ownedCardIds.has(card.id)) return false;
      if (seriesFilter !== 'All' && seriesFilter !== 'Owned' && card.series !== seriesFilter) {
        return false;
      }
      if (rarityFilter >= 0 && card.tier !== rarityFilter) return false;
      if (cardSearch.trim()) {
        const q = cardSearch.toLowerCase();
        return (
          card.name.toLowerCase().includes(q) ||
          card.title.toLowerCase().includes(q) ||
          card.faction.toLowerCase().includes(q) ||
          card.edition.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cardSearch, seriesFilter, rarityFilter, ownedCardIds]);

  const commandCategories = useMemo(() => {
    const cats = Array.from(new Set(BOT_COMMANDS.map((c) => c.category)));
    return ['All', ...cats];
  }, []);

  const filteredCommands = useMemo(() => {
    const q = cmdSearch.trim().toLowerCase();
    return BOT_COMMANDS.filter((c) => {
      if (cmdCategory !== 'All' && c.category !== cmdCategory) return false;
      if (!q) return true;
      return (
        c.cmd.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [cmdCategory, cmdSearch]);

  const selectedOddsSource =
    ALL_CARD_SOURCES.find((c) => c.id === oddsSourceId) ?? ALL_CARD_SOURCES[2];
  const eligibleOddsCards = useMemo(
    () =>
      selectedOddsSource.entries
        .map((e) => CARDS.find((c) => c.id === e.cardId))
        .filter((c): c is CardDefinition => Boolean(c)),
    [selectedOddsSource],
  );
  const eligibleOddsFinishes = useMemo(
    () => FINISHES.filter((f) => (selectedOddsSource.moon ? f.moon > 0 : f.base > 0)),
    [selectedOddsSource],
  );

  useEffect(() => {
    if (!eligibleOddsCards.some((c) => c.id === oddsCardId) && eligibleOddsCards[0]) {
      setOddsCardId(eligibleOddsCards[0].id);
    }
  }, [eligibleOddsCards, oddsCardId]);

  useEffect(() => {
    if (!eligibleOddsFinishes.some((f) => f.name === oddsFinishName) && eligibleOddsFinishes[0]) {
      setOddsFinishName(eligibleOddsFinishes[0].name);
    }
  }, [eligibleOddsFinishes, oddsFinishName]);

  const calculatedOdds = useMemo(
    () => calculateCardOdds(oddsCardId, oddsSourceId, oddsFinishName),
    [oddsCardId, oddsSourceId, oddsFinishName],
  );

  const handleOpenCrate = async (crateId: string) => {
    setPullBusy(true);
    const result = await openCrate(crateId);
    if (result) {
      setLastPull(result);
    }
    setPullBusy(false);
  };

  const handleCopyCommand = (cmd: string) => {
    void navigator.clipboard?.writeText(cmd);
    setCopiedCmd(cmd);
    window.setTimeout(() => setCopiedCmd(null), 1500);
  };

  const portraitCard = CARDS.find((c) => c.id === studioPortrait) ?? CARDS[0];
  const featuredCard = CARDS.find((c) => c.id === studioFeatured) ?? CARDS[1];

  return (
    <div>
      {/* Bot Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <ParallaxHeroBackdrop
          imageUrl={MEDIA_ASSETS.heroMoonrise}
          opacityClass="opacity-72"
          positionClass="bg-center"
          disabled={reduceMotion}
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#100d19]/96 via-[#100d19]/84 to-[#100d19]/48 pointer-events-none"
          aria-hidden="true"
        />
        <SakuraPetals disabled={reduceMotion} />

        <div className="relative z-10 max-w-[1240px] mx-auto px-5 sm:px-8 py-14 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="ax-kicker">AscendX Discord RPG · v5.0 Definitive Edition</p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl text-white leading-[0.9]">
              ASCENDX <span className="text-[#ff87b2]">BOT</span>
            </h1>
            <p className="text-sm sm:text-base text-[#e6dff2] leading-relaxed max-w-xl">
              Collect 103 anime lore cards across 7 factions, roll 6 crates and 13 milestone packs,
              hunt 12 official foil finishes, and link your Discord handle directly to our hosted
              HTTP Interactions server.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('crates')}
                className="ax-btn-primary px-5 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                Open Crates
              </button>
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="ax-btn-violet px-5 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2"
              >
                Invite to Discord
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setActiveTab('connect')}
                className="ax-btn-outline px-4 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-[#ff87b2]" />
                {discordStatus.connected && discordStatus.user
                  ? `@${discordStatus.user.username}`
                  : 'Link Discord'}
              </button>
              <button
                type="button"
                disabled={!dailyAvailable}
                onClick={() => void claimDailyAc()}
                className="ax-btn-outline px-4 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
              >
                <Coins className="w-4 h-4 text-[#ffd97d]" />
                {dailyAvailable ? '+350 AC Daily' : 'Daily Claimed'}
              </button>
            </div>
          </div>

          {/* Live Vault Status Card with real Division Rank Badge */}
          <div className="lg:col-span-5">
            <div className="ax-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={currentDivisionObj.badgeImage}
                    alt={`${currentDivisionObj.name} division badge`}
                    className="w-12 h-12 object-contain shrink-0 drop-shadow-[0_6px_14px_rgba(255,135,178,0.28)]"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#a99ec0]">
                      {user ? 'Synced Cloud Vault' : 'Guest Session Vault'}
                    </p>
                    <p className="font-display text-2xl text-white mt-0.5 truncate">
                      {account.displayName}
                    </p>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold px-3 py-1 rounded-lg bg-[#ff87b2]/15 text-[#ff87b2] border border-[#ff87b2]/35 shrink-0">
                  Lv.{levelProgress.level} · {levelProgress.division}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#130e20] border border-white/10 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#a99ec0]">Balance</p>
                  <p className="font-mono-num text-base font-bold text-[#ffd97d] mt-1">
                    {account.acBalance.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-[#130e20] border border-white/10 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#a99ec0]">Vault</p>
                  <p className="font-mono-num text-base font-bold text-white mt-1">
                    {inventory.length}{' '}
                    <span className="text-[11px] font-normal text-[#8f84a8]">/ {CARDS.length}</span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#130e20] border border-white/10 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#a99ec0]">Total XP</p>
                  <p className="font-mono-num text-base font-bold text-[#b8a4ff] mt-1">
                    {account.xp.toLocaleString()}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-[#b8adc9] mb-1.5">
                  <span>Progress to Lv.{levelProgress.level + 1}</span>
                  <span className="font-mono-num">
                    {levelProgress.xpIntoLevel} / {levelProgress.xpForNextLevel} XP
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#ff87b2] to-[#b8a4ff] transition-all duration-500"
                    style={{ width: `${levelProgress.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Sub-Nav with Motion & Cursor Toggles */}
      <div className="sticky top-16 z-30 bg-[#130e20]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {BOT_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`relative px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-[#ff82b0]'
                      : 'text-[#b8b0c9] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={reduceMotion ? undefined : 'bot-tab-active-bg'}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#ff82b0]/14 border border-[#ff82b0]/30"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden xl:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleReduceMotion}
              className="px-2.5 py-1.5 rounded-lg border border-white/12 bg-[#14111d] text-[11px] font-bold text-[#cfc8de] hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Toggle animations and parallax"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#ff82b0]" />
              Motion: {reduceMotion ? 'Off' : 'On'}
            </button>
            <button
              type="button"
              onClick={toggleCursor}
              className="px-2.5 py-1.5 rounded-lg border border-white/12 bg-[#14111d] text-[11px] font-bold text-[#cfc8de] hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Toggle ambient sakura cursor ring"
            >
              <MousePointerClick className="w-3.5 h-3.5 text-[#b6a4ff]" />
              Ring: {cursorEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </div>

      {/* Active Tab Content */}
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-10 overflow-x-clip">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={reduceMotion ? false : { opacity: 0, x: tabSlideDir * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: tabSlideDir * -18 }}
            transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
          >
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-12">
                {/* Spotlight Cards */}
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <p className="ax-kicker">Featured Collection</p>
                      <h2 className="mt-1.5 font-display text-4xl text-white">
                        Seven Collections · 103 Official Cards
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('cards')}
                      className="text-xs font-bold text-[#ff87b2] hover:text-white cursor-pointer"
                    >
                      Browse all {CARDS.length} lore cards →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                    {spotlightCards.map((card, idx) => (
                      <ScrollReveal key={card.id} delay={idx * 0.05} disabled={reduceMotion}>
                        <button
                          type="button"
                          onClick={() => setSelectedCardModal(card)}
                          className="w-full text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff87b2] rounded-xl"
                        >
                          <CardVisual
                            card={card}
                            finish={
                              idx === 0
                                ? 'Sakura Bloom'
                                : idx === 1
                                  ? 'Holographic'
                                  : idx === 2
                                    ? 'Frozen Soul'
                                    : 'Singularity'
                            }
                            interactive
                          />
                        </button>
                      </ScrollReveal>
                    ))}
                  </div>
                </div>

                {/* Official 12 Foil Finish Studies (real foil0-foil11.webp art!) */}
                <div className="ax-surface rounded-2xl p-6 sm:p-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <p className="ax-kicker-violet">Official Foil Finish Studies</p>
                      <h3 className="mt-1.5 font-display text-3xl sm:text-4xl text-white">
                        12 Collector Foil Treatments
                      </h3>
                    </div>
                    <p className="text-xs text-[#a99ec0]">
                      Rendered on Ren · Base Pool vs Moon Court Exclusive Mutations
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    {FINISHES.map((fin) => (
                      <div
                        key={fin.name}
                        className="rounded-xl bg-[#130e20] border border-white/10 overflow-hidden group hover:border-white/25 transition-colors"
                      >
                        <div className="aspect-[2/3] p-2.5 pt-3 bg-[#0e0b16]/85 flex items-center justify-center">
                          <img
                            src={fin.foilImage}
                            alt={`Ren with ${fin.name} foil finish`}
                            loading="lazy"
                            className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.78)] transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        </div>
                        <div className="p-3 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="font-bold text-xs truncate"
                              style={{ color: fin.accent }}
                            >
                              {fin.name}
                            </span>
                            <span className="font-mono-num text-[10px] text-[#a99ec0] shrink-0">
                              {fin.xpMultiplier}×
                            </span>
                          </div>
                          <p className="text-[11px] text-[#cfc8de] truncate">{fin.description}</p>
                          <p className="font-mono-num text-[10px] text-[#8f84a8]">
                            {fin.base > 0 && fin.moon > 0
                              ? 'All Pools'
                              : fin.moon > 0
                                ? 'Moon Pool'
                                : 'Base Pool'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Official 12 Competitive Divisions with rank-*.webp badges */}
                <div className="ax-surface rounded-2xl p-6 sm:p-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <p className="ax-kicker">Ranked Progression Ladder</p>
                      <h3 className="mt-1.5 font-display text-3xl sm:text-4xl text-white">
                        12 Official Divisions
                      </h3>
                    </div>
                    <p className="text-xs text-[#a99ec0]">
                      Current Rank:{' '}
                      <strong className="text-[#ff87b2]">{levelProgress.division}</strong> (Lv.
                      {levelProgress.level})
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                    {DIVISIONS.map((div) => {
                      const reached = levelProgress.level >= div.level;
                      return (
                        <div
                          key={div.id}
                          className={`rounded-xl p-3.5 border text-center flex flex-col items-center gap-2 transition-colors ${
                            reached
                              ? 'bg-[#ff87b2]/12 border-[#ff87b2]/45'
                              : 'bg-[#130e20] border-white/10'
                          }`}
                        >
                          <img
                            src={div.badgeImage}
                            alt={`${div.name} Division`}
                            loading="lazy"
                            className={`w-14 h-14 object-contain ${
                              reached ? '' : 'opacity-65 grayscale-[25%]'
                            }`}
                          />
                          <div>
                            <p className="font-display text-lg text-white leading-tight">
                              {div.name}
                            </p>
                            <p className="font-mono-num text-[11px] text-[#b8adc9]">
                              Lv.{div.level}+
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bot Release Highlights from config.json */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {BOT_RELEASES.map((rel) => (
                    <article key={rel.version} className="ax-surface rounded-2xl p-6 space-y-2.5">
                      <span className="font-mono-num text-xs font-bold text-[#ff87b2]">
                        VERSION {rel.version}
                      </span>
                      <h3 className="font-display text-2xl text-white">{rel.title}</h3>
                      <p className="text-xs text-[#cfc8de] leading-relaxed">{rel.text}</p>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* CARDS & VAULT TAB (ALL 103 CARDS) */}
            {activeTab === 'cards' && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {['All', ...CARD_SERIES, 'Owned'].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setSeriesFilter(tab)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          seriesFilter === tab
                            ? 'bg-[#ff87b2]/15 border-[#ff87b2] text-white'
                            : 'bg-[#171226] border-white/12 text-[#cfc8de] hover:text-white'
                        }`}
                      >
                        {tab} {tab === 'Owned' ? `(${ownedCardIds.size})` : ''}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Filter by rarity tier"
                      value={rarityFilter}
                      onChange={(e) => setRarityFilter(Number(e.target.value))}
                      className="rounded-lg bg-[#171226] border border-white/12 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#ff87b2]"
                    >
                      <option value={-1}>All Rarities</option>
                      {RARITY_TIERS.map((r, i) => (
                        <option key={r.name} value={i}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-[#a99ec0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={cardSearch}
                        onChange={(e) => setCardSearch(e.target.value)}
                        placeholder="Search 103 characters..."
                        className="w-full rounded-lg bg-[#171226] border border-white/12 pl-10 pr-3.5 py-2 text-xs text-white placeholder-[#8f84a8] focus:outline-none focus:border-[#ff87b2]"
                      />
                    </div>
                  </div>
                </div>

                {/* Personal Vault Pull History */}
                {inventory.length > 0 && (
                  <div className="ax-surface rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#ff87b2]">
                        Your Cloud Vault ({inventory.length} pulled cards)
                      </p>
                      <span className="text-xs text-[#a99ec0]">Click heart to favorite</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
                      {inventory.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl bg-[#130e20] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {item.cardName}{' '}
                              <span className="text-xs font-normal text-[#ff87b2]">
                                · {item.finish}
                              </span>
                            </p>
                            <p className="text-[11px] text-[#a99ec0] truncate">
                              {item.rarity} · {item.edition} · {item.acquiredVia}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void toggleCardFavorite(item)}
                            aria-label={`Toggle favorite for ${item.cardName}`}
                            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                item.favorite ? 'fill-[#ff87b2] text-[#ff87b2]' : 'text-[#8f84a8]'
                              }`}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-xs font-mono-num text-[#a99ec0]">
                  Showing {filteredCards.length} of {CARDS.length} official cards
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                  {filteredCards.map((card) => {
                    const ownedItem = inventory.find((i) => i.cardId === card.id);
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setSelectedCardModal(card)}
                        className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff87b2] rounded-xl"
                      >
                        <CardVisual card={card} finish={ownedItem?.finish} interactive />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CRATES & ODDS TAB */}
            {activeTab === 'crates' && (
              <div className="space-y-10">
                {/* Latest Pull Reveal Banner */}
                <AnimatePresence mode="wait">
                  {lastPull && (
                    <motion.div
                      key={`${lastPull.card.id}-${lastPull.finish.name}-${account.xp}`}
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                      className="ax-surface rounded-2xl p-6 sm:p-7 border-[#ff87b2]/55 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                    >
                      <div className="md:col-span-3 max-w-[190px] mx-auto w-full">
                        <CardVisual
                          card={lastPull.card}
                          finish={lastPull.finish.name}
                          interactive
                        />
                      </div>
                      <div className="md:col-span-9 space-y-3">
                        <p className="ax-kicker">Crate Pull Unlocked</p>
                        <h3 className="font-display text-4xl sm:text-5xl text-white leading-none">
                          {lastPull.card.name}{' '}
                          <span style={{ color: lastPull.rarityColor }}>
                            ({lastPull.rarityName})
                          </span>
                        </h3>
                        <p className="text-sm text-[#e6dff2]">{lastPull.card.lore}</p>
                        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num pt-1">
                          <span className="text-[#ffecc5] font-bold">
                            Finish: {lastPull.finish.name}
                          </span>
                          <span className="text-[#80dfbd] font-bold">
                            +{lastPull.xpGained} XP Added
                          </span>
                          <span className="text-[#b8a4ff]">
                            Collection: {lastPull.card.series}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 6 Buyable Crates with Official pack-*.webp Art */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {CRATES.map((crate) => {
                    const affordable = account.acBalance >= crate.costAc;
                    return (
                      <article
                        key={crate.id}
                        className="ax-surface rounded-2xl p-6 flex flex-col justify-between gap-5 group"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-28 aspect-[2/3] shrink-0 flex items-center justify-center">
                            <img
                              src={crate.image}
                              alt={crate.name}
                              loading="lazy"
                              className="w-full h-full object-contain drop-shadow-[0_16px_26px_rgba(0,0,0,0.82)] transition-transform duration-500 group-hover:scale-[1.06] group-hover:-rotate-1"
                            />
                          </div>
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <span
                              className="font-mono-num text-[10px] font-bold uppercase tracking-wider block"
                              style={{ color: crate.accent }}
                            >
                              {crate.moon ? 'Moon Finish Pool' : 'Standard Finish Pool'} ·{' '}
                              {crate.slots} {crate.slots === 1 ? 'slot' : 'slots'}
                            </span>
                            <h3 className="font-display text-2xl sm:text-3xl text-white leading-none">
                              {crate.name}
                            </h3>
                            <p className="text-xs text-[#cfc8de] leading-snug">{crate.subtitle}</p>
                            <p className="font-mono-num text-sm font-bold text-[#ffd97d] pt-1">
                              {crate.costAc.toLocaleString()} AC
                            </p>
                            <p className="font-mono-num text-[10px] text-[#8f84a8]">
                              {crate.entries.length} characters in drop pool
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={pullBusy || !affordable}
                          onClick={() => void handleOpenCrate(crate.id)}
                          className="ax-btn-primary w-full py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-45"
                        >
                          {pullBusy
                            ? 'Opening...'
                            : affordable
                              ? `Open for ${crate.costAc.toLocaleString()} AC`
                              : 'Insufficient AC'}
                        </button>
                      </article>
                    );
                  })}
                </div>

                {/* Exact Drop Odds Calculator across ALL 19 official sources */}
                <div className="ax-surface rounded-2xl p-6 sm:p-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Calculator className="w-5 h-5 text-[#ff87b2]" />
                      <h3 className="font-display text-3xl text-white">
                        Exact Drop Odds Calculator
                      </h3>
                    </div>
                    <span className="font-mono-num text-xs text-[#a99ec0]">
                      All 19 Official Sources (6 Crates + 13 Milestone Packs)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        1. Select Crate or Pack
                      </span>
                      <select
                        value={oddsSourceId}
                        onChange={(e) => setOddsSourceId(e.target.value)}
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        <optgroup label="Buyable Crates">
                          {CRATES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.costAc.toLocaleString()} AC)
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Earned Milestone Packs">
                          {MILESTONE_PACKS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.entries.length} cards)
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </label>

                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        2. Target Character
                      </span>
                      <select
                        value={oddsCardId}
                        onChange={(e) => setOddsCardId(e.target.value)}
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        {eligibleOddsCards.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} — {RARITY_TIERS[c.tier].name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        3. Target Finish
                      </span>
                      <select
                        value={oddsFinishName}
                        onChange={(e) => setOddsFinishName(e.target.value)}
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        {eligibleOddsFinishes.map((f) => (
                          <option key={f.name} value={f.name}>
                            {f.name} ({f.description})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="rounded-xl bg-[#130e20] border border-white/10 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-[#a99ec0]">
                        Character Chance
                      </p>
                      <p className="font-mono-num text-2xl font-bold text-white mt-1">
                        {formatPercent(calculatedOdds.cardChance)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#130e20] border border-white/10 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-[#a99ec0]">
                        Finish Roll Chance
                      </p>
                      <p className="font-mono-num text-2xl font-bold text-[#b8a4ff] mt-1">
                        {formatPercent(calculatedOdds.finishChance)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#130e20] border border-[#ff87b2]/35 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-[#ff87b2]">
                        Combined Exact Odds
                      </p>
                      <p className="font-mono-num text-2xl font-bold text-[#ff87b2] mt-1">
                        {formatPercent(calculatedOdds.combinedChance)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 13 Official Milestone Packs Showcase */}
                <div className="space-y-4">
                  <div>
                    <p className="ax-kicker-violet">Earned Progression Packs</p>
                    <h3 className="mt-1 font-display text-3xl text-white">
                      13 Milestone &amp; Faction Packs
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {MILESTONE_PACKS.map((pack) => (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => setOddsSourceId(pack.id)}
                        className={`text-left group rounded-xl bg-[#151023] border p-3.5 space-y-2.5 transition-colors cursor-pointer ${
                          oddsSourceId === pack.id
                            ? 'border-[#ff87b2] bg-[#ff87b2]/10'
                            : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="aspect-[2/3] w-full flex items-center justify-center">
                          <img
                            src={pack.image}
                            alt={pack.name}
                            loading="lazy"
                            className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                        </div>
                        <div>
                          <p className="font-display text-lg text-white leading-tight">
                            {pack.name}
                          </p>
                          <p className="text-[11px] text-[#a99ec0] line-clamp-2 mt-0.5">
                            {pack.requirement}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PROFILE STUDIO TAB */}
            {activeTab === 'profile' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 ax-surface rounded-2xl p-6 sm:p-7 space-y-5">
                  <div>
                    <p className="ax-kicker">Profile Studio</p>
                    <h2 className="mt-1.5 font-display text-3xl text-white">
                      Customize Your Public Card
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Display Name
                      </span>
                      <input
                        type="text"
                        maxLength={60}
                        value={studioName}
                        onChange={(e) => setStudioName(e.target.value)}
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white"
                      />
                    </label>
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Equipped Title
                      </span>
                      <input
                        type="text"
                        maxLength={48}
                        value={studioTitle}
                        onChange={(e) => setStudioTitle(e.target.value)}
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Banner Theme
                      </span>
                      <select
                        value={studioBanner}
                        onChange={(e) =>
                          setStudioBanner(e.target.value as 'Moonrise' | 'Night' | 'Dawn')
                        }
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        <option value="Moonrise">Moonrise</option>
                        <option value="Night">Night</option>
                        <option value="Dawn">Dawn</option>
                      </select>
                    </label>
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Aura Effect
                      </span>
                      <select
                        value={studioEffect}
                        onChange={(e) =>
                          setStudioEffect(e.target.value as 'Sakura' | 'Orbit' | 'None')
                        }
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        <option value="Sakura">Sakura</option>
                        <option value="Orbit">Orbit</option>
                        <option value="None">None</option>
                      </select>
                    </label>
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Portrait Frame
                      </span>
                      <select
                        value={studioFrame}
                        onChange={(e) =>
                          setStudioFrame(e.target.value as 'Circle' | 'Diamond' | 'Square')
                        }
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        <option value="Circle">Circle</option>
                        <option value="Diamond">Diamond</option>
                        <option value="Square">Square</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Portrait Card
                      </span>
                      <select
                        value={studioPortrait}
                        onChange={(e) => setStudioPortrait(e.target.value)}
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        {CARDS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.series})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Featured Showcase
                      </span>
                      <select
                        value={studioFeatured}
                        onChange={(e) => setStudioFeatured(e.target.value)}
                        className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
                      >
                        {CARDS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.series})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                        Accent Hex
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={studioAccent}
                          onChange={(e) => setStudioAccent(e.target.value)}
                          className="h-10 w-12 rounded bg-transparent border border-white/15 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={studioAccent}
                          onChange={(e) => setStudioAccent(e.target.value)}
                          className="flex-1 rounded-lg bg-[#130e20] border border-white/15 px-3 py-2 text-xs font-mono-num text-white"
                        />
                      </div>
                    </label>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-[#d4cfe1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={studioPublic}
                      onChange={(e) => setStudioPublic(e.target.checked)}
                      className="rounded accent-[#ff87b2]"
                    />
                    Show my profile card on the public AscendX Global Leaderboard
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      void saveProfileStudio({
                        displayName: studioName,
                        title: studioTitle,
                        banner: studioBanner,
                        portraitCardId: studioPortrait,
                        featuredCardId: studioFeatured,
                        effect: studioEffect,
                        frame: studioFrame,
                        accentColor: studioAccent,
                        isPublic: studioPublic,
                      })
                    }
                    className="ax-btn-primary px-6 py-3 rounded-xl text-sm cursor-pointer"
                  >
                    Save Profile Studio Card
                  </button>
                </div>

                {/* Live Profile Banner Preview — Obsidian Editorial Dossier */}
                <div className="lg:col-span-5">
                  <div
                    className="rounded-[6px] overflow-hidden border border-white/15 relative"
                    style={{
                      backgroundColor:
                        studioBanner === 'Moonrise'
                          ? '#0d0e14'
                          : studioBanner === 'Dawn'
                            ? '#120d11'
                            : '#0b0e15',
                      backgroundImage:
                        'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
                      backgroundSize: '32px 32px',
                    }}
                  >
                    <div
                      className="h-[3px] w-full"
                      style={{ backgroundColor: studioAccent }}
                    />
                    <div className="p-5 space-y-5">
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-1.5 h-1.5 shrink-0"
                            style={{ backgroundColor: studioAccent }}
                          />
                          <span className="font-mono-num text-[10px] font-bold uppercase tracking-[0.18em] text-[#cfd3df]">
                            ASCENDX / DOSSIER PREVIEW
                          </span>
                        </div>
                        <span className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e93a4]">
                          {studioBanner} · {studioEffect}
                        </span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div
                          className={`w-20 h-20 overflow-hidden border shrink-0 bg-[#11131b] ${
                            studioFrame === 'Circle'
                              ? 'rounded-full'
                              : studioFrame === 'Square'
                                ? 'rounded-[6px]'
                                : 'rounded-[6px] ring-1 ring-offset-2 ring-offset-[#0d0e14]'
                          }`}
                          style={{
                            borderColor: studioAccent,
                            boxShadow:
                              studioFrame === 'Diamond'
                                ? `0 0 0 1px ${studioAccent}55`
                                : undefined,
                          }}
                        >
                          <CardVisual card={portraitCard} portraitOnly className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className="font-mono-num text-[10.5px] font-bold uppercase tracking-[0.16em]"
                            style={{ color: studioAccent }}
                          >
                            {studioTitle || 'Wayfinder'}
                          </p>
                          <h3 className="font-display text-3xl text-white truncate mt-0.5">
                            {studioName || 'AscendX Player'}
                          </h3>
                          <p className="font-mono-num text-xs text-[#9ea3b2] mt-0.5">
                            {levelProgress.division.toUpperCase()} · LV.{levelProgress.level}
                            {discordStatus.user ? ` · @${discordStatus.user.username}` : ''}
                          </p>
                        </div>
                        <img
                          src={currentDivisionObj.badgeImage}
                          alt={currentDivisionObj.name}
                          className="w-10 h-10 object-contain shrink-0"
                        />
                      </div>

                      <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[#8e93a4]">
                            FEATURED SPECIMEN
                          </p>
                          <p className="font-display text-2xl text-white mt-1 truncate">
                            {featuredCard.name}
                          </p>
                          <p className="text-xs text-[#c5c9d6] truncate">{featuredCard.title}</p>
                          <p className="font-mono-num text-[10.5px] text-[#777c8d] uppercase tracking-wider mt-1.5 truncate">
                            {featuredCard.series}
                          </p>
                        </div>
                        <div className="w-24 shrink-0">
                          <CardVisual card={featuredCard} compact />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* LEADERBOARD TAB — Live Discord Bot Standings + Web Cloud Profiles */}
            {activeTab === 'leaderboard' && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div
                    role="tablist"
                    aria-label="Leaderboard data source"
                    className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#14111d] border border-white/10"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={leaderboardSource === 'bot'}
                      onClick={() => setLeaderboardSource('bot')}
                      className={`px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        leaderboardSource === 'bot'
                          ? 'bg-[#ff82b0] text-[#120916]'
                          : 'text-[#b8b0c9] hover:text-white'
                      }`}
                    >
                      Live Discord Bot Standings
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={leaderboardSource === 'web'}
                      onClick={() => setLeaderboardSource('web')}
                      className={`px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        leaderboardSource === 'web'
                          ? 'bg-[#b6a4ff] text-[#110c21]'
                          : 'text-[#b8b0c9] hover:text-white'
                      }`}
                    >
                      Web Cloud Profiles ({leaderboard.length})
                    </button>
                  </div>
                  <p className="text-xs text-[#9a90b0]">
                    Link your Discord account to highlight your live bot rank automatically.
                  </p>
                </div>

                {leaderboardSource === 'bot' ? (
                  <LiveBotLeaderboard variant="full" reduceMotion={reduceMotion} />
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                      <div>
                        <p className="ax-kicker-violet">Cloud Vault Profiles</p>
                        <h2 className="mt-1.5 font-display text-4xl text-white flex items-center gap-2.5">
                          <Trophy className="w-7 h-7 text-[#ffd97d]" />
                          Web Collector Standings
                        </h2>
                      </div>
                      <p className="text-xs text-[#9a90b0]">
                        Public profiles published from the AscendX Profile Studio.
                      </p>
                    </div>

                    <div className="ax-surface rounded-xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-[#100d18] border-b border-white/10 text-[11px] font-semibold text-[#9a90b0]">
                            <tr>
                              <th className="py-3.5 px-5">#</th>
                              <th className="py-3.5 px-4">Collector</th>
                              <th className="py-3.5 px-4">Division</th>
                              <th className="py-3.5 px-4">Clan</th>
                              <th className="py-3.5 px-4 text-right">Cards</th>
                              <th className="py-3.5 px-5 text-right">XP</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.07]">
                            {leaderboard.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-12 px-5 text-center text-sm text-[#9a90b0]">
                                  <span className="text-white font-semibold">{CURRENT_SEASON_NAME}</span>{' '}
                                  just launched! Sign in and open a crate or save your Profile Studio card to claim #1.
                                </td>
                              </tr>
                            ) : (
                              leaderboard.map((entry, index) => {
                              const divObj =
                                DIVISIONS.find((d) => d.name === entry.division) ?? DIVISIONS[0];
                              return (
                                <tr
                                  key={entry.uid}
                                  className="hover:bg-white/[0.025] transition-colors"
                                >
                                  <td className="py-3.5 px-5 font-mono-num font-bold text-[#ff82b0]">
                                    {index === 0 ? (
                                      <Crown className="w-4 h-4 text-[#ffd97d] inline" />
                                    ) : (
                                      `#${index + 1}`
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <p className="font-bold text-white">{entry.displayName}</p>
                                    <p className="text-xs text-[#9a90b0]">
                                      {entry.title}
                                      {entry.discordUsername ? (
                                        <span className="font-mono-num text-[#ff82b0] ml-2">
                                          @{entry.discordUsername}
                                        </span>
                                      ) : null}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4 font-mono-num text-xs text-[#e6dff2]">
                                    <span className="inline-flex items-center gap-2">
                                      <img
                                        src={divObj.badgeImage}
                                        alt=""
                                        loading="lazy"
                                        className="w-5 h-5 object-contain"
                                      />
                                      Lv.{entry.level} · {entry.division}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 text-xs text-[#b6a4ff]">
                                    {entry.clanName || '—'}
                                  </td>
                                  <td className="py-3.5 px-4 text-right font-mono-num text-xs text-white">
                                    {entry.cardCount}
                                  </td>
                                  <td className="py-3.5 px-5 text-right font-mono-num font-bold text-[#ffd97d]">
                                    {entry.xp.toLocaleString()}
                                  </td>
                                </tr>
                              );
                            })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CLANS TAB */}
            {activeTab === 'clans' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <p className="ax-kicker">AscendX Clans</p>
                    <h2 className="mt-1.5 font-display text-4xl text-white flex items-center gap-2.5">
                      <Users className="w-7 h-7 text-[#b8a4ff]" />
                      Active Guilds &amp; Raid Squads
                    </h2>
                  </div>

                  {clans.length === 0 ? (
                    <div className="ax-surface rounded-2xl p-8 text-center space-y-2">
                      <p className="font-display text-2xl text-white">No Season 1 Clans Yet</p>
                      <p className="text-sm text-[#a99ec0]">
                        {CURRENT_SEASON_NAME} starts with a clean slate. Use the form on the right to found the very first clan!
                      </p>
                    </div>
                  ) : (
                    clans.map((clan) => {
                      const isMember = account.clanId === clan.id;
                      return (
                        <article
                          key={clan.id}
                          className="ax-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-[#b8a4ff]/15 text-[#b8a4ff] border border-[#b8a4ff]/35">
                                [{clan.tag}]
                              </span>
                              <h3 className="font-display text-2xl text-white">{clan.name}</h3>
                            </div>
                            <p className="text-xs text-[#cfc8de]">{clan.motto}</p>
                            <p className="font-mono-num text-[11px] text-[#a99ec0]">
                              Leader: {clan.leaderName} · {clan.memberCount} members ·{' '}
                              {clan.totalXp.toLocaleString()} Total XP
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={isMember}
                            onClick={() => void joinClan(clan)}
                            className="ax-btn-outline px-4 py-2 rounded-lg text-xs shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            {isMember ? 'Joined' : clan.isSeed ? 'Featured' : 'Join Clan'}
                          </button>
                        </article>
                      );
                    })
                  )}
                </div>

                <div className="lg:col-span-5 ax-surface rounded-2xl p-6 space-y-4">
                  <p className="ax-kicker-violet">Found A Clan</p>
                  <h3 className="font-display text-3xl text-white flex items-center gap-2">
                    <Swords className="w-6 h-6 text-[#ff87b2]" />
                    Register New Clan
                  </h3>
                  <form
                    className="space-y-3.5"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const ok = await createClan({
                        name: clanName,
                        tag: clanTag,
                        motto: clanMotto,
                      });
                      if (ok) {
                        setClanName('');
                        setClanTag('');
                        setClanMotto('');
                      }
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Clan Name (e.g. Moonlit Blades)"
                      value={clanName}
                      onChange={(e) => setClanName(e.target.value)}
                      className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Tag (2-8 uppercase letters/numbers, e.g. MOON)"
                      maxLength={8}
                      value={clanTag}
                      onChange={(e) => setClanTag(e.target.value.toUpperCase())}
                      className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm font-mono-num text-white placeholder-[#8f84a8]"
                      required
                    />
                    <textarea
                      rows={3}
                      placeholder="Clan motto & raid schedule..."
                      value={clanMotto}
                      onChange={(e) => setClanMotto(e.target.value)}
                      className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
                      required
                    />
                    {user ? (
                      <button
                        type="submit"
                        className="ax-btn-primary w-full py-3 rounded-xl text-xs cursor-pointer"
                      >
                        Create Cloud Clan
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="ax-btn-outline w-full py-3 rounded-xl text-xs cursor-pointer"
                      >
                        Sign In to Found a Clan
                      </button>
                    )}
                  </form>
                </div>
              </div>
            )}

            {/* COMMANDS TAB (ALL 262 OFFICIAL COMMANDS) */}
            {activeTab === 'commands' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="ax-kicker">Official Discord Reference</p>
                    <h2 className="mt-1.5 font-display text-4xl text-white flex items-center gap-2.5">
                      <Terminal className="w-7 h-7 text-[#ff87b2]" />
                      {BOT_COMMANDS.length} Bot Commands
                    </h2>
                  </div>
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-[#a99ec0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={cmdSearch}
                      onChange={(e) => setCmdSearch(e.target.value)}
                      placeholder="Search commands, categories, descriptions..."
                      className="w-full rounded-lg bg-[#171226] border border-white/15 pl-10 pr-3.5 py-2 text-xs text-white placeholder-[#8f84a8]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {commandCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCmdCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        cmdCategory === cat
                          ? 'bg-[#ff87b2]/15 border-[#ff87b2] text-white'
                          : 'bg-[#171226] border-white/10 text-[#cfc8de] hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <p className="text-xs font-mono-num text-[#a99ec0]">
                  Showing {filteredCommands.length} commands
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredCommands.map((item) => (
                    <div
                      key={`${item.category}-${item.cmd}`}
                      className="ax-surface rounded-xl p-4 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="font-mono-num text-sm font-bold text-[#ff87b2]">
                            {item.cmd}
                          </code>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#b8a4ff]">
                            {item.category}
                          </span>
                          {item.access !== 'Member' && (
                            <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-white/8 text-[#ffd97d]">
                              {item.access}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#cfc8de] leading-relaxed">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCommand(`/${item.name}`)}
                        aria-label={`Copy /${item.name}`}
                        className="p-2 rounded-lg bg-[#130e20] border border-white/10 text-[#cfc8de] hover:text-white cursor-pointer shrink-0"
                      >
                        {copiedCmd === `/${item.name}` ? (
                          <Check className="w-3.5 h-3.5 text-[#80dfbd]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* DISCORD LINK TAB (Public-safe) */}
            {activeTab === 'connect' && (
              <DiscordBotHub onOpenAdmin={isOwner ? () => selectTab('admin') : undefined} />
            )}

            {/* OWNER ADMIN PANEL TAB (Strictly Owner Only) */}
            {activeTab === 'admin' && isOwner && <AdminPanel />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Card Detail Modal */}
      <AnimatePresence>
        {selectedCardModal && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            onClick={() => setSelectedCardModal(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="ax-surface rounded-2xl max-w-2xl w-full p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center relative"
            >
              <button
                type="button"
                aria-label="Close card modal"
                onClick={() => setSelectedCardModal(null)}
                className="absolute top-4 right-4 p-2 rounded-lg text-[#a99ec0] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="sm:col-span-5 max-w-[230px] mx-auto w-full">
                <CardVisual
                  card={selectedCardModal}
                  finish={inventory.find((i) => i.cardId === selectedCardModal.id)?.finish}
                  interactive
                />
              </div>
              <div className="sm:col-span-7 space-y-3">
                <p
                  className="font-mono-num text-xs font-bold uppercase tracking-wider"
                  style={{ color: RARITY_TIERS[selectedCardModal.tier].color }}
                >
                  {RARITY_TIERS[selectedCardModal.tier].name} · {selectedCardModal.series}
                </p>
                <h3 className="font-display text-4xl text-white leading-none">
                  {selectedCardModal.name}
                </h3>
                <p className="text-sm font-semibold text-[#ff87b2]">{selectedCardModal.title}</p>
                <p className="text-sm text-[#e6dff2] leading-relaxed">{selectedCardModal.lore}</p>
                <div className="pt-2 space-y-1 text-xs text-[#b8adc9]">
                  <p>
                    <strong className="text-white">Faction:</strong> {selectedCardModal.faction}
                  </p>
                  <p>
                    <strong className="text-white">Edition:</strong> {selectedCardModal.edition} (
                    {selectedCardModal.variant})
                  </p>
                  <p>
                    <strong className="text-white">Evolution Forms:</strong>{' '}
                    {selectedCardModal.forms.join(' → ')}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
