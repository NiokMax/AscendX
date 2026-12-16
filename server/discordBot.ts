import crypto from 'node:crypto';
import {
  CARDS,
  CARD_SERIES,
  CRATES,
  DIVISIONS,
  FINISHES,
  MILESTONE_PACKS,
  RARITY_TIERS,
  SHOP_COSMETICS,
  type CrateDefinition,
} from '../src/data/ascendxData.ts';
import { calculateCardOdds, formatPercent, rollCratePull } from '../src/utils/gameLogic.ts';
import { ASCENDX_SLASH_COMMANDS } from './botCommands.ts';
import { handleAdminCommand } from './botAdminHandlers.ts';
import { handleAscensionCommand } from './botAscensionHandlers.ts';
import { canManageGuild, isBotOwner } from './botPermissions.ts';
import {
  handleExtendedButton,
  handleExtendedCommand,
  type ExtendedHandlerHelpers,
} from './botExtendedHandlers.ts';
import {
  ACHIEVEMENT_CATALOG,
  OFFICIAL_MILESTONES,
  addOwnedCard,
  addXpAndCheckMilestones,
  adjustCoins,
  checkAndAwardAchievements,
  checkAndCompleteGoals,
  checkGuildCommandCooldown,
  claimWildCardSpawn,
  clearGlobalLeaderboardChannel,
  clearLocalLeaderboardChannel,
  findCardByQuery,
  findCosmeticByQuery,
  findCrateByQuery,
  findOwnedCard,
  findPackByQuery,
  formatAssetUrl,
  getBotCatalogSummary,
  getBotState,
  getCardPower,
  getDivisionBadgePath,
  getLeaderboardSnapshot,
  getOrCreateGuildConfig,
  getOrCreatePlayer,
  getRarityColorHex,
  getRecycleValue,
  getSeriesProgress,
  normalizeLeaderboardMetric,
  normalizeLeaderboardScope,
  recordPlayerActivity,
  recordPlayerGuildMembership,
  runWithGuildXpMultiplier,
  scheduleBotStateSave,
  setGlobalLeaderboardChannel,
  setLocalLeaderboardChannel,
  strikeRaidBoss,
  utcDateKey,
  utcMonthKey,
  utcWeekKey,
  type BotPlayerRecord,
  type LeaderboardMetric,
  type LeaderboardScope,
  type LeaderboardSnapshot,
} from './botStore.ts';

export { ASCENDX_SLASH_COMMANDS };

const ED25519_SPKI_PREFIX_HEX = '302a300506032b6570032100';

export interface DiscordInteractionOption {
  name: string;
  type?: number;
  value?: string | number | boolean;
  options?: DiscordInteractionOption[];
}

export interface DiscordUserRef {
  id?: string;
  username?: string;
  global_name?: string;
}

export interface DiscordInteractionPayload {
  type: number;
  id?: string;
  guild_id?: string;
  guild_name?: string;
  channel_id?: string;
  data?: {
    name?: string;
    custom_id?: string;
    values?: string[];
    options?: DiscordInteractionOption[];
    resolved?: {
      users?: Record<string, DiscordUserRef>;
    };
  };
  member?: {
    user?: DiscordUserRef;
    permissions?: string;
  };
  user?: DiscordUserRef;
}

export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbed {
  title: string;
  description: string;
  color: number;
  fields?: DiscordEmbedField[];
  thumbnail?: { url: string };
  image?: { url: string };
  footer?: { text: string };
}

export interface DiscordButtonDef {
  type: 2;
  style: 1 | 2 | 3 | 4 | 5;
  label: string;
  custom_id?: string;
  url?: string;
  disabled?: boolean;
}

export interface DiscordSelectOptionDef {
  label: string;
  value: string;
  description?: string;
  default?: boolean;
}

export interface DiscordStringSelectDef {
  type: 3;
  custom_id: string;
  placeholder?: string;
  options: DiscordSelectOptionDef[];
}

export interface DiscordActionRow {
  type: 1;
  components: Array<DiscordButtonDef | DiscordStringSelectDef>;
}

export interface DiscordCardRenderHint {
  kind: 'profile' | 'rank';
  targetUserId: string;
}

export interface DiscordLeaderboardRenderHint {
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
  guildId?: string | null;
  guildName?: string | null;
  page: number;
  requesterId?: string | null;
  isLiveChannelBoard?: boolean;
}

export interface DiscordBoardSyncHint {
  scope: 'local' | 'global' | 'both';
  guildId?: string | null;
}

export interface DiscordInteractionResponse {
  status: number;
  body: Record<string, unknown>;
  renderHint?: DiscordCardRenderHint;
  leaderboardHint?: DiscordLeaderboardRenderHint;
  boardSyncHint?: DiscordBoardSyncHint;
}

const TRIVIA_BANK: ReadonlyArray<{
  question: string;
  choices: [string, string, string, string];
  answer: number;
  rewardAc: number;
}> = [
  {
    question: 'Which starter character carries the last letter from a city erased at dawn?',
    choices: ['Ren', 'Mizuki', 'Akiro', 'Cael'],
    answer: 0,
    rewardAc: 110,
  },
  {
    question: 'What is the rarest Base Pool foil multiplier in AscendX Bot?',
    choices: ['Prismatic (8x)', 'Singularity (10x)', 'Celestial (4.5x)', 'Eclipse (6x)'],
    answer: 1,
    rewardAc: 130,
  },
  {
    question: 'How many official ranked divisions span from Rookie to Immortal?',
    choices: ['8 Divisions', '10 Divisions', '12 Divisions', '15 Divisions'],
    answer: 2,
    rewardAc: 110,
  },
  {
    question: 'Which collection unlocked 4 exclusive Moon Pool foil finishes in v4.1?',
    choices: ['Awakening', 'The Moon Court', 'Frozen Dynasty', 'Azure Isles'],
    answer: 1,
    rewardAc: 120,
  },
  {
    question: 'What level unlocks your first official Prestige Pack milestone?',
    choices: ['Level 50', 'Level 75', 'Level 100', 'Level 200'],
    answer: 2,
    rewardAc: 120,
  },
  {
    question: 'Which title belongs to Ren at his final canonical evolution stage?',
    choices: ['Keeper of the Sun', 'Sakura Guardian', 'Blue Tempest', 'Platinum Saint'],
    answer: 0,
    rewardAc: 140,
  },
];

const FORTUNE_SLIPS = [
  'Daikichi (Great Blessing) — A Moon Court foil shimmers just beyond your next crate.',
  'Chukichi (Middle Blessing) — Steady streaks outlast reckless pulls.',
  'Kichi (Blessing) — Strike the Ninth Bell when your allies rally.',
  'Shokichi (Small Blessing) — Check your Book collections; a bounty waits.',
  'Suekichi (Future Blessing) — Save 3,500 AC for the next Elite Box drop.',
] as const;

const EIGHT_BALL_REPLIES = [
  'The Astral Order aligns — yes, unmistakably.',
  'Moon Court omens favor it.',
  'Ask again after the Ninth Bell tolls.',
  'Unlikely while the Eclipse lingers.',
  'Without a doubt — rise above.',
  'Signs point to a rare pull.',
  'Keep your coins close; not yet.',
] as const;

const FACTION_LORE: Record<string, string> = {
  Awakening:
    'Wayfarers, messengers, and dawn-bearers who first stepped out of the erased capital carrying fragments of the old world.',
  'Moon Court':
    'Noble archivists, sakura wardens, and celestial duelists bound by lunar oaths — home of the exclusive Moon Pool mutations.',
  'Frozen Dynasty':
    'Northern wardens of crystal citadels and winter foxes who guard ancient permafrost seals.',
  'Azure Isles':
    'Tide navigators, reef cartographers, and storm-sailors charting the floating archipelagos.',
  'Crimson Eclipse':
    'Bladesmiths, ember sages, and dusk scouts who channel volcanic ash and eclipse fire.',
  'Jade Rebellion':
    'Forest scouts, scribes, and botanical tacticians defending the living canopy from encroaching silence.',
  'Astral Order':
    'Saints, star-weavers, and first ascendants who watch over the highest orbits of the AscendX cosmos.',
};

const REACTION_TEXT: Record<string, (actor: string, target?: string) => string> = {
  hug: (a, t) => (t ? `**${a}** pulls **${t}** into a warm AscendX hug.` : `**${a}** sends a warm hug to the whole channel!`),
  pat: (a, t) => (t ? `**${a}** gently pats **${t}** on the head.` : `**${a}** gives out lucky headpats for better crate RNG.`),
  highfive: (a, t) => (t ? `**${a}** high-fives **${t}**!` : `**${a}** raises a hand for an epic high-five!`),
  wave: (a, t) => (t ? `**${a}** waves cheerfully at **${t}**.` : `**${a}** waves hello across the Moon Court!`),
  poke: (a, t) => (t ? `**${a}** playfully pokes **${t}**.` : `**${a}** pokes the nearest crate hoping for a Mythic.`),
  cheer: (a, t) => (t ? `**${a}** cheers loudly for **${t}**! Rise Above!` : `**${a}** rallies the whole server — Rise Above!`),
  dance: (a, t) => (t ? `**${a}** starts a victory dance with **${t}**!` : `**${a}** breaks into a celebratory Sakura Bloom dance!`),
  blush: (a, t) => (t ? `**${a}** blushes brightly at **${t}**.` : `**${a}** turns crimson under the Moon Court lantern light.`),
};

export function verifyDiscordSignature(
  rawBody: Buffer | string,
  signatureHex: string | undefined,
  timestamp: string | undefined,
  publicKeyHex: string | undefined,
): boolean {
  if (!signatureHex || !timestamp || !publicKeyHex) return false;
  if (!/^[0-9a-fA-F]{128}$/.test(signatureHex)) return false;
  if (!/^[0-9a-fA-F]{64}$/.test(publicKeyHex)) return false;
  if (!/^\d{9,14}$/.test(timestamp)) return false;

  try {
    const spkiDer = Buffer.from(`${ED25519_SPKI_PREFIX_HEX}${publicKeyHex}`, 'hex');
    const keyObject = crypto.createPublicKey({
      key: spkiDer,
      format: 'der',
      type: 'spki',
    });
    const bodyBuffer = Buffer.isBuffer(rawBody)
      ? rawBody
      : Buffer.from(rawBody, 'utf8');
    const message = Buffer.concat([Buffer.from(timestamp, 'utf8'), bodyBuffer]);
    const signature = Buffer.from(signatureHex, 'hex');
    return crypto.verify(null, message, keyObject, signature);
  } catch {
    return false;
  }
}

function makeLinkButton(appUrl: string, label: string, buttonPath = '/#bot'): DiscordButtonDef | null {
  const cleanAppUrl = appUrl.replace(/\/+$/, '');
  const linkUrl = `${cleanAppUrl}${buttonPath}`;
  if (!linkUrl.startsWith('https://') && !linkUrl.startsWith('http://')) {
    return null;
  }
  return {
    type: 2,
    style: 5,
    label: label.slice(0, 80),
    url: linkUrl,
  };
}

function buildResponse(
  embed: DiscordEmbed,
  appUrl: string,
  opts?: {
    buttonLabel?: string;
    buttonPath?: string;
    extraButtons?: DiscordButtonDef[];
    actionRows?: DiscordActionRow[];
    responseType?: 4 | 7;
    ephemeral?: boolean;
    renderHint?: DiscordCardRenderHint;
    leaderboardHint?: DiscordLeaderboardRenderHint;
    boardSyncHint?: DiscordBoardSyncHint;
  },
): DiscordInteractionResponse {
  const data: Record<string, unknown> = {
    embeds: [embed],
  };

  if (opts?.actionRows && opts.actionRows.length > 0) {
    data.components = opts.actionRows.slice(0, 5);
  } else {
    const buttons: DiscordButtonDef[] = [...(opts?.extraButtons ?? [])];
    if (opts?.buttonLabel !== '') {
      const linkBtn = makeLinkButton(
        appUrl,
        opts?.buttonLabel ?? 'Open AscendX Web Vault',
        opts?.buttonPath ?? '/#bot',
      );
      if (linkBtn && buttons.length < 5) {
        buttons.push(linkBtn);
      }
    }
    if (buttons.length > 0) {
      data.components = [
        {
          type: 1,
          components: buttons.slice(0, 5),
        } satisfies DiscordActionRow,
      ];
    }
  }

  if (opts?.ephemeral) {
    data.flags = 64;
  }

  return {
    status: 200,
    body: {
      type: opts?.responseType ?? 4,
      data,
    },
    renderHint: opts?.renderHint,
    leaderboardHint: opts?.leaderboardHint,
    boardSyncHint: opts?.boardSyncHint,
  };
}

export function buildLeaderboardActionRows(
  snapshot: LeaderboardSnapshot,
  hasGuild: boolean,
  mode: 'interactive' | 'board' = 'interactive',
): DiscordActionRow[] {
  const guildToken = snapshot.guildId || 'global';
  const metricOptions: Array<{ id: LeaderboardMetric; label: string }> = [
    { id: 'xp', label: 'XP & Levels' },
    { id: 'coins', label: 'Ascend Coins' },
    { id: 'cards', label: 'Codex Cards' },
    { id: 'battle', label: 'Arena ELO' },
    { id: 'clans', label: 'Clans Power' },
  ];

  // Live Channel Boards (Local & Support Server Global): 1 single sleek dropdown bar — zero button clutter
  if (mode === 'board') {
    const selectMenu: DiscordStringSelectDef = {
      type: 3,
      custom_id: `ax:lbboardsel:${snapshot.scope}:${guildToken}`,
      placeholder: `Category: ${snapshot.metricTitle}`,
      options: [
        ...metricOptions.map((m) => ({
          label: m.label,
          value: m.id,
          default: snapshot.metric === m.id,
        })),
        {
          label: 'Refresh Live Board',
          value: `refresh:${snapshot.metric}`,
          default: false,
        },
      ],
    };
    return [{ type: 1, components: [selectMenu] }];
  }

  // Interactive `/leaderboard` / `ax<lb`: 1 sleek category dropdown + 1 ultra-minimal compact button row (2–4 buttons, never wraps)
  const categorySelect: DiscordStringSelectDef = {
    type: 3,
    custom_id: `ax:lbsel:${snapshot.scope}:${snapshot.page}`,
    placeholder: `Category: ${snapshot.metricTitle}`,
    options: metricOptions.map((m) => ({
      label: m.label,
      value: m.id,
      default: snapshot.metric === m.id,
    })),
  };

  const compactButtons: DiscordButtonDef[] = [];
  if (hasGuild) {
    const nextScope: LeaderboardScope = snapshot.scope === 'local' ? 'global' : 'local';
    compactButtons.push({
      type: 2,
      style: 2,
      label: nextScope === 'global' ? 'Global' : 'Local',
      custom_id: `ax:lb:${nextScope}:${snapshot.metric}:1:sw`,
    });
  }

  if (snapshot.totalPages > 1) {
    compactButtons.push(
      {
        type: 2,
        style: 2,
        label: '◀',
        custom_id: `ax:lb:${snapshot.scope}:${snapshot.metric}:${Math.max(1, snapshot.page - 1)}:prev`,
        disabled: snapshot.page <= 1,
      },
      {
        type: 2,
        style: 2,
        label: '▶',
        custom_id: `ax:lb:${snapshot.scope}:${snapshot.metric}:${Math.min(snapshot.totalPages, snapshot.page + 1)}:next`,
        disabled: snapshot.page >= snapshot.totalPages,
      },
    );
  }

  compactButtons.push({
    type: 2,
    style: 2,
    label: 'Refresh',
    custom_id: `ax:lb:${snapshot.scope}:${snapshot.metric}:${snapshot.page}:ref`,
  });

  return [
    { type: 1, components: [categorySelect] },
    { type: 1, components: compactButtons },
  ];
}

