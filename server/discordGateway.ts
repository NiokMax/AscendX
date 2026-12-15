import crypto from 'node:crypto';
import {
  ActivityType,
  Client,
  Events,
  GatewayIntentBits,
  Partials,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
  type CommandInteractionOption,
  type Interaction,
  type Message,
  type StringSelectMenuInteraction,
} from 'discord.js';
import {
  ASCENDX_SLASH_COMMANDS,
  buildLeaderboardActionRows,
  handleDiscordInteraction,
  type DiscordInteractionOption,
  type DiscordUserRef,
} from './discordBot.ts';
import { BOT_PREFIX, parsePrefixMessage } from './botPrefixParser.ts';
import {
  renderLeaderboardCardPng,
  renderProfileCardPng,
  renderRankCardPng,
  resolveEmbedLocalAssets,
  warmCardRendererAssets,
  type RenderedDiscordFile,
} from './botCardRenderer.ts';
import {
  awardMessageXp,
  getBotState,
  getLeaderboardSnapshot,
  getOrCreateGuildConfig,
  scheduleBotStateSave,
} from './botStore.ts';
import { getAppUrl, getPublicSiteUrl } from './oauthHelpers.ts';

export type GatewayBotState = 'unconfigured' | 'connecting' | 'online' | 'error';

export interface GatewayBotStatus {
  status: GatewayBotState;
  botTag: string | null;
  botId: string | null;
  guildCount: number;
  pingMs: number | null;
  prefix: string;
  messageContentEnabled: boolean;
  syncedCommandCount: number;
  lastSyncError: string | null;
  lastError: string | null;
  connectedAt: string | null;
}

let activeClient: Client | null = null;
let gatewayState: GatewayBotState = 'unconfigured';
let messageContentEnabled = false;
let lastError: string | null = null;
let syncedCommandCount = 0;
let lastSyncError: string | null = null;
let connectedAt: string | null = null;
let lastAttemptAt = 0;
let loginPromise: Promise<GatewayBotStatus> | null = null;

const BOARD_REFRESH_MIN_INTERVAL_MS = 45_000;
const boardLastSyncedAt = new Map<string, number>();
const boardPendingTimers = new Map<string, ReturnType<typeof setTimeout>>();

const PROCESS_CPU_BOOST_TOKEN = crypto.randomBytes(24).toString('hex');
let revisionWatchdogTimer: ReturnType<typeof setInterval> | null = null;

function stopRevisionWatchdog(): void {
  if (revisionWatchdogTimer) {
    clearInterval(revisionWatchdogTimer);
    revisionWatchdogTimer = null;
  }
}

/**
 * Cloud Run keeps old revisions warm for several minutes after a Republish before
 * sending SIGTERM. Polling our own public /api/auth/status (which Cloud Run routes
 * strictly to the latest revision) lets any superseded revision immediately disconnect
 * from Discord Gateway so users never receive duplicate bot replies after a deploy.
 */
function startRevisionWatchdog(): void {
  stopRevisionWatchdog();
  const myRevision = process.env['K_REVISION']?.trim();
  const isProdCloudRun =
    Boolean(process.env['K_SERVICE']) &&
    !process.env['K_SERVICE']?.startsWith('ais-dev-') &&
    Boolean(myRevision);
  if (!isProdCloudRun || !myRevision) return;

  revisionWatchdogTimer = setInterval(() => {
    if (!activeClient) {
      stopRevisionWatchdog();
      return;
    }
    void (async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3_000);
        const res = await fetch(`${getAppUrl()}/api/auth/status`, {
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) return;
        const data = (await res.json()) as { revision?: string | null };
        if (data.revision && data.revision !== myRevision) {
          console.log(
            `AscendX revision ${myRevision} superseded by ${data.revision}; disconnecting old Discord Gateway session.`,
          );
          await stopDiscordGatewayBot();
        }
      } catch {
        // Ignore transient network errors
      }
    })();
  }, 20_000);
  revisionWatchdogTimer.unref?.();
}

export function getCpuBoostToken(): string {
  return PROCESS_CPU_BOOST_TOKEN;
}

/**
 * On Cloud Run (request-based CPU allocation), idle WebSocket-only containers are
 * heavily CPU-throttled until an HTTP request arrives via ingress. Opening a tiny
 * internal self-request for the duration of a PNG render wakes full 100% CPU so
 * /profile, /rank, and /leaderboard render in <150ms instead of 30-60s.
 */
async function withCloudRunCpuBoost<T>(fn: () => Promise<T>): Promise<T> {
  const isProdCloudRun =
    Boolean(process.env['K_SERVICE']) &&
    !process.env['K_SERVICE']?.startsWith('ais-dev-');
  if (!isProdCloudRun) {
    return fn();
  }

  const controller = new AbortController();
  const safetyTimer = setTimeout(() => controller.abort(), 4_500);
  safetyTimer.unref?.();

  // Fire-and-forget ingress HTTP hold to lift Cloud Run CPU throttling immediately
  void fetch(`${getAppUrl()}/api/internal/cpu-boost`, {
    method: 'GET',
    headers: { 'x-ascendx-boost': PROCESS_CPU_BOOST_TOKEN },
    signal: controller.signal,
  }).catch(() => {});

  try {
    return await fn();
  } finally {
    clearTimeout(safetyTimer);
    controller.abort();
  }
}

