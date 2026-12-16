import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Globe,
  RefreshCw,
  Search,
  Server,
  Swords,
  Trophy,
} from '../lib/lucideIcons';
import { CARDS, DIVISIONS, MEDIA_ASSETS } from '../data/ascendxData';
import { CURRENT_SEASON_NAME, CURRENT_SEASON_SHORT } from '../data/seasonConfig';
import { buildApiUrl } from '../utils/apiBase';
import { CountUpNumber, EDITORIAL_EASE } from './MotionPrimitives';

export type BotLeaderboardMetric = 'xp' | 'coins' | 'cards' | 'battle' | 'clans';
export type BotLeaderboardScope = 'global' | 'local';

export interface BotLeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  username: string;
  title: string;
  division: string;
  level: number;
  primaryValue: number;
  primaryLabel: string;
  secondaryLabel: string;
  isRequester: boolean;
  featuredCardId: string;
  clanTag: string | null;
  clanName: string | null;
  acBalance: number;
  cardCount: number;
  xp: number;
  battleRating: number;
  prestige: number;
}

export interface BotLeaderboardResponse {
  snapshot: {
    scope: BotLeaderboardScope;
    metric: BotLeaderboardMetric;
    metricTitle: string;
    guildId: string | null;
    guildName: string;
    page: number;
    pageSize: number;
    totalPages: number;
    totalEntries: number;
    entries: BotLeaderboardEntry[];
    topScore: number;
    requesterEntry: BotLeaderboardEntry | null;
    gapToNextRank: number | null;
    gapUnit: string;
  };
  guilds: Array<{
    id: string;
    name: string;
    playerCount: number;
    memberCount: number;
  }>;
  botStats: {
    botOnline: boolean;
    botTag: string | null;
    guildCount: number;
    totalPlayers: number;
    totalClans: number;
    totalCardsCollected: number;
    totalXpPool: number;
    season?: {
      number: number;
      name: string;
      epoch: string;
      startedAt: string;
    };
    activeRaid: {
      tier: number;
      bossName: string;
      bossTitle: string;
      bossCardId: string;
      currentHp: number;
      maxHp: number;
      defeatedCount: number;
    };
  };
  updatedAt: string;
}

const METRICS: { id: BotLeaderboardMetric; label: string; shortLabel: string }[] = [
  { id: 'xp', label: 'XP & Levels', shortLabel: 'XP' },
  { id: 'coins', label: 'Ascend Coins', shortLabel: 'Coins' },
  { id: 'cards', label: 'Card Codex', shortLabel: 'Cards' },
  { id: 'battle', label: 'Arena ELO', shortLabel: 'Arena' },
  { id: 'clans', label: 'Clans Power', shortLabel: 'Clans' },
];

interface LiveBotLeaderboardProps {
  variant?: 'compact' | 'full';
  reduceMotion?: boolean;
  onViewFull?: () => void;
}

function getCardImage(cardId: string): string {
  return CARDS.find((c) => c.id === cardId)?.image ?? MEDIA_ASSETS.logo;
}

function getDivisionBadge(divisionName: string): string {
  return (DIVISIONS.find((d) => d.name === divisionName) ?? DIVISIONS[0]).badgeImage;
}

