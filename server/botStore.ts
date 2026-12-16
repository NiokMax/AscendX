import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ALL_CARD_SOURCES,
  CARDS,
  CARD_SERIES,
  CRATES,
  DIVISIONS,
  FINISHES,
  MILESTONE_PACKS,
  RARITY_TIERS,
  SHOP_COSMETICS,
  type CardDefinition,
  type CrateDefinition,
} from '../src/data/ascendxData.ts';
import {
  CURRENT_SEASON_EPOCH,
  CURRENT_SEASON_NAME,
  CURRENT_SEASON_NUMBER,
  CURRENT_SEASON_STARTED_AT,
} from '../src/data/seasonConfig.ts';
import { calculateLevelAndDivision } from '../src/utils/gameLogic.ts';

export interface BotOwnedCard {
  uid: string;
  cardId: string;
  finishName: string;
  rarityName: string;
  tier: number;
  locked: boolean;
  evolvedStage: number;
  acquiredAt: string;
  acquiredVia: string;
}

export interface BotTransaction {
  at: string;
  delta: number;
  reason: string;
}

export interface BotQuestState {
  date: string;
  weekKey: string;
  pullsToday: number;
  gamesWonToday: number;
  raidHitsToday: number;
  pullsWeek: number;
  claimedDaily: boolean;
  claimedWeekly: boolean;
}

export interface BotAlbumRecord {
  name: string;
  cardUids: string[];
  createdAt: string;
}

export interface BotGoalRecord {
  id: string;
  metric: 'level' | 'coins' | 'cards' | 'streak' | 'battles';
  target: number;
  completed: boolean;
  createdAt: string;
}

export interface BotReminderRecord {
  id: string;
  note: string;
  dueAt: number;
  createdAt: string;
}

export interface BotGiveawayRecord {
  id: string;
  prize: string;
  hostName: string;
  hostId: string;
  winnersCount: number;
  endsAt: number;
  entrants: Record<string, string>; // userId -> displayName
  ended: boolean;
  winners: string[];
}

export interface BotCustomCommandRecord {
  key: string;
  reply: string;
  authorName: string;
  uses: number;
  createdAt: string;
}

export interface BotServerSettings {
  welcomeEnabled: boolean;
  welcomeMessage: string;
  levelRoles: Record<string, string>; // level -> role name
}

export interface BotCommandSetting {
  enabled: boolean;
  cooldownSec: number;
  role?: string;
  channel?: string;
}

export type LeaderboardMetric = 'xp' | 'coins' | 'cards' | 'battle' | 'clans';
export type LeaderboardScope = 'local' | 'global';

export interface GlobalLeaderboardChannelConfig {
  guildId: string;
  guildName: string;
  channelId: string;
  messageId: string;
  metric: LeaderboardMetric;
  updatedAt: string;
}

export interface BotGuildConfig {
  guildId: string;
  guildName: string;
  prefix: string;
  language: string;
  xpMultiplier: number;
  roleXpMultipliers: Record<string, number>;
  welcome: {
    enabled: boolean;
    channelId: string;
    message: string;
  };
  levelup: {
    enabled: boolean;
    channelMode: 'current' | 'custom' | 'dm';
    channelId: string;
    message: string;
    minLevel: number;
    milestonesOnly: boolean;
  };
  levelRoles: Record<string, string>;
  levelRolesMode: 'stack' | 'replace';
  levelRolesRetain: boolean;
  aliases: Record<string, string>;
  commandSettings: Record<string, BotCommandSetting>;
  ignoredChannels: string[];
  ignoredRoles: string[];
  localLeaderboardChannelId: string;
  localLeaderboardMessageId: string;
  localLeaderboardMetric: LeaderboardMetric;
  cardSpawn: {
    enabled: boolean;
    channelId: string;
    minMessages: number;
    maxMessages: number;
    cooldownSec: number;
  };
}

export const DEFAULT_GUILD_PREFIX = 'ax<';

export interface BotPlayerRecord {
  id: string;
  username: string;
  displayName: string;
  createdAt: string;
  acBalance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  xp: number;
  level: number;
  division: string;
  prestige: number;
  dailyStreak: number;
  lastDailyDate: string;
  lastWeeklyKey: string;
  lastMonthlyKey: string;
  cratesOwned: Record<string, number>;
  packsOwned: Record<string, number>;
  cards: BotOwnedCard[];
  cosmeticsOwned: string[];
  equipped: {
    banner?: string;
    background?: string;
    accent?: string;
    frame?: string;
    title?: string;
    badge?: string;
    bar?: string;
    theme?: string;
    effect?: string;
    featuredCardId?: string;
  };
  wishlist: string[];
  friends: string[];
  repReceived: number;
  lastRepDate: string;
  claimedBooks: string[];
  claimedMilestones: number[];
  achievements: string[];
  quests: BotQuestState;
  clanId: string | null;
  transactions: BotTransaction[];
  battleWins: number;
  battleLosses: number;
  battleRating: number;
  craftsCompleted: number;
  birthday: string;
  albums: Record<string, BotAlbumRecord>;
  goals: BotGoalRecord[];
  reminders: BotReminderRecord[];
  language: string;
  privacyPublic: boolean;
  dmNotifications: boolean;
  levelUpPings: boolean;
  showcase: string[];
  showcasePublic: boolean;
  showcaseNote: string;
  favouriteWishlistId: string;
  friendRequestsIn: string[];
  rivals: string[];
  rivalRequestsIn: string[];
  activityByDay: Record<string, number>;
  guildIds: string[];
  guildXp: Record<string, number>;
  lastAnnouncedLevel?: number;
  lastLevelUpAnnouncedAt?: number;
  claimedCosmeticLevels?: number[];
}

export interface BotClanRecord {
  id: string;
  name: string;
  tag: string;
  motto: string;
  leaderId: string;
  memberIds: string[];
  totalXp: number;
  raidDamage: number;
  createdAt: string;
}

export interface BotRaidContributor {
  userId: string;
  username: string;
  damage: number;
  hits: number;
}

export interface BotRaidState {
  tier: number;
  bossName: string;
  bossTitle: string;
  bossCardId: string;
  maxHp: number;
  currentHp: number;
  defeatedCount: number;
  contributors: Record<string, BotRaidContributor>;
  lastHitAt: Record<string, number>;
}

export interface BotTradeOffer {
  id: string;
  fromUserId: string;
  fromUsername: string;
  toUserId: string;
  toUsername: string;
  offeredCardUid: string;
  offeredCardId: string;
  offeredFinish: string;
  requestedCardId: string;
  status: 'open' | 'accepted' | 'cancelled';
  createdAt: string;
}

export interface BotPollRecord {
  id: string;
  question: string;
  options: string[];
  votes: Record<string, number>;
  creatorName: string;
  createdAt: string;
}

export interface BotSeasonState {
  number: number;
  name: string;
  epoch: string;
  startedAt: string;
}

interface PersistedBotState {
  version: number;
  season: BotSeasonState;
  players: Record<string, BotPlayerRecord>;
  clans: Record<string, BotClanRecord>;
  raid: BotRaidState;
  trades: Record<string, BotTradeOffer>;
  polls: Record<string, BotPollRecord>;
  giveaways: Record<string, BotGiveawayRecord>;
  customCommands: Record<string, BotCustomCommandRecord>;
  serverSettings: BotServerSettings;
  guilds: Record<string, BotGuildConfig>;
  globalLeaderboardChannel: GlobalLeaderboardChannelConfig;
}

export const OFFICIAL_MILESTONES: ReadonlyArray<{
  level: number;
  packId: string;
  count: number;
}> = [
  { level: 5, packId: 'starter', count: 1 },
  { level: 10, packId: 'ascension', count: 1 },
  { level: 15, packId: 'moon', count: 1 },
  { level: 20, packId: 'ascension', count: 1 },
  { level: 25, packId: 'frost', count: 1 },
  { level: 30, packId: 'elite', count: 1 },
  { level: 35, packId: 'tide', count: 1 },
  { level: 45, packId: 'moon', count: 1 },
  { level: 50, packId: 'elite', count: 2 },
  { level: 55, packId: 'ember', count: 1 },
  { level: 65, packId: 'grove', count: 1 },
  { level: 75, packId: 'elite', count: 3 },
  { level: 85, packId: 'astral', count: 1 },
  { level: 95, packId: 'moon', count: 2 },
  { level: 100, packId: 'prestige', count: 1 },
  { level: 150, packId: 'prestige', count: 3 },
  { level: 200, packId: 'transcendent', count: 1 },
  { level: 300, packId: 'transcendent', count: 2 },
  { level: 500, packId: 'transcendent', count: 5 },
];

export interface GlobalLevelReward {
  level: number;
  cosmeticIds: readonly string[];
  label: string;
}

export interface AwardedGlobalCosmetic {
  level: number;
  cosmeticId: string;
  slot: string;
}

/**
 * Global level-up cosmetic milestones unlocked automatically for every player
 * across all servers as they level up. All IDs map directly to SHOP_COSMETICS
 * and render natively on Profile & Rank cards via `/shop equip`.
 */
export const GLOBAL_LEVEL_REWARDS: ReadonlyArray<GlobalLevelReward> = [
  { level: 2, cosmeticIds: ['pulse-banner'], label: 'Pulse Banner' },
  { level: 4, cosmeticIds: ['pulse-background'], label: 'Pulse Background' },
  { level: 6, cosmeticIds: ['pulse-frame'], label: 'Pulse Avatar Frame' },
  { level: 8, cosmeticIds: ['pulse-bar'], label: 'Pulse XP Bar' },
  { level: 10, cosmeticIds: ['pulse-theme', 'soft-sparkles'], label: 'Pulse Theme & Soft Sparkles FX' },
  { level: 12, cosmeticIds: ['frost-banner'], label: 'Frost Banner' },
  { level: 15, cosmeticIds: ['frost-background'], label: 'Frost Background' },
  { level: 18, cosmeticIds: ['frost-frame'], label: 'Frost Avatar Frame' },
  { level: 20, cosmeticIds: ['frost-theme', 'sakura-petals'], label: 'Frost Theme & Sakura Petals FX' },
  { level: 25, cosmeticIds: ['nova-banner', 'nova-background'], label: 'Nova Banner & Background' },
  { level: 30, cosmeticIds: ['nova-frame', 'snowfall'], label: 'Nova Frame & Snowfall FX' },
  { level: 35, cosmeticIds: ['nova-theme', 'nova-title'], label: 'Nova Theme & Title' },
  { level: 40, cosmeticIds: ['solar-banner', 'solar-background'], label: 'Solar Banner & Background' },
  { level: 50, cosmeticIds: ['solar-theme', 'crimson-embers'], label: 'Solar Theme & Crimson Embers FX' },
  { level: 60, cosmeticIds: ['prism-banner', 'prism-background'], label: 'Prism Banner & Background' },
  { level: 75, cosmeticIds: ['prism-theme', 'prism-frame'], label: 'Prism Theme & Frame' },
  { level: 100, cosmeticIds: ['eclipse-banner', 'eclipse-background', 'celestial-orbit'], label: 'Eclipse Set & Celestial Orbit FX' },
  { level: 150, cosmeticIds: ['eclipse-theme', 'eclipse-title'], label: 'Eclipse Theme & Title' },
  { level: 200, cosmeticIds: ['aether-banner', 'aether-background'], label: 'Aether Banner & Background' },
  { level: 300, cosmeticIds: ['aether-theme', 'eclipse-halo'], label: 'Aether Theme & Eclipse Halo FX' },
  { level: 500, cosmeticIds: ['aether-title', 'aether-badge'], label: 'Aether Immortal Title & Badge' },
];