const PROCESSED_MESSAGE_LIMIT = 2_000;
const processedMessageIds = new Set<string>();
const LEVELUP_DEDUPE_TTL_MS = 10 * 60_000;
const recentLevelUpSends = new Map<string, number>();

function markMessageProcessed(messageId: string): boolean {
  if (!messageId) return true;
  if (processedMessageIds.has(messageId)) return false;
  processedMessageIds.add(messageId);
  if (processedMessageIds.size > PROCESSED_MESSAGE_LIMIT) {
    const oldest = processedMessageIds.values().next().value;
    if (oldest) processedMessageIds.delete(oldest);
  }
  return true;
}

function claimLevelUpSendSlot(guildId: string, userId: string, level: number): boolean {
  const now = Date.now();
  for (const [k, exp] of recentLevelUpSends.entries()) {
    if (exp <= now) recentLevelUpSends.delete(k);
  }
  const key = `${guildId}:${userId}:${level}`;
  if (recentLevelUpSends.has(key)) return false;
  recentLevelUpSends.set(key, now + LEVELUP_DEDUPE_TTL_MS);
  return true;
}

async function hasRecentDuplicateLevelUpInChannel(
  channel: { messages?: { fetch: (opts: { limit: number }) => Promise<Map<string, Message>> } },
  botId: string | undefined,
  userId: string,
  displayName: string,
  newLevel: number,
): Promise<boolean> {
  if (!botId || !channel.messages) return false;
  try {
    const recent = await channel.messages.fetch({ limit: 6 });
    const cutoff = Date.now() - 5 * 60_000;
    const mentionToken = `<@${userId}>`;
    const levelTokens = [`Level ${newLevel}`, `Lv.${newLevel}`];
    const nameLower = displayName.toLowerCase();

    for (const msg of recent.values()) {
      if (msg.author?.id !== botId) continue;
      if (msg.createdTimestamp < cutoff) continue;
      const embedTitle = msg.embeds?.[0]?.title ?? '';
      const embedDesc = msg.embeds?.[0]?.description ?? '';
      const embedAuthor = msg.embeds?.[0]?.author?.name ?? '';
      const combined = `${msg.content ?? ''}\n${embedTitle}\n${embedDesc}\n${embedAuthor}`;
      const isLevelEmbed =
        embedTitle.includes('LEVEL UP') || embedTitle.includes('DIVISION PROMOTION');
      if (!isLevelEmbed) continue;
      const matchesUser =
        combined.includes(mentionToken) || combined.toLowerCase().includes(nameLower);
      const matchesLevel = levelTokens.some((tok) => combined.includes(tok));
      if (matchesUser && matchesLevel) {
        return true;
      }
    }
  } catch {
    // Missing ReadMessageHistory permission — fall back to local dedupe
  }
  return false;
}

const LEADERBOARD_AFFECTING_COMMANDS = new Set([
  'pull',
  'daily',
  'weekly',
  'monthly',
  'battle',
  'raid',
  'xp',
  'clan',
  'shop',
  'prestige',
  'claim',
  'quests',
  'craft',
  'evolve',
  'game',
  'rep',
]);

export interface ParsedBotToken {
  rawPresent: boolean;
  token: string | null;
  reason: string | null;
}

const INVISIBLE_AND_CONTROL_RE =
  /[\u0000-\u001F\u007F\u00A0\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF]/g;