function renderLeaderboardResponse(params: {
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
  guildId?: string | null;
  guildName?: string | null;
  page?: number;
  requesterId?: string | null;
  appUrl: string;
  responseType?: 4 | 7;
  mode?: 'interactive' | 'board';
}): DiscordInteractionResponse {
  const hasGuild = Boolean(params.guildId && params.guildId !== 'global');
  const snapshot = getLeaderboardSnapshot({
    scope: params.scope,
    metric: params.metric,
    guildId: params.guildId,
    guildName: params.guildName,
    page: params.page ?? 1,
    pageSize: 10,
    requesterId: params.mode === 'board' ? null : params.requesterId,
  });

  const scopeBadge = snapshot.scope === 'global' ? '🌍 Global' : `🏠 ${snapshot.guildName}`;
  const listText =
    snapshot.entries.length > 0
      ? snapshot.entries
          .map(
            (e) =>
              `**#${e.rank}** **${e.name}** — **${e.primaryLabel}** · *${e.secondaryLabel}*`,
          )
          .join('\n')
      : 'No players ranked yet. Chat in this server or run `/daily`, `/pull`, or `/battle` to claim **#1**!';

  return buildResponse(
    {
      title: `🏆 ${scopeBadge} — ${snapshot.metricTitle}`,
      description: listText,
      color: snapshot.scope === 'global' ? 0xffd97d : 0x80dfbd,
      footer: {
        text: `Page ${snapshot.page}/${snapshot.totalPages} · ${snapshot.totalEntries} ranked`,
      },
    },
    params.appUrl,
    {
      responseType: params.responseType ?? 4,
      actionRows: buildLeaderboardActionRows(snapshot, hasGuild, params.mode ?? 'interactive'),
      leaderboardHint: {
        scope: snapshot.scope,
        metric: snapshot.metric,
        guildId: snapshot.guildId,
        guildName: snapshot.guildName,
        page: snapshot.page,
        requesterId: params.mode === 'board' ? null : params.requesterId,
        isLiveChannelBoard: params.mode === 'board',
      },
    },
  );
}

function makeProgressBar(current: number, max: number, segments = 10): string {
  const safeMax = Math.max(1, max);
  const ratio = Math.min(1, Math.max(0, current / safeMax));
  const filled = Math.round(ratio * segments);
  return `${'█'.repeat(filled)}${'░'.repeat(segments - filled)} ${Math.round(ratio * 100)}%`;
}

function extractCommandArgs(options: DiscordInteractionOption[] | undefined): {
  subcommand: string | null;
  args: Record<string, string | number | boolean>;
} {
  const args: Record<string, string | number | boolean> = {};
  if (!options || options.length === 0) {
    return { subcommand: null, args };
  }

  const first = options[0];
  if (first && (first.type === 1 || Array.isArray(first.options))) {
    for (const subOpt of first.options ?? []) {
      if (subOpt.value !== undefined) {
        args[subOpt.name] = subOpt.value;
      }
    }
    return { subcommand: first.name.toLowerCase(), args };
  }

  for (const opt of options) {
    if (opt.value !== undefined) {
      args[opt.name] = opt.value;
    }
  }
  return { subcommand: null, args };
}

function resolveTargetUser(
  payload: DiscordInteractionPayload,
  rawUserId: string | number | boolean | undefined,
): { id: string; username: string; displayName: string } | null {
  if (!rawUserId) return null;
  const uid = String(rawUserId).trim();
  if (!uid) return null;
  const resolved = payload.data?.resolved?.users?.[uid];
  if (resolved) {
    const username = resolved.username || `User-${uid.slice(-4)}`;
    return {
      id: uid,
      username,
      displayName: resolved.global_name || username,
    };
  }
  const existing = getBotState().players[uid];
  if (existing) {
    return {
      id: existing.id,
      username: existing.username,
      displayName: existing.displayName,
    };
  }
  return { id: uid, username: `Player-${uid.slice(-4)}`, displayName: `Player-${uid.slice(-4)}` };
}

const EXTENDED_HELPERS: ExtendedHandlerHelpers = {
  buildResponse,
  makeProgressBar,
  resolveTargetUser,
};

function executeCrateOpen(
  player: BotPlayerRecord,
  crate: CrateDefinition,
  appUrl: string,
  rng: () => number,
  useOwnedOnly = false,
): DiscordInteractionResponse {
  const ownedCount = player.cratesOwned[crate.id] || 0;
  let paymentNote = '';

  if (ownedCount > 0) {
    player.cratesOwned[crate.id] = ownedCount - 1;
    paymentNote = `Used 1 owned crate (${player.cratesOwned[crate.id]} left)`;
  } else if (useOwnedOnly) {
    return buildResponse(
      {
        title: `No ${crate.name} in Bag`,
        description: `You don't have a **${crate.name}** stored yet. Buy one with \`/crates buy crate:${crate.id}\` or roll immediately with \`/pull crate:${crate.id}\`.`,
        color: 0xffd97d,
      },
      appUrl,
    );
  } else if (player.acBalance >= crate.costAc) {
    adjustCoins(player, -crate.costAc, `Opened ${crate.name}`);
    paymentNote = `-${crate.costAc.toLocaleString()} AC (Balance: ${player.acBalance.toLocaleString()} AC)`;
  } else {
    return buildResponse(
      {
        title: 'Not Enough Ascend Coins',
        description: `**${crate.name}** costs **${crate.costAc.toLocaleString()} AC**, and you have **${player.acBalance.toLocaleString()} AC**.\nClaim \`/daily\`, \`/weekly\`, or play \`/game trivia\` to earn AC!`,
        color: 0xff6b8b,
      },
      appUrl,
      {
        extraButtons: [
          { type: 2, style: 3, label: 'Claim Daily (+350 AC)', custom_id: 'ax:daily' },
        ],
      },
    );
  }

  const pull = rollCratePull(crate, rng);
  const ownedCard = addOwnedCard(
    player,
    pull.card,
    pull.finish.name,
    pull.rarityName,
    crate.name,
  );
  player.quests.pullsToday += 1;
  player.quests.pullsWeek += 1;

  const xpResult = addXpAndCheckMilestones(player, pull.xpGained);
  const artUrl = formatAssetUrl(appUrl, pull.card.image);
  const crateThumb = formatAssetUrl(appUrl, crate.image);

  const bonusLines: string[] = [];
  if (xpResult.leveledUp) {
    bonusLines.push(`🎉 **LEVEL UP!** Reached **Lv.${xpResult.newLevel}** (${xpResult.newDivision})`);
  }
  if (xpResult.packsAwarded.length > 0) {
    bonusLines.push(
      `🎁 **Milestone Pack Earned:** ${xpResult.packsAwarded.map((p) => `${p.count}× ${p.packId} pack`).join(', ')} — open with \`/packs open\``,
    );
  }
  const completedGoals = checkAndCompleteGoals(player);
  if (completedGoals.length > 0) {
    bonusLines.push(
      `🎯 **Goal Completed!** Awarded **+${(completedGoals.length * 750).toLocaleString()} AC**!`,
    );
  }
  if (player.wishlist.includes(pull.card.id)) {
    bonusLines.push(`💖 **WISHLIST HIT!** You pulled your wishlisted card **${pull.card.name}**!`);
  }

  return buildResponse(
    {
      title: `${pull.card.name} — ${pull.rarityName}`,
      description: `**${player.displayName}** cracked a **${crate.name}** and pulled **${pull.card.name}** (*${pull.card.title}*) with the **${pull.finish.name}** finish!${bonusLines.length ? `\n\n${bonusLines.join('\n')}` : ''}`,
      color: getRarityColorHex(pull.card.tier),
      thumbnail: crateThumb ? { url: crateThumb } : undefined,
      image: artUrl ? { url: artUrl } : undefined,
      fields: [
        { name: 'Finish', value: `${pull.finish.name} (${pull.finish.xpMultiplier}×)`, inline: true },
        { name: 'Series / Edition', value: `${pull.card.series}`, inline: true },
        { name: 'Card UID & Power', value: `\`${ownedCard.uid}\` · ⚡ ${getCardPower(ownedCard)}`, inline: true },
        { name: 'XP Earned', value: `+${xpResult.xpAdded} XP (Lv.${player.level})`, inline: true },
        { name: 'Payment', value: paymentNote, inline: true },
        { name: 'Vault Count', value: `${player.cards.length} cards`, inline: true },
      ],
      footer: { text: 'AscendX Bot v5.0 · Click Roll Again or inspect in your Web Vault.' },
    },
    appUrl,
    {
      buttonLabel: 'Open Crate Simulator',
      extraButtons: [
        { type: 2, style: 1, label: `Roll ${crate.name.split(' ')[0]} Again`, custom_id: `ax:pull:${crate.id}` },
        { type: 2, style: 2, label: 'My Collection', custom_id: 'ax:collection' },
      ],
    },
  );
}