export function grantGlobalLevelRewards(player: BotPlayerRecord): AwardedGlobalCosmetic[] {
  if (!Array.isArray(player.claimedCosmeticLevels)) {
    player.claimedCosmeticLevels = [];
  }
  if (!Array.isArray(player.cosmeticsOwned)) {
    player.cosmeticsOwned = ['pulse-title'];
  }
  const awarded: AwardedGlobalCosmetic[] = [];
  for (const reward of GLOBAL_LEVEL_REWARDS) {
    if (player.level >= reward.level && !player.claimedCosmeticLevels.includes(reward.level)) {
      player.claimedCosmeticLevels.push(reward.level);
      for (const cosmeticId of reward.cosmeticIds) {
        if (!player.cosmeticsOwned.includes(cosmeticId)) {
          player.cosmeticsOwned.push(cosmeticId);
        }
        const meta = SHOP_COSMETICS.find((item) => item.id === cosmeticId);
        awarded.push({
          level: reward.level,
          cosmeticId,
          slot: meta?.slot ?? 'cosmetic',
        });
      }
    }
  }
  if (awarded.length > 0) {
    scheduleBotStateSave();
  }
  return awarded;
}

const RAID_BOSS_ROTATION = [
  { name: 'Vesper', title: 'Arbiter of the Ninth Bell', cardId: 'vesper' },
  { name: 'Akuma', title: 'Cinder Sovereign', cardId: 'akuma' },
  { name: 'Nyx', title: 'Shattered Eclipse', cardId: 'nyx' },
  { name: 'Kuro', title: 'Abyssal Phantom', cardId: 'kuro' },
  { name: 'Io', title: 'The First Ascendant', cardId: 'io' },
] as const;

export const BOOK_BOUNTIES: Record<string, { ac: number; xp: number }> = {
  Awakening: { ac: 2500, xp: 800 },
  'Moon Court': { ac: 4500, xp: 1200 },
  'Frozen Dynasty': { ac: 6000, xp: 1500 },
  'Azure Isles': { ac: 6000, xp: 1500 },
  'Crimson Eclipse': { ac: 7500, xp: 1800 },
  'Jade Rebellion': { ac: 7500, xp: 1800 },
  'Astral Order': { ac: 12000, xp: 2500 },
};

const STORE_PATH = path.resolve('data', 'ascendx-bot-state.json');

export function utcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function utcMonthKey(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

export function utcWeekKey(now = new Date()): string {
  const copy = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(copy.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((copy.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${copy.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function createInitialRaid(tier = 1, defeatedCount = 0): BotRaidState {
  const boss = RAID_BOSS_ROTATION[(tier - 1) % RAID_BOSS_ROTATION.length];
  const maxHp = 25_000 + (tier - 1) * 15_000;
  return {
    tier,
    bossName: boss.name,
    bossTitle: boss.title,
    bossCardId: boss.cardId,
    maxHp,
    currentHp: maxHp,
    defeatedCount,
    contributors: {},
    lastHitAt: {},
  };
}

function createDefaultSeason(
  number = CURRENT_SEASON_NUMBER,
  name = CURRENT_SEASON_NAME,
  epoch = CURRENT_SEASON_EPOCH,
  startedAt = CURRENT_SEASON_STARTED_AT,
): BotSeasonState {
  return { number, name, epoch, startedAt };
}

function createDefaultState(): PersistedBotState {
  return {
    version: 2,
    season: createDefaultSeason(),
    players: {},
    clans: {},
    raid: createInitialRaid(1, 0),
    trades: {},
    polls: {},
    giveaways: {},
    customCommands: {},
    serverSettings: {
      welcomeEnabled: true,
      welcomeMessage: 'Welcome {user} to AscendX! Start your journey with /start and /help.',
      levelRoles: {
        '5': 'Bronze Ascendant',
        '15': 'Moon Court Initiate',
        '50': 'Diamond Vanguard',
        '100': 'Grandmaster',
      },
    },
    guilds: {},
    globalLeaderboardChannel: {
      guildId: '',
      guildName: '',
      channelId: '',
      messageId: '',
      metric: 'xp',
      updatedAt: '',
    },
  };
}

let state: PersistedBotState = loadStateFromDisk();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const commandCooldowns = new Map<string, number>();
const messageXpCooldowns = new Map<string, number>();
let activeGuildXpMultiplier = 1;
let activeGuildId: string | null = null;

export const MESSAGE_XP_COOLDOWN_MS = 60_000;
export const LEVELUP_ANNOUNCE_COOLDOWN_MS = 60_000;
export const MESSAGE_XP_MIN = 20;
export const MESSAGE_XP_MAX = 35;

export function runWithGuildXpMultiplier<T>(
  multiplier: number,
  fn: () => T,
  guildId?: string | null,
): T {
  const prevMult = activeGuildXpMultiplier;
  const prevGuild = activeGuildId;
  activeGuildXpMultiplier =
    typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 0
      ? multiplier
      : 1;
  activeGuildId = guildId && guildId !== 'global' ? guildId.trim().slice(0, 64) : null;
  try {
    return fn();
  } finally {
    activeGuildXpMultiplier = prevMult;
    activeGuildId = prevGuild;
  }
}

function loadStateFromDisk(): PersistedBotState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedBotState>;
      const fallback = createDefaultState();
      const preservedServerSettings =
        parsed.serverSettings && typeof parsed.serverSettings === 'object'
          ? parsed.serverSettings
          : fallback.serverSettings;
      const preservedGuilds =
        parsed.guilds && typeof parsed.guilds === 'object' ? parsed.guilds : {};
      const preservedCustomCommands =
        parsed.customCommands && typeof parsed.customCommands === 'object'
          ? parsed.customCommands
          : {};
      const preservedGlobalBoard =
        parsed.globalLeaderboardChannel && typeof parsed.globalLeaderboardChannel === 'object'
          ? {
              ...fallback.globalLeaderboardChannel,
              ...parsed.globalLeaderboardChannel,
            }
          : fallback.globalLeaderboardChannel;

      // If persisted state predates the current Season 1 reset epoch, wipe all player/clan/raid progress
      // while preserving guild configurations and custom commands.
      if (!parsed.season || parsed.season.epoch !== CURRENT_SEASON_EPOCH) {
        const migrated: PersistedBotState = {
          ...fallback,
          customCommands: preservedCustomCommands,
          serverSettings: preservedServerSettings,
          guilds: preservedGuilds,
          globalLeaderboardChannel: { ...preservedGlobalBoard, updatedAt: '' },
        };
        if (process.env['NODE_ENV'] !== 'test') {
          try {
            const tmp = `${STORE_PATH}.tmp`;
            fs.writeFileSync(tmp, JSON.stringify(migrated), 'utf8');
            fs.renameSync(tmp, STORE_PATH);
          } catch {
            // ignore disk write errors during boot migration
          }
        }
        return migrated;
      }

      return {
        version: 2,
        season: {
          ...fallback.season,
          ...parsed.season,
        },
        players: parsed.players && typeof parsed.players === 'object' ? parsed.players : {},
        clans: parsed.clans && typeof parsed.clans === 'object' ? parsed.clans : {},
        raid: parsed.raid && typeof parsed.raid === 'object' ? parsed.raid : fallback.raid,
        trades: parsed.trades && typeof parsed.trades === 'object' ? parsed.trades : {},
        polls: parsed.polls && typeof parsed.polls === 'object' ? parsed.polls : {},
        giveaways:
          parsed.giveaways && typeof parsed.giveaways === 'object' ? parsed.giveaways : {},
        customCommands: preservedCustomCommands,
        serverSettings: preservedServerSettings,
        guilds: preservedGuilds,
        globalLeaderboardChannel: preservedGlobalBoard,
      };
    }
  } catch (err) {
    console.warn('AscendX bot store load warning (starting fresh):', err);
  }
  return createDefaultState();
}

export function flushBotStateSave(): void {
  if (process.env['NODE_ENV'] === 'test') return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmp = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state), 'utf8');
    fs.renameSync(tmp, STORE_PATH);
  } catch (err) {
    console.warn('AscendX bot store save skipped:', err);
  }
}

export function scheduleBotStateSave(): void {
  if (process.env['NODE_ENV'] === 'test') return;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushBotStateSave();
  }, 150);
}

export function resetBotStoreForTests(): void {
  state = createDefaultState();
  commandCooldowns.clear();
  messageXpCooldowns.clear();
  guildChatSpawnProgress.clear();
  activeWildSpawns.clear();
  activeGuildXpMultiplier = 1;
  activeGuildId = null;
}

export function resetAllProgressForSeason(
  seasonNumber = CURRENT_SEASON_NUMBER,
  seasonName?: string,
): {
  clearedPlayers: number;
  clearedClans: number;
  season: BotSeasonState;
} {
  const safeNum = Math.max(1, Math.min(99, Math.round(seasonNumber) || CURRENT_SEASON_NUMBER));
  const safeName =
    seasonName && seasonName.trim()
      ? seasonName.trim().slice(0, 64)
      : safeNum === 1
        ? CURRENT_SEASON_NAME
        : `Season ${safeNum}`;
  const clearedPlayers = Object.keys(state.players).length;
  const clearedClans = Object.keys(state.clans).length;

  state.players = {};
  state.clans = {};
  state.raid = createInitialRaid(1, 0);
  state.trades = {};
  state.polls = {};
  state.giveaways = {};
  state.season = createDefaultSeason(
    safeNum,
    safeName,
    safeNum === CURRENT_SEASON_NUMBER && safeName === CURRENT_SEASON_NAME
      ? CURRENT_SEASON_EPOCH
      : `season-${safeNum}-${Date.now()}`,
    new Date().toISOString(),
  );
  if (state.globalLeaderboardChannel) {
    state.globalLeaderboardChannel.updatedAt = '';
  }

  commandCooldowns.clear();
  messageXpCooldowns.clear();
  guildChatSpawnProgress.clear();
  activeWildSpawns.clear();
  flushBotStateSave();

  return { clearedPlayers, clearedClans, season: state.season };
}

export function getBotState(): PersistedBotState {
  return state;
}