export function parseDiscordBotToken(raw: string | undefined): ParsedBotToken {
  if (!raw || !raw.trim()) {
    return { rawPresent: false, token: null, reason: null };
  }

  const cleaned = raw
    .trim()
    .replace(/^DISCORD_BOT_TOKEN\s*=\s*/i, '')
    .replace(/^[`"'“”‘’]+|[`"'“”‘’]+$/g, '')
    .trim()
    .replace(/^Authorization\s*:\s*/i, '')
    .replace(/^Bot\s+/i, '')
    .replace(INVISIBLE_AND_CONTROL_RE, '')
    .replace(/\s+/g, '')
    .replace(/^[`"'“”‘’]+|[`"'“”‘’]+$/g, '');

  if (!cleaned) {
    return {
      rawPresent: true,
      token: null,
      reason:
        'DISCORD_BOT_TOKEN in Settings > Secrets is empty after removing whitespace. Paste the raw Bot Token from Discord Developer Portal → Bot → Reset Token.',
    };
  }

  if (!/^[A-Za-z0-9+/=_.-]+$/.test(cleaned)) {
    return {
      rawPresent: true,
      token: null,
      reason:
        'DISCORD_BOT_TOKEN contains invalid or non-ASCII characters (such as masked bullets or smart quotes). Paste the raw Bot Token from Discord Developer Portal → Bot → Reset Token.',
    };
  }

  if (/^(my_|your_|replace_|example_|placeholder)/i.test(cleaned)) {
    return {
      rawPresent: true,
      token: null,
      reason:
        'DISCORD_BOT_TOKEN is still a placeholder value. Replace it with your real Bot Token from Discord Developer Portal → Bot → Reset Token.',
    };
  }

  return { rawPresent: true, token: cleaned, reason: null };
}

export function getGatewayBotStatus(): GatewayBotStatus {
  const parsed = parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']);
  if (!parsed.rawPresent) {
    return {
      status: 'unconfigured',
      botTag: null,
      botId: null,
      guildCount: 0,
      pingMs: null,
      prefix: BOT_PREFIX,
      messageContentEnabled: false,
      syncedCommandCount: 0,
      lastSyncError: null,
      lastError: null,
      connectedAt: null,
    };
  }

  if (!parsed.token) {
    return {
      status: 'error',
      botTag: null,
      botId: null,
      guildCount: 0,
      pingMs: null,
      prefix: BOT_PREFIX,
      messageContentEnabled: false,
      syncedCommandCount: 0,
      lastSyncError: null,
      lastError: parsed.reason,
      connectedAt: null,
    };
  }

  const ready = Boolean(activeClient?.isReady());
  const ping = activeClient?.ws?.ping;

  return {
    status: ready ? 'online' : gatewayState,
    botTag: activeClient?.user?.tag ?? null,
    botId: activeClient?.user?.id ?? null,
    guildCount: activeClient?.guilds?.cache?.size ?? 0,
    pingMs: typeof ping === 'number' && Number.isFinite(ping) && ping >= 0 ? Math.round(ping) : null,
    prefix: BOT_PREFIX,
    messageContentEnabled,
    syncedCommandCount,
    lastSyncError,
    lastError,
    connectedAt,
  };
}

export function getLiveGatewayGuilds(): Array<{ id: string; name: string; memberCount: number }> {
  if (!activeClient?.isReady()) return [];
  return Array.from(activeClient.guilds.cache.values())
    .map((g) => ({
      id: g.id,
      name: g.name,
      memberCount: typeof g.memberCount === 'number' ? g.memberCount : 0,
    }))
    .sort((a, b) => b.memberCount - a.memberCount || a.name.localeCompare(b.name));
}

function serializeGatewayOptions(rawOptions: readonly CommandInteractionOption[]): {
  options: DiscordInteractionOption[];
  resolvedUsers: Record<string, DiscordUserRef>;
} {
  const resolvedUsers: Record<string, DiscordUserRef> = {};

  const mapOpt = (opt: CommandInteractionOption): DiscordInteractionOption => {
    if (opt.user) {
      resolvedUsers[opt.user.id] = {
        id: opt.user.id,
        username: opt.user.username,
        global_name: opt.user.globalName ?? opt.user.username,
      };
    }

    const mapped: DiscordInteractionOption = {
      name: opt.name,
      type: opt.type,
    };

    if (opt.value !== undefined) {
      mapped.value = opt.value;
    } else if (opt.user) {
      mapped.value = opt.user.id;
    } else if (opt.channel) {
      mapped.value = opt.channel.id;
    }

    if (opt.options && opt.options.length > 0) {
      mapped.options = opt.options.map(mapOpt);
    }

    return mapped;
  };

  return {
    options: rawOptions.map(mapOpt),
    resolvedUsers,
  };
}

async function prepareGatewayPayload(
  result: ReturnType<typeof handleDiscordInteraction>,
  avatarByUserId: Record<string, string>,
): Promise<{
  embeds: Array<Record<string, unknown>>;
  components: Array<Record<string, unknown>>;
  files: RenderedDiscordFile[];
  flags?: number;
}> {
  const data = result.body['data'] as
    | {
        embeds?: Array<Record<string, unknown>>;
        components?: Array<Record<string, unknown>>;
        flags?: number;
      }
    | undefined;

  const rawEmbeds = data?.embeds ?? [];
  const components = data?.components ?? [];
  let embeds = rawEmbeds.map((e) => ({ ...e }));
  let files: RenderedDiscordFile[] = [];

  if (result.renderHint) {
    const targetPlayer = getBotState().players[result.renderHint.targetUserId];
    if (targetPlayer) {
      try {
        const avatarUrl = avatarByUserId[targetPlayer.id] ?? null;
        const kind = result.renderHint.kind;
        const cardBuffer = await withCloudRunCpuBoost(() =>
          kind === 'rank'
            ? renderRankCardPng(targetPlayer, { avatarUrl })
            : renderProfileCardPng(targetPlayer, { avatarUrl }),
        );
        const cardFilename =
          kind === 'rank' ? 'ascendx-rank-card.png' : 'ascendx-profile-card.png';

        // Send the crisp full-width PNG card directly without a bloated duplicate text embed above it
        return {
          embeds: [],
          components,
          files: [{ attachment: cardBuffer, name: cardFilename }],
          flags: data?.flags,
        };
      } catch (err) {
        console.error('AscendX PNG card render fallback:', err);
      }
    }
  }

  if (result.leaderboardHint) {
    try {
      const hint = result.leaderboardHint;
      const snapshot = getLeaderboardSnapshot({
        scope: hint.scope,
        metric: hint.metric,
        guildId: hint.guildId,
        guildName: hint.guildName,
        page: hint.page,
        pageSize: 10,
        requesterId: hint.isLiveChannelBoard ? null : hint.requesterId,
      });
      const lbBuffer = await withCloudRunCpuBoost(() =>
        renderLeaderboardCardPng(snapshot, {
          isLiveChannelBoard: Boolean(hint.isLiveChannelBoard),
        }),
      );
      return {
        embeds: [],
        components,
        files: [{ attachment: lbBuffer, name: 'ascendx-leaderboard.png' }],
        flags: data?.flags,
      };
    } catch (err) {
      console.error('AscendX PNG leaderboard render fallback:', err);
    }
  }

  // Convert every remaining local `/assets/aistudio/...` URL (cards, crates, packs, raid bosses, rank badges)
  // into direct Discord file attachments so Discord always displays artwork cleanly.
  const resolved = resolveEmbedLocalAssets(embeds);
  embeds = resolved.embeds;
  files = [...files, ...resolved.files];

  return {
    embeds,
    components,
    files,
    flags: data?.flags,
  };
}

async function syncSingleLeaderboardBoard(
  client: Client,
  scope: 'local' | 'global',
  guildId?: string | null,
): Promise<boolean> {
  if (!client.isReady()) return false;
  const state = getBotState();

  let channelId = '';
  let existingMessageId = '';
  let metric: 'xp' | 'coins' | 'cards' | 'battle' | 'clans' = 'xp';
  let resolvedGuildId: string | null = null;
  let resolvedGuildName = 'AscendX Global Network';

  if (scope === 'global') {
    const cfg = state.globalLeaderboardChannel;
    if (!cfg.channelId) return false;
    channelId = cfg.channelId;
    existingMessageId = cfg.messageId;
    metric = cfg.metric || 'xp';
    resolvedGuildId = cfg.guildId || null;
    if (cfg.guildId) {
      const liveGuild = client.guilds.cache.get(cfg.guildId);
      if (liveGuild?.name) {
        cfg.guildName = liveGuild.name.slice(0, 80);
      }
    }
    resolvedGuildName = 'AscendX Global Network';
  } else {
    if (!guildId) return false;
    const guildCfg = state.guilds[guildId];
    if (!guildCfg?.localLeaderboardChannelId) return false;
    channelId = guildCfg.localLeaderboardChannelId;
    existingMessageId = guildCfg.localLeaderboardMessageId;
    metric = guildCfg.localLeaderboardMetric || 'xp';
    resolvedGuildId = guildId;
    const liveGuild = client.guilds.cache.get(guildId);
    if (liveGuild?.name) {
      guildCfg.guildName = liveGuild.name.slice(0, 80);
    }
    resolvedGuildName = guildCfg.guildName || liveGuild?.name || 'This Server';
  }

  try {
    const fetchedChannel = await client.channels.fetch(channelId).catch(() => null);
    if (!fetchedChannel || !fetchedChannel.isTextBased() || !('send' in fetchedChannel)) {
      return false;
    }

    const snapshot = getLeaderboardSnapshot({
      scope,
      metric,
      guildId: resolvedGuildId,
      guildName: resolvedGuildName,
      page: 1,
      pageSize: 10,
      requesterId: null,
    });
    const pngBuffer = await renderLeaderboardCardPng(snapshot, { isLiveChannelBoard: true });
    const actionRows = buildLeaderboardActionRows(snapshot, Boolean(resolvedGuildId), 'board');
    const fileName =
      scope === 'global' ? 'ascendx-global-leaderboard.png' : 'ascendx-local-leaderboard.png';

    const messagePayload = {
      content: '',
      embeds: [] as never[],
      components: actionRows as never[],
      files: [{ attachment: pngBuffer, name: fileName }] as never[],
      attachments: [] as never[],
    };

    let updated = false;
    if (existingMessageId && 'messages' in fetchedChannel) {
      const existingMsg = await fetchedChannel.messages
        .fetch(existingMessageId)
        .catch(() => null);
      if (existingMsg && existingMsg.author.id === client.user?.id) {
        await existingMsg.edit(messagePayload);
        updated = true;
      }
    }

    if (!updated) {
      const posted = await fetchedChannel.send({
        embeds: [] as never[],
        components: actionRows as never[],
        files: [{ attachment: pngBuffer, name: fileName }] as never[],
      });
      if (scope === 'global') {
        state.globalLeaderboardChannel.messageId = posted.id;
        state.globalLeaderboardChannel.updatedAt = new Date().toISOString();
      } else if (guildId && state.guilds[guildId]) {
        state.guilds[guildId].localLeaderboardMessageId = posted.id;
      }
      scheduleBotStateSave();
    } else if (scope === 'global') {
      state.globalLeaderboardChannel.updatedAt = new Date().toISOString();
      scheduleBotStateSave();
    }

    const key = scope === 'global' ? 'global' : `local:${guildId}`;
    boardLastSyncedAt.set(key, Date.now());
    return true;
  } catch (err) {
    console.error(`AscendX live ${scope} leaderboard channel sync failed:`, err);
    return false;
  }
}

async function syncLiveLeaderboardBoards(
  client: Client,
  scope: 'local' | 'global' | 'both',
  guildId?: string | null,
): Promise<void> {
  if (scope === 'local' || scope === 'both') {
    await syncSingleLeaderboardBoard(client, 'local', guildId);
  }
  if (scope === 'global' || scope === 'both') {
    await syncSingleLeaderboardBoard(client, 'global', guildId);
  }
}

function scheduleThrottledBoardRefresh(client: Client, guildId?: string | null): void {
  if (!client.isReady()) return;
  const state = getBotState();
  const targets: Array<{ key: string; scope: 'local' | 'global'; guildId?: string | null }> = [];

  if (guildId && state.guilds[guildId]?.localLeaderboardChannelId) {
    targets.push({ key: `local:${guildId}`, scope: 'local', guildId });
  }
  if (state.globalLeaderboardChannel.channelId) {
    targets.push({ key: 'global', scope: 'global', guildId: state.globalLeaderboardChannel.guildId });
  }

  const now = Date.now();
  for (const target of targets) {
    if (boardPendingTimers.has(target.key)) continue;
    const last = boardLastSyncedAt.get(target.key) ?? 0;
    const waitMs = Math.max(2_500, BOARD_REFRESH_MIN_INTERVAL_MS - (now - last));
    const timer = setTimeout(() => {
      boardPendingTimers.delete(target.key);
      void syncSingleLeaderboardBoard(client, target.scope, target.guildId);
    }, waitMs);
    timer.unref?.();
    boardPendingTimers.set(target.key, timer);
  }
}

async function syncAllConfiguredBoardsOnStartup(client: Client): Promise<void> {
  if (!client.isReady()) return;
  const state = getBotState();
  if (state.globalLeaderboardChannel.channelId) {
    await syncSingleLeaderboardBoard(client, 'global', state.globalLeaderboardChannel.guildId);
  }
  for (const [guildId, guildCfg] of Object.entries(state.guilds)) {
    if (guildCfg.localLeaderboardChannelId) {
      await syncSingleLeaderboardBoard(client, 'local', guildId);
    }
  }
}

async function sendInteractionResult(
  interaction: ChatInputCommandInteraction | ButtonInteraction | StringSelectMenuInteraction,
  result: ReturnType<typeof handleDiscordInteraction>,
  avatarByUserId: Record<string, string>,
  alreadyDeferred = false,
): Promise<void> {
  const bodyType = Number(result.body['type'] ?? 4);
  const prepared = await prepareGatewayPayload(result, avatarByUserId);

  const payload = {
    embeds: prepared.embeds as never[],
    components: prepared.components as never[],
    files: prepared.files.length > 0 ? (prepared.files as never[]) : undefined,
  };

  if ((interaction.isButton() || interaction.isStringSelectMenu()) && bodyType === 7) {
    if (alreadyDeferred) {
      await interaction.editReply({
        ...payload,
        attachments: [],
      });
    } else {
      await interaction.update({
        ...payload,
        attachments: prepared.files.length > 0 ? [] : undefined,
      });
    }
    return;
  }

  if (alreadyDeferred) {
    await interaction.editReply(payload);
    return;
  }

  await interaction.reply({
    ...payload,
    flags: prepared.flags,
  });
}

async function handleGatewaySlashCommand(interaction: ChatInputCommandInteraction): Promise<void> {
  const { options, resolvedUsers } = serializeGatewayOptions(interaction.options.data);
  const userRef: DiscordUserRef = {
    id: interaction.user.id,
    username: interaction.user.username,
    global_name: interaction.user.globalName ?? interaction.user.username,
  };

  const avatarByUserId: Record<string, string> = {
    [interaction.user.id]: interaction.user.displayAvatarURL({ extension: 'png', size: 128 }),
  };
  for (const opt of interaction.options.data) {
    if (opt.user) {
      avatarByUserId[opt.user.id] = opt.user.displayAvatarURL({ extension: 'png', size: 128 });
    }
    for (const subOpt of opt.options ?? []) {
      if (subOpt.user) {
        avatarByUserId[subOpt.user.id] = subOpt.user.displayAvatarURL({ extension: 'png', size: 128 });
      }
    }
  }

  const cmdLower = interaction.commandName.toLowerCase();
  const shouldDefer =
    cmdLower === 'profile' ||
    cmdLower === 'rank' ||
    cmdLower === 'passport' ||
    cmdLower === 'leaderboard';
  if (shouldDefer) {
    await interaction.deferReply();
  }

  const result = handleDiscordInteraction(
    {
      type: 2,
      id: interaction.id,
      guild_id: interaction.guildId ?? undefined,
      guild_name: interaction.guild?.name ?? undefined,
      channel_id: interaction.channelId,
      data: {
        name: interaction.commandName,
        options,
        resolved: {
          users: resolvedUsers,
        },
      },
      member: interaction.guildId
        ? {
            user: userRef,
            permissions: interaction.memberPermissions?.bitfield?.toString(),
          }
        : undefined,
      user: userRef,
    },
    getPublicSiteUrl(),
  );

  await sendInteractionResult(interaction, result, avatarByUserId, shouldDefer);

  if (result.boardSyncHint) {
    await syncLiveLeaderboardBoards(
      interaction.client,
      result.boardSyncHint.scope,
      result.boardSyncHint.guildId ?? interaction.guildId,
    );
  } else if (LEADERBOARD_AFFECTING_COMMANDS.has(cmdLower)) {
    scheduleThrottledBoardRefresh(interaction.client, interaction.guildId);
  }
}

async function handleGatewayComponent(
  interaction: ButtonInteraction | StringSelectMenuInteraction,
): Promise<void> {
  const userRef: DiscordUserRef = {
    id: interaction.user.id,
    username: interaction.user.username,
    global_name: interaction.user.globalName ?? interaction.user.username,
  };

  const avatarByUserId: Record<string, string> = {
    [interaction.user.id]: interaction.user.displayAvatarURL({ extension: 'png', size: 128 }),
  };

  const isCardToggle = interaction.customId.startsWith('ax:card:');
  const isLeaderboardComponent = interaction.customId.startsWith('ax:lb');

  if (isCardToggle) {
    const targetId = interaction.customId.split(':')[3];
    if (targetId && !avatarByUserId[targetId]) {
      const fetched = await interaction.client.users.fetch(targetId).catch(() => null);
      if (fetched) {
        avatarByUserId[targetId] = fetched.displayAvatarURL({ extension: 'png', size: 128 });
      }
    }
    await interaction.deferReply();
  } else if (isLeaderboardComponent) {
    await interaction.deferUpdate();
  }

  const result = handleDiscordInteraction(
    {
      type: 3,
      id: interaction.id,
      guild_id: interaction.guildId ?? undefined,
      guild_name: interaction.guild?.name ?? undefined,
      channel_id: interaction.channelId,
      data: {
        custom_id: interaction.customId,
        values: interaction.isStringSelectMenu() ? interaction.values : undefined,
      },
      member: interaction.guildId
        ? {
            user: userRef,
            permissions: interaction.memberPermissions?.bitfield?.toString(),
          }
        : undefined,
      user: userRef,
    },
    getPublicSiteUrl(),
  );

  await sendInteractionResult(
    interaction,
    result,
    avatarByUserId,
    isCardToggle || isLeaderboardComponent,
  );
}

async function handleChatMessageXp(message: Message): Promise<void> {
  if (!message.guildId || message.author.bot || message.webhookId) return;

  // Skip ultra-short noise messages (e.g. ".", "k", "?") unless an attachment/sticker is included
  const trimmedContent = (message.content || '').trim();
  if (trimmedContent.length < 3 && message.attachments.size === 0 && message.stickers.size === 0) {
    return;
  }

  const roleIds = message.member ? Array.from(message.member.roles.cache.keys()) : [];
  const roleNames = message.member
    ? Array.from(message.member.roles.cache.values()).map((r) => r.name)
    : [];

  const xpResult = awardMessageXp({
    userId: message.author.id,
    username: message.author.username,
    displayName: message.author.globalName ?? message.author.username,
    guildId: message.guildId,
    guildName: message.guild?.name ?? undefined,
    channelId: message.channelId,
    roleIds,
    roleNames,
  });

  if (xpResult.awarded) {
    scheduleThrottledBoardRefresh(message.client, message.guildId);
  }

  if (!xpResult.awarded || !xpResult.leveledUp) return;

  // Auto-assign unlocked Discord level roles if bot has ManageRoles permission
  if (message.guild && message.member && xpResult.unlockedRoleNames && xpResult.unlockedRoleNames.length > 0) {
    try {
      const targetNames =
        xpResult.levelRolesMode === 'replace'
          ? [xpResult.unlockedRoleNames[xpResult.unlockedRoleNames.length - 1]]
          : xpResult.unlockedRoleNames;
      for (const roleName of targetNames) {
        const discordRole = message.guild.roles.cache.find(
          (r) => r.name.toLowerCase() === roleName.toLowerCase() || r.id === roleName,
        );
        if (discordRole && discordRole.editable && !message.member.roles.cache.has(discordRole.id)) {
          await message.member.roles.add(discordRole).catch(() => {});
        }
      }
    } catch {
      // Ignore missing role permissions gracefully
    }
  }

  // Send upgraded level-up embed announcement according to guild settings
  if (!xpResult.shouldAnnounceLevelUp || (!xpResult.announcementEmbed && !xpResult.announcementText)) {
    return;
  }

  const announcedLevel = xpResult.newLevel ?? 1;
  if (!claimLevelUpSendSlot(message.guildId, message.author.id, announcedLevel)) {
    return;
  }

  try {
    const displayName = message.author.globalName ?? message.author.username;
    const avatarUrl = message.author.displayAvatarURL({ extension: 'png', size: 128 });
    const enrichedEmbed = xpResult.announcementEmbed
      ? {
          ...xpResult.announcementEmbed,
          author: {
            name: `${displayName} · AscendX`,
            icon_url: avatarUrl,
          },
        }
      : null;

    const resolvedEmbed = enrichedEmbed
      ? resolveEmbedLocalAssets([enrichedEmbed as unknown as Record<string, unknown>])
      : null;

    const allowedMentions = xpResult.announcementPing
      ? { users: [message.author.id] }
      : { parse: [] as never[] };

    const sendPayload = resolvedEmbed
      ? {
          content: xpResult.announcementPing || undefined,
          embeds: resolvedEmbed.embeds as never[],
          files: resolvedEmbed.files.length > 0 ? (resolvedEmbed.files as never[]) : undefined,
          allowedMentions,
        }
      : { content: xpResult.announcementText, allowedMentions };

    if (xpResult.announcementMode === 'dm') {
      await message.author.send(sendPayload).catch(() => {});
      return;
    }

    if (xpResult.announcementMode === 'custom' && xpResult.announcementChannelId && message.guild) {
      const targetChannel = await message.guild.channels
        .fetch(xpResult.announcementChannelId)
        .catch(() => null);
      if (targetChannel && targetChannel.isTextBased() && 'send' in targetChannel) {
        const isDup = await hasRecentDuplicateLevelUpInChannel(
          targetChannel as unknown as {
            messages?: { fetch: (opts: { limit: number }) => Promise<Map<string, Message>> };
          },
          message.client.user?.id,
          message.author.id,
          displayName,
          announcedLevel,
        );
        if (isDup) return;
        await targetChannel.send(sendPayload).catch(() => {});
        return;
      }
    }

    if (message.channel.isTextBased() && 'send' in message.channel) {
      const isDup = await hasRecentDuplicateLevelUpInChannel(
        message.channel as unknown as {
          messages?: { fetch: (opts: { limit: number }) => Promise<Map<string, Message>> };
        },
        message.client.user?.id,
        message.author.id,
        displayName,
        announcedLevel,
      );
      if (isDup) return;
      await message.channel.send(sendPayload).catch(() => {});
    }
  } catch {
    // Never crash gateway message handler on missing channel send perms
  }
}

async function handleGatewayPrefixMessage(message: Message, botId: string | null): Promise<void> {
  if (message.author.bot || message.webhookId) return;
  if (!message.content) return;
  if (!markMessageProcessed(message.id)) return;

  const mentionedUsers: Record<string, DiscordUserRef> = {};
  const avatarByUserId: Record<string, string> = {
    [message.author.id]: message.author.displayAvatarURL({ extension: 'png', size: 128 }),
  };
  for (const [id, user] of message.mentions.users) {
    if (botId && id === botId) continue;
    mentionedUsers[id] = {
      id: user.id,
      username: user.username,
      global_name: user.globalName ?? user.username,
    };
    avatarByUserId[id] = user.displayAvatarURL({ extension: 'png', size: 128 });
  }

  const guild = getOrCreateGuildConfig(message.guildId, message.guild?.name);
  const parsed = parsePrefixMessage(message.content, {
    author: {
      id: message.author.id,
      username: message.author.username,
      global_name: message.author.globalName ?? message.author.username,
    },
    mentionedUsers,
    botId,
    guildPrefix: guild.prefix,
    guildAliases: guild.aliases,
    guildId: message.guildId,
    guildName: message.guild?.name ?? null,
    channelId: message.channelId,
    memberPermissions: message.member?.permissions?.bitfield?.toString() ?? null,
  });

  if (!parsed) {
    await handleChatMessageXp(message);
    return;
  }

  const cmdLower = parsed.commandName.toLowerCase();
  if (
    (cmdLower === 'profile' ||
      cmdLower === 'rank' ||
      cmdLower === 'passport' ||
      cmdLower === 'leaderboard') &&
    'sendTyping' in message.channel &&
    typeof message.channel.sendTyping === 'function'
  ) {
    void message.channel.sendTyping().catch(() => {});
  }

  const result = handleDiscordInteraction(parsed.payload, getPublicSiteUrl());
  const prepared = await prepareGatewayPayload(result, avatarByUserId);

  if (prepared.embeds.length || prepared.files.length) {
    await message.reply({
      embeds: prepared.embeds as never[],
      components: prepared.components as never[],
      files: prepared.files.length > 0 ? (prepared.files as never[]) : undefined,
      allowedMentions: { repliedUser: false },
    });
  }

  if (result.boardSyncHint) {
    await syncLiveLeaderboardBoards(
      message.client,
      result.boardSyncHint.scope,
      result.boardSyncHint.guildId ?? message.guildId,
    );
  } else if (LEADERBOARD_AFFECTING_COMMANDS.has(parsed.commandName.toLowerCase())) {
    scheduleThrottledBoardRefresh(message.client, message.guildId);
  }
}

async function syncApplicationCommands(client: Client): Promise<void> {
  try {
    if (!client.application) return;
    const synced = await client.application.commands.set(
      ASCENDX_SLASH_COMMANDS as unknown as Parameters<
        typeof client.application.commands.set
      >[0],
    );
    syncedCommandCount = synced.size || ASCENDX_SLASH_COMMANDS.length;
    lastSyncError = null;
    console.log(
      `AscendX Discord Gateway synced ${syncedCommandCount} slash command groups.`,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Slash command sync failed';
    lastSyncError = msg.slice(0, 180);
    console.error('AscendX Gateway command sync warning:', err);
  }
}

function createGatewayClient(withMessageContent: boolean): Client {
  const intents = [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
  ];
  if (withMessageContent) {
    intents.push(GatewayIntentBits.MessageContent);
  }

  const client = new Client({
    intents,
    partials: [Partials.Channel],
    presence: {
      status: 'online',
      activities: [
        {
          name: `ascendx.mayurbg.in · /help | ${BOT_PREFIX}help`,
          type: ActivityType.Playing,
        },
      ],
    },
  });

  client.once(Events.ClientReady, (readyClient) => {
    gatewayState = 'online';
    messageContentEnabled = withMessageContent;
    lastError = null;
    connectedAt = new Date().toISOString();
    console.log(
      `AscendX Discord Bot ONLINE as ${readyClient.user.tag} across ${readyClient.guilds.cache.size} server(s) [prefix=${BOT_PREFIX}, messageContent=${withMessageContent}].`,
    );
    void syncApplicationCommands(readyClient);
    void warmCardRendererAssets();
    startRevisionWatchdog();
    const startupBoardTimer = setTimeout(() => {
      void syncAllConfiguredBoardsOnStartup(readyClient);
    }, 6_000);
    startupBoardTimer.unref?.();
  });

  client.on(Events.InteractionCreate, async (interaction: Interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        await handleGatewaySlashCommand(interaction);
      } else if (interaction.isButton() || interaction.isStringSelectMenu()) {
        await handleGatewayComponent(interaction);
      }
    } catch (err) {
      console.error('Discord interaction reply error:', err);
      if (
        (interaction.isChatInputCommand() ||
          interaction.isButton() ||
          interaction.isStringSelectMenu()) &&
        !interaction.replied &&
        !interaction.deferred
      ) {
        await interaction
          .reply({
            content: 'AscendX hit a temporary snag executing that action. Please try again.',
            flags: 64,
          })
          .catch(() => {});
      }
    }
  });

  client.on(Events.MessageCreate, async (message: Message) => {
    try {
      await handleGatewayPrefixMessage(message, client.user?.id ?? null);
    } catch (err) {
      console.error('Discord prefix message error:', err);
    }
  });

  client.on(Events.Error, (err) => {
    console.error('Discord Gateway error:', err.message);
    lastError = err.message.slice(0, 180);
  });

  return client;
}

export async function startDiscordGatewayBot(forceReconnect = false): Promise<GatewayBotStatus> {
  const parsed = parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']);
  if (!parsed.rawPresent) {
    gatewayState = 'unconfigured';
    messageContentEnabled = false;
    lastError = 'DISCORD_BOT_TOKEN is not set in Settings > Secrets.';
    return getGatewayBotStatus();
  }

  if (!parsed.token) {
    gatewayState = 'error';
    messageContentEnabled = false;
    lastError = parsed.reason;
    console.warn('AscendX Discord Gateway skipped login:', parsed.reason);
    return getGatewayBotStatus();
  }

  const token = parsed.token;

  if (activeClient?.isReady() && !forceReconnect) {
    return getGatewayBotStatus();
  }

  if (loginPromise) {
    return loginPromise;
  }

  const now = Date.now();
  if (forceReconnect && now - lastAttemptAt < 5_000) {
    return getGatewayBotStatus();
  }
  lastAttemptAt = now;

  loginPromise = (async () => {
    try {
      if (activeClient) {
        try {
          await activeClient.destroy();
        } catch {
          // ignore cleanup errors
        }
        activeClient = null;
      }

      gatewayState = 'connecting';
      lastError = null;

      // Attempt full prefix support with MessageContent intent first
      let client = createGatewayClient(true);
      activeClient = client;

      try {
        await client.login(token);
        messageContentEnabled = true;
        return getGatewayBotStatus();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        const isDisallowedIntent = /disallowed intents|4014/i.test(msg);
        await client.destroy().catch(() => {});
        activeClient = null;

        if (!isDisallowedIntent) {
          throw firstErr;
        }

        // Graceful fallback: keep bot online for slash commands + @mention prefix if Message Content Intent isn't toggled yet
        console.warn(
          'Message Content Intent is disabled in Discord Developer Portal; reconnecting without MessageContent intent (slash commands & @mention prefix active).',
        );
        client = createGatewayClient(false);
        activeClient = client;
        await client.login(token);
        messageContentEnabled = false;
        return getGatewayBotStatus();
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Discord Gateway login failed';
      const isAuthIssue =
        /invalid authorization header|an invalid token was provided|tokeninvalid|401/i.test(rawMsg);
      const friendlyMsg = isAuthIssue
        ? 'Discord rejected DISCORD_BOT_TOKEN. Reset your Bot Token in Discord Developer Portal → Bot and update Settings > Secrets.'
        : rawMsg.slice(0, 180);
      if (isAuthIssue) {
        console.warn('AscendX Discord Gateway auth warning:', friendlyMsg);
      } else {
        console.error('AscendX Discord Gateway login error:', rawMsg);
      }
      gatewayState = 'error';
      messageContentEnabled = false;
      lastError = friendlyMsg;
      if (activeClient) {
        await activeClient.destroy().catch(() => {});
        activeClient = null;
      }
      return getGatewayBotStatus();
    } finally {
      loginPromise = null;
    }
  })();

  return loginPromise;
}

export async function stopDiscordGatewayBot(): Promise<void> {
  stopRevisionWatchdog();
  for (const timer of boardPendingTimers.values()) {
    clearTimeout(timer);
  }
  boardPendingTimers.clear();
  if (activeClient) {
    const client = activeClient;
    activeClient = null;
    gatewayState = 'unconfigured';
    try {
      await client.destroy();
    } catch {
      // ignore destroy errors during shutdown
    }
  }
}