export function LiveBotLeaderboard({
  variant = 'full',
  reduceMotion = false,
  onViewFull,
}: LiveBotLeaderboardProps) {
  const isCompact = variant === 'compact';
  const [scope, setScope] = useState<BotLeaderboardScope>('global');
  const [guildId, setGuildId] = useState<string>('');
  const [metric, setMetric] = useState<BotLeaderboardMetric>('xp');
  const [page, setPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [data, setData] = useState<BotLeaderboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const pageSize = isCompact ? 5 : 10;

  const fetchLeaderboard = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const params = new URLSearchParams({
          scope,
          metric,
          page: String(page),
          pageSize: String(pageSize),
        });
        if (scope === 'local' && guildId) {
          params.set('guildId', guildId);
        }
        const res = await fetch(buildApiUrl(`/api/bot/leaderboard?${params.toString()}`), {
          credentials: 'include',
        });
        if (!res.ok) {
          throw new Error(`Unable to load live bot standings (${res.status})`);
        }
        const json = (await res.json()) as BotLeaderboardResponse;
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach AscendX bot server.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [guildId, metric, page, pageSize, scope],
  );

  useEffect(() => {
    void fetchLeaderboard(Boolean(data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchLeaderboard]);

  // Keep website standings synced with Discord activity every 30s
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchLeaderboard(true);
      }
    }, 30_000);
    return () => window.clearInterval(id);
  }, [fetchLeaderboard]);

  const filteredEntries = useMemo(() => {
    const entries = data?.snapshot.entries ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q) ||
        e.division.toLowerCase().includes(q) ||
        (e.clanName && e.clanName.toLowerCase().includes(q)) ||
        (e.clanTag && e.clanTag.toLowerCase().includes(q)),
    );
  }, [data, searchQuery]);

  const topThree = useMemo(() => {
    if (isCompact || page !== 1 || searchQuery.trim()) return [];
    return filteredEntries.slice(0, 3);
  }, [filteredEntries, isCompact, page, searchQuery]);

  const guilds = data?.guilds ?? [];
  const botStats = data?.botStats;
  const raid = botStats?.activeRaid;
  const raidHpPct = raid && raid.maxHp > 0 ? Math.max(0, Math.min(100, (raid.currentHp / raid.maxHp) * 100)) : 100;
  const updatedTime = data?.updatedAt
    ? new Date(data.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  const handleSelectServer = (selectedId: string) => {
    setPage(1);
    if (!selectedId) {
      setScope('global');
      setGuildId('');
    } else {
      setScope('local');
      setGuildId(selectedId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Live Bot Status + Scope / Refresh controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#a99ec0]">
            <span className="ax-kicker">
              {botStats?.season ? `Season ${botStats.season.number}` : CURRENT_SEASON_SHORT} · Live Bot Standings
            </span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] text-[#d4cfe1]">
              {botStats?.botOnline ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6fe0b7]" aria-hidden="true" />
                  {botStats.botTag || 'AscendX Bot'} connected
                </>
              ) : (
                <span>Bot snapshot synced</span>
              )}
            </span>
            {updatedTime && (
              <>
                <span aria-hidden="true" className="text-white/20">·</span>
                <span className="font-mono-num text-[11px]">Updated {updatedTime}</span>
              </>
            )}
          </div>
          <h2 className="font-display text-3xl sm:text-5xl text-white leading-[0.94]">
            {data?.snapshot.guildName || 'AscendX Global Network'}
          </h2>
          <p className="text-sm text-[#b8b0c9] max-w-xl">
            Pulled directly from the live Discord bot database. Every message, crate pull, raid
            hit, and duel updates these standings automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Server / Scope selector */}
          {guilds.length > 0 && (
            <label className="inline-flex items-center gap-2 rounded-lg bg-[#14111d] border border-white/12 px-3 py-2 text-xs text-[#d4cfe1]">
              {scope === 'local' ? (
                <Server className="w-3.5 h-3.5 text-[#ff82b0] shrink-0" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-[#b6a4ff] shrink-0" />
              )}
              <span className="sr-only">Leaderboard scope</span>
              <select
                value={scope === 'local' ? guildId : ''}
                onChange={(e) => handleSelectServer(e.target.value)}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer pr-1"
              >
                <option value="" className="bg-[#14111d] text-white">
                  Global Network ({botStats?.totalPlayers ?? 0})
                </option>
                {guilds.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#14111d] text-white">
                    {g.name} {g.playerCount > 0 ? `(${g.playerCount})` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={() => void fetchLeaderboard(true)}
            disabled={refreshing}
            className="ax-btn-outline px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Sync Now
          </button>

          {isCompact && onViewFull && (
            <button
              type="button"
              onClick={onViewFull}
              className="ax-btn-primary px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              Full Leaderboard
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quantitative Live Metrics Strip — crisp hairline ledger */}
      {botStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/10 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          <div className="py-4 pr-4">
            <p className="text-[11px] font-semibold text-[#9a90b0]">Active Discord Players</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-white">
              <CountUpNumber value={botStats.totalPlayers} disabled={reduceMotion} />
            </p>
          </div>
          <div className="py-4 lg:px-5">
            <p className="text-[11px] font-semibold text-[#9a90b0]">Connected Servers</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-white">
              <CountUpNumber value={botStats.guildCount} disabled={reduceMotion} />
            </p>
          </div>
          <div className="py-4 pr-4 lg:px-5">
            <p className="text-[11px] font-semibold text-[#9a90b0]">Cards Drawn in Bot</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#ff82b0]">
              <CountUpNumber value={botStats.totalCardsCollected} disabled={reduceMotion} />
            </p>
          </div>
          <div className="py-4 lg:pl-5">
            <p className="text-[11px] font-semibold text-[#9a90b0] flex items-center justify-between gap-2">
              <span>Raid Tier {raid?.tier ?? 1} · {raid?.bossName ?? 'Vesper'}</span>
              <span className="font-mono-num text-[#ffd97d]">{Math.round(raidHpPct)}% HP</span>
            </p>
            <div className="mt-2.5 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: raidHpPct / 100 }}
                transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
                className="h-full bg-gradient-to-r from-[#ff82b0] to-[#ffd97d] origin-left"
              />
            </div>
            <p className="mt-1.5 font-mono-num text-[11px] text-[#9a90b0]">
              {(raid?.currentHp ?? 0).toLocaleString()} / {(raid?.maxHp ?? 25000).toLocaleString()} HP
            </p>
          </div>
        </div>
      )}

      {/* Metric Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Leaderboard metric"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#14111d] border border-white/10"
        >
          {METRICS.map((m) => {
            const active = metric === m.id;
            return (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setMetric(m.id);
                  setPage(1);
                }}
                className={`relative px-3.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#120916]' : 'text-[#b8b0c9] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={reduceMotion ? undefined : `lb-metric-pill-${variant}`}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-md bg-[#ff82b0]"
                  />
                )}
                <span className="relative z-10">{isCompact ? m.shortLabel : m.label}</span>
              </button>
            );
          })}
        </div>

        {!isCompact && (
          <label className="relative block w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#9a90b0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter player, @handle, clan..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#14111d] border border-white/10 text-xs text-white placeholder:text-[#7e7496] focus:outline-none focus:border-[#ff82b0]"
            />
          </label>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-[#ff7b9c]/35 bg-[#ff7b9c]/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#ffc2d1]">{error}</p>
          <button
            type="button"
            onClick={() => void fetchLeaderboard(false)}
            className="ax-btn-outline px-4 py-2 rounded-lg text-xs cursor-pointer whitespace-nowrap shrink-0"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Full Variant Top-3 Podium */}
      {!loading && !error && topThree.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const portrait = getCardImage(entry.featuredCardId);
            const rankAccent =
              idx === 0 ? '#ffd97d' : idx === 1 ? '#d7dff5' : '#e5a989';
            return (
              <motion.article
                key={`${metric}-${entry.id}`}
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: idx * 0.07, ease: EDITORIAL_EASE }}
                className={`ax-surface rounded-xl p-5 flex items-center gap-4 ${
                  idx === 0 ? 'border-[#ffd97d]/35' : ''
                }`}
              >
                <div className="relative w-14 h-16 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-[#1a1526]">
                  <img
                    src={portrait}
                    alt={`${entry.name} showcase card`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono-num font-bold" style={{ color: rankAccent }}>
                    {idx === 0 ? <Crown className="w-3.5 h-3.5" /> : <Trophy className="w-3.5 h-3.5" />}
                    <span>Rank #{entry.rank}</span>
                    {entry.isRequester && <span className="text-[#ff82b0]">· You</span>}
                  </div>
                  <p className="font-bold text-white truncate text-base">{entry.name}</p>
                  <p className="text-xs text-[#a59bb9] truncate">
                    {entry.username && metric !== 'clans' ? `@${entry.username}` : entry.secondaryLabel}
                  </p>
                  <p className="font-mono-num text-sm font-bold text-white pt-0.5">
                    {entry.primaryLabel}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Main Standings Ledger Table */}
      <div className="ax-surface rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#100d18] border-b border-white/10 text-[11px] font-semibold text-[#9a90b0]">
              <tr>
                <th className="py-3.5 px-5 w-16">Rank</th>
                <th className="py-3.5 px-4">{metric === 'clans' ? 'Clan' : 'Player'}</th>
                <th className="py-3.5 px-4 hidden sm:table-cell">
                  {metric === 'clans' ? 'Members' : 'Division'}
                </th>
                <th className="py-3.5 px-4 hidden md:table-cell">
                  {metric === 'clans' ? 'Raid Damage' : 'Collection'}
                </th>
                <th className="py-3.5 px-5 text-right">{data?.snapshot.metricTitle || 'Score'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {loading && !data ? (
                Array.from({ length: isCompact ? 4 : 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-5"><div className="h-4 w-7 bg-white/10 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-40 bg-white/10 rounded" /></td>
                    <td className="py-4 px-4 hidden sm:table-cell"><div className="h-4 w-24 bg-white/10 rounded" /></td>
                    <td className="py-4 px-4 hidden md:table-cell"><div className="h-4 w-16 bg-white/10 rounded" /></td>
                    <td className="py-4 px-5 text-right"><div className="h-4 w-20 bg-white/10 rounded ml-auto" /></td>
                  </tr>
                ))
              ) : filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-5 text-center text-sm text-[#9a90b0]">
                    <span className="text-white font-semibold">
                      {botStats?.season?.name || CURRENT_SEASON_NAME}
                    </span>{' '}
                    is live with a fresh ladder! Run{' '}
                    <code className="font-mono-num text-[#ff82b0]">/start</code> or chat in Discord
                    to claim #1.
                  </td>
                </tr>
              ) : (
                <AnimatePresence mode="popLayout">
                  {filteredEntries.map((entry, idx) => {
                    const cardThumb = getCardImage(entry.featuredCardId);
                    const divBadge = getDivisionBadge(entry.division);
                    return (
                      <motion.tr
                        key={`${scope}-${metric}-${entry.id}`}
                        initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={reduceMotion ? undefined : { opacity: 0, x: 12 }}
                        transition={{ duration: 0.28, delay: Math.min(idx * 0.035, 0.28), ease: EDITORIAL_EASE }}
                        className={`transition-colors ${
                          entry.isRequester
                            ? 'bg-[#ff82b0]/10 hover:bg-[#ff82b0]/14'
                            : 'hover:bg-white/[0.025]'
                        }`}
                      >
                        <td className="py-3.5 px-5 font-mono-num font-bold text-xs">
                          {entry.rank === 1 ? (
                            <span className="text-[#ffd97d] inline-flex items-center gap-1">
                              <Crown className="w-3.5 h-3.5" /> 1
                            </span>
                          ) : (
                            <span className={entry.rank <= 3 ? 'text-[#ff82b0]' : 'text-[#9a90b0]'}>
                              #{entry.rank}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={cardThumb}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="w-9 h-9 rounded-lg object-cover object-top border border-white/12 shrink-0 bg-[#1a1526]"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-white truncate">
                                {entry.name}
                                {entry.isRequester && (
                                  <span className="ml-2 font-mono-num text-[11px] text-[#ff82b0]">
                                    (You)
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-[#9a90b0] truncate">
                                {metric === 'clans' ? (
                                  entry.title || 'AscendX Guild'
                                ) : (
                                  <>
                                    {entry.title}
                                    {entry.username && (
                                      <>
                                        <span aria-hidden="true"> · </span>
                                        <span className="font-mono-num text-[#c7bddb]">
                                          @{entry.username}
                                        </span>
                                      </>
                                    )}
                                    {entry.clanTag && (
                                      <>
                                        <span aria-hidden="true"> · </span>
                                        <span className="font-mono-num text-[#b6a4ff]">
                                          [{entry.clanTag}]
                                        </span>
                                      </>
                                    )}
                                  </>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 hidden sm:table-cell font-mono-num text-xs text-[#d4cfe1]">
                          {metric === 'clans' ? (
                            <span>{entry.division}</span>
                          ) : (
                            <span className="inline-flex items-center gap-2">
                              <img
                                src={divBadge}
                                alt=""
                                loading="lazy"
                                className="w-5 h-5 object-contain"
                              />
                              Lv.{entry.level} · {entry.division}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 hidden md:table-cell font-mono-num text-xs text-[#b8b0c9]">
                          {metric === 'clans' ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Swords className="w-3.5 h-3.5 text-[#ff82b0]" />
                              {entry.secondaryLabel}
                            </span>
                          ) : (
                            <span>
                              {entry.cardCount} / {CARDS.length} cards
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-num font-bold text-white">
                          <span className={entry.rank === 1 ? 'text-[#ffd97d]' : 'text-white'}>
                            {entry.primaryLabel}
                          </span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination / Requester Rank Bar */}
        {data && (
          <div className="px-5 py-3 bg-[#100d18] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9a90b0]">
            <div>
              {data.snapshot.requesterEntry ? (
                <span>
                  Your rank:{' '}
                  <strong className="font-mono-num text-white">
                    #{data.snapshot.requesterEntry.rank}
                  </strong>{' '}
                  ({data.snapshot.requesterEntry.primaryLabel})
                  {data.snapshot.gapToNextRank !== null && (
                    <span>
                      {' '}
                      · {data.snapshot.gapToNextRank.toLocaleString()} {data.snapshot.gapUnit} to
                      next rank
                    </span>
                  )}
                </span>
              ) : (
                <span>
                  Showing {filteredEntries.length} of {data.snapshot.totalEntries} ranked{' '}
                  {metric === 'clans' ? 'clans' : 'players'}
                </span>
              )}
            </div>

            {!isCompact && data.snapshot.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-md border border-white/12 text-white hover:border-[#ff82b0] disabled:opacity-35 cursor-pointer"
                  aria-label="Previous leaderboard page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-xs text-white">
                  {data.snapshot.page} / {data.snapshot.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.snapshot.totalPages}
                  onClick={() => setPage((p) => Math.min(data.snapshot.totalPages, p + 1))}
                  className="p-1.5 rounded-md border border-white/12 text-white hover:border-[#ff82b0] disabled:opacity-35 cursor-pointer"
                  aria-label="Next leaderboard page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