export function getOrCreateGuildConfig(
  guildId?: string | null,
  guildName?: string | null,
): BotGuildConfig {
  const safeId = (guildId || 'global').trim().slice(0, 64) || 'global';
  const cleanName = guildName?.trim().slice(0, 80) || '';
  const existing = state.guilds[safeId];
  if (existing) {
    if (cleanName) existing.guildName = cleanName;
    if (typeof existing.guildName !== 'string') existing.guildName = '';
    if (!existing.prefix) existing.prefix = DEFAULT_GUILD_PREFIX;
    if (!existing.language) existing.language = 'en';
    if (typeof existing.xpMultiplier !== 'number' || !Number.isFinite(existing.xpMultiplier)) {
      existing.xpMultiplier = 1;
    }
    if (!existing.roleXpMultipliers) existing.roleXpMultipliers = {};
    if (!existing.welcome) {
      existing.welcome = {
        enabled: true,
        channelId: '',
        message: state.serverSettings.welcomeMessage,
      };
    }
    if (!existing.levelup) {
      existing.levelup = {
        enabled: true,
        channelMode: 'current',
        channelId: '',
        message: '🎉 {user} ascended to **Level {level}** ({division})!',
        minLevel: 1,
        milestonesOnly: false,
      };
    }
    if (!existing.levelRoles) existing.levelRoles = { ...state.serverSettings.levelRoles };
    if (!existing.levelRolesMode) existing.levelRolesMode = 'stack';
    if (typeof existing.levelRolesRetain !== 'boolean') existing.levelRolesRetain = true;
    if (!existing.aliases) existing.aliases = {};
    if (!existing.commandSettings) existing.commandSettings = {};
    if (!Array.isArray(existing.ignoredChannels)) existing.ignoredChannels = [];
    if (!Array.isArray(existing.ignoredRoles)) existing.ignoredRoles = [];
    if (typeof existing.localLeaderboardChannelId !== 'string') {
      existing.localLeaderboardChannelId = '';
    }
    if (typeof existing.localLeaderboardMessageId !== 'string') {
      existing.localLeaderboardMessageId = '';
    }
    if (!existing.localLeaderboardMetric) {
      existing.localLeaderboardMetric = 'xp';
    }
    if (!existing.cardSpawn || typeof existing.cardSpawn !== 'object') {
      existing.cardSpawn = {
        enabled: true,
        channelId: '',
        minMessages: DEFAULT_WILD_SPAWN_MIN_MESSAGES,
        maxMessages: DEFAULT_WILD_SPAWN_MAX_MESSAGES,
        cooldownSec: DEFAULT_WILD_SPAWN_COOLDOWN_SEC,
      };
    } else {
      if (typeof existing.cardSpawn.enabled !== 'boolean') existing.cardSpawn.enabled = true;
      if (typeof existing.cardSpawn.channelId !== 'string') existing.cardSpawn.channelId = '';
      if (typeof existing.cardSpawn.minMessages !== 'number' || !Number.isFinite(existing.cardSpawn.minMessages)) {
        existing.cardSpawn.minMessages = DEFAULT_WILD_SPAWN_MIN_MESSAGES;
      }
      if (typeof existing.cardSpawn.maxMessages !== 'number' || !Number.isFinite(existing.cardSpawn.maxMessages)) {
        existing.cardSpawn.maxMessages = DEFAULT_WILD_SPAWN_MAX_MESSAGES;
      }
      if (typeof existing.cardSpawn.cooldownSec !== 'number' || !Number.isFinite(existing.cardSpawn.cooldownSec)) {
        existing.cardSpawn.cooldownSec = DEFAULT_WILD_SPAWN_COOLDOWN_SEC;
      }
    }
    return existing;
  }

  const created: BotGuildConfig = {
    guildId: safeId,
    guildName: cleanName,
    prefix: DEFAULT_GUILD_PREFIX,
    language: 'en',
    xpMultiplier: 1,
    roleXpMultipliers: {},
    welcome: {
      enabled: true,
      channelId: '',
      message: state.serverSettings.welcomeMessage,
    },
    levelup: {
      enabled: true,
      channelMode: 'current',
      channelId: '',
      message: '🎉 {user} ascended to **Level {level}** ({division})!',
      minLevel: 1,
      milestonesOnly: false,
    },
    levelRoles: { ...state.serverSettings.levelRoles },
    levelRolesMode: 'stack',
    levelRolesRetain: true,
    aliases: {},
    commandSettings: {},
    ignoredChannels: [],
    ignoredRoles: [],
    localLeaderboardChannelId: '',
    localLeaderboardMessageId: '',
    localLeaderboardMetric: 'xp',
    cardSpawn: {
      enabled: true,
      channelId: '',
      minMessages: DEFAULT_WILD_SPAWN_MIN_MESSAGES,
      maxMessages: DEFAULT_WILD_SPAWN_MAX_MESSAGES,
      cooldownSec: DEFAULT_WILD_SPAWN_COOLDOWN_SEC,
    },
  };

  state.guilds[safeId] = created;
  scheduleBotStateSave();
  return created;
}

export function recordPlayerGuildMembership(
  player: BotPlayerRecord,
  guildId?: string | null,
  guildName?: string | null,
): void {
  const safeGuild = guildId?.trim().slice(0, 64);
  if (!safeGuild || safeGuild === 'global') return;
  if (!Array.isArray(player.guildIds)) player.guildIds = [];
  if (!player.guildXp || typeof player.guildXp !== 'object') player.guildXp = {};
  if (!player.guildIds.includes(safeGuild)) {
    player.guildIds.push(safeGuild);
    scheduleBotStateSave();
  }
  if (guildName) {
    getOrCreateGuildConfig(safeGuild, guildName);
  }
}

export function checkGuildCommandCooldown(
  guildId: string,
  userId: string,
  commandName: string,
  cooldownSec: number,
): number {
  if (cooldownSec <= 0) return 0;
  const key = `${guildId}:${userId}:${commandName}`;
  const now = Date.now();
  const expiresAt = commandCooldowns.get(key) || 0;
  if (now < expiresAt) {
    return Math.ceil((expiresAt - now) / 1000);
  }
  commandCooldowns.set(key, now + cooldownSec * 1000);
  return 0;
}

export function recordPlayerActivity(player: BotPlayerRecord): void {
  const day = utcDateKey();
  player.activityByDay[day] = (player.activityByDay[day] || 0) + 1;
  // Keep latest 60 days bounded
  const keys = Object.keys(player.activityByDay).sort();
  while (keys.length > 60) {
    const oldest = keys.shift();
    if (oldest) delete player.activityByDay[oldest];
  }
}

export function deletePlayerData(userId: string): boolean {
  const safeId = userId.trim();
  const existing = state.players[safeId];
  if (!existing) return false;
  if (existing.clanId && state.clans[existing.clanId]) {
    state.clans[existing.clanId].memberIds = state.clans[existing.clanId].memberIds.filter(
      (id) => id !== safeId,
    );
  }
  delete state.players[safeId];
  scheduleBotStateSave();
  return true;
}

export function getOrCreatePlayer(
  userId: string,
  username: string,
  displayName?: string,
): { player: BotPlayerRecord; isNew: boolean } {
  const safeId = (userId || 'guest').slice(0, 64);
  const safeUser = (username || 'Ascendant').slice(0, 48);
  const safeDisplay = (displayName || safeUser).slice(0, 48);
  const today = utcDateKey();
  const week = utcWeekKey();

  const existing = state.players[safeId];
  if (existing) {
    existing.username = safeUser;
    existing.displayName = safeDisplay;
    // Backfill newly added fields for players persisted on earlier versions
    if (typeof existing.battleWins !== 'number') existing.battleWins = 0;
    if (typeof existing.battleLosses !== 'number') existing.battleLosses = 0;
    if (typeof existing.battleRating !== 'number') existing.battleRating = 1000;
    if (typeof existing.craftsCompleted !== 'number') existing.craftsCompleted = 0;
    if (typeof existing.birthday !== 'string') existing.birthday = '';
    if (!existing.albums || typeof existing.albums !== 'object') existing.albums = {};
    if (!Array.isArray(existing.goals)) existing.goals = [];
    if (!Array.isArray(existing.reminders)) existing.reminders = [];
    if (typeof existing.language !== 'string') existing.language = 'en';
    if (typeof existing.privacyPublic !== 'boolean') existing.privacyPublic = true;
    if (typeof existing.dmNotifications !== 'boolean') existing.dmNotifications = true;
    if (typeof existing.levelUpPings !== 'boolean') existing.levelUpPings = true;
    if (!Array.isArray(existing.showcase)) existing.showcase = [];
    if (typeof existing.showcasePublic !== 'boolean') existing.showcasePublic = true;
    if (typeof existing.showcaseNote !== 'string') existing.showcaseNote = '';
    if (typeof existing.favouriteWishlistId !== 'string') existing.favouriteWishlistId = '';
    if (!Array.isArray(existing.friendRequestsIn)) existing.friendRequestsIn = [];
    if (!Array.isArray(existing.rivals)) existing.rivals = [];
    if (!Array.isArray(existing.rivalRequestsIn)) existing.rivalRequestsIn = [];
    if (!existing.activityByDay || typeof existing.activityByDay !== 'object') {
      existing.activityByDay = {};
    }
    if (!Array.isArray(existing.guildIds)) existing.guildIds = [];
    if (!existing.guildXp || typeof existing.guildXp !== 'object') existing.guildXp = {};
    if (existing.quests.date !== today) {
      existing.quests.date = today;
      existing.quests.pullsToday = 0;
      existing.quests.gamesWonToday = 0;
      existing.quests.raidHitsToday = 0;
      existing.quests.claimedDaily = false;
    }
    if (existing.quests.weekKey !== week) {
      existing.quests.weekKey = week;
      existing.quests.pullsWeek = 0;
      existing.quests.claimedWeekly = false;
    }
    if (typeof existing.xp !== 'number' || !Number.isFinite(existing.xp) || existing.xp < 0) {
      existing.xp = 0;
    }
    const syncedProg = calculateLevelAndDivision(existing.xp);
    existing.level = syncedProg.level;
    existing.division = syncedProg.division;
    if (
      typeof existing.lastAnnouncedLevel !== 'number' ||
      !Number.isFinite(existing.lastAnnouncedLevel) ||
      existing.lastAnnouncedLevel < 1
    ) {
      existing.lastAnnouncedLevel = Math.max(1, syncedProg.level);
    }
    if (
      typeof existing.lastLevelUpAnnouncedAt !== 'number' ||
      !Number.isFinite(existing.lastLevelUpAnnouncedAt)
    ) {
      existing.lastLevelUpAnnouncedAt = 0;
    }
    if (!Array.isArray(existing.claimedCosmeticLevels)) {
      existing.claimedCosmeticLevels = [];
    }
    return { player: existing, isNew: false };
  }

  const starterCard: BotOwnedCard = {
    uid: crypto.randomBytes(3).toString('hex').toUpperCase(),
    cardId: 'ren',
    finishName: 'Standard',
    rarityName: 'Common',
    tier: 0,
    locked: true,
    evolvedStage: 0,
    acquiredAt: new Date().toISOString(),
    acquiredVia: 'Starter Awakening',
  };

  const created: BotPlayerRecord = {
    id: safeId,
    username: safeUser,
    displayName: safeDisplay,
    createdAt: new Date().toISOString(),
    acBalance: 500,
    lifetimeEarned: 500,
    lifetimeSpent: 0,
    xp: 0,
    level: 1,
    division: 'Rookie',
    prestige: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    lastWeeklyKey: '',
    lastMonthlyKey: '',
    cratesOwned: {},
    packsOwned: { starter: 1 },
    cards: [starterCard],
    cosmeticsOwned: ['pulse-title'],
    equipped: {
      title: 'Wayfinder',
      featuredCardId: 'ren',
    },
    wishlist: [],
    friends: [],
    repReceived: 0,
    lastRepDate: '',
    claimedBooks: [],
    claimedMilestones: [],
    achievements: ['first_steps'],
    quests: {
      date: today,
      weekKey: week,
      pullsToday: 0,
      gamesWonToday: 0,
      raidHitsToday: 0,
      pullsWeek: 0,
      claimedDaily: false,
      claimedWeekly: false,
    },
    clanId: null,
    transactions: [
      {
        at: new Date().toISOString(),
        delta: 500,
        reason: 'Welcome Awakening Stipend',
      },
    ],
    battleWins: 0,
    battleLosses: 0,
    battleRating: 1000,
    craftsCompleted: 0,
    birthday: '',
    albums: {},
    goals: [],
    reminders: [],
    language: 'en',
    privacyPublic: true,
    dmNotifications: true,
    levelUpPings: true,
    showcase: [starterCard.uid],
    showcasePublic: true,
    showcaseNote: 'My AscendX Showcase',
    favouriteWishlistId: '',
    friendRequestsIn: [],
    rivals: [],
    rivalRequestsIn: [],
    activityByDay: { [today]: 1 },
    guildIds: [],
    guildXp: {},
    lastAnnouncedLevel: 1,
    lastLevelUpAnnouncedAt: 0,
    claimedCosmeticLevels: [],
  };

  state.players[safeId] = created;
  scheduleBotStateSave();
  return { player: created, isNew: true };
}