function executeDailyClaim(player: BotPlayerRecord, appUrl: string): DiscordInteractionResponse {
  const today = utcDateKey();
  if (player.lastDailyDate === today) {
    return buildResponse(
      {
        title: 'Daily Stipend Already Claimed',
        description: `**${player.displayName}**, you already claimed today's stipend! Current streak: **${player.dailyStreak} day${player.dailyStreak === 1 ? '' : 's'}**.\nCome back after **00:00 UTC**, or try \`/weekly\`, \`/quests view\`, or \`/raid attack\`.`,
        color: 0xffd97d,
        fields: [
          { name: 'Balance', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
          { name: 'Streak', value: `${player.dailyStreak}d`, inline: true },
        ],
      },
      appUrl,
      { buttonLabel: 'Open Web Vault' },
    );
  }

  const yesterday = utcDateKey(new Date(Date.now() - 86_400_000));
  player.dailyStreak = player.lastDailyDate === yesterday ? player.dailyStreak + 1 : 1;
  player.lastDailyDate = today;

  const streakBonus = Math.min(player.dailyStreak - 1, 7) * 50;
  const totalAc = 350 + streakBonus;
  adjustCoins(player, totalAc, `Daily Stipend (${player.dailyStreak}d streak)`);
  const xpRes = addXpAndCheckMilestones(player, 150 + streakBonus / 2);

  return buildResponse(
    {
      title: `Daily Stipend Claimed — +${totalAc.toLocaleString()} AC`,
      description: `**${player.displayName}** claimed their daily AscendX reward!${xpRes.leveledUp ? `\n🎉 Leveled up to **Lv.${xpRes.newLevel}** (${xpRes.newDivision})!` : ''}`,
      color: 0x80dfbd,
      fields: [
        { name: 'Base + Streak', value: `350 + ${streakBonus.toLocaleString()} AC`, inline: true },
        { name: 'Streak', value: `🔥 ${player.dailyStreak} day${player.dailyStreak === 1 ? '' : 's'}`, inline: true },
        { name: 'XP Earned', value: `+${xpRes.xpAdded} XP`, inline: true },
        { name: 'New Balance', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
      ],
      footer: { text: 'Resets daily at 00:00 UTC · Build a 7-day streak for up to 700 AC/day!' },
    },
    appUrl,
    {
      buttonLabel: 'Open Web Vault',
      extraButtons: [
        { type: 2, style: 1, label: 'Roll Adventurer (1,000 AC)', custom_id: 'ax:pull:adventurer' },
      ],
    },
  );
}

function executeWeeklyClaim(player: BotPlayerRecord, appUrl: string): DiscordInteractionResponse {
  const week = utcWeekKey();
  if (player.lastWeeklyKey === week) {
    return buildResponse(
      {
        title: 'Weekly Bonus Already Claimed',
        description: `You already collected your weekly bonus for **${week}**. Next drop unlocks Monday 00:00 UTC.`,
        color: 0xffd97d,
      },
      appUrl,
    );
  }
  player.lastWeeklyKey = week;
  adjustCoins(player, 1500, `Weekly Activity Bonus (${week})`);
  player.packsOwned['ascension'] = (player.packsOwned['ascension'] || 0) + 1;
  const xpRes = addXpAndCheckMilestones(player, 500);

  return buildResponse(
    {
      title: 'Weekly Bonus Claimed — +1,500 AC & 1× Ascension Pack',
      description: `**${player.displayName}** secured the weekly AscendX drop for **${week}**!`,
      color: 0x80dfbd,
      fields: [
        { name: 'Coins', value: '+1,500 AC', inline: true },
        { name: 'Pack Granted', value: '1× Ascension Pack (`/packs open`)', inline: true },
        { name: 'XP Earned', value: `+${xpRes.xpAdded} XP`, inline: true },
      ],
    },
    appUrl,
  );
}

function executeMonthlyClaim(player: BotPlayerRecord, appUrl: string): DiscordInteractionResponse {
  const month = utcMonthKey();
  if (player.lastMonthlyKey === month) {
    return buildResponse(
      {
        title: 'Monthly Bonus Already Claimed',
        description: `You already collected your monthly stipend for **${month}**.`,
        color: 0xffd97d,
      },
      appUrl,
    );
  }
  player.lastMonthlyKey = month;
  adjustCoins(player, 5000, `Monthly Stipend (${month})`);
  player.packsOwned['moon'] = (player.packsOwned['moon'] || 0) + 1;
  const xpRes = addXpAndCheckMilestones(player, 1500);

  return buildResponse(
    {
      title: 'Monthly Bonus Claimed — +5,000 AC & 1× Moon Court Pack',
      description: `**${player.displayName}** collected the **${month}** Moon Court monthly drop!`,
      color: 0xff87b2,
      fields: [
        { name: 'Coins', value: '+5,000 AC', inline: true },
        { name: 'Pack Granted', value: '1× Moon Court Pack (`/packs open`)', inline: true },
        { name: 'XP Earned', value: `+${xpRes.xpAdded} XP`, inline: true },
      ],
    },
    appUrl,
  );
}

function executeClaimAll(player: BotPlayerRecord, appUrl: string): DiscordInteractionResponse {
  const claimed: string[] = [];
  let totalAc = 0;
  let totalXp = 0;

  const today = utcDateKey();
  const yesterday = utcDateKey(new Date(Date.now() - 86_400_000));
  if (player.lastDailyDate !== today) {
    player.dailyStreak = player.lastDailyDate === yesterday ? player.dailyStreak + 1 : 1;
    player.lastDailyDate = today;
    const bonus = 350 + Math.min(player.dailyStreak - 1, 7) * 50;
    totalAc += bonus;
    totalXp += 150;
    claimed.push(`Daily (+${bonus.toLocaleString()} AC)`);
  }

  const week = utcWeekKey();
  if (player.lastWeeklyKey !== week) {
    player.lastWeeklyKey = week;
    totalAc += 1500;
    totalXp += 500;
    player.packsOwned['ascension'] = (player.packsOwned['ascension'] || 0) + 1;
    claimed.push('Weekly (+1,500 AC & Ascension Pack)');
  }

  const month = utcMonthKey();
  if (player.lastMonthlyKey !== month) {
    player.lastMonthlyKey = month;
    totalAc += 5000;
    totalXp += 1500;
    player.packsOwned['moon'] = (player.packsOwned['moon'] || 0) + 1;
    claimed.push('Monthly (+5,000 AC & Moon Court Pack)');
  }

  if (
    !player.quests.claimedDaily &&
    (player.quests.pullsToday >= 2 || player.quests.raidHitsToday >= 2 || player.quests.gamesWonToday >= 2)
  ) {
    player.quests.claimedDaily = true;
    totalAc += 450;
    totalXp += 250;
    claimed.push('Daily Quest (+450 AC)');
  }

  if (claimed.length === 0) {
    return buildResponse(
      {
        title: 'All Rewards Up to Date',
        description: `**${player.displayName}**, you have already claimed every eligible stipend and completed quest.\nRoll crates, strike the \`/raid attack\` boss, or play \`/game trivia\` to unlock more!`,
        color: 0xb8a4ff,
      },
      appUrl,
    );
  }

  adjustCoins(player, totalAc, 'Claimed All Personal Bonuses');
  const xpRes = addXpAndCheckMilestones(player, totalXp);

  return buildResponse(
    {
      title: `Collected ${claimed.length} Bonus${claimed.length === 1 ? '' : 'es'}!`,
      description: claimed.map((c) => `• ${c}`).join('\n'),
      color: 0x80dfbd,
      fields: [
        { name: 'Total AC Added', value: `+${totalAc.toLocaleString()} AC`, inline: true },
        { name: 'Total XP Added', value: `+${xpRes.xpAdded} XP`, inline: true },
        { name: 'New Balance', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
      ],
    },
    appUrl,
  );
}

function renderCollectionEmbed(
  target: BotPlayerRecord,
  appUrl: string,
  seriesFilter?: string,
): DiscordInteractionResponse {
  const filtered = seriesFilter
    ? target.cards.filter((c) => {
        const def = CARDS.find((d) => d.id === c.cardId);
        return def?.series.toLowerCase() === seriesFilter.toLowerCase();
      })
    : target.cards;

  const uniqueIds = new Set(target.cards.map((c) => c.cardId));
  const lines = filtered.slice(0, 14).map((c) => {
    const def = CARDS.find((d) => d.id === c.cardId);
    const lock = c.locked ? '🔒' : '🔓';
    const stage = c.evolvedStage > 0 ? ` ★${c.evolvedStage}` : '';
    return `${lock} \`${c.uid}\` **${def?.name ?? c.cardId}**${stage} · *${c.rarityName}* · ${c.finishName} (⚡${getCardPower(c)})`;
  });

  return buildResponse(
    {
      title: `${target.displayName}'s Card Vault${seriesFilter ? ` · ${seriesFilter}` : ''}`,
      description:
        lines.length > 0
          ? lines.join('\n')
          : 'No cards matched that filter yet. Open a crate with `/pull`!',
      color: 0xff87b2,
      fields: [
        { name: 'Total Copies', value: `${target.cards.length}`, inline: true },
        { name: 'Unique Codex', value: `${uniqueIds.size} / ${CARDS.length}`, inline: true },
        { name: 'Showing', value: `${Math.min(14, filtered.length)} of ${filtered.length}`, inline: true },
      ],
      footer: { text: 'Use /cards inspect <card>, /cards evolve <card>, or /cards recycle <card>.' },
    },
    appUrl,
  );
}

function renderPollResponse(
  pollId: string,
  appUrl: string,
  isUpdate = false,
): DiscordInteractionResponse {
  const poll = getBotState().polls[pollId];
  if (!poll) {
    return buildResponse(
      {
        title: 'Poll Expired',
        description: 'That AscendX poll is no longer active.',
        color: 0xffd97d,
      },
      appUrl,
      { ephemeral: true },
    );
  }

  const totalVotes = Object.keys(poll.votes).length;
  const counts = poll.options.map((_, idx) =>
    Object.values(poll.votes).filter((v) => v === idx).length,
  );

  const lines = poll.options.map((opt, idx) => {
    const c = counts[idx] || 0;
    return `**${idx + 1}. ${opt}**\n\`${makeProgressBar(c, Math.max(1, totalVotes), 10)}\` (${c} vote${c === 1 ? '' : 's'})`;
  });

  const voteButtons: DiscordButtonDef[] = poll.options.slice(0, 4).map((opt, idx) => ({
    type: 2,
    style: idx === 0 ? 1 : 2,
    label: `${idx + 1}. ${opt.slice(0, 22)}`,
    custom_id: `ax:poll:${poll.id}:${idx}`,
  }));

  return buildResponse(
    {
      title: `📊 ${poll.question}`,
      description: lines.join('\n\n'),
      color: 0xb8a4ff,
      footer: {
        text: `Poll by ${poll.creatorName} · ${totalVotes} total vote${totalVotes === 1 ? '' : 's'} · Click a button to vote`,
      },
    },
    appUrl,
    {
      buttonLabel: '',
      extraButtons: voteButtons,
      responseType: isUpdate ? 7 : 4,
    },
  );
}

function handleButtonInteraction(
  customId: string,
  player: BotPlayerRecord,
  appUrl: string,
  rng: () => number,
  guildId?: string | null,
  guildName?: string | null,
  selectedValues?: string[],
): DiscordInteractionResponse {
  const parts = customId.split(':');
  if (parts[0] !== 'ax') {
    return buildResponse(
      { title: 'Button Expired', description: 'Run a fresh slash command to interact.', color: 0xb8a4ff },
      appUrl,
      { ephemeral: true },
    );
  }

  const action = parts[1];

  if (action === 'lbsel') {
    const scope = normalizeLeaderboardScope(parts[2], Boolean(guildId));
    const metric = normalizeLeaderboardMetric(selectedValues?.[0] || 'xp');
    return renderLeaderboardResponse({
      scope,
      metric,
      guildId,
      guildName,
      page: 1,
      requesterId: player.id,
      appUrl,
      responseType: 7,
      mode: 'interactive',
    });
  }

  if (action === 'lbboardsel') {
    const scope = normalizeLeaderboardScope(parts[2], Boolean(parts[3] && parts[3] !== 'global'));
    const boardGuildId = parts[3] && parts[3] !== 'global' ? parts[3] : guildId;
    const rawSelection = selectedValues?.[0] || 'xp';
    const isRefreshOnly = rawSelection.startsWith('refresh:');
    const metric = normalizeLeaderboardMetric(
      isRefreshOnly ? rawSelection.split(':')[1] : rawSelection,
    );
    if (!isRefreshOnly) {
      if (scope === 'local' && boardGuildId) {
        const g = getOrCreateGuildConfig(boardGuildId, guildName);
        g.localLeaderboardMetric = metric;
        scheduleBotStateSave();
      } else if (scope === 'global') {
        const state = getBotState();
        if (state.globalLeaderboardChannel.channelId) {
          state.globalLeaderboardChannel.metric = metric;
          state.globalLeaderboardChannel.updatedAt = new Date().toISOString();
          scheduleBotStateSave();
        }
      }
    }
    return renderLeaderboardResponse({
      scope,
      metric,
      guildId: boardGuildId,
      guildName,
      page: 1,
      requesterId: null,
      appUrl,
      responseType: 7,
      mode: 'board',
    });
  }

  if (action === 'lb') {
    const scope = normalizeLeaderboardScope(parts[2], Boolean(guildId));
    const metric = normalizeLeaderboardMetric(parts[3]);
    const page = Math.max(1, Number.parseInt(parts[4] || '1', 10) || 1);
    return renderLeaderboardResponse({
      scope,
      metric,
      guildId,
      guildName,
      page,
      requesterId: player.id,
      appUrl,
      responseType: 7,
      mode: 'interactive',
    });
  }

  if (action === 'lbboard') {
    const scope = normalizeLeaderboardScope(parts[2], Boolean(parts[3] && parts[3] !== 'global'));
    const boardGuildId = parts[3] && parts[3] !== 'global' ? parts[3] : guildId;
    const metric = normalizeLeaderboardMetric(parts[4]);
    if (scope === 'local' && boardGuildId) {
      const g = getOrCreateGuildConfig(boardGuildId, guildName);
      g.localLeaderboardMetric = metric;
      scheduleBotStateSave();
    } else if (scope === 'global') {
      const state = getBotState();
      if (state.globalLeaderboardChannel.channelId) {
        state.globalLeaderboardChannel.metric = metric;
        state.globalLeaderboardChannel.updatedAt = new Date().toISOString();
        scheduleBotStateSave();
      }
    }
    return renderLeaderboardResponse({
      scope,
      metric,
      guildId: boardGuildId,
      guildName,
      page: 1,
      requesterId: null,
      appUrl,
      responseType: 7,
      mode: 'board',
    });
  }

  if (action === 'pull') {
    const crate = findCrateByQuery(parts[2] || 'adventurer') ?? CRATES[0];
    return executeCrateOpen(player, crate, appUrl, rng, false);
  }

  if (action === 'daily') {
    return executeDailyClaim(player, appUrl);
  }

  if (action === 'claim') {
    return executeClaimAll(player, appUrl);
  }

  if (action === 'collection') {
    return renderCollectionEmbed(player, appUrl);
  }

  if (action === 'card' && (parts[2] === 'profile' || parts[2] === 'rank')) {
    const targetId = parts[3] || player.id;
    const target = getBotState().players[targetId] ?? player;
    const targetUser = { id: target.id, username: target.username, global_name: target.displayName };
    return handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildId ?? undefined,
        guild_name: guildName ?? undefined,
        data: {
          name: parts[2],
          options: [{ name: 'user', type: 6, value: target.id }],
          resolved: { users: { [target.id]: targetUser } },
        },
        user: { id: player.id, username: player.username, global_name: player.displayName },
      },
      appUrl,
      rng,
    );
  }

  if (action === 'raid' && parts[2] === 'attack') {
    return renderRaidAttack(player, appUrl, rng);
  }

  if (action === 'rps') {
    const rpsWait = checkGuildCommandCooldown('global', player.id, 'arcade_rps', 20);
    if (rpsWait > 0) {
      return buildResponse(
        {
          title: 'RPS Cooldown Active',
          description: `Wait **${rpsWait}s** before playing Rock · Paper · Scissors again!`,
          color: 0xffd97d,
        },
        appUrl,
        { ephemeral: true },
      );
    }

    const userChoice = parts[2] as 'rock' | 'paper' | 'scissors';
    const choices = ['rock', 'paper', 'scissors'] as const;
    const botChoice = choices[Math.floor(rng() * 3) % 3];
    const wins =
      (userChoice === 'rock' && botChoice === 'scissors') ||
      (userChoice === 'paper' && botChoice === 'rock') ||
      (userChoice === 'scissors' && botChoice === 'paper');
    const tie = userChoice === botChoice;

    let rewardText = 'No AC lost — try again in 20s!';
    let color = 0xb8a4ff;
    if (wins) {
      adjustCoins(player, 75, 'Arcade RPS Victory');
      const xpRes = addXpAndCheckMilestones(player, 55);
      player.quests.gamesWonToday += 1;
      rewardText = `+75 AC & +${xpRes.xpAdded} XP!`;
      color = 0x80dfbd;
    } else if (tie) {
      adjustCoins(player, 15, 'Arcade RPS Draw');
      rewardText = 'Draw — +15 AC consolation!';
      color = 0xffd97d;
    }

    return buildResponse(
      {
        title: wins ? 'RPS Victory!' : tie ? 'RPS Draw!' : 'AscendX Bot Wins!',
        description: `**${player.displayName}** chose **${userChoice.toUpperCase()}** · AscendX chose **${botChoice.toUpperCase()}**.\n${rewardText}`,
        color,
      },
      appUrl,
      {
        buttonLabel: '',
        extraButtons: [
          { type: 2, style: 1, label: '🪨 Rock', custom_id: 'ax:rps:rock' },
          { type: 2, style: 1, label: '📄 Paper', custom_id: 'ax:rps:paper' },
          { type: 2, style: 1, label: '✂️ Scissors', custom_id: 'ax:rps:scissors' },
        ],
      },
    );
  }

  if (action === 'trivia') {
    const qIdx = Number(parts[2] ?? 0);
    const picked = Number(parts[3] ?? -1);
    const q = TRIVIA_BANK[qIdx] ?? TRIVIA_BANK[0];
    const letters = ['A', 'B', 'C', 'D'] as const;
    const correct = picked === q.answer;
    const lockedButtons: DiscordButtonDef[] = q.choices.map((_, i) => ({
      type: 2,
      style: i === q.answer ? 3 : i === picked ? 4 : 2,
      label: letters[i],
      custom_id: `ax:trivia:${qIdx}:${i}`,
      disabled: true,
    }));

    if (correct) {
      adjustCoins(player, q.rewardAc, 'Arcade Trivia Correct');
      const xpRes = addXpAndCheckMilestones(player, 75);
      player.quests.gamesWonToday += 1;
      return buildResponse(
        {
          title: 'Correct Answer!',
          description: `**${q.question}**\n\n**${player.displayName}** nailed it: **${q.choices[q.answer]}**!\nEarned **+${q.rewardAc} AC** & **+${xpRes.xpAdded} XP**.`,
          color: 0x80dfbd,
          footer: { text: 'Question locked · Run /game trivia again after 30s for a new prompt!' },
        },
        appUrl,
        {
          buttonLabel: '',
          extraButtons: lockedButtons,
          responseType: 7,
        },
      );
    }
    return buildResponse(
      {
        title: 'Not Quite!',
        description: `**${q.question}**\n\nThe right answer was **${q.choices[q.answer]}**. Run \`/game trivia\` to try another question!`,
        color: 0xff6b8b,
        footer: { text: 'Question locked · Run /game trivia again after 30s!' },
      },
      appUrl,
      {
        buttonLabel: '',
        extraButtons: lockedButtons,
        responseType: 7,
      },
    );
  }

  if (action === 'poll') {
    const pollId = parts[2] || '';
    const optIdx = Number(parts[3] ?? 0);
    const poll = getBotState().polls[pollId];
    if (poll && Number.isInteger(optIdx) && optIdx >= 0 && optIdx < poll.options.length) {
      poll.votes[player.id] = optIdx;
      scheduleBotStateSave();
      return renderPollResponse(pollId, appUrl, true);
    }
  }

  if (action === 'trade') {
    const mode = parts[2];
    const tradeId = parts[3] || '';
    if (mode === 'accept') return executeTradeAccept(player, tradeId, appUrl);
    if (mode === 'cancel') return executeTradeCancel(player, tradeId, appUrl);
  }

  const extendedBtn = handleExtendedButton(parts, player, appUrl, rng, EXTENDED_HELPERS);
  if (extendedBtn) {
    return extendedBtn;
  }

  return buildResponse(
    { title: 'Action Completed', description: 'Use `/hub` to continue your adventure.', color: 0xb8a4ff },
    appUrl,
  );
}

function renderRaidAttack(
  player: BotPlayerRecord,
  appUrl: string,
  rng: () => number,
): DiscordInteractionResponse {
  const res = strikeRaidBoss(player, rng);
  const bossCard = findCardByQuery(res.bossCardId);
  const bossThumb = bossCard ? formatAssetUrl(appUrl, bossCard.image) : undefined;

  if (res.onCooldown) {
    return buildResponse(
      {
        title: 'Raid Strike Recharging',
        description: `Catch your breath, **${player.displayName}**! You can strike **${res.bossName}** again in **${res.waitSeconds}s**.`,
        color: 0xffd97d,
      },
      appUrl,
      { ephemeral: true },
    );
  }

  const nextRaid = getBotState().raid;
  return buildResponse(
    {
      title: res.defeated
        ? `🏆 RAID BOSS DEFEATED — ${res.bossName}!`
        : `${res.isCrit ? '⚡ CRITICAL STRIKE!' : '⚔️ Raid Strike!'} vs ${res.bossName}`,
      description: res.defeated
        ? `**${player.displayName}** dealt the finishing blow of **${res.damage.toLocaleString()} DMG** to **${res.bossName} (${res.bossTitle})**!\nEarned **+${res.acReward.toLocaleString()} AC**, **+${res.xpReward} XP**, and **1× Moon Court Pack**!\n\nA stronger Tier ${nextRaid.tier} boss (**${nextRaid.bossName}**) has emerged!`
        : `**${player.displayName}** struck **${res.bossName}** for **${res.damage.toLocaleString()} DMG**${res.isCrit ? ' (CRITICAL 1.75×!)' : ''}!`,
      color: res.defeated ? 0xffd97d : res.isCrit ? 0xff87b2 : 0xb8a4ff,
      thumbnail: bossThumb ? { url: bossThumb } : undefined,
      fields: [
        {
          name: 'Boss HP',
          value: `\`${makeProgressBar(res.currentHp, res.maxHp, 12)}\`\n${res.currentHp.toLocaleString()} / ${res.maxHp.toLocaleString()} HP`,
          inline: false,
        },
        { name: 'AC Earned', value: `+${res.acReward.toLocaleString()} AC`, inline: true },
        { name: 'XP Earned', value: `+${res.xpReward} XP`, inline: true },
        { name: 'Raid Tier', value: `Tier ${res.tier}`, inline: true },
      ],
      footer: { text: '30s cooldown per strike · Stronger cards deal higher raid damage!' },
    },
    appUrl,
    {
      buttonLabel: 'Open Raid Hub',
      extraButtons: [
        { type: 2, style: 4, label: '⚔️ Strike Again', custom_id: 'ax:raid:attack' },
      ],
    },
  );
}

function executeTradeAccept(
  player: BotPlayerRecord,
  tradeId: string,
  appUrl: string,
): DiscordInteractionResponse {
  const trade = getBotState().trades[tradeId.toUpperCase()];
  if (!trade || trade.status !== 'open') {
    return buildResponse(
      { title: 'Trade Not Found', description: `No open trade with ID \`${tradeId}\`.`, color: 0xffd97d },
      appUrl,
    );
  }
  if (trade.toUserId !== player.id) {
    return buildResponse(
      { title: 'Not Your Trade', description: 'Only the recipient can accept this trade offer.', color: 0xff6b8b },
      appUrl,
    );
  }
  const sender = getBotState().players[trade.fromUserId];
  if (!sender) {
    return buildResponse(
      { title: 'Sender Unavailable', description: 'The trade sender profile could not be loaded.', color: 0xff6b8b },
      appUrl,
    );
  }
  const senderIdx = sender.cards.findIndex((c) => c.uid === trade.offeredCardUid);
  const receiverIdx = player.cards.findIndex(
    (c) => c.cardId === trade.requestedCardId && !c.locked,
  );
  if (senderIdx === -1) {
    trade.status = 'cancelled';
    scheduleBotStateSave();
    return buildResponse(
      { title: 'Trade Invalidated', description: 'The offered card is no longer in the sender’s vault.', color: 0xffd97d },
      appUrl,
    );
  }
  if (receiverIdx === -1) {
    const wantedCard = findCardByQuery(trade.requestedCardId);
    return buildResponse(
      {
        title: 'Missing Unlocked Card',
        description: `You need an unlocked copy of **${wantedCard?.name ?? trade.requestedCardId}** to accept \`${trade.id}\` (use \`/cards unlock\` if locked).`,
        color: 0xffd97d,
      },
      appUrl,
    );
  }

  const [offeredCard] = sender.cards.splice(senderIdx, 1);
  const [requestedCard] = player.cards.splice(receiverIdx, 1);
  player.cards.unshift(offeredCard);
  sender.cards.unshift(requestedCard);
  trade.status = 'accepted';
  scheduleBotStateSave();

  const offDef = findCardByQuery(offeredCard.cardId);
  const reqDef = findCardByQuery(requestedCard.cardId);
  return buildResponse(
    {
      title: `Trade ${trade.id} Completed!`,
      description: `**${sender.displayName}** swapped **${offDef?.name ?? offeredCard.cardId}** (${offeredCard.finishName}) ↔ **${player.displayName}**'s **${reqDef?.name ?? requestedCard.cardId}** (${requestedCard.finishName})!`,
      color: 0x80dfbd,
    },
    appUrl,
  );
}

function executeTradeCancel(
  player: BotPlayerRecord,
  tradeId: string,
  appUrl: string,
): DiscordInteractionResponse {
  const trade = getBotState().trades[tradeId.toUpperCase()];
  if (!trade || trade.status !== 'open') {
    return buildResponse(
      { title: 'Trade Not Found', description: `No open trade \`${tradeId}\` found.`, color: 0xffd97d },
      appUrl,
    );
  }
  if (trade.fromUserId !== player.id && trade.toUserId !== player.id) {
    return buildResponse(
      { title: 'Not Authorized', description: 'You can only cancel trades you are part of.', color: 0xff6b8b },
      appUrl,
    );
  }
  trade.status = 'cancelled';
  scheduleBotStateSave();
  return buildResponse(
    { title: `Trade ${trade.id} Cancelled`, description: 'Both cards remain safely in their vaults.', color: 0xb8a4ff },
    appUrl,
  );
}

export function handleDiscordInteraction(
  payload: DiscordInteractionPayload,
  appUrl: string,
  rng: () => number = Math.random,
): DiscordInteractionResponse {
  if (payload.type === 1) {
    return { status: 200, body: { type: 1 } };
  }

  const rawUser = payload.member?.user ?? payload.user;
  const userId = String(rawUser?.id || rawUser?.username || 'guest');
  const username = String(rawUser?.username || rawUser?.global_name || 'Ascendant');
  const displayName = String(rawUser?.global_name || rawUser?.username || 'Ascendant');
  const { player } = getOrCreatePlayer(userId, username, displayName);

  const guild = getOrCreateGuildConfig(payload.guild_id, payload.guild_name);
  if (payload.guild_id) {
    recordPlayerGuildMembership(player, payload.guild_id, payload.guild_name);
  }

  // Interactive Discord Button / Select Menu (MESSAGE_COMPONENT = 3)
  if (payload.type === 3 && payload.data?.custom_id) {
    return runWithGuildXpMultiplier(
      guild.xpMultiplier,
      () =>
        handleButtonInteraction(
          payload.data!.custom_id!,
          player,
          appUrl,
          rng,
          payload.guild_id,
          payload.guild_name ?? guild.guildName,
          payload.data!.values,
        ),
      payload.guild_id,
    );
  }

  if (payload.type !== 2 || !payload.data?.name) {
    return { status: 400, body: { error: 'Unsupported interaction type' } };
  }

  const commandName = payload.data.name.toLowerCase();
  const { subcommand, args } = extractCommandArgs(payload.data.options);
  const state = getBotState();
  const isGuildPrivileged = canManageGuild(player.id, payload.member?.permissions);

  recordPlayerActivity(player);

  // Enforce per-guild ignored channels (admins/owners can always bypass so they never lock themselves out)
  if (
    payload.channel_id &&
    guild.ignoredChannels.includes(payload.channel_id) &&
    !isGuildPrivileged &&
    commandName !== 'ignore'
  ) {
    return buildResponse(
      {
        title: 'Channel Ignored',
        description: `AscendX commands are currently paused in <#${payload.channel_id}> by a server administrator.`,
        color: 0xffd97d,
      },
      appUrl,
      { ephemeral: true },
    );
  }

  // Enforce per-guild command enable/disable & custom cooldowns
  const cmdSetting = guild.commandSettings[commandName];
  if (cmdSetting && !isGuildPrivileged) {
    if (cmdSetting.enabled === false) {
      return buildResponse(
        {
          title: `/${commandName} Disabled on This Server`,
          description: `A server administrator disabled \`/${commandName}\` via \`/commandsettings\`.`,
          color: 0xff6b8b,
        },
        appUrl,
        { ephemeral: true },
      );
    }
    if (cmdSetting.cooldownSec > 0) {
      const waitSeconds = checkGuildCommandCooldown(
        guild.guildId,
        player.id,
        commandName,
        cmdSetting.cooldownSec,
      );
      if (waitSeconds > 0) {
        return buildResponse(
          {
            title: 'Command Cooldown Active',
            description: `Please wait **${waitSeconds}s** before running \`/${commandName}\` again in this server.`,
            color: 0xffd97d,
          },
          appUrl,
          { ephemeral: true },
        );
      }
    }
  }

  return runWithGuildXpMultiplier(
    guild.xpMultiplier,
    () => {
  switch (commandName) {
    case 'start': {
      const renCard = findCardByQuery('ren');
      const artUrl = renCard ? formatAssetUrl(appUrl, renCard.image) : undefined;
      return buildResponse(
        {
          title: `Welcome to AscendX, ${player.displayName}!`,
          description:
            'Your RPG vault is active with **500 AC**, starter hero **Ren (The Wanderer)**, and **1× Starter Pack** ready to open.\n\n• Roll crates with `/pull` or `/crates shop`\n• Claim `/daily`, `/weekly`, and `/quests view`\n• Battle the Ninth Bell boss with `/raid attack`\n• Link your Web Vault with `/link`',
          color: 0xff87b2,
          thumbnail: artUrl ? { url: artUrl } : undefined,
          fields: [
            { name: 'Wallet', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
            { name: 'Division', value: `Lv.${player.level} · ${player.division}`, inline: true },
            { name: 'Vault', value: `${player.cards.length} card · ${player.packsOwned['starter'] || 0} pack`, inline: true },
          ],
          footer: { text: 'AscendX Bot v5.0 — The Definitive Edition' },
        },
        appUrl,
        {
          buttonLabel: 'Open Web Vault',
          extraButtons: [
            { type: 2, style: 3, label: 'Claim Daily (+350 AC)', custom_id: 'ax:daily' },
            { type: 2, style: 1, label: 'Roll Adventurer Crate', custom_id: 'ax:pull:adventurer' },
          ],
        },
      );
    }

    case 'hub': {
      const raid = state.raid;
      const clan = player.clanId ? state.clans[player.clanId] : null;
      const badgeUrl = formatAssetUrl(appUrl, getDivisionBadgePath(player.division));
      const packTotal = Object.values(player.packsOwned).reduce((a, b) => a + b, 0);

      return buildResponse(
        {
          title: `AscendX Player Hub — ${player.displayName}`,
          description: `**${player.equipped.title || 'Wayfinder'}** · Division **${player.division}** (Lv.${player.level})${clan ? ` · Clan **[${clan.tag}] ${clan.name}**` : ''}`,
          color: 0xff87b2,
          thumbnail: badgeUrl ? { url: badgeUrl } : undefined,
          fields: [
            { name: 'Wallet', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
            { name: 'Cards & Packs', value: `${player.cards.length} cards · ${packTotal} packs`, inline: true },
            { name: 'Daily Streak', value: `🔥 ${player.dailyStreak}d · ${player.repReceived} Rep`, inline: true },
            {
              name: `Ninth Bell Raid (Tier ${raid.tier})`,
              value: `**${raid.bossName}** — ${raid.currentHp.toLocaleString()} / ${raid.maxHp.toLocaleString()} HP`,
              inline: false,
            },
            {
              name: 'Daily Quests',
              value: `Pulls: ${Math.min(2, player.quests.pullsToday)}/2 · Raid Hits: ${Math.min(1, player.quests.raidHitsToday)}/1 · Arcade Wins: ${Math.min(1, player.quests.gamesWonToday)}/1`,
              inline: false,
            },
          ],
          footer: { text: `Use quick buttons below or /help for all ${ASCENDX_SLASH_COMMANDS.length} slash commands.` },
        },
        appUrl,
        {
          buttonLabel: 'Open Web Vault',
          extraButtons: [
            { type: 2, style: 3, label: 'Claim All Bonuses', custom_id: 'ax:claim' },
            { type: 2, style: 1, label: 'Roll Mythic Crate', custom_id: 'ax:pull:mythic' },
            { type: 2, style: 4, label: '⚔️ Strike Raid', custom_id: 'ax:raid:attack' },
          ],
        },
      );
    }

    case 'profile': {
      const targetRef = resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      const sorted = Object.values(state.players).sort((a, b) => b.xp - a.xp);
      const rankPos = Math.max(1, sorted.findIndex((p) => p.id === target.id) + 1);
      const featured = findCardByQuery(target.equipped.featuredCardId || target.cards[0]?.cardId || 'ren');
      const badgeUrl = formatAssetUrl(appUrl, getDivisionBadgePath(target.division));
      const artUrl = featured ? formatAssetUrl(appUrl, featured.image) : undefined;
      const uniqueCount = new Set(target.cards.map((c) => c.cardId)).size;
      const eq = target.equipped;

      return buildResponse(
        {
          title: `${target.displayName} — ${eq.title || 'Wayfinder'}`,
          description: `Rank **#${rankPos}** · **${target.division}** (Lv.${target.level}) · **${target.acBalance.toLocaleString()} AC** · **${uniqueCount}/${CARDS.length}** Cards`,
          color: 0xff87b2,
          thumbnail: badgeUrl ? { url: badgeUrl } : undefined,
          image: artUrl ? { url: artUrl } : undefined,
          footer: { text: 'Customize with /shop browse · Check /rank for all 12 divisions.' },
        },
        appUrl,
        {
          buttonLabel: 'Profile Studio',
          extraButtons: [
            { type: 2, style: 2, label: 'Rank Card', custom_id: `ax:card:rank:${target.id}` },
          ],
          renderHint: { kind: 'profile', targetUserId: target.id },
        },
      );
    }

    case 'pull': {
      const requestedCrateId = args['crate'] ? String(args['crate']) : 'mythic';
      const crate = findCrateByQuery(requestedCrateId) ?? CRATES[2];
      return executeCrateOpen(player, crate, appUrl, rng, false);
    }

    case 'crates': {
      if (subcommand === 'buy') {
        const crate = findCrateByQuery(String(args['crate'] || ''));
        if (!crate) {
          return buildResponse({ title: 'Crate Not Found', description: 'Choose one of the 6 official crates.', color: 0xffd97d }, appUrl);
        }
        const count = Math.min(10, Math.max(1, Number(args['count'] ?? 1) || 1));
        const totalCost = crate.costAc * count;
        if (player.acBalance < totalCost) {
          return buildResponse(
            {
              title: 'Insufficient Ascend Coins',
              description: `${count}× **${crate.name}** costs **${totalCost.toLocaleString()} AC**, and you have **${player.acBalance.toLocaleString()} AC**.`,
              color: 0xff6b8b,
            },
            appUrl,
          );
        }
        adjustCoins(player, -totalCost, `Bought ${count}× ${crate.name}`);
        player.cratesOwned[crate.id] = (player.cratesOwned[crate.id] || 0) + count;
        scheduleBotStateSave();
        return buildResponse(
          {
            title: `Purchased ${count}× ${crate.name}`,
            description: `Stored in your crate bag! Open with \`/crates open crate:${crate.id}\` or click below.`,
            color: 0x80dfbd,
            fields: [
              { name: 'Spent', value: `${totalCost.toLocaleString()} AC`, inline: true },
              { name: 'Owned', value: `${player.cratesOwned[crate.id]}× ${crate.name}`, inline: true },
              { name: 'Balance', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
            ],
          },
          appUrl,
          {
            extraButtons: [
              { type: 2, style: 1, label: `Open ${crate.name}`, custom_id: `ax:pull:${crate.id}` },
            ],
          },
        );
      }

      if (subcommand === 'open') {
        const crate = findCrateByQuery(String(args['crate'] || '')) ?? CRATES[0];
        return executeCrateOpen(player, crate, appUrl, rng, false);
      }

      if (subcommand === 'inventory') {
        const lines = CRATES.map((c) => `**${c.name}**: ${player.cratesOwned[c.id] || 0} owned (${c.costAc.toLocaleString()} AC)`);
        return buildResponse(
          {
            title: `${player.displayName}'s Crate Bag`,
            description: lines.join('\n'),
            color: 0xb8a4ff,
            footer: { text: 'Buy with /crates buy or roll directly with /pull.' },
          },
          appUrl,
        );
      }

      if (subcommand === 'odds') {
        const crate = findCrateByQuery(String(args['crate'] || '')) ?? CRATES[0];
        const totalWeight = crate.entries.reduce((sum, e) => sum + e.weight, 0) || 1;
        const topEntries = [...crate.entries]
          .sort((a, b) => b.weight - a.weight)
          .slice(0, 8)
          .map((e) => {
            const card = CARDS.find((c) => c.id === e.cardId);
            const odds = calculateCardOdds(crate.id, e.cardId, 'Standard');
            const prob = odds.eligible ? odds.cardChance : e.weight / totalWeight;
            return `• **${card?.name ?? e.cardId}** (${RARITY_TIERS[card?.tier ?? 0]?.name}) — ${formatPercent(prob)}`;
          });
        const finishSummary = FINISHES.filter((f) => (crate.moon ? f.moon > 0 : f.base > 0))
          .slice(0, 6)
          .map((f) => {
            const prob = (crate.moon ? f.moon : f.base) / 1_000_000;
            return `${f.name}: ${formatPercent(prob)}`;
          })
          .join(' · ');
        const crateThumb = formatAssetUrl(appUrl, crate.image);

        return buildResponse(
          {
            title: `${crate.name} — Exact Drop Odds`,
            description: `${crate.subtitle}\n\n**Featured Card Odds (${crate.entries.length} total cards):**\n${topEntries.join('\n')}`,
            color: 0xb8a4ff,
            thumbnail: crateThumb ? { url: crateThumb } : undefined,
            fields: [
              { name: 'Price', value: `${crate.costAc.toLocaleString()} AC`, inline: true },
              { name: 'Finish Pool', value: crate.moon ? 'Moon Court Mutations' : 'Base Foil Pool', inline: true },
              { name: 'Finish Odds Sample', value: finishSummary, inline: false },
            ],
          },
          appUrl,
        );
      }

      // Default: shop
      return buildResponse(
        {
          title: 'AscendX Crate Catalog (6 Tiers)',
          description: 'Spend Ascend Coins (AC) to chase 103 anime cards and 12 collector foil finishes.',
          color: 0xb8a4ff,
          fields: CRATES.map((c) => ({
            name: `${c.name} — ${c.costAc.toLocaleString()} AC`,
            value: `${c.subtitle}\n${c.entries.length} cards · ${c.moon ? 'Moon Court finishes' : 'Standard finishes'}`,
            inline: true,
          })),
          footer: { text: 'Use /pull crate:<tier> or /crates buy to roll inside Discord.' },
        },
        appUrl,
        { buttonLabel: 'Try Crate Simulator' },
      );
    }

    case 'packs': {
      if (subcommand === 'milestones') {
        const lines = OFFICIAL_MILESTONES.map((m) => {
          const pack = findPackByQuery(m.packId);
          const done = player.level >= m.level ? '✅' : '⬜';
          return `${done} **Lv.${m.level}** → ${m.count}× ${pack?.name ?? m.packId}`;
        });
        return buildResponse(
          {
            title: 'Official AscendX Milestone Packs',
            description: lines.join('\n'),
            color: 0xff87b2,
            footer: { text: `Current Level: Lv.${player.level} · Packs are granted automatically on level-up!` },
          },
          appUrl,
        );
      }

      if (subcommand === 'info') {
        const pack = findPackByQuery(String(args['pack'] || '')) ?? MILESTONE_PACKS[0];
        const thumb = formatAssetUrl(appUrl, pack.image);
        return buildResponse(
          {
            title: pack.name,
            description: `${pack.subtitle}\n**Requirement:** ${pack.requirement}\n**Pool Size:** ${pack.entries.length} cards · ${pack.moon ? 'Moon Court finishes' : 'Base finishes'}`,
            color: 0xb8a4ff,
            thumbnail: thumb ? { url: thumb } : undefined,
          },
          appUrl,
        );
      }

      if (subcommand === 'open') {
        const pack = findPackByQuery(String(args['pack'] || ''));
        if (!pack) {
          return buildResponse({ title: 'Pack Not Found', description: 'Pick a valid milestone pack from `/packs inventory`.', color: 0xffd97d }, appUrl);
        }
        const qty = player.packsOwned[pack.id] || 0;
        if (qty <= 0) {
          return buildResponse(
            {
              title: `No ${pack.name} Available`,
              description: `You currently own **0× ${pack.name}**. Earn milestone packs by leveling up (\`/packs milestones\`) or claiming \`/weekly\` & \`/monthly\`!`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        player.packsOwned[pack.id] = qty - 1;
        const pull = rollCratePull(pack, rng);
        const ownedCard = addOwnedCard(player, pull.card, pull.finish.name, pull.rarityName, pack.name);
        const xpRes = addXpAndCheckMilestones(player, pull.xpGained);
        const artUrl = formatAssetUrl(appUrl, pull.card.image);
        const packThumb = formatAssetUrl(appUrl, pack.image);

        return buildResponse(
          {
            title: `${pack.name} Opened — ${pull.card.name}!`,
            description: `**${player.displayName}** tore open a **${pack.name}** and discovered **${pull.card.name}** (*${pull.card.title}*) in **${pull.finish.name}** finish!`,
            color: getRarityColorHex(pull.card.tier),
            thumbnail: packThumb ? { url: packThumb } : undefined,
            image: artUrl ? { url: artUrl } : undefined,
            fields: [
              { name: 'Rarity & Finish', value: `${pull.rarityName} · ${pull.finish.name}`, inline: true },
              { name: 'Card UID', value: `\`${ownedCard.uid}\``, inline: true },
              { name: 'XP Earned', value: `+${xpRes.xpAdded} XP`, inline: true },
              { name: 'Packs Remaining', value: `${player.packsOwned[pack.id]}× ${pack.name}`, inline: true },
            ],
          },
          appUrl,
        );
      }

      // Default: inventory
      const ownedPacks = MILESTONE_PACKS.filter((p) => (player.packsOwned[p.id] || 0) > 0);
      return buildResponse(
        {
          title: `${player.displayName}'s Milestone Packs`,
          description:
            ownedPacks.length > 0
              ? ownedPacks.map((p) => `🎁 **${p.name}** (\`${p.id}\`) — **${player.packsOwned[p.id]}×** ready`).join('\n')
              : 'No unopened milestone packs right now. Level up or claim `/weekly` & `/monthly` to earn packs!',
          color: 0xff87b2,
          footer: { text: 'Open any pack with /packs open pack:<id> · View schedule with /packs milestones' },
        },
        appUrl,
      );
    }

    case 'cards': {
      if (subcommand === 'inspect') {
        const card = findCardByQuery(String(args['card'] || ''));
        if (!card) {
          return buildResponse({ title: 'Card Not Found', description: 'Could not find a card matching that name in the 103-card codex.', color: 0xffd97d }, appUrl);
        }
        const artUrl = formatAssetUrl(appUrl, card.image);
        const copiesOwned = player.cards.filter((c) => c.cardId === card.id).length;
        return buildResponse(
          {
            title: `${card.name} — ${card.title}`,
            description: `*"${card.lore}"*`,
            color: getRarityColorHex(card.tier),
            image: artUrl ? { url: artUrl } : undefined,
            fields: [
              { name: 'Rarity Tier', value: RARITY_TIERS[card.tier]?.name ?? 'Common', inline: true },
              { name: 'Series / Faction', value: `${card.series} · ${card.faction}`, inline: true },
              { name: 'Edition', value: card.edition, inline: true },
              { name: 'Copies Owned', value: `${copiesOwned}`, inline: true },
              {
                name: 'Evolution Lineage',
                value: card.forms.length > 1 ? card.forms.join(' → ') : 'Standard Ascension (3× duplicates)',
                inline: false,
              },
            ],
          },
          appUrl,
          { buttonLabel: 'Inspect in 3D Showcase' },
        );
      }

      if (subcommand === 'rarest') {
        const targetRef = resolveTargetUser(payload, args['user']);
        const target = targetRef
          ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
          : player;
        const ranked = [...target.cards].sort((a, b) => getCardPower(b) - getCardPower(a)).slice(0, 8);
        const topCard = ranked[0] ? CARDS.find((d) => d.id === ranked[0].cardId) : undefined;
        const topArt = topCard ? formatAssetUrl(appUrl, topCard.image) : undefined;

        return buildResponse(
          {
            title: `${target.displayName}'s Rarest Cards`,
            description: ranked
              .map((c, idx) => {
                const def = CARDS.find((d) => d.id === c.cardId);
                return `**#${idx + 1}** \`${c.uid}\` **${def?.name ?? c.cardId}** · *${c.rarityName}* · ${c.finishName} (⚡${getCardPower(c)})`;
              })
              .join('\n'),
            color: 0xffd97d,
            thumbnail: topArt ? { url: topArt } : undefined,
          },
          appUrl,
        );
      }

      if (subcommand === 'sets') {
        return buildResponse(
          {
            title: 'AscendX 7 Collections & 12 Collector Finishes',
            description: CARD_SERIES.map((s) => {
              const count = CARDS.filter((c) => c.series === s).length;
              return `• **${s}** — ${count} cards`;
            }).join('\n'),
            color: 0xff87b2,
            fields: [
              {
                name: '12 Collector Foil Finishes',
                value: FINISHES.map((f) => {
                  const odds = f.moon > 0 && f.base === 0 ? f.moon : f.base;
                  return `**${f.name}** (${f.xpMultiplier}× · ${formatPercent(odds / 1_000_000)})`;
                }).join(' · '),
                inline: false,
              },
            ],
          },
          appUrl,
          { buttonLabel: 'Inspect All 103 Cards' },
        );
      }

      if (subcommand === 'evolve') {
        const owned = findOwnedCard(player, String(args['card'] || ''));
        if (!owned) {
          return buildResponse({ title: 'Card Not Owned', description: 'You do not own a card matching that name or UID.', color: 0xffd97d }, appUrl);
        }
        const def = CARDS.find((c) => c.id === owned.cardId);
        const maxStage = def && def.forms.length > 1 ? def.forms.length - 1 : 3;
        if (owned.evolvedStage >= maxStage) {
          return buildResponse({ title: 'Maximum Evolution Reached', description: `**${def?.name ?? owned.cardId}** (\`${owned.uid}\`) is already at its peak form!`, color: 0xffd97d }, appUrl);
        }
        const evolveCost = 4000 * (owned.evolvedStage + 1);
        if (player.acBalance < evolveCost) {
          return buildResponse(
            { title: 'Insufficient AC for Evolution', description: `Evolution to Stage ${owned.evolvedStage + 1} requires **${evolveCost.toLocaleString()} AC**.`, color: 0xff6b8b },
            appUrl,
          );
        }
        adjustCoins(player, -evolveCost, `Evolved ${def?.name ?? owned.cardId}`);
        owned.evolvedStage += 1;
        const xpRes = addXpAndCheckMilestones(player, 260);
        const formName = def?.forms[owned.evolvedStage] || `Ascended ★${owned.evolvedStage}`;
        const artUrl = def ? formatAssetUrl(appUrl, def.image) : undefined;

        return buildResponse(
          {
            title: `✨ Evolution Complete — ${def?.name ?? owned.cardId}!`,
            description: `**${def?.name ?? owned.cardId}** (\`${owned.uid}\`) ascended to **${formName}** (Stage ${owned.evolvedStage}/${maxStage})!\nNew Card Power: **⚡ ${getCardPower(owned)}** (+${xpRes.xpAdded} XP).`,
            color: 0xffd97d,
            thumbnail: artUrl ? { url: artUrl } : undefined,
          },
          appUrl,
        );
      }

      if (subcommand === 'showcase') {
        const owned = findOwnedCard(player, String(args['card'] || ''));
        if (!owned) {
          return buildResponse({ title: 'Card Not Owned', description: 'Pick an owned card from `/cards collection`.', color: 0xffd97d }, appUrl);
        }
        player.equipped.featuredCardId = owned.cardId;
        scheduleBotStateSave();
        const def = CARDS.find((c) => c.id === owned.cardId);
        return buildResponse(
          {
            title: 'Featured Profile Card Updated',
            description: `Pinned **${def?.name ?? owned.cardId}** (${owned.finishName}) to your \`/profile\` showcase!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'lock' || subcommand === 'unlock') {
        const owned = findOwnedCard(player, String(args['card'] || ''));
        if (!owned) {
          return buildResponse({ title: 'Card Not Owned', description: 'Could not locate that card in your vault.', color: 0xffd97d }, appUrl);
        }
        owned.locked = subcommand === 'lock';
        scheduleBotStateSave();
        const def = CARDS.find((c) => c.id === owned.cardId);
        return buildResponse(
          {
            title: owned.locked ? 'Card Locked 🔒' : 'Card Unlocked 🔓',
            description: `**${def?.name ?? owned.cardId}** (\`${owned.uid}\`) is now ${owned.locked ? 'protected from recycling & trading' : 'eligible for recycling or trading'}.`,
            color: 0xb8a4ff,
          },
          appUrl,
        );
      }

      if (subcommand === 'recycle') {
        const owned = findOwnedCard(player, String(args['card'] || ''));
        if (!owned) {
          return buildResponse({ title: 'Card Not Owned', description: 'Specify an owned card name or UID.', color: 0xffd97d }, appUrl);
        }
        if (owned.locked) {
          return buildResponse(
            {
              title: 'Card Is Locked 🔒',
              description: `Unlock \`${owned.uid}\` first with \`/cards unlock card:${owned.uid}\` before recycling.`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        const value = getRecycleValue(owned);
        const def = CARDS.find((c) => c.id === owned.cardId);
        player.cards = player.cards.filter((c) => c.uid !== owned.uid);
        adjustCoins(player, value, `Recycled ${def?.name ?? owned.cardId} (${owned.finishName})`);
        return buildResponse(
          {
            title: `Recycled for +${value.toLocaleString()} AC`,
            description: `Disenchanted **${def?.name ?? owned.cardId}** (${owned.finishName}, \`${owned.uid}\`).\nNew Balance: **${player.acBalance.toLocaleString()} AC**.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      // Default: collection
      const targetRef = resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      return renderCollectionEmbed(
        target,
        appUrl,
        args['series'] ? String(args['series']) : undefined,
      );
    }

    case 'book': {
      if (subcommand === 'claim') {
        const series = String(args['collection'] || '');
        const entry = getSeriesProgress(player, series)[0];
        if (!entry) {
          return buildResponse({ title: 'Collection Not Found', description: 'Pick one of the 7 official series.', color: 0xffd97d }, appUrl);
        }
        if (entry.claimed) {
          return buildResponse({ title: 'Bounty Already Claimed', description: `You already collected the **${entry.series}** completion bounty.`, color: 0xffd97d }, appUrl);
        }
        if (!entry.complete) {
          return buildResponse(
            {
              title: `${entry.series} Incomplete`,
              description: `Progress: **${entry.ownedCount} / ${entry.total}** unique cards. Complete the set to claim **+${entry.bounty.ac.toLocaleString()} AC** & **+${entry.bounty.xp.toLocaleString()} XP**!`,
              color: 0xb8a4ff,
            },
            appUrl,
          );
        }
        player.claimedBooks.push(entry.series);
        adjustCoins(player, entry.bounty.ac, `Completed ${entry.series} Collection Book`);
        const xpRes = addXpAndCheckMilestones(player, entry.bounty.xp);
        return buildResponse(
          {
            title: `📖 ${entry.series} Book Completed!`,
            description: `Claimed **+${entry.bounty.ac.toLocaleString()} AC** & **+${xpRes.xpAdded} XP**!`,
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      const progress = getSeriesProgress(
        player,
        args['collection'] ? String(args['collection']) : undefined,
      );
      return buildResponse(
        {
          title: `${player.displayName}'s Collection Book`,
          description: progress
            .map(
              (p) =>
                `**${p.series}** — ${p.ownedCount}/${p.total} ${p.claimed ? '🏆 Claimed' : p.complete ? '✨ Ready (`/book claim`)' : ''}\n\`${makeProgressBar(p.ownedCount, p.total, 10)}\` · Bounty: ${p.bounty.ac.toLocaleString()} AC`,
            )
            .join('\n\n'),
          color: 0xff87b2,
        },
        appUrl,
      );
    }

    case 'daily':
      return executeDailyClaim(player, appUrl);

    case 'weekly':
      return executeWeeklyClaim(player, appUrl);

    case 'monthly':
      return executeMonthlyClaim(player, appUrl);

    case 'claim':
      return executeClaimAll(player, appUrl);

    case 'balance': {
      const txLines = player.transactions
        .slice(0, 6)
        .map((t) => `${t.delta >= 0 ? '🟢 +' : '🔴 '}${t.delta.toLocaleString()} AC — ${t.reason}`);
      return buildResponse(
        {
          title: `${player.displayName}'s AscendX Wallet`,
          description: `**Current Balance:** \`${player.acBalance.toLocaleString()} AC\``,
          color: 0xffd97d,
          fields: [
            { name: 'Lifetime Earned', value: `${player.lifetimeEarned.toLocaleString()} AC`, inline: true },
            { name: 'Lifetime Spent', value: `${player.lifetimeSpent.toLocaleString()} AC`, inline: true },
            { name: 'Daily Streak', value: `🔥 ${player.dailyStreak}d`, inline: true },
            {
              name: 'Recent Ledger Activity',
              value: txLines.length ? txLines.join('\n') : 'No transactions yet.',
              inline: false,
            },
          ],
        },
        appUrl,
      );
    }

    case 'shop': {
      if (subcommand === 'buy') {
        const item = findCosmeticByQuery(String(args['item'] || ''));
        if (!item) {
          return buildResponse({ title: 'Item Not Found', description: 'Check valid IDs with `/shop browse`.', color: 0xffd97d }, appUrl);
        }
        if (player.cosmeticsOwned.includes(item.id)) {
          return buildResponse({ title: 'Already Owned', description: `You already own \`${item.id}\`. Wear it with \`/shop equip item:${item.id}\`!`, color: 0xb8a4ff }, appUrl);
        }
        if (player.acBalance < item.price) {
          return buildResponse({ title: 'Not Enough AC', description: `\`${item.id}\` costs **${item.price.toLocaleString()} AC** (you have ${player.acBalance.toLocaleString()} AC).`, color: 0xff6b8b }, appUrl);
        }
        adjustCoins(player, -item.price, `Bought cosmetic ${item.id}`);
        player.cosmeticsOwned.push(item.id);
        scheduleBotStateSave();
        return buildResponse(
          {
            title: `Purchased ${item.id}!`,
            description: `Added to your cosmetic wardrobe (${item.slot} slot). Equip with \`/shop equip item:${item.id}\`.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'equip') {
        const item = findCosmeticByQuery(String(args['item'] || ''));
        if (!item || !player.cosmeticsOwned.includes(item.id)) {
          return buildResponse({ title: 'Not Owned', description: 'Buy the item first with `/shop buy`.', color: 0xffd97d }, appUrl);
        }
        const slot = item.slot as keyof typeof player.equipped;
        player.equipped[slot] = item.id;
        scheduleBotStateSave();
        return buildResponse(
          {
            title: `Equipped ${item.id}`,
            description: `Your **${item.slot}** slot is now set to \`${item.id}\`. View it on \`/profile\`!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'unequip') {
        const slot = String(args['slot'] || '') as keyof typeof player.equipped;
        delete player.equipped[slot];
        scheduleBotStateSave();
        return buildResponse({ title: `Unequipped ${slot}`, description: `Reset your **${slot}** cosmetic slot to default.`, color: 0xb8a4ff }, appUrl);
      }

      if (subcommand === 'inventory') {
        const eqLines = Object.entries(player.equipped)
          .filter(([, v]) => Boolean(v))
          .map(([k, v]) => `**${k}**: \`${v}\``);
        return buildResponse(
          {
            title: `${player.displayName}'s Cosmetic Wardrobe`,
            description: player.cosmeticsOwned.map((id) => `\`${id}\``).join(' · ') || 'No cosmetics yet.',
            color: 0xff87b2,
            fields: [
              { name: 'Currently Equipped', value: eqLines.join('\n') || 'Default layout', inline: false },
            ],
          },
          appUrl,
        );
      }

      const slotFilter = args['slot'] ? String(args['slot']).toLowerCase() : '';
      const filtered = slotFilter
        ? SHOP_COSMETICS.filter((s) => s.slot.toLowerCase() === slotFilter)
        : SHOP_COSMETICS;
      return buildResponse(
        {
          title: `AscendX Cosmetic Shop${slotFilter ? ` · ${slotFilter}` : ''} (${filtered.length} items)`,
          description: filtered
            .slice(0, 18)
            .map((s) => `• \`${s.id}\` (${s.slot}) — **${s.price.toLocaleString()} AC**`)
            .join('\n'),
          color: 0xff87b2,
          footer: { text: 'Purchase with /shop buy item:<id> · Filter by slot with /shop browse slot:<slot>' },
        },
        appUrl,
      );
    }

    case 'rank': {
      const targetRef = resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      const sorted = Object.values(state.players).sort((a, b) => b.xp - a.xp);
      const pos = Math.max(1, sorted.findIndex((p) => p.id === target.id) + 1);
      const badgeUrl = formatAssetUrl(appUrl, getDivisionBadgePath(target.division));
      const nextDiv = DIVISIONS.find((d) => d.level > target.level);

      return buildResponse(
        {
          title: `${target.displayName} — Rank #${pos} (${target.division})`,
          description: `Level **${target.level}** · **${target.xp.toLocaleString()} XP**${nextDiv ? ` · Next: **${nextDiv.name}** (Lv.${nextDiv.level})` : ' · 👑 Peak Immortal'}`,
          color: 0xb8a4ff,
          thumbnail: badgeUrl ? { url: badgeUrl } : undefined,
          footer: { text: 'Live rankings sync across all servers running AscendX Bot.' },
        },
        appUrl,
        {
          buttonLabel: 'Leaderboard',
          extraButtons: [
            { type: 2, style: 2, label: 'Profile Card', custom_id: `ax:card:profile:${target.id}` },
          ],
          renderHint: { kind: 'rank', targetUserId: target.id },
        },
      );
    }

    case 'leaderboard': {
      const sub = subcommand || 'view';

      if (sub === 'channels') {
        const localCh = guild.localLeaderboardChannelId
          ? `<#${guild.localLeaderboardChannelId}> · Metric: **${guild.localLeaderboardMetric.toUpperCase()}**`
          : 'Not configured — Admins run `/leaderboard set_local_channel`';
        const globalCfg = state.globalLeaderboardChannel;
        const globalCh = globalCfg.channelId
          ? `<#${globalCfg.channelId}> (${globalCfg.guildName || 'Support Server'}) · Metric: **${globalCfg.metric.toUpperCase()}**`
          : 'Not configured — Support Server Admins / Bot Owners run `/leaderboard set_global_channel`';

        return buildResponse(
          {
            title: '📡 Live Auto-Updating Leaderboard Channels',
            description: 'Live PNG boards refresh automatically in place whenever players gain XP or climb rankings.',
            color: 0x80dfbd,
            fields: [
              { name: '🏠 Local Server Channel', value: localCh, inline: false },
              { name: '🌍 Global Support Server Channel', value: globalCh, inline: false },
            ],
            footer: {
              text: `Use ${guild.prefix}lb set_local_channel, ${guild.prefix}lb set_global_channel, or ${guild.prefix}lb refresh.`,
            },
          },
          appUrl,
          { buttonLabel: 'Web Leaderboard' },
        );
      }

      if (sub === 'set_local_channel') {
        if (!payload.guild_id) {
          return buildResponse(
            {
              title: 'Server Channel Required',
              description: 'Run `/leaderboard set_local_channel` inside a Discord server channel.',
              color: 0xffd97d,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        if (!isGuildPrivileged) {
          return buildResponse(
            {
              title: 'Administrator Permission Required',
              description:
                'Only server **Administrators** (`Manage Server` / `Administrator`) or **Bot Owners** can bind the Local Leaderboard channel.',
              color: 0xff6b8b,
            },
            appUrl,
            { ephemeral: true },
          );
        }

        const rawChan = String(args['channel'] || payload.channel_id || '').replace(/[<#>]/g, '').trim();
        if (!rawChan) {
          return buildResponse(
            {
              title: 'Channel Required',
              description: 'Tag a channel (e.g. `/leaderboard set_local_channel channel:#leaderboard`) or run it inside the target channel.',
              color: 0xffd97d,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        const metric = normalizeLeaderboardMetric(args['metric'] ? String(args['metric']) : 'xp');
        const updatedGuild = setLocalLeaderboardChannel(
          payload.guild_id,
          rawChan,
          metric,
          payload.guild_name || guild.guildName,
        );
        return buildResponse(
          {
            title: '🏠 Local Leaderboard Channel Linked!',
            description: `Live auto-updating **${updatedGuild.guildName || 'Server'} Local Leaderboard** is now bound to <#${updatedGuild.localLeaderboardChannelId}> (**${metric.toUpperCase()}**).\n\nPosting the live visual board now — it will update automatically in place as members earn XP!`,
            color: 0x80dfbd,
          },
          appUrl,
          {
            buttonLabel: 'Web Leaderboard',
            boardSyncHint: { scope: 'local', guildId: payload.guild_id },
          },
        );
      }

      if (sub === 'set_global_channel') {
        if (!payload.guild_id) {
          return buildResponse(
            {
              title: 'Support Server Channel Required',
              description: 'Run `/leaderboard set_global_channel` inside a text channel in your Support Server.',
              color: 0xffd97d,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        const configuredSupportGuild = process.env['DISCORD_SUPPORT_GUILD_ID']?.trim();
        const ownerAllowed = isBotOwner(player.id);
        if (configuredSupportGuild && payload.guild_id !== configuredSupportGuild && !ownerAllowed) {
          return buildResponse(
            {
              title: 'Support Server Only',
              description:
                'The **Global Leaderboard Channel** is reserved for the official AscendX Support Server.',
              color: 0xff6b8b,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        if (!ownerAllowed && !isGuildPrivileged) {
          return buildResponse(
            {
              title: 'Support Server Admin or Owner Required',
              description:
                'Only **AscendX Bot Owners** or **Support Server Administrators** can bind the Global Leaderboard channel.',
              color: 0xff6b8b,
            },
            appUrl,
            { ephemeral: true },
          );
        }

        const rawChan = String(args['channel'] || payload.channel_id || '').replace(/[<#>]/g, '').trim();
        if (!rawChan) {
          return buildResponse(
            {
              title: 'Channel Required',
              description: 'Tag a channel (e.g. `/leaderboard set_global_channel channel:#global-leaderboard`) or run it inside the target channel.',
              color: 0xffd97d,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        const metric = normalizeLeaderboardMetric(args['metric'] ? String(args['metric']) : 'xp');
        const globalCfg = setGlobalLeaderboardChannel(
          payload.guild_id,
          rawChan,
          metric,
          payload.guild_name || guild.guildName || 'Support Server',
        );
        return buildResponse(
          {
            title: '🌍 Support Server Global Leaderboard Channel Linked!',
            description: `Live auto-updating **AscendX Global Network Leaderboard** is now bound to <#${globalCfg.channelId}> in **${globalCfg.guildName}** (**${metric.toUpperCase()}**).\n\nPosting the live cross-server visual board now — it tracks every server running AscendX Bot!`,
            color: 0xffd97d,
          },
          appUrl,
          {
            buttonLabel: 'Web Leaderboard',
            boardSyncHint: { scope: 'global', guildId: payload.guild_id },
          },
        );
      }

      if (sub === 'clear_channel') {
        const targetScope = String(args['scope'] || 'local').toLowerCase();
        if (targetScope === 'global') {
          if (!isBotOwner(player.id) && !isGuildPrivileged) {
            return buildResponse(
              {
                title: 'Permission Required',
                description: 'Only **Bot Owners** or **Support Server Admins** can clear the Global Leaderboard channel.',
                color: 0xff6b8b,
              },
              appUrl,
              { ephemeral: true },
            );
          }
          clearGlobalLeaderboardChannel();
          return buildResponse(
            {
              title: '🌍 Global Leaderboard Channel Cleared',
              description: 'Auto-updates for the Support Server Global Leaderboard channel have been disabled.',
              color: 0xffd97d,
            },
            appUrl,
          );
        }

        if (!payload.guild_id || !isGuildPrivileged) {
          return buildResponse(
            {
              title: 'Administrator Permission Required',
              description: 'Only server **Administrators** can clear this server Local Leaderboard channel.',
              color: 0xff6b8b,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        clearLocalLeaderboardChannel(payload.guild_id);
        return buildResponse(
          {
            title: '🏠 Local Leaderboard Channel Cleared',
            description: 'Auto-updates for this server Local Leaderboard channel have been disabled.',
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      if (sub === 'refresh') {
        if (!isGuildPrivileged) {
          return buildResponse(
            {
              title: 'Administrator Permission Required',
              description: 'Only server **Administrators** or **Bot Owners** can force-refresh live leaderboard boards.',
              color: 0xff6b8b,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        const rawScope = String(args['scope'] || 'both').toLowerCase();
        const syncScope: 'local' | 'global' | 'both' =
          rawScope === 'local' || rawScope === 'global' ? rawScope : 'both';
        return buildResponse(
          {
            title: '🔄 Refreshing Live Leaderboard Boards',
            description: `Triggering an immediate refresh for **${syncScope === 'both' ? 'Local & Global' : syncScope.toUpperCase()}** live leaderboard channel(s).`,
            color: 0x80dfbd,
          },
          appUrl,
          {
            boardSyncHint: { scope: syncScope, guildId: payload.guild_id ?? null },
          },
        );
      }

      // Interactive view (`view`, `local`, `global`)
      const hasGuild = Boolean(payload.guild_id);
      const requestedScope: LeaderboardScope =
        sub === 'global'
          ? 'global'
          : sub === 'local'
            ? hasGuild
              ? 'local'
              : 'global'
            : normalizeLeaderboardScope(args['scope'] ? String(args['scope']) : undefined, hasGuild);

      const metric = normalizeLeaderboardMetric(
        args['metric'] ? String(args['metric']) : undefined,
      );
      const page = Math.max(1, Number(args['page'] ?? 1) || 1);

      return renderLeaderboardResponse({
        scope: requestedScope,
        metric,
        guildId: payload.guild_id ?? null,
        guildName: payload.guild_name ?? guild.guildName,
        page,
        requesterId: player.id,
        appUrl,
        responseType: 4,
        mode: 'interactive',
      });
    }

    case 'compare': {
      const targetRef = resolveTargetUser(payload, args['user']);
      if (!targetRef) {
        return buildResponse({ title: 'Pick a Player', description: 'Specify a user to compare stats against.', color: 0xffd97d }, appUrl);
      }
      const other = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;
      return buildResponse(
        {
          title: `⚔️ ${player.displayName} vs ${other.displayName}`,
          description: 'Head-to-head AscendX RPG comparison:',
          color: 0xb8a4ff,
          fields: [
            { name: player.displayName, value: `Lv.${player.level} (${player.division})\n${player.xp.toLocaleString()} XP\n${player.cards.length} cards\n${player.acBalance.toLocaleString()} AC`, inline: true },
            { name: other.displayName, value: `Lv.${other.level} (${other.division})\n${other.xp.toLocaleString()} XP\n${other.cards.length} cards\n${other.acBalance.toLocaleString()} AC`, inline: true },
          ],
        },
        appUrl,
      );
    }

    case 'prestige': {
      if (player.level < 100) {
        return buildResponse(
          {
            title: 'Prestige Eligibility',
            description: `Reach **Level 100** (Grandmaster) to unlock Prestige rebirth!\nCurrent progress: **Lv.${player.level} / 100** (\`${makeProgressBar(player.level, 100, 10)}\`).\n\n**Prestige Rewards:** +15% permanent XP boost per Prestige & 1× **Prestige Pack**!`,
            color: 0xb8a4ff,
          },
          appUrl,
        );
      }
      player.prestige += 1;
      player.xp = 250;
      player.level = 1;
      player.division = 'Rookie';
      player.packsOwned['prestige'] = (player.packsOwned['prestige'] || 0) + 1;
      checkAndAwardAchievements(player);
      scheduleBotStateSave();
      return buildResponse(
        {
          title: `🌟 Prestige ★${player.prestige} Achieved!`,
          description: `**${player.displayName}** ascended beyond Grandmaster! Permanent XP multiplier is now **+${player.prestige * 15}%** and **1× Prestige Pack** has been added to your vault.`,
          color: 0xffd97d,
        },
        appUrl,
      );
    }

    case 'achievements': {
      const targetRef = resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      checkAndAwardAchievements(target);
      return buildResponse(
        {
          title: `${target.displayName}'s Achievements (${target.achievements.length}/${ACHIEVEMENT_CATALOG.length})`,
          description: ACHIEVEMENT_CATALOG.map((a) => {
            const has = target.achievements.includes(a.id);
            return `${has ? '🏅' : '⬜'} **${a.name}** — ${a.description}`;
          }).join('\n'),
          color: 0xffd97d,
        },
        appUrl,
      );
    }

    case 'quests': {
      const dailyDone =
        player.quests.pullsToday >= 2 || player.quests.raidHitsToday >= 2 || player.quests.gamesWonToday >= 2;
      const weeklyDone = player.quests.pullsWeek >= 10;

      if (subcommand === 'claim') {
        let ac = 0;
        let xp = 0;
        const list: string[] = [];
        if (dailyDone && !player.quests.claimedDaily) {
          player.quests.claimedDaily = true;
          ac += 450;
          xp += 250;
          list.push('Daily Quest (+450 AC, +250 XP)');
        }
        if (weeklyDone && !player.quests.claimedWeekly) {
          player.quests.claimedWeekly = true;
          ac += 2000;
          xp += 900;
          player.packsOwned['elite'] = (player.packsOwned['elite'] || 0) + 1;
          list.push('Weekly Quest (+2,000 AC, +900 XP, 1× Elite Pack)');
        }
        if (list.length === 0) {
          return buildResponse({ title: 'No Completed Quests Ready', description: 'Complete any Daily or Weekly objective first, then run `/quests claim`!', color: 0xffd97d }, appUrl);
        }
        adjustCoins(player, ac, 'Claimed RPG Quests');
        const xpRes = addXpAndCheckMilestones(player, xp);
        return buildResponse(
          {
            title: 'Quests Claimed!',
            description: `${list.map((i) => `✅ ${i}`).join('\n')}\nTotal XP: **+${xpRes.xpAdded} XP**`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      return buildResponse(
        {
          title: `${player.displayName}'s RPG Quests`,
          description: 'Complete objectives across crates, raids, and arcade games for extra AC & Elite Packs.',
          color: 0xff87b2,
          fields: [
            {
              name: `Daily Quest ${player.quests.claimedDaily ? '✅ Claimed' : dailyDone ? '✨ Ready!' : ''}`,
              value: `Complete any 1 goal:\n• Pull 2 Crates: ${Math.min(2, player.quests.pullsToday)}/2\n• Strike Raid Boss 2×: ${Math.min(2, player.quests.raidHitsToday)}/2\n• Win 2 Arcade Games: ${Math.min(2, player.quests.gamesWonToday)}/2\nReward: **+450 AC & +250 XP**`,
              inline: false,
            },
            {
              name: `Weekly Quest ${player.quests.claimedWeekly ? '✅ Claimed' : weeklyDone ? '✨ Ready!' : ''}`,
              value: `• Open 10 Crates this week: ${Math.min(10, player.quests.pullsWeek)}/10\nReward: **+2,000 AC, +900 XP & 1× Elite Pack**`,
              inline: false,
            },
          ],
          footer: { text: 'Use /quests claim once a quest shows Ready!' },
        },
        appUrl,
      );
    }

    case 'clan': {
      if (subcommand === 'create') {
        const name = String(args['name'] || '').trim().slice(0, 32);
        const tag = String(args['tag'] || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        const motto = String(args['motto'] || 'Rise Above Together.').trim().slice(0, 80);

        if (name.length < 3 || tag.length < 2) {
          return buildResponse({ title: 'Invalid Clan Details', description: 'Clan name must be 3–32 chars and tag 2–6 alphanumeric letters.', color: 0xffd97d }, appUrl);
        }
        if (Object.values(state.clans).some((c) => c.tag === tag)) {
          return buildResponse({ title: 'Tag Taken', description: `Clan tag **[${tag}]** already exists. Pick a unique tag!`, color: 0xff6b8b }, appUrl);
        }
        if (player.acBalance < 12000) {
          return buildResponse({ title: 'Not Enough AC', description: 'Founding a clan costs **12,000 AC**.', color: 0xff6b8b }, appUrl);
        }
        const id = tag.toLowerCase();
        adjustCoins(player, -12000, `Founded Clan [${tag}] ${name}`);
        state.clans[id] = {
          id,
          name,
          tag,
          motto,
          leaderId: player.id,
          memberIds: [player.id],
          totalXp: player.xp,
          raidDamage: 0,
          createdAt: new Date().toISOString(),
        };
        player.clanId = id;
        checkAndAwardAchievements(player);
        scheduleBotStateSave();
        return buildResponse(
          {
            title: `Clan Founded — [${tag}] ${name}`,
            description: `*"${motto}"*\nMembers can join anytime with \`/clan join tag:${tag}\`!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'join') {
        const tag = String(args['tag'] || '').trim().toUpperCase();
        const clan = Object.values(state.clans).find((c) => c.tag === tag || c.id === tag.toLowerCase());
        if (!clan) {
          return buildResponse({ title: 'Clan Not Found', description: `No clan with tag \`${tag}\`. Check \`/clan leaderboard\`.`, color: 0xffd97d }, appUrl);
        }
        if (player.clanId && state.clans[player.clanId]) {
          state.clans[player.clanId].memberIds = state.clans[player.clanId].memberIds.filter((id) => id !== player.id);
        }
        if (!clan.memberIds.includes(player.id)) {
          clan.memberIds.push(player.id);
        }
        player.clanId = clan.id;
        checkAndAwardAchievements(player);
        scheduleBotStateSave();
        return buildResponse(
          {
            title: `Joined [${clan.tag}] ${clan.name}!`,
            description: `*"${clan.motto}"*\nYour XP and Raid strikes now count toward **${clan.name}**!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'leave') {
        if (!player.clanId || !state.clans[player.clanId]) {
          return buildResponse({ title: 'Not In a Clan', description: 'You are not currently in an AscendX Clan.', color: 0xffd97d }, appUrl);
        }
        const clan = state.clans[player.clanId];
        clan.memberIds = clan.memberIds.filter((id) => id !== player.id);
        player.clanId = null;
        scheduleBotStateSave();
        return buildResponse({ title: `Left [${clan.tag}] ${clan.name}`, description: 'You are now a free agent.', color: 0xb8a4ff }, appUrl);
      }

      if (subcommand === 'leaderboard') {
        const clans = Object.values(state.clans).sort((a, b) => b.totalXp - a.totalXp).slice(0, 10);
        return buildResponse(
          {
            title: '🏆 AscendX Clan Rankings',
            description: clans
              .map((c, i) => `**#${i + 1}** **[${c.tag}] ${c.name}** — ${c.totalXp.toLocaleString()} XP · ⚔️ ${c.raidDamage.toLocaleString()} DMG`)
              .join('\n'),
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      // info
      const lookupTag = args['tag'] ? String(args['tag']).trim().toUpperCase() : '';
      const clan = lookupTag
        ? Object.values(state.clans).find((c) => c.tag === lookupTag)
        : player.clanId
          ? state.clans[player.clanId]
          : Object.values(state.clans)[0];

      if (!clan) {
        return buildResponse({ title: 'No Clan Found', description: 'Join `[MOON]` or `[DAWN]` with `/clan join` or create your own with `/clan create`!', color: 0xb8a4ff }, appUrl);
      }

      return buildResponse(
        {
          title: `[${clan.tag}] ${clan.name}`,
          description: `*"${clan.motto}"*`,
          color: 0xb8a4ff,
          fields: [
            { name: 'Total Clan XP', value: `${clan.totalXp.toLocaleString()} XP`, inline: true },
            { name: 'Raid Damage', value: `⚔️ ${clan.raidDamage.toLocaleString()}`, inline: true },
            { name: 'Active Roster', value: `${Math.max(1, clan.memberIds.length)} members`, inline: true },
          ],
          footer: { text: 'Join with /clan join tag:<TAG> or start your own with /clan create.' },
        },
        appUrl,
        { buttonLabel: 'Open Clans Hub' },
      );
    }

    case 'raid': {
      if (subcommand === 'attack') {
        return renderRaidAttack(player, appUrl, rng);
      }
      if (subcommand === 'leaderboard') {
        const list = Object.values(state.raid.contributors).sort((a, b) => b.damage - a.damage).slice(0, 10);
        return buildResponse(
          {
            title: `⚔️ Ninth Bell Raid Top Strikers — ${state.raid.bossName}`,
            description: list.length
              ? list.map((c, i) => `**#${i + 1}** **${c.username}** — **${c.damage.toLocaleString()} DMG** (${c.hits} hits)`).join('\n')
              : 'No strikes yet against this boss — be the first with `/raid attack`!',
            color: 0xff87b2,
          },
          appUrl,
          {
            extraButtons: [{ type: 2, style: 4, label: '⚔️ Strike Raid Boss', custom_id: 'ax:raid:attack' }],
          },
        );
      }

      const raid = state.raid;
      const bossCard = findCardByQuery(raid.bossCardId);
      const bossArt = bossCard ? formatAssetUrl(appUrl, bossCard.image) : undefined;
      return buildResponse(
        {
          title: `🔔 Ninth Bell Raid (Tier ${raid.tier}) — ${raid.bossName}`,
          description: `*${raid.bossTitle}*\nStrike together to earn AC & XP. The finishing blow awards **+1,200 AC** and **1× Moon Court Pack**!`,
          color: 0xff87b2,
          thumbnail: bossArt ? { url: bossArt } : undefined,
          fields: [
            {
              name: 'Remaining Boss HP',
              value: `\`${makeProgressBar(raid.currentHp, raid.maxHp, 12)}\`\n${raid.currentHp.toLocaleString()} / ${raid.maxHp.toLocaleString()} HP`,
              inline: false,
            },
            { name: 'Bosses Defeated', value: `${raid.defeatedCount}`, inline: true },
            { name: 'Active Strikers', value: `${Object.keys(raid.contributors).length}`, inline: true },
          ],
        },
        appUrl,
        {
          extraButtons: [{ type: 2, style: 4, label: '⚔️ Strike Raid Boss', custom_id: 'ax:raid:attack' }],
        },
      );
    }

    case 'trade': {
      if (subcommand === 'offer') {
        const targetRef = resolveTargetUser(payload, args['user']);
        const owned = findOwnedCard(player, String(args['card'] || ''));
        const wanted = findCardByQuery(String(args['wanted'] || ''));
        if (!targetRef || targetRef.id === player.id) {
          return buildResponse({ title: 'Invalid Trade Partner', description: 'Pick another Discord user to trade with.', color: 0xffd97d }, appUrl);
        }
        if (!owned) {
          return buildResponse({ title: 'Card Not Owned', description: 'You do not own the offered card.', color: 0xffd97d }, appUrl);
        }
        if (owned.locked) {
          return buildResponse({ title: 'Card Locked 🔒', description: `Unlock \`${owned.uid}\` with \`/cards unlock\` before offering it in trade.`, color: 0xffd97d }, appUrl);
        }
        if (!wanted) {
          return buildResponse({ title: 'Wanted Card Unknown', description: 'Specify a valid AscendX card name you want in return.', color: 0xffd97d }, appUrl);
        }

        const tradeId = `TR-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        state.trades[tradeId] = {
          id: tradeId,
          fromUserId: player.id,
          fromUsername: player.displayName,
          toUserId: targetRef.id,
          toUsername: targetRef.displayName,
          offeredCardUid: owned.uid,
          offeredCardId: owned.cardId,
          offeredFinish: owned.finishName,
          requestedCardId: wanted.id,
          status: 'open',
          createdAt: new Date().toISOString(),
        };
        scheduleBotStateSave();
        const offDef = findCardByQuery(owned.cardId);

        return buildResponse(
          {
            title: `🤝 Trade Offer ${tradeId}`,
            description: `**${player.displayName}** offers **${offDef?.name ?? owned.cardId}** (${owned.finishName}, \`${owned.uid}\`) to **${targetRef.displayName}** in exchange for **${wanted.name}**!`,
            color: 0xb8a4ff,
            footer: { text: `Recipient can click Accept Trade or run /trade accept trade_id:${tradeId}` },
          },
          appUrl,
          {
            buttonLabel: '',
            extraButtons: [
              { type: 2, style: 3, label: 'Accept Trade', custom_id: `ax:trade:accept:${tradeId}` },
              { type: 2, style: 4, label: 'Cancel', custom_id: `ax:trade:cancel:${tradeId}` },
            ],
          },
        );
      }

      if (subcommand === 'accept') {
        return executeTradeAccept(player, String(args['trade_id'] || ''), appUrl);
      }
      if (subcommand === 'cancel') {
        return executeTradeCancel(player, String(args['trade_id'] || ''), appUrl);
      }

      const openTrades = Object.values(state.trades).filter(
        (t) => t.status === 'open' && (t.fromUserId === player.id || t.toUserId === player.id),
      );
      return buildResponse(
        {
          title: `${player.displayName}'s Open Trades`,
          description: openTrades.length
            ? openTrades
                .map((t) => {
                  const off = findCardByQuery(t.offeredCardId)?.name ?? t.offeredCardId;
                  const req = findCardByQuery(t.requestedCardId)?.name ?? t.requestedCardId;
                  return `\`${t.id}\` **${t.fromUsername}** (${off}) ↔ **${t.toUsername}** (${req})`;
                })
                .join('\n')
            : 'No active trade offers. Start one with `/trade offer`!',
          color: 0xb8a4ff,
        },
        appUrl,
      );
    }

    case 'game': {
      if (subcommand === 'trivia') {
        const triviaWait = checkGuildCommandCooldown('global', player.id, 'arcade_trivia', 30);
        if (triviaWait > 0) {
          return buildResponse(
            {
              title: 'Trivia Cooldown Active',
              description: `Wait **${triviaWait}s** before starting another Lore Trivia question!`,
              color: 0xffd97d,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        const qIdx = Math.floor(rng() * TRIVIA_BANK.length) % TRIVIA_BANK.length;
        const q = TRIVIA_BANK[qIdx];
        const letters = ['A', 'B', 'C', 'D'] as const;
        return buildResponse(
          {
            title: '🎮 AscendX Lore Trivia',
            description: `**${q.question}**\n\n${q.choices.map((c, i) => `**${letters[i]}.** ${c}`).join('\n')}`,
            color: 0xff87b2,
            footer: { text: `Correct answer awards +${q.rewardAc} AC & +75 XP! (30s cooldown)` },
          },
          appUrl,
          {
            buttonLabel: '',
            extraButtons: q.choices.map((_, i) => ({
              type: 2,
              style: 1,
              label: letters[i],
              custom_id: `ax:trivia:${qIdx}:${i}`,
            })),
          },
        );
      }

      if (subcommand === 'rps') {
        return buildResponse(
          {
            title: '🎮 Rock · Paper · Scissors',
            description: `Challenge **AscendX Bot**, **${player.displayName}**! Win to earn **+75 AC & +55 XP** (20s cooldown).`,
            color: 0xb8a4ff,
          },
          appUrl,
          {
            buttonLabel: '',
            extraButtons: [
              { type: 2, style: 1, label: '🪨 Rock', custom_id: 'ax:rps:rock' },
              { type: 2, style: 1, label: '📄 Paper', custom_id: 'ax:rps:paper' },
              { type: 2, style: 1, label: '✂️ Scissors', custom_id: 'ax:rps:scissors' },
            ],
          },
        );
      }

      if (subcommand === 'guess') {
        const guessWait = checkGuildCommandCooldown('global', player.id, 'arcade_guess', 20);
        if (guessWait > 0) {
          return buildResponse(
            {
              title: 'Lucky Guess Cooldown Active',
              description: `Wait **${guessWait}s** before guessing another lucky number!`,
              color: 0xffd97d,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        const guess = Math.min(10, Math.max(1, Number(args['number'] ?? 1) || 1));
        const target = Math.floor(rng() * 10) + 1;
        const won = guess === target;
        if (won) {
          adjustCoins(player, 200, 'Lucky Number Guess Jackpot');
          const xpRes = addXpAndCheckMilestones(player, 80);
          player.quests.gamesWonToday += 1;
          return buildResponse(
            {
              title: `🎯 Exact Match! (${target})`,
              description: `**${player.displayName}** guessed **${guess}** and hit the jackpot for **+200 AC & +${xpRes.xpAdded} XP**!`,
              color: 0x80dfbd,
            },
            appUrl,
          );
        }
        return buildResponse(
          {
            title: `Lucky Number was ${target}`,
            description: `You guessed **${guess}**. Try \`/game guess\` again in 20s!`,
            color: 0xb8a4ff,
          },
          appUrl,
        );
      }

      if (subcommand === 'fortune') {
        const slip = FORTUNE_SLIPS[Math.floor(rng() * FORTUNE_SLIPS.length) % FORTUNE_SLIPS.length];
        return buildResponse({ title: '🏮 Moon Court Fortune Slip', description: slip, color: 0xff87b2 }, appUrl);
      }

      if (subcommand === '8ball') {
        const question = String(args['question'] || '').trim().slice(0, 140);
        const answer = EIGHT_BALL_REPLIES[Math.floor(rng() * EIGHT_BALL_REPLIES.length) % EIGHT_BALL_REPLIES.length];
        return buildResponse(
          { title: '🔮 Astral Oracle', description: `**Q:** ${question}\n**A:** ${answer}`, color: 0xb8a4ff },
          appUrl,
        );
      }

      if (subcommand === 'roll') {
        const sides = Math.min(1000, Math.max(2, Number(args['sides'] ?? 20) || 20));
        const result = Math.floor(rng() * sides) + 1;
        return buildResponse(
          { title: `🎲 Rolled a d${sides}`, description: `**${player.displayName}** rolled **${result}**!`, color: 0xb8a4ff },
          appUrl,
        );
      }

      if (subcommand === 'coinflip') {
        const side = rng() < 0.5 ? 'Heads (Moon Crest)' : 'Tails (Sakura Seal)';
        return buildResponse(
          { title: '🪙 Moon Court Coin Flip', description: `The silver coin landed on **${side}**!`, color: 0xffd97d },
          appUrl,
        );
      }

      if (subcommand === 'choose') {
        const raw = String(args['options'] || '');
        const items = raw.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12);
        const picked = items[Math.floor(rng() * Math.max(1, items.length))] ?? 'AscendX';
        return buildResponse(
          { title: '✨ AscendX Chooses', description: `From **${items.length}** choices, fate picked **${picked}**!`, color: 0xff87b2 },
          appUrl,
        );
      }

      return buildResponse(
        { title: 'AscendX Arcade', description: 'Try `/game trivia`, `/game rps`, `/game guess`, `/game fortune`, `/game 8ball`, `/game roll`, or `/game coinflip`!', color: 0xff87b2 },
        appUrl,
      );
    }

    case 'social': {
      if (subcommand === 'rep') {
        const targetRef = resolveTargetUser(payload, args['user']);
        if (!targetRef || targetRef.id === player.id) {
          return buildResponse({ title: 'Pick Another Player', description: 'You cannot give reputation to yourself!', color: 0xffd97d }, appUrl);
        }
        const today = utcDateKey();
        if (player.lastRepDate === today) {
          return buildResponse({ title: 'Daily Rep Already Used', description: 'You can commend another player tomorrow after 00:00 UTC.', color: 0xffd97d }, appUrl);
        }
        const recipient = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;
        player.lastRepDate = today;
        recipient.repReceived += 1;
        adjustCoins(recipient, 75, `Reputation from ${player.displayName}`);
        adjustCoins(player, 35, `Gave Rep to ${recipient.displayName}`);
        scheduleBotStateSave();
        return buildResponse(
          {
            title: `💖 +1 Reputation to ${recipient.displayName}!`,
            description: `**${recipient.displayName}** now has **${recipient.repReceived} Rep** and received **+75 AC** (you earned **+35 AC**)!`,
            color: 0xff87b2,
          },
          appUrl,
        );
      }

      if (subcommand === 'wishlist_add') {
        const card = findCardByQuery(String(args['card'] || ''));
        if (!card) {
          return buildResponse({ title: 'Card Not Found', description: 'Specify a valid card name from the 103-card codex.', color: 0xffd97d }, appUrl);
        }
        if (!player.wishlist.includes(card.id)) {
          player.wishlist.push(card.id);
          if (player.wishlist.length > 15) player.wishlist.shift();
          scheduleBotStateSave();
        }
        return buildResponse(
          { title: 'Wishlist Updated', description: `Tracking **${card.name}** (${card.series}) on your chase list!`, color: 0xff87b2 },
          appUrl,
        );
      }

      if (subcommand === 'wishlist_view') {
        const names = player.wishlist
          .map((id) => {
            const c = CARDS.find((d) => d.id === id);
            return c ? `• **${c.name}** (${RARITY_TIERS[c.tier]?.name} · ${c.series})` : `• ${id}`;
          })
          .join('\n');
        return buildResponse(
          { title: `${player.displayName}'s Chase Wishlist`, description: names || 'Your wishlist is empty. Add cards with `/social wishlist_add`!', color: 0xff87b2 },
          appUrl,
        );
      }

      if (subcommand === 'friend_add') {
        const targetRef = resolveTargetUser(payload, args['user']);
        if (!targetRef || targetRef.id === player.id) {
          return buildResponse({ title: 'Invalid Friend', description: 'Select another player to add.', color: 0xffd97d }, appUrl);
        }
        if (!player.friends.includes(targetRef.displayName)) {
          player.friends.push(targetRef.displayName);
          scheduleBotStateSave();
        }
        return buildResponse(
          { title: 'Friend Added', description: `Added **${targetRef.displayName}** to your AscendX friends roster!`, color: 0x80dfbd },
          appUrl,
        );
      }

      if (subcommand === 'match') {
        const targetRef = resolveTargetUser(payload, args['user']);
        const partner = targetRef?.displayName || 'AscendX';
        const hash = crypto.createHash('sha256').update([player.id, targetRef?.id || partner].sort().join(':')).digest();
        const score = (hash[0] % 100) + 1;
        return buildResponse(
          {
            title: `✨ Astral Compatibility — ${score}%`,
            description: `**${player.displayName}** × **${partner}**\n\`${makeProgressBar(score, 100, 12)}\``,
            color: 0xff87b2,
          },
          appUrl,
        );
      }

      return buildResponse(
        {
          title: `${player.displayName}'s Friends (${player.friends.length})`,
          description: player.friends.length ? player.friends.map((f) => `• **${f}**`).join('\n') : 'No friends added yet. Use `/social friend_add`!',
          color: 0xb8a4ff,
        },
        appUrl,
      );
    }

    case 'react': {
      const act = String(args['action'] || 'cheer').toLowerCase();
      const targetRef = resolveTargetUser(payload, args['user']);
      const formatter = REACTION_TEXT[act] ?? REACTION_TEXT['cheer'];
      return buildResponse(
        {
          title: `✦ AscendX ${act.charAt(0).toUpperCase() + act.slice(1)}`,
          description: formatter(player.displayName, targetRef?.displayName),
          color: 0xff87b2,
        },
        appUrl,
        { buttonLabel: '' },
      );
    }

    case 'lore': {
      if (subcommand === 'character') {
        const card = findCardByQuery(String(args['name'] || ''));
        if (!card) {
          return buildResponse({ title: 'Character Not Found', description: 'Try `Ren`, `Mizuki`, `Yua`, `Akiro`, `Cael`, or `Io`.', color: 0xffd97d }, appUrl);
        }
        const artUrl = formatAssetUrl(appUrl, card.image);
        return buildResponse(
          {
            title: `📜 ${card.name} — ${card.title}`,
            description: `${card.lore}\n\n**Faction:** ${card.faction} (${card.series})\n**Tier:** ${RARITY_TIERS[card.tier]?.name}`,
            color: getRarityColorHex(card.tier),
            image: artUrl ? { url: artUrl } : undefined,
          },
          appUrl,
        );
      }

      if (subcommand === 'faction') {
        const faction = String(args['name'] || 'Moon Court');
        const roster = CARDS.filter((c) => c.series === faction);
        const leadArt = roster[0] ? formatAssetUrl(appUrl, roster[0].image) : undefined;
        return buildResponse(
          {
            title: `🏛️ Faction Codex — ${faction}`,
            description: `${FACTION_LORE[faction] || 'An ancient order within the AscendX cosmos.'}\n\n**Notable Characters (${roster.length} total):**\n${roster
              .slice(0, 10)
              .map((c) => `• **${c.name}** — *${c.title}*`)
              .join('\n')}`,
            color: 0xb8a4ff,
            thumbnail: leadArt ? { url: leadArt } : undefined,
          },
          appUrl,
        );
      }

      return buildResponse(
        {
          title: '📜 The AscendX Chronicle',
          description:
            'After the capital vanished at dawn, seven factions fractured across the floating skies — Awakening, Moon Court, Frozen Dynasty, Azure Isles, Crimson Eclipse, Jade Rebellion, and the Astral Order.\n\nEach month, the **Ninth Bell** tolls and an eclipse sovereign descends. Collectors gather 103 echoes of its heroes, chasing 12 collector foil mutations up to the 1-in-1,000,000 **Singularity**.',
          color: 0xff87b2,
          footer: { text: 'Explore /lore faction or /lore character <name> to read deeper.' },
        },
        appUrl,
      );
    }

    case 'poll': {
      const question = String(args['question'] || '').trim().slice(0, 180);
      const options = [args['option1'], args['option2'], args['option3'], args['option4']]
        .map((v) => (v !== undefined ? String(v).trim().slice(0, 60) : ''))
        .filter(Boolean);
      if (!question || options.length < 2) {
        return buildResponse({ title: 'Invalid Poll', description: 'Provide a question and at least 2 options.', color: 0xffd97d }, appUrl);
      }
      const pollId = crypto.randomBytes(3).toString('hex');
      state.polls[pollId] = {
        id: pollId,
        question,
        options,
        votes: {},
        creatorName: player.displayName,
        createdAt: new Date().toISOString(),
      };
      scheduleBotStateSave();
      return renderPollResponse(pollId, appUrl, false);
    }

    case 'link':
      return buildResponse(
        {
          title: 'Link Your Discord Account to AscendX',
          description: `Connect **${player.displayName}** at **${appUrl}** with Discord OAuth2 to tie your Discord ID to your Cloud Vault, Profile Studio card, and seasonal leaderboard entry.`,
          color: 0xff87b2,
          footer: { text: `${appUrl.replace(/^https?:\/\//, '')} · OAuth2 identify scope only` },
        },
        appUrl,
        { buttonLabel: 'Link Discord Account' },
      );

    case 'about': {
      const summary = getBotCatalogSummary();
      return buildResponse(
        {
          title: 'AscendX Bot v5.0 — The Definitive Edition',
          description:
            `Full-featured anime collection RPG, crate & milestone pack economy, Ninth Bell raids, clans, trading, interactive arcade, and live Web Vault sync at **${appUrl}**.`,
          color: 0xff87b2,
          fields: [
            { name: 'Codex & Finishes', value: `${summary.cards} cards · ${summary.finishes} foils`, inline: true },
            { name: 'Crates & Packs', value: `${summary.crates} crates · ${summary.packs} milestone packs`, inline: true },
            { name: 'Shop & Divisions', value: `${summary.cosmetics} cosmetics · ${summary.divisions} divisions`, inline: true },
            { name: 'Website & Commands', value: `[${appUrl.replace(/^https?:\/\//, '')}](${appUrl}) · ${ASCENDX_SLASH_COMMANDS.length} slash groups`, inline: true },
          ],
          footer: { text: `AscendX — Rise Above · ${appUrl.replace(/^https?:\/\//, '')}` },
        },
        appUrl,
        { buttonLabel: 'Open AscendX Website', buttonPath: '/' },
      );
    }

    case 'ping':
      return buildResponse(
        {
          title: 'AscendX Bot v5.0 — Online',
          description:
            'Running live on the Discord Gateway + Cloud Run HTTP Interactions (Ed25519 verified).',
          color: 0xff87b2,
          fields: [
            { name: 'Commands Synced', value: `${ASCENDX_SLASH_COMMANDS.length} groups (130+ actions)`, inline: true },
            { name: 'Players Tracked', value: `${Object.keys(state.players).length}`, inline: true },
            { name: 'Requested By', value: player.displayName, inline: true },
          ],
          footer: { text: 'AscendX — Rise Above' },
        },
        appUrl,
        { buttonLabel: 'Open Bot Dashboard' },
      );

    case 'collect': {
      const claim = claimWildCardSpawn({
        guildId: payload.guild_id,
        guildName: payload.guild_name,
        channelId: payload.channel_id,
        userId: player.id,
        username: player.username,
        displayName: player.displayName,
      });

      if (!claim.ok) {
        if (claim.reason === 'no_guild') {
          return buildResponse(
            {
              title: 'Server Channel Required',
              description: 'Wild collectible cards spawn inside active Discord server channels. Run `/collect` in a server channel when a wild card appears!',
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        if (claim.reason === 'wrong_channel' && claim.otherChannelId) {
          return buildResponse(
            {
              title: 'Wild Card Active Elsewhere!',
              description: `There is no wild card in this channel, but an unclaimed wild card is waiting in <#${claim.otherChannelId}>! Hurry over and run \`/collect\` there.`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        if (claim.reason === 'expired') {
          return buildResponse(
            {
              title: 'The Wild Card Vanished',
              description: 'That wild card faded away before anyone collected it. Keep chatting in the server for the next encounter!',
              color: 0xb8a4ff,
            },
            appUrl,
          );
        }
        return buildResponse(
          {
            title: 'No Wild Card Here Right Now',
            description:
              'There is no unclaimed wild card in this channel right now. Keep chatting with the server — wild cards appear after lots of conversation, and rarer tiers depend on luck!',
            color: 0xb8a4ff,
            footer: { text: 'Admins can check spawn progress with /cardspawn status' },
          },
          appUrl,
        );
      }

      const sp = claim.spawn!;
      const owned = claim.ownedCard!;
      const updatedPlayer = claim.player ?? player;
      const uniqueCount = new Set(updatedPlayer.cards.map((c) => c.cardId)).size;
      const colorInt = Number.parseInt(sp.rarityColor.replace('#', ''), 16) || 0x80dfbd;
      const extraLines: string[] = [];
      if (claim.leveledUp && claim.newLevel) {
        extraLines.push(`✦ **Level Up!** You reached **Level ${claim.newLevel}**!`);
      }
      if (claim.cosmeticsAwarded && claim.cosmeticsAwarded.length > 0) {
        extraLines.push(
          `🎨 **Global Reward Unlocked:** ${claim.cosmeticsAwarded.map((c) => `\`${c.cosmeticId}\` (${c.slot})`).join(', ')}`,
        );
      }

      const cardImageUrl = formatAssetUrl(appUrl, sp.image);
      return buildResponse(
        {
          title: `🎴 ${updatedPlayer.displayName} Collected ${sp.cardName}!`,
          description: [
            `**${sp.cardName}** — *${sp.cardTitle}*`,
            `Added to your AscendX Codex Vault (**UID \`${owned.uid}\`**).`,
            ...extraLines,
          ].join('\n'),
          color: colorInt,
          ...(cardImageUrl ? { image: { url: cardImageUrl } } : {}),
          fields: [
            { name: 'Rarity', value: `**${sp.rarityName}**`, inline: true },
            { name: 'Finish', value: `**${sp.finishName}**`, inline: true },
            { name: 'Discovery XP', value: `**+${(claim.xpAwarded ?? 0).toLocaleString()} XP**`, inline: true },
            { name: 'Series', value: sp.series, inline: true },
            { name: 'Codex Vault', value: `${uniqueCount} / ${CARDS.length} unique`, inline: true },
          ],
          footer: { text: 'View your collection with /cards collection or equip it with /cards showcase' },
        },
        appUrl,
      );
    }

    default: {
      const adminRes = handleAdminCommand(
        commandName,
        subcommand,
        args,
        payload,
        player,
        guild,
        appUrl,
        EXTENDED_HELPERS,
      );
      if (adminRes) {
        return adminRes;
      }

      const ascensionRes = handleAscensionCommand(
        commandName,
        subcommand,
        args,
        payload,
        player,
        guild,
        appUrl,
        EXTENDED_HELPERS,
      );
      if (ascensionRes) {
        return ascensionRes;
      }

      const extended = handleExtendedCommand(
        commandName,
        subcommand,
        args,
        payload,
        player,
        appUrl,
        rng,
        EXTENDED_HELPERS,
      );
      if (extended) {
        return extended;
      }

      return buildResponse(
        {
          title: `Unknown Command: /${commandName}`,
          description: `Run \`/help\` or \`${guild.prefix}help\` to browse all ${ASCENDX_SLASH_COMMANDS.length} AscendX Bot v5.0 command groups.`,
          color: 0xb8a4ff,
        },
        appUrl,
      );
    }
  }
    },
    payload.guild_id,
  );
}
