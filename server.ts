import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import {
  DEFAULT_BACKEND_URL,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthStateDetailed,
  createOAuthState,
  createSignedDiscordSessionToken,
  deleteSession,
  getAppUrl,
  getPublicSiteUrl,
  getRedirectUri,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSession,
  type DiscordUserInfo,
} from './server/oauthHelpers.ts';
import {
  ASCENDX_SLASH_COMMANDS,
  handleDiscordInteraction,
  verifyDiscordSignature,
  type DiscordInteractionPayload,
} from './server/discordBot.ts';
import {
  getCpuBoostToken,
  getGatewayBotStatus,
  getGatewayLeaderInfo,
  getLiveGatewayGuilds,
  parseDiscordBotToken,
  startDiscordGatewayBot,
  startDiscordGatewayWithLeaderElection,
  stopDiscordGatewayBot,
} from './server/discordGateway.ts';
import {
  adjustCoins,
  flushBotStateSave,
  getBotState,
  getLeaderboardSnapshot,
  getOrCreatePlayer,
  resetAllProgressForSeason,
  type LeaderboardMetric,
  type LeaderboardScope,
} from './server/botStore.ts';
import { getConfiguredOwnerIds } from './server/botPermissions.ts';
import {
  getConfiguredOwnerEmails,
  resolveDiscordSessionUser,
  resolveOwnerIdentity,
} from './server/ownerAuth.ts';
import {
  buildBotPlayerSyncPayload,
  executeWebBotCrateOpen,
  executeWebBotDailyClaim,
  resolveWebSyncDiscordActor,
  toggleWebBotCardFavorite,
} from './server/botWebSync.ts';
import { registerClientRoutes } from './server/clientEndpoints.ts';

const DISCORD_AUTHORIZE_URL = 'https://discord.com/api/oauth2/authorize';
const DISCORD_TOKEN_URL = 'https://discord.com/api/oauth2/token';
const DISCORD_API_BASE = 'https://discord.com/api/v10';
const DISCORD_SCOPE = 'identify';

const app = express();
app.set('trust proxy', 1);

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  partitioned: true,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  partitioned: true,
  path: '/auth/callback',
};