export function adjustCoins(player: BotPlayerRecord, delta: number, reason: string): void {
  player.acBalance = Math.max(0, player.acBalance + delta);
  if (delta > 0) {
    player.lifetimeEarned += delta;
  } else if (delta < 0) {
    player.lifetimeSpent += Math.abs(delta);
  }
  player.transactions.unshift({
    at: new Date().toISOString(),
    delta,
    reason,
  });
  if (player.transactions.length > 30) {
    player.transactions.length = 30;
  }
  scheduleBotStateSave();
}

export function addXpAndCheckMilestones(
  player: BotPlayerRecord,
  rawXp: number,
  options?: { multiplier?: number; exact?: boolean; guildId?: string | null },
): {
  xpAdded: number;
  leveledUp: boolean;
  prevLevel: number;
  newLevel: number;
  prevDivision: string;
  newDivision: string;
  packsAwarded: Array<{ packId: string; count: number }>;
  cosmeticsAwarded: AwardedGlobalCosmetic[];
  achievementsUnlocked: string[];
} {
  const prevProg = calculateLevelAndDivision(player.xp);
  const prevLevel = prevProg.level;
  const prevDivision = prevProg.division;

  let xpAdded: number;
  if (options?.exact) {
    xpAdded = Math.max(1, Math.round(rawXp));
  } else {
    const guildMult =
      typeof options?.multiplier === 'number' && Number.isFinite(options.multiplier) && options.multiplier > 0
        ? options.multiplier
        : activeGuildXpMultiplier;
    const prestigeMult = 1 + player.prestige * 0.15;
    xpAdded = Math.max(1, Math.round(rawXp * guildMult * prestigeMult));
  }

  player.xp = Math.max(0, Math.floor(player.xp) + xpAdded);

  const effectiveGuildId = (options?.guildId ?? activeGuildId)?.trim().slice(0, 64) || '';
  if (effectiveGuildId && effectiveGuildId !== 'global') {
    if (!Array.isArray(player.guildIds)) player.guildIds = [];
    if (!player.guildXp || typeof player.guildXp !== 'object') player.guildXp = {};
    if (!player.guildIds.includes(effectiveGuildId)) {
      player.guildIds.push(effectiveGuildId);
    }
    player.guildXp[effectiveGuildId] = (player.guildXp[effectiveGuildId] || 0) + xpAdded;
  }

  const prog = calculateLevelAndDivision(player.xp);
  player.level = prog.level;
  player.division = prog.division;

  if (player.clanId && state.clans[player.clanId]) {
    state.clans[player.clanId].totalXp += xpAdded;
  }

  const packsAwarded: Array<{ packId: string; count: number }> = [];
  for (const ms of OFFICIAL_MILESTONES) {
    if (player.level >= ms.level && !player.claimedMilestones.includes(ms.level)) {
      player.claimedMilestones.push(ms.level);
      player.packsOwned[ms.packId] = (player.packsOwned[ms.packId] || 0) + ms.count;
      packsAwarded.push({ packId: ms.packId, count: ms.count });
    }
  }

  const cosmeticsAwarded = grantGlobalLevelRewards(player);
  const achievementsUnlocked = checkAndAwardAchievements(player);
  scheduleBotStateSave();

  return {
    xpAdded,
    leveledUp: player.level > prevLevel,
    prevLevel,
    newLevel: player.level,
    prevDivision,
    newDivision: player.division,
    packsAwarded,
    cosmeticsAwarded,
    achievementsUnlocked,
  };
}

export function setPlayerXp(
  player: BotPlayerRecord,
  nextXp: number,
): {
  prevLevel: number;
  newLevel: number;
  newDivision: string;
  packsAwarded: Array<{ packId: string; count: number }>;
  cosmeticsAwarded: AwardedGlobalCosmetic[];
  achievementsUnlocked: string[];
} {
  const prevLevel = calculateLevelAndDivision(player.xp).level;
  player.xp = Math.max(0, Math.floor(nextXp));
  const prog = calculateLevelAndDivision(player.xp);
  player.level = prog.level;
  player.division = prog.division;
  player.lastAnnouncedLevel = prog.level;

  const packsAwarded: Array<{ packId: string; count: number }> = [];
  for (const ms of OFFICIAL_MILESTONES) {
    if (player.level >= ms.level && !player.claimedMilestones.includes(ms.level)) {
      player.claimedMilestones.push(ms.level);
      player.packsOwned[ms.packId] = (player.packsOwned[ms.packId] || 0) + ms.count;
      packsAwarded.push({ packId: ms.packId, count: ms.count });
    }
  }

  const cosmeticsAwarded = grantGlobalLevelRewards(player);
  const achievementsUnlocked = checkAndAwardAchievements(player);
  scheduleBotStateSave();

  return {
    prevLevel,
    newLevel: player.level,
    newDivision: player.division,
    packsAwarded,
    cosmeticsAwarded,
    achievementsUnlocked,
  };
}

export interface AwardMessageXpParams {
  userId: string;
  username: string;
  displayName?: string;
  guildId?: string | null;
  guildName?: string | null;
  channelId?: string | null;
  roleIds?: string[];
  roleNames?: string[];
  now?: number;
  rng?: () => number;
}

export interface AwardMessageXpResult {
  awarded: boolean;
  reason?: 'ignored_channel' | 'ignored_role' | 'cooldown';
  cooldownRemainingMs?: number;
  player?: BotPlayerRecord;
  xpAdded?: number;
  acAdded?: number;
  levelUpBonusAc?: number;
  effectiveMultiplier?: number;
  leveledUp?: boolean;
  prevLevel?: number;
  newLevel?: number;
  prevDivision?: string;
  newDivision?: string;
  packsAwarded?: Array<{ packId: string; count: number }>;
  cosmeticsAwarded?: AwardedGlobalCosmetic[];
  achievementsUnlocked?: string[];
  shouldAnnounceLevelUp?: boolean;
  announcementPing?: string;
  announcementText?: string;
  announcementEmbed?: {
    author?: { name: string; icon_url?: string };
    title: string;
    description: string;
    color: number;
    fields?: Array<{ name: string; value: string; inline?: boolean }>;
    thumbnail?: { url: string };
    image?: { url: string };
    footer?: { text: string };
  };
  announcementMode?: 'current' | 'custom' | 'dm';
  announcementChannelId?: string;
  unlockedRoleNames?: string[];
  levelRolesMode?: 'stack' | 'replace';
}

const DEFAULT_LEVELUP_TEMPLATE = '🎉 {user} ascended to **Level {level}** ({division})!';

const DIVISION_EMBED_COLORS: Record<string, number> = {
  Rookie: 0xb8a4ff,
  Bronze: 0xd48b54,
  Silver: 0xc8d4e8,
  Gold: 0xffd97d,
  Platinum: 0x7ce8ff,
  Diamond: 0x6bb8ff,
  Master: 0xc084fc,
  Grandmaster: 0xff7a90,
  Mythic: 0xff87b2,
  Legend: 0xffb84d,
  Immortal: 0x80dfbd,
  Ascended: 0xfff0a6,
};

