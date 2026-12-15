import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthStateDetailed,
  createOAuthState,
  deleteSession,
  getAppUrl,
  getPublicSiteUrl,
  getRedirectUri,
  getSession,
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
  getGatewayBotStatus,
  getLiveGatewayGuilds,
  parseDiscordBotToken,
  startDiscordGatewayBot,
} from './server/discordGateway.ts';
import {
  getBotState,
  getLeaderboardSnapshot,
  type LeaderboardMetric,
  type LeaderboardScope,
} from './server/botStore.ts';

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
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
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
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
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
      error:
        'Discord OAuth is not configured yet. Add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Settings > Secrets.',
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

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveSession(sessionId, tokenData.access_token, discordUser);

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.type('html').send(
      renderOAuthCallbackHtml(true, undefined, {
        targetOrigin: consumed.returnOrigin,
        nonceHash: consumed.clientNonceHash,
        user: discordUser,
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

app.get('/api/auth/status', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  const appUrl = getAppUrl();

  res.json({
    connected: Boolean(session),
    user: session ? session.user : null,
    oauthConfigured: Boolean(
      process.env['DISCORD_CLIENT_ID']?.trim() && process.env['DISCORD_CLIENT_SECRET']?.trim(),
    ),
    botConfigured: Boolean(process.env['DISCORD_PUBLIC_KEY']?.trim()),
    canRegisterCommands: Boolean(
      (process.env['DISCORD_APPLICATION_ID']?.trim() ||
        process.env['DISCORD_CLIENT_ID']?.trim()) &&
        parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']).token,
    ),
    redirectUri: getRedirectUri('/auth/callback'),
    interactionsUrl: `${appUrl}/api/discord/interactions`,
    commandCount: ASCENDX_SLASH_COMMANDS.length,
    gateway: getGatewayBotStatus(),
  });
});

app.post('/api/discord/bot/start', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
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

  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  if (!session) {
    res.status(401).json({ error: 'Link your Discord account first before registering commands.' });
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

  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  const actorId = session?.user.id || 'web-sandbox-guest';
  const actorName = session?.user.globalName || session?.user.username || 'Guest Explorer';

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

  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  const requesterId = session?.user.id ?? null;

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
    if (parseDiscordBotToken(process.env['DISCORD_BOT_TOKEN']).rawPresent) {
      void startDiscordGatewayBot();
    }
  });
}

startServer();