app.post(
  '/api/discord/interactions',
  express.raw({ type: 'application/json', limit: '256kb' }),
  (req, res) => {
    const publicKey = process.env['DISCORD_PUBLIC_KEY']?.trim();
    if (!publicKey) {
      res.status(503).json({
        error: 'DISCORD_PUBLIC_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const signature = req.header('X-Signature-Ed25519');
    const timestamp = req.header('X-Signature-Timestamp');
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');

    if (!verifyDiscordSignature(rawBody, signature, timestamp, publicKey)) {
      res.status(401).send('Invalid request signature');
      return;
    }

    try {
      const payload = JSON.parse(rawBody.toString('utf8')) as DiscordInteractionPayload;
      const result = handleDiscordInteraction(payload, getPublicSiteUrl());
      res.status(result.status).json(result.body);
    } catch {
      res.status(400).json({ error: 'Malformed interaction payload' });
    }
  },
);

app.use(express.json({ limit: '64kb' }));
app.use(cookieParser());

// Strict allowlisted CORS ONLY for /api/* so the static website (ascendx.mayurbg.in)
// can reach the Cloud Run OAuth & Bot API without ever using wildcard CORS.
app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedRequestOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-AscendX-Discord-Session',
    );
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.get('/api/auth/url', (req, res) => {
  const clientId = process.env['DISCORD_CLIENT_ID']?.trim();
  const clientSecret = process.env['DISCORD_CLIENT_SECRET']?.trim();
  if (!clientId || !clientSecret) {
    res.status(400).json({
      error: 'Discord linking is currently unavailable. Please try again later.',
    });
    return;
  }

  const reqOrigin =
    req.headers.origin ||
    (() => {
      const ref = req.headers.referer;
      if (!ref) return undefined;
      try {
        return new URL(ref).origin;
      } catch {
        return undefined;
      }
    })();
  const clientNonceHash =
    typeof req.query['client_nonce_hash'] === 'string'
      ? req.query['client_nonce_hash'].trim().toLowerCase()
      : undefined;

  const { state, nonce } = createOAuthState({
    returnOrigin: reqOrigin && isAllowedRequestOrigin(reqOrigin) ? reqOrigin : undefined,
    clientNonceHash,
  });
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: DISCORD_SCOPE,
    prompt: 'consent',
    state,
  });

  res.json({ url: `${DISCORD_AUTHORIZE_URL}?${params.toString()}` });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  const consumed = consumeOAuthStateDetailed(state, stateNonce);
  if (error || !code || !consumed.valid) {
    res
      .status(400)
      .type('html')
      .send(
        renderOAuthCallbackHtml(false, error || 'Invalid or expired OAuth state', {
          targetOrigin: consumed.returnOrigin,
          nonceHash: consumed.clientNonceHash,
        }),
      );
    return;
  }

  const clientId = process.env['DISCORD_CLIENT_ID']?.trim() || '';
  const clientSecret = process.env['DISCORD_CLIENT_SECRET']?.trim() || '';

  try {
    const tokenResp = await fetch(DISCORD_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
    }

    const userResp = await fetch(`${DISCORD_API_BASE}/users/@me`, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    if (!userResp.ok) {
      throw new Error('Failed to load Discord user profile');
    }

    const rawUser = (await userResp.json()) as {
      id: string;
      username: string;
      global_name?: string | null;
      avatar?: string | null;
    };

    const avatarUrl = rawUser.avatar
      ? `https://cdn.discordapp.com/avatars/${rawUser.id}/${rawUser.avatar}.png?size=128`
      : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(rawUser.id) % 5n)}.png`;

    const discordUser: DiscordUserInfo = {
      id: String(rawUser.id),
      username: String(rawUser.username),
      globalName: String(rawUser.global_name || rawUser.username),
      avatarUrl,
    };

    const signedSessionToken = createSignedDiscordSessionToken(discordUser);
    saveSession(signedSessionToken, tokenData.access_token, discordUser);

    res.cookie(SESSION_COOKIE_NAME, signedSessionToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.type('html').send(
      renderOAuthCallbackHtml(true, undefined, {
        targetOrigin: consumed.returnOrigin,
        nonceHash: consumed.clientNonceHash,
        user: discordUser,
        sessionToken: signedSessionToken,
      }),
    );
  } catch (err) {
    console.error('Discord OAuth callback error:', err);
    res
      .status(500)
      .type('html')
      .send(
        renderOAuthCallbackHtml(false, 'Discord token exchange failed', {
          targetOrigin: consumed.returnOrigin,
          nonceHash: consumed.clientNonceHash,
        }),
      );
  }
});

app.get('/api/auth/status', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const discordUser = resolveDiscordSessionUser(req);
  const owner = await resolveOwnerIdentity(req);
  const appUrl = getAppUrl();
  const fullGateway = getGatewayBotStatus();

  const publicGateway = {
    status: fullGateway.status === 'error' ? 'connecting' : fullGateway.status,
    botTag: fullGateway.botTag,
    botId: null,
    guildCount: fullGateway.guildCount,
    pingMs: fullGateway.pingMs,
    prefix: fullGateway.prefix,
    messageContentEnabled: true,
    syncedCommandCount: fullGateway.syncedCommandCount,
    lastError: null,
    connectedAt: fullGateway.connectedAt,
  };

  res.json({
    connected: Boolean(discordUser),
    user: discordUser,
    isOwner: owner.isOwner,
    ownerLabel: owner.isOwner ? owner.label : null,
    oauthConfigured: Boolean(
      process.env['DISCORD_CLIENT_ID']?.trim() && process.env['DISCORD_CLIENT_SECRET']?.trim(),
    ),
    botConfigured: owner.isOwner ? Boolean(process.env['DISCORD_PUBLIC_KEY']?.trim()) : false,
    canRegisterCommands: owner.isOwner
      ? Boolean(
          (process.env['DISCORD_APPLICATION_ID']?.trim() ||
            process.env['DISCORD_CLIENT_ID']?.trim()) &&
            parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']).token,
        )
      : false,
    redirectUri: owner.isOwner ? getRedirectUri('/auth/callback') : '',
    interactionsUrl: owner.isOwner ? `${appUrl}/api/discord/interactions` : '',
    commandCount: ASCENDX_SLASH_COMMANDS.length,
    revision: owner.isOwner ? (process.env['K_REVISION'] || null) : null,
    gateway: owner.isOwner ? fullGateway : publicGateway,
  });
});

app.post('/api/discord/bot/start', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const owner = await resolveOwnerIdentity(req);
  if (!owner.isOwner) {
    res.status(403).json({ ok: false, error: 'Owner authorization required.' });
    return;
  }

  const parsedToken = parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']);
  if (!parsedToken.token) {
    res.status(400).json({
      ok: false,
      error:
        parsedToken.reason ||
        'DISCORD_BOT_TOKEN is not set yet. Add it in AI Studio Settings > Secrets, then click Bring Bot Online.',
      gateway: getGatewayBotStatus(),
    });
    return;
  }

  const gateway = await startDiscordGatewayBot(true);
  const ok = gateway.status === 'online' || gateway.status === 'connecting';
  res.status(ok ? 200 : 502).json({
    ok,
    gateway,
    error: ok ? undefined : gateway.lastError || 'Discord Gateway could not connect.',
  });
});

app.post('/api/auth/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

app.post('/api/discord/register-commands', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const owner = await resolveOwnerIdentity(req);
  if (!owner.isOwner) {
    res.status(403).json({ error: 'Owner authorization required to sync slash commands.' });
    return;
  }

  const appId =
    process.env['DISCORD_APPLICATION_ID']?.trim() || process.env['DISCORD_CLIENT_ID']?.trim();
  const parsedToken = parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']);
  const botToken = parsedToken.token;
  if (!appId || !botToken) {
    res.status(400).json({
      error:
        parsedToken.reason ||
        'Add DISCORD_APPLICATION_ID and DISCORD_BOT_TOKEN in Settings > Secrets to register slash commands.',
    });
    return;
  }

  try {
    const discordRes = await fetch(
      `${DISCORD_API_BASE}/applications/${encodeURIComponent(appId)}/commands`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bot ${botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(ASCENDX_SLASH_COMMANDS),
      },
    );

    if (!discordRes.ok) {
      const errText = await discordRes.text();
      console.error('Discord command registration failed:', discordRes.status, errText);
      res.status(500).json({ error: 'Discord rejected command registration. Check your Bot Token & Application ID.' });
      return;
    }

    const registered = (await discordRes.json()) as unknown[];
    res.json({
      ok: true,
      registeredCount: Array.isArray(registered) ? registered.length : ASCENDX_SLASH_COMMANDS.length,
    });
  } catch (err) {
    console.error('Discord command registration network error:', err);
    res.status(500).json({ error: 'Failed to reach Discord API.' });
  }
});

app.get('/api/bot/preview', (req, res) => {
  const rawCmd = typeof req.query['cmd'] === 'string' ? req.query['cmd'].trim().toLowerCase() : 'hub';
  const allowedCommands = new Set<string>([
    ...ASCENDX_SLASH_COMMANDS.map((c) => c.name),
    'album',
  ]);
  const cmd = allowedCommands.has(rawCmd) ? rawCmd : 'hub';
  const sub = typeof req.query['sub'] === 'string' ? req.query['sub'].trim().toLowerCase() : '';
  const crateOpt =
    typeof req.query['crate'] === 'string' ? req.query['crate'].trim().toLowerCase() : undefined;
  const cardOpt =
    typeof req.query['card'] === 'string' ? req.query['card'].trim().slice(0, 48) : undefined;
  const nameOpt =
    typeof req.query['name'] === 'string' ? req.query['name'].trim().slice(0, 48) : undefined;
  const topicOpt =
    typeof req.query['topic'] === 'string' ? req.query['topic'].trim().toLowerCase().slice(0, 32) : undefined;
  const commandOpt =
    typeof req.query['command'] === 'string' ? req.query['command'].trim().toLowerCase().slice(0, 32) : undefined;
  const recipeOpt =
    typeof req.query['recipe'] === 'string' ? req.query['recipe'].trim().toLowerCase().slice(0, 32) : undefined;
  const albumOpt =
    typeof req.query['album'] === 'string' ? req.query['album'].trim().slice(0, 32) : undefined;
  const keyOpt =
    typeof req.query['key'] === 'string' ? req.query['key'].trim().toLowerCase().slice(0, 24) : undefined;

  const discordUser = resolveDiscordSessionUser(req);
  const actorId = discordUser?.id || 'web-sandbox-guest';
  const actorName = discordUser?.globalName || discordUser?.username || 'Guest Explorer';

  const leafOptions: Array<{ name: string; value: string }> = [];
  if (crateOpt) leafOptions.push({ name: 'crate', value: crateOpt });
  if (cardOpt) leafOptions.push({ name: 'card', value: cardOpt });
  if (nameOpt) leafOptions.push({ name: 'name', value: nameOpt });
  if (topicOpt) leafOptions.push({ name: 'topic', value: topicOpt });
  if (commandOpt) leafOptions.push({ name: 'command', value: commandOpt });
  if (recipeOpt) leafOptions.push({ name: 'recipe', value: recipeOpt });
  if (albumOpt) leafOptions.push({ name: 'album', value: albumOpt });
  if (keyOpt) leafOptions.push({ name: 'key', value: keyOpt });

  const options = sub
    ? [{ name: sub, type: 1, options: leafOptions }]
    : leafOptions.length > 0
      ? leafOptions
      : undefined;

  const result = handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: cmd,
        options,
      },
      user: { id: actorId, username: actorName, global_name: actorName },
    },
    getPublicSiteUrl(),
  );

  res.status(result.status).json(result.body);
});

app.get('/api/bot/me', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const requestedDiscordId =
    typeof req.query['discordId'] === 'string' ? req.query['discordId'].trim() : undefined;
  const actor = await resolveWebSyncDiscordActor(req, requestedDiscordId);
  if (!actor) {
    res.status(401).json({ connected: false, error: 'Discord account not linked.' });
    return;
  }

  const botState = getBotState();
  const existing = botState.players[actor.discordId];
  const player = existing
    ? existing
    : actor.discordUser
      ? getOrCreatePlayer(
          actor.discordId,
          actor.discordUser.username,
          actor.discordUser.globalName,
        ).player
      : null;

  res.json({
    connected: true,
    verified: actor.verified,
    discordId: actor.discordId,
    player: player ? buildBotPlayerSyncPayload(player) : null,
  });
});

app.post('/api/bot/me/daily', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const requestedDiscordId =
    typeof body['discordId'] === 'string' ? body['discordId'].trim() : undefined;
  const actor = await resolveWebSyncDiscordActor(req, requestedDiscordId);
  if (!actor || !actor.verified) {
    res.status(403).json({
      ok: false,
      error: 'Link your Discord session to claim Discord Bot Daily AC from the website.',
    });
    return;
  }

  const result = executeWebBotDailyClaim(
    actor.discordId,
    actor.discordUser?.username,
    actor.discordUser?.globalName,
  );
  res.json(result);
});

app.post('/api/bot/me/crate', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const crateId = typeof body['crateId'] === 'string' ? body['crateId'].trim().toLowerCase() : '';
  const requestedDiscordId =
    typeof body['discordId'] === 'string' ? body['discordId'].trim() : undefined;
  const actor = await resolveWebSyncDiscordActor(req, requestedDiscordId);
  if (!actor || !actor.verified) {
    res.status(403).json({
      ok: false,
      error: 'Link your Discord session to open crates with your Discord Bot AC balance.',
    });
    return;
  }

  const result = executeWebBotCrateOpen(actor.discordId, crateId, {
    username: actor.discordUser?.username,
    displayName: actor.discordUser?.globalName,
  });
  res.status(result.ok ? 200 : (result.statusCode ?? 400)).json(result);
});

app.post('/api/bot/me/card-favorite', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const cardUid = typeof body['uid'] === 'string' ? body['uid'].trim() : '';
  const requestedDiscordId =
    typeof body['discordId'] === 'string' ? body['discordId'].trim() : undefined;
  const actor = await resolveWebSyncDiscordActor(req, requestedDiscordId);
  if (!actor || !actor.verified) {
    res.status(403).json({ ok: false, error: 'Discord verification required.' });
    return;
  }
  const result = toggleWebBotCardFavorite(actor.discordId, cardUid);
  res.status(result.ok ? 200 : 400).json(result);
});

app.get('/api/bot/leaderboard', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  const rawScope = typeof req.query['scope'] === 'string' ? req.query['scope'].trim().toLowerCase() : 'global';
  const scope: LeaderboardScope = rawScope === 'local' ? 'local' : 'global';

  const rawMetric = typeof req.query['metric'] === 'string' ? req.query['metric'].trim().toLowerCase() : 'xp';
  const allowedMetrics: LeaderboardMetric[] = ['xp', 'coins', 'cards', 'battle', 'clans'];
  const metric: LeaderboardMetric = allowedMetrics.includes(rawMetric as LeaderboardMetric)
    ? (rawMetric as LeaderboardMetric)
    : 'xp';

  const rawGuildId = typeof req.query['guildId'] === 'string' ? req.query['guildId'].trim().slice(0, 32) : '';
  const safeGuildId = /^\d{15,22}$/.test(rawGuildId) ? rawGuildId : null;

  const rawPage = Number(req.query['page'] ?? 1);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const rawPageSize = Number(req.query['pageSize'] ?? 10);
  const pageSize = Number.isFinite(rawPageSize) ? Math.max(3, Math.min(20, Math.floor(rawPageSize))) : 10;

  const discordUser = resolveDiscordSessionUser(req);
  const requesterId = discordUser?.id ?? null;

  const botState = getBotState();
  const gatewayStatus = getGatewayBotStatus();
  const liveGuilds = getLiveGatewayGuilds();

  // Merge live gateway guilds with persisted botStore guilds
  const guildMap = new Map<string, { id: string; name: string; playerCount: number; memberCount: number }>();
  for (const g of liveGuilds) {
    guildMap.set(g.id, { id: g.id, name: g.name, playerCount: 0, memberCount: g.memberCount });
  }
  for (const [gid, cfg] of Object.entries(botState.guilds)) {
    const existing = guildMap.get(gid);
    if (existing) {
      if (!existing.name && cfg.guildName) existing.name = cfg.guildName;
    } else {
      guildMap.set(gid, {
        id: gid,
        name: cfg.guildName || `Server ${gid.slice(-4)}`,
        playerCount: 0,
        memberCount: 0,
      });
    }
  }
  for (const p of Object.values(botState.players)) {
    const gids = new Set<string>([...(p.guildIds ?? []), ...Object.keys(p.guildXp ?? {})]);
    for (const gid of gids) {
      const entry = guildMap.get(gid);
      if (entry) {
        entry.playerCount += 1;
      }
    }
  }

  const guilds = Array.from(guildMap.values()).sort(
    (a, b) => b.playerCount - a.playerCount || b.memberCount - a.memberCount || a.name.localeCompare(b.name),
  );

  const selectedGuild = safeGuildId ? guildMap.get(safeGuildId) ?? null : null;
  const effectiveScope: LeaderboardScope = scope === 'local' && safeGuildId ? 'local' : 'global';

  const snapshot = getLeaderboardSnapshot({
    scope: effectiveScope,
    metric,
    guildId: safeGuildId,
    guildName: selectedGuild?.name ?? null,
    page,
    pageSize,
    requesterId,
  });

  const enrichedEntries = snapshot.entries.map((row) => {
    if (metric === 'clans') {
      const clan = botState.clans[row.id];
      return {
        ...row,
        username: clan?.tag ?? '',
        title: clan?.motto ?? '',
        featuredCardId: 'vesper',
        clanTag: clan?.tag ?? null,
        clanName: clan?.name ?? null,
        acBalance: 0,
        cardCount: clan?.memberIds.length ?? 0,
        xp: clan?.totalXp ?? row.primaryValue,
        battleRating: clan?.raidDamage ?? 0,
        prestige: 0,
      };
    }

    const player = botState.players[row.id];
    const clan = player?.clanId ? botState.clans[player.clanId] : null;
    const uniqueCards = player ? new Set(player.cards.map((c) => c.cardId)).size : 0;

    return {
      ...row,
      username: player?.username ?? '',
      title: player?.equipped?.title ?? 'Wayfinder',
      featuredCardId: player?.equipped?.featuredCardId ?? 'ren',
      clanTag: clan?.tag ?? null,
      clanName: clan?.name ?? null,
      acBalance: player?.acBalance ?? 0,
      cardCount: uniqueCards,
      xp: player?.xp ?? row.primaryValue,
      battleRating: player?.battleRating ?? 1000,
      prestige: player?.prestige ?? 0,
    };
  });

  const allPlayers = Object.values(botState.players);
  const totalCardsCollected = allPlayers.reduce((sum, p) => sum + p.cards.length, 0);
  const totalXpPool = allPlayers.reduce((sum, p) => sum + p.xp, 0);

  res.json({
    snapshot: {
      ...snapshot,
      entries: enrichedEntries,
    },
    guilds,
    botStats: {
      botOnline: gatewayStatus.status === 'online',
      botTag: gatewayStatus.botTag,
      guildCount: Math.max(gatewayStatus.guildCount, guilds.length),
      totalPlayers: allPlayers.length,
      totalClans: Object.keys(botState.clans).length,
      totalCardsCollected,
      totalXpPool,
      season: botState.season,
      activeRaid: {
        tier: botState.raid.tier,
        bossName: botState.raid.bossName,
        bossTitle: botState.raid.bossTitle,
        bossCardId: botState.raid.bossCardId,
        currentHp: botState.raid.currentHp,
        maxHp: botState.raid.maxHp,
        defeatedCount: botState.raid.defeatedCount,
      },
    },
    updatedAt: new Date().toISOString(),
  });
});

app.get('/api/admin/overview', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const owner = await resolveOwnerIdentity(req);
  if (!owner.isOwner) {
    res.status(403).json({ error: 'Owner authorization required.' });
    return;
  }

  const botState = getBotState();
  const gateway = getGatewayBotStatus();
  const liveGuilds = getLiveGatewayGuilds();
  const appUrl = getAppUrl();

  const guildRows = new Map<
    string,
    {
      id: string;
      name: string;
      prefix: string;
      xpMultiplier: number;
      memberCount: number;
      playerCount: number;
      levelupEnabled: boolean;
    }
  >();

  for (const g of liveGuilds) {
    const cfg = botState.guilds[g.id];
    guildRows.set(g.id, {
      id: g.id,
      name: g.name || cfg?.guildName || `Server ${g.id.slice(-4)}`,
      prefix: cfg?.prefix || 'ax<',
      xpMultiplier: cfg?.xpMultiplier ?? 1,
      memberCount: g.memberCount,
      playerCount: 0,
      levelupEnabled: cfg?.levelup?.enabled ?? true,
    });
  }

  for (const [gid, cfg] of Object.entries(botState.guilds)) {
    if (!guildRows.has(gid)) {
      guildRows.set(gid, {
        id: gid,
        name: cfg.guildName || `Server ${gid.slice(-4)}`,
        prefix: cfg.prefix || 'ax<',
        xpMultiplier: cfg.xpMultiplier ?? 1,
        memberCount: 0,
        playerCount: 0,
        levelupEnabled: cfg.levelup?.enabled ?? true,
      });
    }
  }

  const allPlayers = Object.values(botState.players);
  for (const p of allPlayers) {
    const gids = new Set<string>([...(p.guildIds ?? []), ...Object.keys(p.guildXp ?? {})]);
    for (const gid of gids) {
      const row = guildRows.get(gid);
      if (row) row.playerCount += 1;
    }
  }

  const players = [...allPlayers]
    .sort((a, b) => b.xp - a.xp || b.acBalance - a.acBalance)
    .slice(0, 30)
    .map((p) => ({
      id: p.id,
      username: p.username,
      displayName: p.displayName,
      level: p.level,
      division: p.division,
      xp: p.xp,
      acBalance: p.acBalance,
      cardCount: p.cards.length,
    }));

  res.json({
    owner: {
      label: owner.label,
      via: owner.via,
    },
    endpoints: {
      interactionsUrl: `${appUrl}/api/discord/interactions`,
      redirectUri: getRedirectUri('/auth/callback'),
      publicSiteUrl: getPublicSiteUrl(),
    },
    config: {
      oauthConfigured: Boolean(
        process.env['DISCORD_CLIENT_ID']?.trim() && process.env['DISCORD_CLIENT_SECRET']?.trim(),
      ),
      botConfigured: Boolean(process.env['DISCORD_PUBLIC_KEY']?.trim()),
      canRegisterCommands: Boolean(
        (process.env['DISCORD_APPLICATION_ID']?.trim() ||
          process.env['DISCORD_CLIENT_ID']?.trim()) &&
          parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']).token,
      ),
      configuredDiscordOwners: getConfiguredOwnerIds().length,
      configuredOwnerEmails: getConfiguredOwnerEmails().length,
      commandCount: ASCENDX_SLASH_COMMANDS.length,
    },
    gateway,
    season: botState.season,
    raid: {
      tier: botState.raid.tier,
      bossName: botState.raid.bossName,
      bossTitle: botState.raid.bossTitle,
      currentHp: botState.raid.currentHp,
      maxHp: botState.raid.maxHp,
      defeatedCount: botState.raid.defeatedCount,
    },
    totals: {
      players: allPlayers.length,
      clans: Object.keys(botState.clans).length,
      guilds: guildRows.size,
      trades: Object.keys(botState.trades).length,
      giveaways: Object.keys(botState.giveaways).length,
    },
    guilds: Array.from(guildRows.values()),
    players,
  });
});

app.post('/api/admin/reset-season', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const owner = await resolveOwnerIdentity(req);
  if (!owner.isOwner) {
    res.status(403).json({ error: 'Owner authorization required.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const confirm = typeof body['confirm'] === 'string' ? body['confirm'].trim().toUpperCase() : '';
  if (confirm !== 'RESET') {
    res.status(400).json({ error: 'Type RESET to confirm wiping all player progress.' });
    return;
  }

  const rawSeasonNum = Number(body['seasonNumber'] ?? 1);
  const seasonNumber =
    Number.isFinite(rawSeasonNum) && rawSeasonNum >= 1 && rawSeasonNum <= 99
      ? Math.round(rawSeasonNum)
      : 1;
  const rawSeasonName =
    typeof body['seasonName'] === 'string' ? body['seasonName'].trim().slice(0, 64) : undefined;

  const result = resetAllProgressForSeason(seasonNumber, rawSeasonName);
  res.json({
    ok: true,
    clearedPlayers: result.clearedPlayers,
    clearedClans: result.clearedClans,
    season: result.season,
  });
});

app.post('/api/admin/grant-ac', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const owner = await resolveOwnerIdentity(req);
  if (!owner.isOwner) {
    res.status(403).json({ error: 'Owner authorization required.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const userId = typeof body['userId'] === 'string' ? body['userId'].trim() : '';
  const amount = Math.round(Number(body['amount'] ?? 0));

  if (!/^\d{15,22}$/.test(userId)) {
    res.status(400).json({ error: 'Provide a valid Discord user ID (15–22 digits).' });
    return;
  }
  if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) {
    res.status(400).json({ error: 'Amount must be between 1 and 1,000,000 AC.' });
    return;
  }

  const botState = getBotState();
  const existing = botState.players[userId];
  const target = existing
    ? existing
    : getOrCreatePlayer(userId, `User-${userId.slice(-4)}`, `User-${userId.slice(-4)}`).player;

  adjustCoins(target, amount, `Owner Web Grant by ${owner.label || 'Owner'}`);
  flushBotStateSave();

  res.json({
    ok: true,
    player: {
      id: target.id,
      displayName: target.displayName,
      acBalance: target.acBalance,
    },
  });
});

registerClientRoutes(app);

app.get('/api/internal/leader', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(getGatewayLeaderInfo());
});

app.get('/api/internal/cpu-boost', (req, res) => {
  const incoming = String(req.headers['x-ascendx-boost'] || '');
  const expected = getCpuBoostToken();
  const incBuf = Buffer.from(incoming, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (incBuf.length !== expBuf.length || !crypto.timingSafeEqual(incBuf, expBuf)) {
    res.status(404).end();
    return;
  }
  const timer = setTimeout(() => {
    if (!res.writableEnded) res.status(204).end();
  }, 4_000);
  req.on('close', () => {
    clearTimeout(timer);
  });
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AscendX server listening on http://0.0.0.0:${port}`);
    if (!parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']).rawPresent) {
      return;
    }

    const kService = process.env['K_SERVICE']?.trim() || '';
    const isPreviewEnvironment =
      process.env['NODE_ENV'] !== 'production' ||
      kService.startsWith('ais-dev-') ||
      kService.startsWith('ais-pre-');

    if (!isPreviewEnvironment || process.env['FORCE_DEV_GATEWAY_BOT'] === 'true') {
      void startDiscordGatewayWithLeaderElection();
      return;
    }

    // In dev/shared preview, never launch a second competing Gateway bot when the published Cloud Run bot is already online
    void (async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3_000);
        const res = await fetch(`${DEFAULT_BACKEND_URL}/api/auth/status`, {
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = (await res.json()) as { gateway?: { status?: string; botTag?: string } };
          if (data.gateway?.status === 'online') {
            console.log(
              `AscendX preview skipped duplicate Gateway login because published bot (${data.gateway.botTag || 'AscendX'}) is already online.`,
            );
            return;
          }
        }
      } catch {
        // Published backend unreachable — fall back to starting local preview Gateway bot
      }
      void startDiscordGatewayBot();
    })();
  });
}

let shuttingDown = false;
async function handleGracefulShutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`AscendX received ${signal}; disconnecting Discord Gateway and flushing state...`);
  try {
    flushBotStateSave();
    await stopDiscordGatewayBot();
  } catch {
    // ignore cleanup errors
  }
  process.exit(0);
}

process.on('SIGTERM', () => {
  void handleGracefulShutdown('SIGTERM');
});
process.on('SIGINT', () => {
  void handleGracefulShutdown('SIGINT');
});

startServer();