export function awardMessageXp(params: AwardMessageXpParams): AwardMessageXpResult {
  const guild = getOrCreateGuildConfig(params.guildId, params.guildName);
  const channelId = params.channelId?.trim() || '';

  if (channelId && guild.ignoredChannels.includes(channelId)) {
    return { awarded: false, reason: 'ignored_channel' };
  }

  const normalizedRoleTokens = new Set<string>(
    [...(params.roleIds ?? []), ...(params.roleNames ?? [])]
      .map((r) => r.trim().toLowerCase())
      .filter(Boolean),
  );

  for (const ignored of guild.ignoredRoles) {
    if (normalizedRoleTokens.has(ignored.trim().toLowerCase())) {
      return { awarded: false, reason: 'ignored_role' };
    }
  }

  const now = params.now ?? Date.now();
  const cooldownKey = `${guild.guildId}:${params.userId}`;
  const expiresAt = messageXpCooldowns.get(cooldownKey) || 0;
  if (now < expiresAt) {
    return {
      awarded: false,
      reason: 'cooldown',
      cooldownRemainingMs: expiresAt - now,
    };
  }
  messageXpCooldowns.set(cooldownKey, now + MESSAGE_XP_COOLDOWN_MS);

  const { player } = getOrCreatePlayer(params.userId, params.username, params.displayName);
  const rng = params.rng ?? Math.random;

  // Determine highest matching role XP multiplier (if any)
  let roleMult = 1;
  for (const [roleKey, mult] of Object.entries(guild.roleXpMultipliers)) {
    if (
      normalizedRoleTokens.has(roleKey.trim().toLowerCase()) &&
      typeof mult === 'number' &&
      Number.isFinite(mult) &&
      mult > roleMult
    ) {
      roleMult = mult;
    }
  }

  const effectiveMultiplier = Math.max(0.25, Math.min(10, guild.xpMultiplier * roleMult));
  const baseXp =
    MESSAGE_XP_MIN + Math.floor(rng() * (MESSAGE_XP_MAX - MESSAGE_XP_MIN + 1));
  const acAdded = 4 + Math.floor(rng() * 7);

  player.acBalance += acAdded;
  player.lifetimeEarned += acAdded;
  recordPlayerGuildMembership(player, params.guildId, params.guildName);
  recordPlayerActivity(player);

  const res = addXpAndCheckMilestones(player, baseXp, {
    multiplier: effectiveMultiplier,
    guildId: params.guildId,
  });

  const isDivisionPromotion = res.leveledUp && res.newDivision !== res.prevDivision;
  const currentDivObj =
    DIVISIONS.find((d) => d.name === res.newDivision) ?? DIVISIONS[0];
  const nextDivObj =
    DIVISIONS.find((d) => d.level > res.newLevel) ?? null;

  let levelUpBonusAc = 0;
  if (res.leveledUp) {
    levelUpBonusAc =
      Math.min(300, 25 + res.newLevel * 8) +
      (isDivisionPromotion ? currentDivObj.coins : 0);
    player.acBalance += levelUpBonusAc;
    player.lifetimeEarned += levelUpBonusAc;
    scheduleBotStateSave();
  }

  const isMilestoneLevel =
    OFFICIAL_MILESTONES.some((m) => m.level === res.newLevel) ||
    GLOBAL_LEVEL_REWARDS.some((r) => r.level === res.newLevel) ||
    isDivisionPromotion;

  const prevAnnouncedLevel =
    typeof player.lastAnnouncedLevel === 'number' && Number.isFinite(player.lastAnnouncedLevel)
      ? player.lastAnnouncedLevel
      : 1;
  const lastAnnouncedAt =
    typeof player.lastLevelUpAnnouncedAt === 'number' && Number.isFinite(player.lastLevelUpAnnouncedAt)
      ? player.lastLevelUpAnnouncedAt
      : 0;

  const isHigherThanLastAnnounced = res.newLevel > prevAnnouncedLevel;
  const announceCooldownClear =
    lastAnnouncedAt === 0 || now - lastAnnouncedAt >= LEVELUP_ANNOUNCE_COOLDOWN_MS;

  const shouldAnnounceLevelUp =
    res.leveledUp &&
    isHigherThanLastAnnounced &&
    announceCooldownClear &&
    guild.levelup.enabled &&
    res.newLevel >= guild.levelup.minLevel &&
    (!guild.levelup.milestonesOnly || isMilestoneLevel);

  if (shouldAnnounceLevelUp) {
    player.lastAnnouncedLevel = res.newLevel;
    player.lastLevelUpAnnouncedAt = now;
    scheduleBotStateSave();
  }

  const displayNameSafe = player.displayName || player.username || 'Wayfinder';
  const rawTemplate = guild.levelup.message?.trim() || DEFAULT_LEVELUP_TEMPLATE;
  const usesCustomTemplate = rawTemplate !== DEFAULT_LEVELUP_TEMPLATE;

  // Keep mention cleanly in content only (never duplicated inside embed body)
  const headline = usesCustomTemplate
    ? rawTemplate
        .replace(/\{user\}/gi, `**${displayNameSafe}**`)
        .replace(/\{level\}/gi, String(res.newLevel))
        .replace(/\{division\}/gi, res.newDivision)
        .replace(/\{xp\}/gi, player.xp.toLocaleString())
    : isDivisionPromotion
      ? `**${displayNameSafe}** promoted from **${res.prevDivision}** → **${res.newDivision}** Division!`
      : `**${displayNameSafe}** reached **Level ${res.newLevel}**!`;

  const prog = calculateLevelAndDivision(player.xp);
  const filledBars = Math.max(0, Math.min(10, Math.round((prog.percent / 100) * 10)));
  const xpBar = `${'▰'.repeat(filledBars)}${'▱'.repeat(10 - filledBars)}`;

  const unlockedRoleNames = Object.entries(guild.levelRoles)
    .filter(([lvl]) => Number(lvl) > 0 && Number(lvl) <= res.newLevel)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([, roleName]) => roleName);

  const newlyUnlockedRoles = Object.entries(guild.levelRoles)
    .filter(([lvl]) => Number(lvl) > res.prevLevel && Number(lvl) <= res.newLevel)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([, roleName]) => roleName);

  const descLines: string[] = [
    headline,
    `\`${xpBar}\` **${prog.xpIntoLevel.toLocaleString()}/${prog.xpForNextLevel.toLocaleString()} XP** (${prog.percent}%) to Lv.${res.newLevel + 1}`,
  ];

  if (res.cosmeticsAwarded.length > 0) {
    const cosmeticSummary = res.cosmeticsAwarded
      .map((c) => `\`${c.cosmeticId}\` (${c.slot})`)
      .join(', ');
    descLines.push(`🎨 **Global Cosmetic Unlocked:** ${cosmeticSummary} — equip via \`/shop equip\``);
  }

  if (res.packsAwarded.length > 0) {
    const packSummary = res.packsAwarded
      .map((p) => `${p.count}× ${p.packId}`)
      .join(', ');
    descLines.push(`🎁 **Milestone Pack:** ${packSummary}`);
  }

  if (newlyUnlockedRoles.length > 0) {
    descLines.push(`🏷️ **Role Unlocked:** ${newlyUnlockedRoles.join(', ')}`);
  }

  const embedFields: Array<{ name: string; value: string; inline?: boolean }> = [
    {
      name: 'Level',
      value: `Lv.${res.prevLevel} → **Lv.${res.newLevel}**`,
      inline: true,
    },
    {
      name: 'Division',
      value: nextDivObj
        ? `**${res.newDivision}**\nNext: ${nextDivObj.name} (Lv.${nextDivObj.level})`
        : `**${res.newDivision}**\nPeak Division`,
      inline: true,
    },
    {
      name: 'Bonus Reward',
      value: `**+${levelUpBonusAc.toLocaleString()} AC**`,
      inline: true,
    },
  ];

  if (res.cosmeticsAwarded.length > 0) {
    embedFields.push({
      name: 'Global Level Reward',
      value: res.cosmeticsAwarded.map((c) => `\`${c.cosmeticId}\` (${c.slot})`).join(' · '),
      inline: false,
    });
  }

  const announcementText = descLines.join('\n');
  const announcementEmbed = {
    title: isDivisionPromotion
      ? `👑 DIVISION PROMOTION · ${res.newDivision.toUpperCase()}`
      : `✦ LEVEL UP · Level ${res.newLevel}`,
    description: descLines.join('\n'),
    color: DIVISION_EMBED_COLORS[res.newDivision] ?? 0xb8a4ff,
    fields: embedFields,
    thumbnail: { url: currentDivObj.badgeImage },
    footer: {
      text: `Total ${player.xp.toLocaleString()} XP · Use /rewards levels to view all global unlocks`,
    },
  };

  return {
    awarded: true,
    player,
    xpAdded: res.xpAdded,
    acAdded,
    levelUpBonusAc,
    effectiveMultiplier,
    leveledUp: res.leveledUp,
    prevLevel: res.prevLevel,
    newLevel: res.newLevel,
    prevDivision: res.prevDivision,
    newDivision: res.newDivision,
    packsAwarded: res.packsAwarded,
    cosmeticsAwarded: res.cosmeticsAwarded,
    achievementsUnlocked: res.achievementsUnlocked,
    shouldAnnounceLevelUp,
    announcementPing: player.levelUpPings ? `<@${player.id}>` : '',
    announcementText,
    announcementEmbed,
    announcementMode: guild.levelup.channelMode,
    announcementChannelId: guild.levelup.channelId,
    unlockedRoleNames,
    levelRolesMode: guild.levelRolesMode,
  };
}

export const ACHIEVEMENT_CATALOG: ReadonlyArray<{
  id: string;
  name: string;
  description: string;
}> = [
  { id: 'first_steps', name: 'Awakened Wayfinder', description: 'Begin your AscendX RPG journey.' },
  { id: 'collector_10', name: 'Binder Initiate', description: 'Collect 10 cards in your vault.' },
  { id: 'collector_25', name: 'Archivist of Seven', description: 'Collect 25 cards in your vault.' },
  { id: 'foil_hunter', name: 'Foil Hunter', description: 'Pull a non-Standard collector foil finish.' },
  { id: 'mythic_pull', name: 'Mythic Resonance', description: 'Pull a Mythic or higher rarity card.' },
  { id: 'level_10', name: 'Silver Ascendant', description: 'Reach Level 10.' },
  { id: 'level_25', name: 'Moon Court Pilgrim', description: 'Reach Level 25.' },
  { id: 'clan_member', name: 'Banner Sworn', description: 'Create or join an AscendX Clan.' },
  { id: 'raid_striker', name: 'Ninth Bell Striker', description: 'Strike the Ninth Bell Raid Boss.' },
  { id: 'streak_3', name: 'Devoted Streak', description: 'Reach a 3-day daily claim streak.' },
  { id: 'wealthy', name: 'Vault Baron', description: 'Hold 25,000 AC or more at once.' },
  { id: 'prestige_1', name: 'Transcendent Rebirth', description: 'Prestige your AscendX profile.' },
];

export function checkAndAwardAchievements(player: BotPlayerRecord): string[] {
  const newly: string[] = [];
  const grant = (id: string, condition: boolean) => {
    if (condition && !player.achievements.includes(id)) {
      player.achievements.push(id);
      newly.push(id);
    }
  };
  grant('collector_10', player.cards.length >= 10);
  grant('collector_25', player.cards.length >= 25);
  grant(
    'foil_hunter',
    player.cards.some((c) => c.finishName !== 'Standard'),
  );
  grant(
    'mythic_pull',
    player.cards.some((c) => c.tier >= 5),
  );
  grant('level_10', player.level >= 10);
  grant('level_25', player.level >= 25);
  grant('clan_member', Boolean(player.clanId));
  grant('raid_striker', player.quests.raidHitsToday > 0);
  grant('streak_3', player.dailyStreak >= 3);
  grant('wealthy', player.acBalance >= 25_000);
  grant('prestige_1', player.prestige >= 1);
  return newly;
}

export function addOwnedCard(
  player: BotPlayerRecord,
  card: CardDefinition,
  finishName: string,
  rarityName: string,
  acquiredVia: string,
): BotOwnedCard {
  const owned: BotOwnedCard = {
    uid: crypto.randomBytes(3).toString('hex').toUpperCase(),
    cardId: card.id,
    finishName,
    rarityName,
    tier: card.tier,
    locked: card.tier >= 5 || finishName !== 'Standard',
    evolvedStage: 0,
    acquiredAt: new Date().toISOString(),
    acquiredVia,
  };
  player.cards.unshift(owned);
  scheduleBotStateSave();
  return owned;
}

export function getCardPower(owned: BotOwnedCard): number {
  const finish = FINISHES.find((f) => f.name === owned.finishName);
  const mult = finish?.xpMultiplier ?? 1;
  const base = 120 + owned.tier * 180 + owned.evolvedStage * 220;
  return Math.round(base * mult);
}

export function getRecycleValue(owned: BotOwnedCard): number {
  const finish = FINISHES.find((f) => f.name === owned.finishName);
  const mult = finish?.xpMultiplier ?? 1;
  const baseByTier = [45, 90, 180, 360, 750, 1600, 3500, 7000, 14000, 28000];
  const base = baseByTier[Math.min(owned.tier, baseByTier.length - 1)] ?? 45;
  return Math.round(base * mult);
}

export function findCardByQuery(query: string): CardDefinition | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return (
    CARDS.find((c) => c.id.toLowerCase() === q) ||
    CARDS.find((c) => c.name.toLowerCase() === q) ||
    CARDS.find((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
  );
}

export function findOwnedCard(player: BotPlayerRecord, query: string): BotOwnedCard | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return (
    player.cards.find((c) => c.uid.toLowerCase() === q) ||
    player.cards.find((c) => c.cardId.toLowerCase() === q) ||
    player.cards.find((c) => {
      const def = CARDS.find((d) => d.id === c.cardId);
      return def ? def.name.toLowerCase().includes(q) : false;
    })
  );
}

export function findCrateByQuery(query: string): CrateDefinition | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return (
    CRATES.find((c) => c.id.toLowerCase() === q) ||
    CRATES.find((c) => c.name.toLowerCase().includes(q))
  );
}

export function findPackByQuery(query: string): CrateDefinition | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return (
    MILESTONE_PACKS.find((p) => p.id.toLowerCase() === q) ||
    MILESTONE_PACKS.find((p) => p.name.toLowerCase().includes(q))
  );
}

export function findCosmeticByQuery(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return (
    SHOP_COSMETICS.find((s) => s.id.toLowerCase() === q) ||
    SHOP_COSMETICS.find((s) => s.id.toLowerCase().includes(q))
  );
}

export function formatAssetUrl(appUrl: string, relativePath: string): string | undefined {
  const clean = appUrl.replace(/\/+$/, '');
  if (!clean.startsWith('https://') && !clean.startsWith('http://')) return undefined;
  if (!relativePath.startsWith('/')) return undefined;
  return `${clean}${relativePath}`;
}

export function getDivisionBadgePath(divisionName: string): string {
  const found = DIVISIONS.find((d) => d.name.toLowerCase() === divisionName.toLowerCase());
  return found?.badgeImage ?? DIVISIONS[0].badgeImage;
}

export function getRarityColorHex(tier: number): number {
  const hex = RARITY_TIERS[Math.min(Math.max(tier, 0), RARITY_TIERS.length - 1)]?.color ?? '#ff87b2';
  return Number.parseInt(hex.replace('#', ''), 16) || 0xff87b2;
}

export function getSeriesProgress(player: BotPlayerRecord, seriesName?: string) {
  const list = seriesName
    ? CARD_SERIES.filter((s) => s.toLowerCase().includes(seriesName.trim().toLowerCase()))
    : [...CARD_SERIES];
  const ownedIds = new Set(player.cards.map((c) => c.cardId));

  return list.map((series) => {
    const cardsInSeries = CARDS.filter((c) => c.series === series);
    const ownedCount = cardsInSeries.filter((c) => ownedIds.has(c.id)).length;
    const total = cardsInSeries.length;
    const bounty = BOOK_BOUNTIES[series] ?? { ac: 8000, xp: 1000 };
    return {
      series,
      ownedCount,
      total,
      complete: total > 0 && ownedCount >= total,
      claimed: player.claimedBooks.includes(series),
      bounty,
    };
  });
}

export function strikeRaidBoss(
  player: BotPlayerRecord,
  rng: () => number = Math.random,
): {
  onCooldown: boolean;
  waitSeconds: number;
  damage: number;
  isCrit: boolean;
  defeated: boolean;
  bossName: string;
  bossTitle: string;
  bossCardId: string;
  currentHp: number;
  maxHp: number;
  tier: number;
  acReward: number;
  xpReward: number;
} {
  const raid = state.raid;
  const now = Date.now();
  const last = raid.lastHitAt[player.id] || 0;
  const cooldownMs = 30_000;

  if (now - last < cooldownMs) {
    return {
      onCooldown: true,
      waitSeconds: Math.ceil((cooldownMs - (now - last)) / 1000),
      damage: 0,
      isCrit: false,
      defeated: false,
      bossName: raid.bossName,
      bossTitle: raid.bossTitle,
      bossCardId: raid.bossCardId,
      currentHp: raid.currentHp,
      maxHp: raid.maxHp,
      tier: raid.tier,
      acReward: 0,
      xpReward: 0,
    };
  }

  raid.lastHitAt[player.id] = now;

  const strongestPower = player.cards.reduce((max, c) => Math.max(max, getCardPower(c)), 120);
  const baseDamage = 350 + player.level * 45 + Math.round(strongestPower * 0.45);
  const isCrit = rng() < 0.22;
  const variance = 0.85 + rng() * 0.35;
  const damage = Math.round(baseDamage * variance * (isCrit ? 1.75 : 1));

  const prevBossName = raid.bossName;
  const prevBossTitle = raid.bossTitle;
  const prevBossCardId = raid.bossCardId;
  const prevTier = raid.tier;
  const prevMaxHp = raid.maxHp;

  raid.currentHp = Math.max(0, raid.currentHp - damage);

  const prevContrib = raid.contributors[player.id] ?? {
    userId: player.id,
    username: player.displayName,
    damage: 0,
    hits: 0,
  };
  prevContrib.username = player.displayName;
  prevContrib.damage += damage;
  prevContrib.hits += 1;
  raid.contributors[player.id] = prevContrib;

  if (player.clanId && state.clans[player.clanId]) {
    state.clans[player.clanId].raidDamage += damage;
  }

  player.quests.raidHitsToday += 1;

  let acReward = 90 + Math.min(160, Math.round(damage * 0.03));
  let xpReward = 110 + (isCrit ? 45 : 0);
  let defeated = false;

  if (raid.currentHp <= 0) {
    defeated = true;
    acReward += 1200;
    xpReward += 450;
    player.packsOwned['moon'] = (player.packsOwned['moon'] || 0) + 1;
    state.raid = createInitialRaid(raid.tier + 1, raid.defeatedCount + 1);
  }

  adjustCoins(player, acReward, defeated ? `Defeated Raid Boss ${prevBossName}` : `Raid Strike vs ${prevBossName}`);
  addXpAndCheckMilestones(player, xpReward);
  scheduleBotStateSave();

  return {
    onCooldown: false,
    waitSeconds: 0,
    damage,
    isCrit,
    defeated,
    bossName: prevBossName,
    bossTitle: prevBossTitle,
    bossCardId: prevBossCardId,
    currentHp: defeated ? 0 : raid.currentHp,
    maxHp: prevMaxHp,
    tier: prevTier,
    acReward,
    xpReward,
  };
}

export const CRAFT_RECIPES = [
  {
    id: 'shiny-upgrade',
    name: 'Shiny Foil Infusion',
    costAc: 3000,
    kind: 'finish' as const,
    targetFinish: 'Shiny',
    description: 'Infuse an unlocked card with Shiny (1.4×) golden glints.',
  },
  {
    id: 'holo-upgrade',
    name: 'Holographic Foil Infusion',
    costAc: 7500,
    kind: 'finish' as const,
    targetFinish: 'Holographic',
    description: 'Infuse an unlocked card with Holographic (1.8×) iridescent facets.',
  },
  {
    id: 'sakura-upgrade',
    name: 'Sakura Bloom Mutation',
    costAc: 10000,
    kind: 'finish' as const,
    targetFinish: 'Sakura Bloom',
    description: 'Mutate an unlocked card with Moon Court Sakura Bloom (1.6×) petals.',
  },
  {
    id: 'eclipse-upgrade',
    name: 'Eclipse Foil Ascension',
    costAc: 25000,
    kind: 'finish' as const,
    targetFinish: 'Eclipse',
    description: 'Ascend an unlocked card with concentric Moon Court Eclipse (6×) foil.',
  },
  {
    id: 'elite-pack',
    name: 'Forge Elite Pack',
    costAc: 9000,
    kind: 'pack' as const,
    packId: 'elite',
    description: 'Synthesize 1× Elite Pack directly into your pack inventory.',
  },
  {
    id: 'moon-pack',
    name: 'Forge Moon Court Pack',
    costAc: 14000,
    kind: 'pack' as const,
    packId: 'moon',
    description: 'Synthesize 1× Moon Court Pack with exclusive Moon Pool mutations.',
  },
] as const;

export function runCardBattle(
  challenger: BotPlayerRecord,
  opponent: BotPlayerRecord | null,
  rng: () => number = Math.random,
): {
  won: boolean;
  opponentName: string;
  challengerPower: number;
  opponentPower: number;
  synergyBonus: boolean;
  rounds: string[];
  acReward: number;
  xpReward: number;
  ratingDelta: number;
  leadCardId: string;
} {
  const squad = [...challenger.cards]
    .sort((a, b) => getCardPower(b) - getCardPower(a))
    .slice(0, 3);
  const seriesCounts = new Map<string, number>();
  let rawPower = 0;
  for (const c of squad) {
    rawPower += getCardPower(c);
    const def = CARDS.find((d) => d.id === c.cardId);
    if (def) {
      seriesCounts.set(def.series, (seriesCounts.get(def.series) || 0) + 1);
    }
  }
  const synergyBonus = [...seriesCounts.values()].some((cnt) => cnt >= 2);
  const challengerPower = Math.max(
    180,
    Math.round((rawPower + challenger.level * 35) * (synergyBonus ? 1.15 : 1)),
  );

  let opponentPower: number;
  let opponentName: string;
  if (opponent) {
    const oppSquad = [...opponent.cards]
      .sort((a, b) => getCardPower(b) - getCardPower(a))
      .slice(0, 3);
    const oppRaw = oppSquad.reduce((s, c) => s + getCardPower(c), 0);
    opponentPower = Math.max(180, oppRaw + opponent.level * 35);
    opponentName = opponent.displayName;
  } else {
    const npcNames = ['Eclipse Ronin', 'Moon Court Duelist', 'Frozen Warden', 'Astral Sentinel'];
    opponentName = npcNames[Math.floor(rng() * npcNames.length) % npcNames.length];
    opponentPower = Math.round(challengerPower * (0.78 + rng() * 0.42));
  }

  let cScore = 0;
  let oScore = 0;
  const rounds: string[] = [];
  for (let r = 1; r <= 3; r++) {
    const cRoll = Math.round(challengerPower * (0.75 + rng() * 0.5));
    const oRoll = Math.round(opponentPower * (0.75 + rng() * 0.5));
    if (cRoll >= oRoll) {
      cScore += 1;
      rounds.push(`Round ${r}: **${challenger.displayName}** strikes for **${cRoll}** vs ${oRoll} ✅`);
    } else {
      oScore += 1;
      rounds.push(`Round ${r}: **${opponentName}** counters for **${oRoll}** vs ${cRoll} ❌`);
    }
  }

  const won = cScore >= oScore;
  const acReward = won ? 160 : 35;
  const xpReward = won ? 140 : 45;
  const ratingDelta = won ? 24 : -12;

  if (won) {
    challenger.battleWins += 1;
    challenger.quests.gamesWonToday += 1;
  } else {
    challenger.battleLosses += 1;
  }
  challenger.battleRating = Math.max(400, challenger.battleRating + ratingDelta);

  adjustCoins(challenger, acReward, won ? `Arena Victory vs ${opponentName}` : `Arena Match vs ${opponentName}`);
  addXpAndCheckMilestones(challenger, xpReward);
  scheduleBotStateSave();

  return {
    won,
    opponentName,
    challengerPower,
    opponentPower,
    synergyBonus,
    rounds,
    acReward,
    xpReward,
    ratingDelta,
    leadCardId: squad[0]?.cardId ?? 'ren',
  };
}

export function getGoalCurrentValue(player: BotPlayerRecord, metric: BotGoalRecord['metric']): number {
  switch (metric) {
    case 'level':
      return player.level;
    case 'coins':
      return player.acBalance;
    case 'cards':
      return player.cards.length;
    case 'streak':
      return player.dailyStreak;
    case 'battles':
      return player.battleWins;
  }
}

export function checkAndCompleteGoals(player: BotPlayerRecord): BotGoalRecord[] {
  const completedNow: BotGoalRecord[] = [];
  for (const goal of player.goals) {
    if (!goal.completed && getGoalCurrentValue(player, goal.metric) >= goal.target) {
      goal.completed = true;
      completedNow.push(goal);
      adjustCoins(player, 200, `Completed Goal (${goal.metric} ${goal.target})`);
      addXpAndCheckMilestones(player, 120);
    }
  }
  if (completedNow.length > 0) scheduleBotStateSave();
  return completedNow;
}

export function getBotCatalogSummary() {
  return {
    cards: CARDS.length,
    crates: CRATES.length,
    packs: MILESTONE_PACKS.length,
    sources: ALL_CARD_SOURCES.length,
    finishes: FINISHES.length,
    divisions: DIVISIONS.length,
    cosmetics: SHOP_COSMETICS.length,
  };
}

export function normalizeLeaderboardMetric(raw?: string | null): LeaderboardMetric {
  const val = (raw || 'xp').trim().toLowerCase();
  if (val === 'coins' || val === 'ac' || val === 'wallet' || val === 'balance') return 'coins';
  if (val === 'cards' || val === 'codex' || val === 'collection') return 'cards';
  if (val === 'battle' || val === 'arena' || val === 'elo' || val === 'pvp') return 'battle';
  if (val === 'clans' || val === 'clan' || val === 'guilds') return 'clans';
  return 'xp';
}

export function normalizeLeaderboardScope(
  raw?: string | null,
  hasGuildId = false,
): LeaderboardScope {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'global' || val === 'world' || val === 'all') return 'global';
  if (val === 'local' || val === 'server' || val === 'guild') return 'local';
  return hasGuildId ? 'local' : 'global';
}

export function setLocalLeaderboardChannel(
  guildId: string,
  channelId: string,
  metric: LeaderboardMetric = 'xp',
  guildName?: string,
): BotGuildConfig {
  const guild = getOrCreateGuildConfig(guildId, guildName);
  const cleanChannel = channelId.replace(/[<#>]/g, '').trim().slice(0, 64);
  if (guild.localLeaderboardChannelId !== cleanChannel) {
    guild.localLeaderboardMessageId = '';
  }
  guild.localLeaderboardChannelId = cleanChannel;
  guild.localLeaderboardMetric = metric;
  scheduleBotStateSave();
  return guild;
}

export function clearLocalLeaderboardChannel(guildId: string): BotGuildConfig {
  const guild = getOrCreateGuildConfig(guildId);
  guild.localLeaderboardChannelId = '';
  guild.localLeaderboardMessageId = '';
  scheduleBotStateSave();
  return guild;
}

export function setGlobalLeaderboardChannel(
  guildId: string,
  channelId: string,
  metric: LeaderboardMetric = 'xp',
  guildName?: string,
): GlobalLeaderboardChannelConfig {
  const cleanChannel = channelId.replace(/[<#>]/g, '').trim().slice(0, 64);
  const cleanGuild = guildId.trim().slice(0, 64);
  const changedChannel = state.globalLeaderboardChannel.channelId !== cleanChannel;
  state.globalLeaderboardChannel = {
    guildId: cleanGuild,
    guildName: guildName?.trim().slice(0, 80) || state.guilds[cleanGuild]?.guildName || 'Support Server',
    channelId: cleanChannel,
    messageId: changedChannel ? '' : state.globalLeaderboardChannel.messageId,
    metric,
    updatedAt: new Date().toISOString(),
  };
  scheduleBotStateSave();
  return state.globalLeaderboardChannel;
}

export function clearGlobalLeaderboardChannel(): GlobalLeaderboardChannelConfig {
  state.globalLeaderboardChannel = {
    guildId: '',
    guildName: '',
    channelId: '',
    messageId: '',
    metric: 'xp',
    updatedAt: '',
  };
  scheduleBotStateSave();
  return state.globalLeaderboardChannel;
}

export interface LeaderboardRowEntry {
  rank: number;
  id: string;
  name: string;
  division: string;
  level: number;
  primaryValue: number;
  primaryLabel: string;
  secondaryLabel: string;
  isRequester: boolean;
}

export interface LeaderboardSnapshot {
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
  metricTitle: string;
  guildId: string | null;
  guildName: string;
  page: number;
  pageSize: number;
  totalPages: number;
  totalEntries: number;
  entries: LeaderboardRowEntry[];
  topScore: number;
  requesterEntry: LeaderboardRowEntry | null;
  gapToNextRank: number | null;
  gapUnit: string;
}

export function getLeaderboardSnapshot(params: {
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
  guildId?: string | null;
  guildName?: string | null;
  page?: number;
  pageSize?: number;
  requesterId?: string | null;
}): LeaderboardSnapshot {
  const safeGuildId = params.guildId && params.guildId !== 'global' ? params.guildId : null;
  const scope: LeaderboardScope =
    params.scope === 'local' && safeGuildId ? 'local' : 'global';
  const metric = params.metric;
  const pageSize = Math.max(3, Math.min(10, params.pageSize ?? 10));
  const guildConfig = safeGuildId ? state.guilds[safeGuildId] : undefined;
  const guildName =
    params.guildName?.trim() ||
    guildConfig?.guildName ||
    (scope === 'local' ? 'This Server' : 'AscendX Global Network');

  const METRIC_TITLES: Record<LeaderboardMetric, string> = {
    xp: scope === 'local' ? 'Server XP & Levels' : 'All-Time XP & Levels',
    coins: 'Ascend Coins',
    cards: 'Codex Collection',
    battle: 'Arena ELO',
    clans: 'Clans Power',
  };

  const GAP_UNITS: Record<LeaderboardMetric, string> = {
    xp: 'XP',
    coins: 'AC',
    cards: 'unique cards',
    battle: 'ELO',
    clans: 'Clan XP',
  };

  let ranked: LeaderboardRowEntry[] = [];

  if (metric === 'clans') {
    const allClans = Object.values(state.clans);
    const filteredClans =
      scope === 'local' && safeGuildId
        ? allClans.filter((c) =>
            c.memberIds.some((mid) => {
              const member = state.players[mid];
              return member && Array.isArray(member.guildIds) && member.guildIds.includes(safeGuildId);
            }),
          )
        : allClans;
    const sourceClans = filteredClans.length > 0 ? filteredClans : scope === 'global' ? allClans : [];
    const sorted = [...sourceClans].sort(
      (a, b) => b.totalXp - a.totalXp || b.raidDamage - a.raidDamage,
    );
    const requesterClanId = params.requesterId ? state.players[params.requesterId]?.clanId : null;
    ranked = sorted.map((c, idx) => ({
      rank: idx + 1,
      id: c.id,
      name: `[${c.tag}] ${c.name}`,
      division: `${c.memberIds.length} member${c.memberIds.length === 1 ? '' : 's'}`,
      level: Math.max(1, Math.floor(c.totalXp / 2500) + 1),
      primaryValue: c.totalXp,
      primaryLabel: `${c.totalXp.toLocaleString()} XP`,
      secondaryLabel: `${c.raidDamage.toLocaleString()} Raid DMG`,
      isRequester: Boolean(requesterClanId && c.id === requesterClanId),
    }));
  } else {
    const allPlayers = Object.values(state.players);
    const eligible =
      scope === 'local' && safeGuildId
        ? allPlayers.filter(
            (p) =>
              (Array.isArray(p.guildIds) && p.guildIds.includes(safeGuildId)) ||
              (p.guildXp && (p.guildXp[safeGuildId] || 0) > 0),
          )
        : allPlayers;

    const mapped = eligible.map((p) => {
      const serverXp = safeGuildId ? p.guildXp?.[safeGuildId] || 0 : p.xp;
      const effectiveXp = scope === 'local' && safeGuildId ? (serverXp > 0 ? serverXp : p.xp) : p.xp;
      const prog = calculateLevelAndDivision(p.xp);
      const uniqueCards = new Set(p.cards.map((c) => c.cardId)).size;

      let primaryValue = effectiveXp;
      let primaryLabel = `${effectiveXp.toLocaleString()} XP`;
      let secondaryLabel = `Lv.${prog.level} · ${prog.division}`;

      if (metric === 'coins') {
        primaryValue = p.acBalance;
        primaryLabel = `${p.acBalance.toLocaleString()} AC`;
        secondaryLabel = `Lv.${prog.level} · ${prog.division}`;
      } else if (metric === 'cards') {
        primaryValue = uniqueCards;
        primaryLabel = `${uniqueCards} / ${CARDS.length}`;
        secondaryLabel = `${p.cards.length} total cards`;
      } else if (metric === 'battle') {
        primaryValue = p.battleRating;
        primaryLabel = `${p.battleRating} ELO`;
        secondaryLabel = `${p.battleWins}W · ${p.battleLosses}L`;
      }

      return {
        id: p.id,
        name: p.displayName || p.username,
        division: prog.division,
        level: prog.level,
        primaryValue,
        primaryLabel,
        secondaryLabel,
        tieBreaker: p.xp,
        isRequester: Boolean(params.requesterId && p.id === params.requesterId),
      };
    });

    mapped.sort((a, b) => b.primaryValue - a.primaryValue || b.tieBreaker - a.tieBreaker);
    ranked = mapped.map((row, idx) => ({
      rank: idx + 1,
      id: row.id,
      name: row.name,
      division: row.division,
      level: row.level,
      primaryValue: row.primaryValue,
      primaryLabel: row.primaryLabel,
      secondaryLabel: row.secondaryLabel,
      isRequester: row.isRequester,
    }));
  }

  const totalEntries = ranked.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const page = Math.max(1, Math.min(totalPages, Math.floor(params.page ?? 1)));
  const start = (page - 1) * pageSize;
  const entries = ranked.slice(start, start + pageSize);
  const topScore = ranked[0]?.primaryValue ?? 0;

  const reqIndex = ranked.findIndex((r) => r.isRequester);
  const requesterEntry = reqIndex >= 0 ? ranked[reqIndex] : null;
  const gapToNextRank =
    reqIndex > 0 ? Math.max(1, ranked[reqIndex - 1].primaryValue - ranked[reqIndex].primaryValue) : null;

  return {
    scope,
    metric,
    metricTitle: METRIC_TITLES[metric],
    guildId: safeGuildId,
    guildName,
    page,
    pageSize,
    totalPages,
    totalEntries,
    entries,
    topScore,
    requesterEntry,
    gapToNextRank,
    gapUnit: GAP_UNITS[metric],
  };
}

// ── Wild Server Chat Card Spawn Engine ─────────────────────────────────────

export const DEFAULT_WILD_SPAWN_MIN_MESSAGES = 35;
export const DEFAULT_WILD_SPAWN_MAX_MESSAGES = 55;
export const DEFAULT_WILD_SPAWN_COOLDOWN_SEC = 420; // 7 minutes minimum between wild spawns per guild
export const WILD_SPAWN_USER_PACE_MS = 10_000; // Anti-spam: count at most 1 qualifying message per user every 10s
export const WILD_SPAWN_TTL_MS = 5 * 60_000; // Unclaimed wild cards vanish after 5 minutes

export interface WildCardSpawn {
  spawnId: string;
  guildId: string;
  channelId: string;
  cardId: string;
  cardName: string;
  cardTitle: string;
  series: string;
  tier: number;
  rarityName: string;
  rarityColor: string;
  finishName: string;
  image: string;
  spawnedAt: number;
  expiresAt: number;
  claimedByUserId?: string;
  claimedByName?: string;
  claimedAt?: number;
}

interface GuildChatSpawnProgress {
  count: number;
  threshold: number;
  lastSpawnAt: number;
  userLastCountedAt: Map<string, number>;
}

const guildChatSpawnProgress = new Map<string, GuildChatSpawnProgress>();
const activeWildSpawns = new Map<string, WildCardSpawn>(); // key: `${guildId}:${channelId}`

/**
 * Steep luck-based rarity weights for wild server chat spawns (sum = 10,000).
 * Higher-tier cards are intentionally very hard to encounter in the wild.
 */
export const WILD_SPAWN_TIER_WEIGHTS: ReadonlyArray<{ tier: number; weight: number }> = [
  { tier: 0, weight: 5200 },  // Common        52.00%
  { tier: 1, weight: 2700 },  // Uncommon      27.00%
  { tier: 2, weight: 1250 },  // Rare          12.50%
  { tier: 3, weight: 550 },   // Epic           5.50%
  { tier: 4, weight: 210 },   // Legendary      2.10%
  { tier: 5, weight: 68 },    // Mythic         0.68%
  { tier: 6, weight: 16 },    // Divine         0.16%
  { tier: 7, weight: 4 },     // Celestial      0.04%
  { tier: 8, weight: 1.5 },   // Transcendent   0.015%
  { tier: 9, weight: 0.5 },   // Singularity    0.005% (1 in 20,000)
];

const WILD_SPAWN_FINISH_WEIGHTS: ReadonlyArray<{ name: string; weight: number }> = [
  { name: 'Standard', weight: 9300 },
  { name: 'Shiny', weight: 500 },
  { name: 'Holographic', weight: 120 },
  { name: 'Sakura Bloom', weight: 30 },
  { name: 'Frozen Soul', weight: 22 },
  { name: 'Manga', weight: 16 },
  { name: 'Shadow', weight: 7 },
  { name: 'Celestial', weight: 2.5 },
  { name: 'Divine Gold', weight: 1.5 },
  { name: 'Prismatic', weight: 0.7 },
  { name: 'Singularity', weight: 0.3 },
];

export function rollWildSpawnCard(rng: () => number = Math.random): {
  card: CardDefinition;
  finishName: string;
  rarityName: string;
  rarityColor: string;
} {
  const tierTotal = WILD_SPAWN_TIER_WEIGHTS.reduce((sum, entry) => sum + entry.weight, 0);
  let tierCursor = rng() * tierTotal;
  let rolledTier = 0;
  for (const entry of WILD_SPAWN_TIER_WEIGHTS) {
    tierCursor -= entry.weight;
    if (tierCursor <= 0) {
      rolledTier = entry.tier;
      break;
    }
  }

  let pool = CARDS.filter((c) => c.tier === rolledTier);
  if (pool.length === 0) {
    // Fallback to nearest lower tier if a rarity bucket has no cards
    for (let t = rolledTier - 1; t >= 0 && pool.length === 0; t--) {
      pool = CARDS.filter((c) => c.tier === t);
    }
    if (pool.length === 0) pool = [...CARDS];
  }
  const card = pool[Math.floor(rng() * pool.length) % pool.length] ?? CARDS[0];

  const finishTotal = WILD_SPAWN_FINISH_WEIGHTS.reduce((sum, entry) => sum + entry.weight, 0);
  let finishCursor = rng() * finishTotal;
  let finishName = 'Standard';
  for (const entry of WILD_SPAWN_FINISH_WEIGHTS) {
    finishCursor -= entry.weight;
    if (finishCursor <= 0) {
      finishName = entry.name;
      break;
    }
  }

  const rarityInfo = RARITY_TIERS[card.tier] ?? RARITY_TIERS[0];
  return {
    card,
    finishName,
    rarityName: rarityInfo.name,
    rarityColor: rarityInfo.color,
  };
}

function pickNextThreshold(minMessages: number, maxMessages: number, rng: () => number): number {
  const lo = Math.max(5, Math.min(500, Math.round(minMessages)));
  const hi = Math.max(lo, Math.min(600, Math.round(maxMessages)));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pruneExpiredWildSpawns(now: number): void {
  for (const [key, spawn] of activeWildSpawns.entries()) {
    if (spawn.claimedByUserId || spawn.expiresAt <= now) {
      activeWildSpawns.delete(key);
    }
  }
}

export function getActiveWildSpawn(
  guildId: string,
  channelId: string,
  now = Date.now(),
): WildCardSpawn | null {
  pruneExpiredWildSpawns(now);
  return activeWildSpawns.get(`${guildId}:${channelId}`) ?? null;
}

export function findAnyActiveWildSpawnInGuild(
  guildId: string,
  now = Date.now(),
): WildCardSpawn | null {
  pruneExpiredWildSpawns(now);
  for (const spawn of activeWildSpawns.values()) {
    if (spawn.guildId === guildId && !spawn.claimedByUserId && spawn.expiresAt > now) {
      return spawn;
    }
  }
  return null;
}

export function getWildSpawnStatus(guildId: string, channelId?: string): {
  enabled: boolean;
  channelId: string;
  minMessages: number;
  maxMessages: number;
  cooldownSec: number;
  currentMessages: number;
  nextThreshold: number;
  cooldownRemainingSec: number;
  activeSpawn: WildCardSpawn | null;
} {
  const now = Date.now();
  const guild = getOrCreateGuildConfig(guildId);
  const cfg = guild.cardSpawn;
  const prog = guildChatSpawnProgress.get(guild.guildId);
  const cooldownMs = cfg.cooldownSec * 1000;
  const remainingMs = prog ? Math.max(0, prog.lastSpawnAt + cooldownMs - now) : 0;
  const activeSpawn = channelId
    ? getActiveWildSpawn(guild.guildId, channelId, now) ?? findAnyActiveWildSpawnInGuild(guild.guildId, now)
    : findAnyActiveWildSpawnInGuild(guild.guildId, now);

  return {
    enabled: cfg.enabled,
    channelId: cfg.channelId,
    minMessages: cfg.minMessages,
    maxMessages: cfg.maxMessages,
    cooldownSec: cfg.cooldownSec,
    currentMessages: prog?.count ?? 0,
    nextThreshold: prog?.threshold ?? cfg.minMessages,
    cooldownRemainingSec: Math.ceil(remainingMs / 1000),
    activeSpawn,
  };
}

export function recordChatActivityForCardSpawn(params: {
  guildId?: string | null;
  guildName?: string | null;
  channelId?: string | null;
  userId: string;
  now?: number;
  rng?: () => number;
}): {
  spawned: boolean;
  spawn?: WildCardSpawn;
  targetChannelId?: string;
} {
  const guildId = params.guildId?.trim();
  const channelId = params.channelId?.trim();
  if (!guildId || !channelId) return { spawned: false };

  const guild = getOrCreateGuildConfig(guildId, params.guildName);
  if (!guild.cardSpawn.enabled) return { spawned: false };
  if (guild.ignoredChannels.includes(channelId)) return { spawned: false };

  const now = params.now ?? Date.now();
  const rng = params.rng ?? Math.random;
  pruneExpiredWildSpawns(now);

  let prog = guildChatSpawnProgress.get(guildId);
  if (!prog) {
    prog = {
      count: 0,
      threshold: pickNextThreshold(guild.cardSpawn.minMessages, guild.cardSpawn.maxMessages, rng),
      lastSpawnAt: 0,
      userLastCountedAt: new Map<string, number>(),
    };
    guildChatSpawnProgress.set(guildId, prog);
  }

  // Anti-spam per-user pacing so rapid spam from one user can't force wild spawns
  const lastByUser = prog.userLastCountedAt.get(params.userId) ?? 0;
  if (now - lastByUser < WILD_SPAWN_USER_PACE_MS) {
    return { spawned: false };
  }
  prog.userLastCountedAt.set(params.userId, now);
  if (prog.userLastCountedAt.size > 400) {
    const oldestKey = prog.userLastCountedAt.keys().next().value;
    if (oldestKey) prog.userLastCountedAt.delete(oldestKey);
  }

  prog.count += 1;

  const targetChannelId = guild.cardSpawn.channelId || channelId;
  const targetKey = `${guildId}:${targetChannelId}`;
  const cooldownMs = Math.max(30, guild.cardSpawn.cooldownSec) * 1000;

  if (
    prog.count < prog.threshold ||
    (prog.lastSpawnAt > 0 && now - prog.lastSpawnAt < cooldownMs) ||
    activeWildSpawns.has(targetKey)
  ) {
    return { spawned: false };
  }

  const rolled = rollWildSpawnCard(rng);
  const spawn: WildCardSpawn = {
    spawnId: crypto.randomBytes(4).toString('hex').toUpperCase(),
    guildId,
    channelId: targetChannelId,
    cardId: rolled.card.id,
    cardName: rolled.card.name,
    cardTitle: rolled.card.title,
    series: rolled.card.series,
    tier: rolled.card.tier,
    rarityName: rolled.rarityName,
    rarityColor: rolled.rarityColor,
    finishName: rolled.finishName,
    image: rolled.card.image,
    spawnedAt: now,
    expiresAt: now + WILD_SPAWN_TTL_MS,
  };

  activeWildSpawns.set(targetKey, spawn);
  prog.count = 0;
  prog.lastSpawnAt = now;
  prog.threshold = pickNextThreshold(guild.cardSpawn.minMessages, guild.cardSpawn.maxMessages, rng);

  return {
    spawned: true,
    spawn,
    targetChannelId,
  };
}

export function spawnWildCardNow(params: {
  guildId: string;
  channelId: string;
  now?: number;
  rng?: () => number;
}): WildCardSpawn {
  const now = params.now ?? Date.now();
  const rng = params.rng ?? Math.random;
  const rolled = rollWildSpawnCard(rng);
  const spawn: WildCardSpawn = {
    spawnId: crypto.randomBytes(4).toString('hex').toUpperCase(),
    guildId: params.guildId,
    channelId: params.channelId,
    cardId: rolled.card.id,
    cardName: rolled.card.name,
    cardTitle: rolled.card.title,
    series: rolled.card.series,
    tier: rolled.card.tier,
    rarityName: rolled.rarityName,
    rarityColor: rolled.rarityColor,
    finishName: rolled.finishName,
    image: rolled.card.image,
    spawnedAt: now,
    expiresAt: now + WILD_SPAWN_TTL_MS,
  };
  activeWildSpawns.set(`${params.guildId}:${params.channelId}`, spawn);
  return spawn;
}

export function claimWildCardSpawn(params: {
  guildId?: string | null;
  guildName?: string | null;
  channelId?: string | null;
  userId: string;
  username: string;
  displayName?: string;
  now?: number;
}): {
  ok: boolean;
  reason?: 'no_guild' | 'none_here' | 'wrong_channel' | 'already_claimed' | 'expired';
  otherChannelId?: string;
  spawn?: WildCardSpawn;
  ownedCard?: BotOwnedCard;
  xpAwarded?: number;
  leveledUp?: boolean;
  newLevel?: number;
  cosmeticsAwarded?: AwardedGlobalCosmetic[];
  player?: BotPlayerRecord;
} {
  const guildId = params.guildId?.trim();
  const channelId = params.channelId?.trim();
  if (!guildId || !channelId) {
    return { ok: false, reason: 'no_guild' };
  }

  const now = params.now ?? Date.now();
  const key = `${guildId}:${channelId}`;
  const spawn = activeWildSpawns.get(key);

  if (!spawn) {
    const elsewhere = findAnyActiveWildSpawnInGuild(guildId, now);
    if (elsewhere && elsewhere.channelId !== channelId) {
      return { ok: false, reason: 'wrong_channel', otherChannelId: elsewhere.channelId };
    }
    return { ok: false, reason: 'none_here' };
  }

  if (spawn.claimedByUserId) {
    activeWildSpawns.delete(key);
    return { ok: false, reason: 'already_claimed', spawn };
  }

  if (spawn.expiresAt <= now) {
    activeWildSpawns.delete(key);
    return { ok: false, reason: 'expired', spawn };
  }

  // Atomically claim & remove from active map so no second player can double-collect
  spawn.claimedByUserId = params.userId;
  spawn.claimedByName = params.displayName || params.username;
  spawn.claimedAt = now;
  activeWildSpawns.delete(key);

  const { player } = getOrCreatePlayer(params.userId, params.username, params.displayName);
  recordPlayerGuildMembership(player, guildId, params.guildName);
  recordPlayerActivity(player);

  const ownedCard: BotOwnedCard = {
    uid: crypto.randomBytes(3).toString('hex').toUpperCase(),
    cardId: spawn.cardId,
    finishName: spawn.finishName,
    rarityName: spawn.rarityName,
    tier: spawn.tier,
    locked: spawn.tier >= 4 || spawn.finishName !== 'Standard',
    evolvedStage: 0,
    acquiredAt: new Date(now).toISOString(),
    acquiredVia: 'Wild Server Spawn',
  };
  player.cards.unshift(ownedCard);

  const baseXp = 25 + spawn.tier * 25 + (spawn.finishName !== 'Standard' ? 35 : 0);
  const xpRes = addXpAndCheckMilestones(player, baseXp, { guildId });

  return {
    ok: true,
    spawn,
    ownedCard,
    xpAwarded: xpRes.xpAdded,
    leveledUp: xpRes.leveledUp,
    newLevel: xpRes.newLevel,
    cosmeticsAwarded: xpRes.cosmeticsAwarded,
    player,
  };
}


