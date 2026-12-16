import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  ASCENDX_SLASH_COMMANDS,
  handleDiscordInteraction,
  verifyDiscordSignature,
} from './discordBot.ts';
import {
  getGatewayBotStatus,
  getGatewayLeaderInfo,
  markInteractionProcessed,
  markMessageProcessed,
  parseDiscordBotToken,
  startDiscordGatewayBot,
} from './discordGateway.ts';
import { parsePrefixMessage } from './botPrefixParser.ts';
import { canManageGuild, getConfiguredOwnerIds, hasGuildAdminPermission, isBotOwner } from './botPermissions.ts';
import {
  renderLeaderboardCardPng,
  renderProfileCardPng,
  renderRankCardPng,
  resolveEmbedLocalAssets,
} from './botCardRenderer.ts';
import {
  GLOBAL_LEVEL_REWARDS,
  MESSAGE_XP_COOLDOWN_MS,
  WILD_SPAWN_USER_PACE_MS,
  addXpAndCheckMilestones,
  adjustCoins,
  awardMessageXp,
  getBotState,
  getLeaderboardSnapshot,
  getOrCreateGuildConfig,
  getOrCreatePlayer,
  recordChatActivityForCardSpawn,
  recordPlayerGuildMembership,
  resetAllProgressForSeason,
  resetBotStoreForTests,
  rollWildSpawnCard,
  spawnWildCardNow,
} from './botStore.ts';
import {
  buildBotPlayerSyncPayload,
  executeWebBotCrateOpen,
  executeWebBotDailyClaim,
  resolveWebSyncDiscordActor,
  toggleWebBotCardFavorite,
} from './botWebSync.ts';
import { isOwnerEmail, resolveOwnerIdentity, verifyFirebaseIdToken } from './ownerAuth.ts';
import { CRATES, SHOP_COSMETICS } from '../src/data/ascendxData.ts';
import {
  DISCORD_SESSION_HEADER,
  SESSION_COOKIE_NAME,
  consumeOAuthStateDetailed,
  createOAuthState,
  createSignedDiscordSessionToken,
  getPublicSiteUrl,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  verifySignedDiscordSessionToken,
} from './oauthHelpers.ts';

process.env['NODE_ENV'] = 'test';

function generateEd25519KeyPairHex() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const spkiDer = publicKey.export({ format: 'der', type: 'spki' });
  const publicKeyHex = spkiDer.subarray(spkiDer.length - 32).toString('hex');
  return { publicKeyHex, privateKey };
}

test('verifyDiscordSignature validates genuine Ed25519 Discord signatures', () => {
  const { publicKeyHex, privateKey } = generateEd25519KeyPairHex();
  const timestamp = '1735000000';
  const rawBody = JSON.stringify({ type: 1 });
  const sig = crypto
    .sign(null, Buffer.from(timestamp + rawBody, 'utf8'), privateKey)
    .toString('hex');

  assert.equal(verifyDiscordSignature(rawBody, sig, timestamp, publicKeyHex), true);
  assert.equal(verifyDiscordSignature(rawBody + ' ', sig, timestamp, publicKeyHex), false);
  assert.equal(verifyDiscordSignature(rawBody, sig, '1735000001', publicKeyHex), false);
  assert.equal(verifyDiscordSignature(rawBody, 'deadbeef', timestamp, publicKeyHex), false);
  assert.equal(verifyDiscordSignature(rawBody, undefined, timestamp, publicKeyHex), false);
});

test('handleDiscordInteraction responds to PING with type 1 PONG', () => {
  const res = handleDiscordInteraction({ type: 1 }, 'https://example.run.app');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { type: 1 });
});

test('handleDiscordInteraction executes /pull, deducts AC, saves card, and returns artwork + buttons', () => {
  resetBotStoreForTests();
  const seeded = getOrCreatePlayer('u1', 'MizukiFan', 'MizukiFan').player;
  assert.equal(seeded.acBalance, 500);
  seeded.acBalance = 20_000;
  const res = handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'pull', options: [{ name: 'crate', value: 'mythic' }] },
      user: { id: 'u1', username: 'MizukiFan' },
    },
    'https://ascendx.example.app',
    () => 0.1,
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.type, 4);
  const data = res.body.data as {
    embeds: Array<{ title: string; description: string; image?: { url: string } }>;
    components: Array<{ components: Array<{ url?: string; custom_id?: string }> }>;
  };
  assert.ok(data.embeds[0].description.includes('MizukiFan'));
  assert.ok(data.embeds[0].image?.url.startsWith('https://ascendx.example.app/assets/aistudio/'));
  const buttons = data.components[0].components;
  assert.ok(buttons.some((b) => b.custom_id === 'ax:pull:mythic'));
  assert.ok(buttons.some((b) => b.url === 'https://ascendx.example.app/#bot'));

  const player = getBotState().players['u1'];
  assert.equal(player.acBalance, 20_000 - 9_500);
  assert.equal(player.cards.length, 2); // starter Ren + pulled card
});

test('full v5.0 RPG loop: daily claim, shop buy+equip, raid attack, clan create, and interactive poll vote', () => {
  resetBotStoreForTests();
  const user = { id: 'u2', username: 'KuroHero', global_name: 'KuroHero' };

  // Daily claim (500 starting AC + 350 base daily stipend = 850 AC)
  const daily1 = handleDiscordInteraction({ type: 2, data: { name: 'daily' }, user }, 'https://ascendx.app');
  assert.equal(daily1.status, 200);
  assert.equal(getBotState().players['u2'].acBalance, 850);

  // Shop buy & equip (verifies harder shop prices: frost-banner is now 16,000 AC)
  const frostBannerPrice = SHOP_COSMETICS.find((s) => s.id === 'frost-banner')?.price ?? 0;
  assert.equal(frostBannerPrice, 16_000);
  assert.ok(SHOP_COSMETICS.every((s) => s.price >= 8_000), 'All shop items should use harder prestige pricing');
  getBotState().players['u2'].acBalance = 40_000;
  const balanceBeforeShop = getBotState().players['u2'].acBalance;
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'shop', options: [{ name: 'buy', type: 1, options: [{ name: 'item', value: 'frost-banner' }] }] },
      user,
    },
    'https://ascendx.app',
  );
  assert.ok(getBotState().players['u2'].cosmeticsOwned.includes('frost-banner'));
  assert.equal(getBotState().players['u2'].acBalance, balanceBeforeShop - 16_000);

  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'shop', options: [{ name: 'equip', type: 1, options: [{ name: 'item', value: 'frost-banner' }] }] },
      user,
    },
    'https://ascendx.app',
  );
  assert.equal(getBotState().players['u2'].equipped.banner, 'frost-banner');

  // Raid attack
  const beforeHp = getBotState().raid.currentHp;
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'raid', options: [{ name: 'attack', type: 1 }] },
      user,
    },
    'https://ascendx.app',
    () => 0.1,
  );
  assert.ok(getBotState().raid.currentHp < beforeHp);

  // Clan create (costs 12,000 AC)
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'clan',
        options: [
          {
            name: 'create',
            type: 1,
            options: [
              { name: 'name', value: 'Sakura Vanguard' },
              { name: 'tag', value: 'SAKU' },
            ],
          },
        ],
      },
      user,
    },
    'https://ascendx.app',
  );
  assert.equal(getBotState().players['u2'].clanId, 'saku');
  assert.ok(getBotState().clans['saku']);

  // Live poll + button vote
  const pollRes = handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'poll',
        options: [
          { name: 'question', value: 'Best Faction?' },
          { name: 'option1', value: 'Moon Court' },
          { name: 'option2', value: 'Astral Order' },
        ],
      },
      user,
    },
    'https://ascendx.app',
  );
  const pollId = Object.keys(getBotState().polls)[0];
  assert.ok(pollId);
  assert.equal(pollRes.body.type, 4);

  const voteRes = handleDiscordInteraction(
    {
      type: 3,
      data: { custom_id: `ax:poll:${pollId}:0` },
      user,
    },
    'https://ascendx.app',
  );
  assert.equal(voteRes.body.type, 7); // UPDATE_MESSAGE
  assert.equal(getBotState().polls[pollId].votes['u2'], 0);
});

test('interactive /help renders 5 category buttons, updates in place on click, and supports per-command lookup', () => {
  resetBotStoreForTests();
  const user = { id: 'u-help', username: 'GuideSeeker', global_name: 'GuideSeeker' };

  const overview = handleDiscordInteraction({ type: 2, data: { name: 'help' }, user }, 'https://ascendx.app');
  assert.equal(overview.status, 200);
  assert.equal(overview.body.type, 4);
  const overviewData = overview.body.data as {
    embeds: Array<{ title: string; fields?: Array<{ name: string; value: string }> }>;
    components: Array<{ components: Array<{ custom_id?: string; style: number }> }>;
  };
  assert.ok(overviewData.embeds[0].title.includes('Interactive Help'));
  assert.equal(overviewData.components[0].components.length, 5);
  assert.equal(overviewData.components[0].components[0].custom_id, 'ax:help:cards');

  // Click category button -> type 7 UPDATE_MESSAGE with active style=1
  const catClick = handleDiscordInteraction(
    { type: 3, data: { custom_id: 'ax:help:ascension' }, user },
    'https://ascendx.app',
  );
  assert.equal(catClick.body.type, 7);
  const catData = catClick.body.data as {
    embeds: Array<{ title: string }>;
    components: Array<{ components: Array<{ custom_id?: string; style: number }> }>;
  };
  assert.ok(catData.embeds[0].title.includes('Battle Arena'));
  const activeBtn = catData.components[0].components.find((b) => b.custom_id === 'ax:help:ascension');
  assert.equal(activeBtn?.style, 1);

  // Command lookup
  const lookup = handleDiscordInteraction(
    { type: 2, data: { name: 'help', options: [{ name: 'command', value: 'battle' }] }, user },
    'https://ascendx.app',
  );
  const lookupData = lookup.body.data as {
    embeds: Array<{ title: string; fields?: Array<{ name: string; value: string }> }>;
  };
  assert.ok(lookupData.embeds[0].title.includes('/battle'));
  assert.ok(lookupData.embeds[0].fields?.some((f) => f.value.includes('/battle fight')));
});

test('extended v5.0 RPG & community systems: battle, craft, album, giveaway, goals, birthday, customcommand, museum', () => {
  resetBotStoreForTests();
  const host = { id: 'u-host', username: 'MayurHost', global_name: 'MayurHost' };
  const guest = { id: 'u-guest', username: 'AyaFan', global_name: 'AyaFan' };

  // Battle Arena fight
  const battleRes = handleDiscordInteraction(
    { type: 2, data: { name: 'battle', options: [{ name: 'fight', type: 1 }] }, user: host },
    'https://ascendx.app',
    () => 0.4,
  );
  assert.equal(battleRes.status, 200);
  const hostRec = getBotState().players['u-host'];
  assert.equal(hostRec.battleWins + hostRec.battleLosses, 1);

  // Craft pack (9,000 AC) + foil infusion (3,000 AC) on unlocked card
  hostRec.acBalance = 20_000;
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'craft',
        options: [{ name: 'forge', type: 1, options: [{ name: 'recipe', value: 'elite-pack' }] }],
      },
      user: host,
    },
    'https://ascendx.app',
  );
  assert.equal(hostRec.packsOwned['elite'], 1);

  const starterUid = hostRec.cards[0].uid;
  hostRec.cards[0].locked = false;
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'craft',
        options: [
          {
            name: 'forge',
            type: 1,
            options: [
              { name: 'recipe', value: 'shiny-upgrade' },
              { name: 'card', value: starterUid },
            ],
          },
        ],
      },
      user: host,
    },
    'https://ascendx.app',
  );
  assert.equal(hostRec.cards[0].finishName, 'Shiny');
  assert.equal(hostRec.cards[0].locked, true);
  assert.equal(hostRec.craftsCompleted, 2);

  // Custom collector album
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'album', options: [{ name: 'create', type: 1, options: [{ name: 'name', value: 'Moon Favorites' }] }] },
      user: host,
    },
    'https://ascendx.app',
  );
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'album',
        options: [
          {
            name: 'add',
            type: 1,
            options: [
              { name: 'album', value: 'Moon Favorites' },
              { name: 'card', value: starterUid },
            ],
          },
        ],
      },
      user: host,
    },
    'https://ascendx.app',
  );
  assert.deepEqual(hostRec.albums['moon favorites'].cardUids, [starterUid]);

  // Interactive Giveaway: start -> button entry -> non-host rejected -> host end draws winner
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'giveaway',
        options: [
          {
            name: 'start',
            type: 1,
            options: [
              { name: 'prize', value: '5,000 AC Bundle' },
              { name: 'minutes', value: 30 },
              { name: 'winners', value: 1 },
            ],
          },
        ],
      },
      user: host,
    },
    'https://ascendx.app',
  );
  const gwId = Object.keys(getBotState().giveaways)[0];
  assert.ok(gwId);

  const enterRes = handleDiscordInteraction(
    { type: 3, data: { custom_id: `ax:giveaway:enter:${gwId}` }, user: guest },
    'https://ascendx.app',
  );
  assert.equal(enterRes.body.type, 7);
  assert.equal(getBotState().giveaways[gwId].entrants['u-guest'], 'AyaFan');

  // Non-host cannot end giveaway
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'giveaway', options: [{ name: 'end', type: 1, options: [{ name: 'id', value: gwId }] }] },
      user: guest,
    },
    'https://ascendx.app',
  );
  assert.equal(getBotState().giveaways[gwId].ended, false);

  // Host ends giveaway and draws AyaFan
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'giveaway', options: [{ name: 'end', type: 1, options: [{ name: 'id', value: gwId }] }] },
      user: host,
    },
    'https://ascendx.app',
    () => 0,
  );
  assert.equal(getBotState().giveaways[gwId].ended, true);
  assert.deepEqual(getBotState().giveaways[gwId].winners, ['AyaFan']);

  // Goals auto-complete +200 AC
  const acBeforeGoal = hostRec.acBalance;
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'goals',
        options: [
          {
            name: 'add',
            type: 1,
            options: [
              { name: 'metric', value: 'cards' },
              { name: 'target', value: 1 },
            ],
          },
        ],
      },
      user: host,
    },
    'https://ascendx.app',
  );
  assert.equal(hostRec.goals[0].completed, true);
  assert.equal(hostRec.acBalance, acBeforeGoal + 200);

  // Birthday validation + save
  handleDiscordInteraction(
    { type: 2, data: { name: 'birthday', options: [{ name: 'set', type: 1, options: [{ name: 'date', value: '13-99' }] }] }, user: host },
    'https://ascendx.app',
  );
  assert.equal(hostRec.birthday, '');
  handleDiscordInteraction(
    { type: 2, data: { name: 'birthday', options: [{ name: 'set', type: 1, options: [{ name: 'date', value: '04-18' }] }] }, user: host },
    'https://ascendx.app',
  );
  assert.equal(hostRec.birthday, '04-18');

  // Custom command create + run
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'customcommand',
        options: [
          {
            name: 'create',
            type: 1,
            options: [
              { name: 'key', value: 'rules' },
              { name: 'reply', value: 'Be kind and Rise Above!' },
            ],
          },
        ],
      },
      user: host,
    },
    'https://ascendx.app',
  );
  const ccRun = handleDiscordInteraction(
    { type: 2, data: { name: 'customcommand', options: [{ name: 'run', type: 1, options: [{ name: 'key', value: 'rules' }] }] }, user: guest },
    'https://ascendx.app',
  );
  assert.equal(ccRun.status, 200);
  assert.equal(getBotState().customCommands['rules'].uses, 1);

  // Museum & Passport smoke checks
  const museum = handleDiscordInteraction({ type: 2, data: { name: 'museum' }, user: host }, 'https://ascendx.app');
  const passport = handleDiscordInteraction({ type: 2, data: { name: 'passport' }, user: host }, 'https://ascendx.app');
  const invite = handleDiscordInteraction({ type: 2, data: { name: 'invite' }, user: host }, 'https://ascendx.app');
  assert.equal(museum.status, 200);
  assert.equal(passport.status, 200);
  assert.equal(invite.status, 200);
});

test('ASCENDX_SLASH_COMMANDS conforms strictly to Discord Application Command schema rules', () => {
  assert.ok(ASCENDX_SLASH_COMMANDS.length >= 70 && ASCENDX_SLASH_COMMANDS.length <= 100);
  const seen = new Set<string>();
  for (const cmd of ASCENDX_SLASH_COMMANDS) {
    assert.match(cmd.name, /^[a-z0-9_-]{1,32}$/);
    assert.ok(!seen.has(cmd.name), `Duplicate command name: ${cmd.name}`);
    seen.add(cmd.name);
    assert.ok(cmd.description.length >= 1 && cmd.description.length <= 100, `Bad desc on /${cmd.name}`);

    if (cmd.options) {
      assert.ok(cmd.options.length <= 25, `Too many options on /${cmd.name}`);
      const hasSub = cmd.options.some((o) => o.type === 1);
      const hasNonSub = cmd.options.some((o) => o.type !== 1);
      assert.ok(!(hasSub && hasNonSub), `Mixed subcommands and options on /${cmd.name}`);
      for (const opt of cmd.options) {
        assert.match(opt.name, /^[a-z0-9_-]{1,32}$/);
        assert.ok(opt.description.length >= 1 && opt.description.length <= 100);
        if (opt.choices) {
          assert.ok(opt.choices.length <= 25, `Too many choices on /${cmd.name} ${opt.name}`);
        }
        if (opt.options) {
          assert.ok(opt.options.length <= 25, `Too many sub-options on /${cmd.name} ${opt.name}`);
          for (const subOpt of opt.options) {
            assert.match(subOpt.name, /^[a-z0-9_-]{1,32}$/);
            assert.ok(subOpt.description.length >= 1 && subOpt.description.length <= 100);
          }
        }
      }
    }
  }
});

test('Discord Gateway reports unconfigured cleanly when DISCORD_BOT_TOKEN is absent', async () => {
  const prev = process.env['DISCORD_BOT_TOKEN'];
  delete process.env['DISCORD_BOT_TOKEN'];
  try {
    const initial = getGatewayBotStatus();
    assert.equal(initial.status, 'unconfigured');
    assert.equal(initial.botTag, null);
    assert.equal(initial.guildCount, 0);
    assert.equal(initial.prefix, 'ax<');

    const attempted = await startDiscordGatewayBot(true);
    assert.equal(attempted.status, 'unconfigured');
  } finally {
    if (prev !== undefined) process.env['DISCORD_BOT_TOKEN'] = prev;
  }
});

test('parseDiscordBotToken sanitizes quotes, prefixes, newlines, and zero-width chars and rejects non-ASCII tokens safely', async () => {
  assert.deepEqual(parseDiscordBotToken(undefined), {
    rawPresent: false,
    token: null,
    reason: null,
  });

  assert.equal(
    parseDiscordBotToken('  "Bot MTIzNDU2.abcDEF.\u200Bxyz_789\r\n"  ').token,
    'MTIzNDU2.abcDEF.xyz_789',
  );
  assert.equal(
    parseDiscordBotToken('DISCORD_BOT_TOKEN=“MTIzNDU2.abcDEF.xyz-789”').token,
    'MTIzNDU2.abcDEF.xyz-789',
  );

  const masked = parseDiscordBotToken('••••••••••••••');
  assert.equal(masked.rawPresent, true);
  assert.equal(masked.token, null);
  assert.match(masked.reason ?? '', /invalid or non-ASCII/i);

  const placeholder = parseDiscordBotToken('MY_DISCORD_BOT_TOKEN');
  assert.equal(placeholder.rawPresent, true);
  assert.equal(placeholder.token, null);
  assert.match(placeholder.reason ?? '', /placeholder/i);

  const prev = process.env['DISCORD_BOT_TOKEN'];
  process.env['DISCORD_BOT_TOKEN'] = '••••••••••••••';
  try {
    const status = await startDiscordGatewayBot(true);
    assert.equal(status.status, 'error');
    assert.match(status.lastError ?? '', /invalid or non-ASCII/i);
  } finally {
    if (prev !== undefined) process.env['DISCORD_BOT_TOKEN'] = prev;
    else delete process.env['DISCORD_BOT_TOKEN'];
  }
});

test('ax< prefix parser handles commands, aliases, quotes, fuzzy choices, mentions, custom commands, and ignores non-commands', () => {
  resetBotStoreForTests();
  const author = { id: 'u-pfx', username: 'MayurPrefix', global_name: 'MayurPrefix' };

  // Ignores regular chat and heart emoticon ax<3
  assert.equal(parsePrefixMessage('hello everyone', { author }), null);
  assert.equal(parsePrefixMessage('ax<3 love this bot', { author }), null);

  // Bare ax< opens interactive /help
  const bare = parsePrefixMessage('ax<', { author });
  assert.equal(bare?.commandName, 'help');

  // Case-insensitive + optional space + command lookup: `AX< help battle`
  const helpLookup = parsePrefixMessage('AX< help battle', { author });
  assert.ok(helpLookup);
  const helpRes = handleDiscordInteraction(helpLookup.payload, 'https://ascendx.app');
  const helpData = helpRes.body.data as { embeds: Array<{ title: string }> };
  assert.ok(helpData.embeds[0].title.includes('/battle'));

  // Alias + fuzzy choice: `ax<p mythic` runs /pull crate:mythic (costs 9,500 AC)
  const pfxPlayer = getOrCreatePlayer(author.id, author.username, author.global_name).player;
  pfxPlayer.acBalance = 20_000;
  const pullParsed = parsePrefixMessage('ax<p mythic', { author });
  assert.ok(pullParsed);
  const pullRes = handleDiscordInteraction(pullParsed.payload, 'https://ascendx.app', () => 0.15);
  assert.equal(pullRes.status, 200);
  assert.equal(getBotState().players['u-pfx'].acBalance, 20_000 - 9_500);

  // Quoted multi-word args + integer parsing: `ax<giveaway start "5,000 AC" 45 2`
  const gwParsed = parsePrefixMessage('ax<giveaway start "5,000 AC" 45 2', { author });
  assert.ok(gwParsed);
  handleDiscordInteraction(gwParsed.payload, 'https://ascendx.app');
  const gw = Object.values(getBotState().giveaways)[0];
  assert.equal(gw.prize, '5,000 AC');
  assert.equal(gw.winnersCount, 2);

  // Trailing multi-word string without quotes: `ax<remind create 30 Claim my daily reward`
  const remParsed = parsePrefixMessage('ax<remind create 30 Claim my daily reward', { author });
  assert.ok(remParsed);
  handleDiscordInteraction(remParsed.payload, 'https://ascendx.app');
  assert.equal(getBotState().players['u-pfx'].reminders[0].note, 'Claim my daily reward');

  // Mention resolution: `ax<battle fight <@999888777666555444>`
  const battleParsed = parsePrefixMessage('ax<battle fight <@999888777666555444>', {
    author,
    mentionedUsers: {
      '999888777666555444': { id: '999888777666555444', username: 'RivalZero', global_name: 'RivalZero' },
    },
  });
  assert.ok(battleParsed);
  const battleRes = handleDiscordInteraction(battleParsed.payload, 'https://ascendx.app', () => 0.5);
  const battleEmbed = (battleRes.body.data as { embeds: Array<{ title: string }> }).embeds[0];
  assert.ok(battleEmbed.title.includes('RivalZero'));

  // Custom command shortcut: create `ax<cc create hello Welcome to AscendX!` -> run `ax<hello`
  const ccCreate = parsePrefixMessage('ax<cc create hello Welcome to AscendX!', { author });
  assert.ok(ccCreate);
  handleDiscordInteraction(ccCreate.payload, 'https://ascendx.app');
  const ccShortcut = parsePrefixMessage('ax<hello', { author });
  assert.equal(ccShortcut?.commandName, 'customcommand');
  const ccRes = handleDiscordInteraction(ccShortcut!.payload, 'https://ascendx.app');
  const ccEmbed = (ccRes.body.data as { embeds: Array<{ description: string }> }).embeds[0];
  assert.equal(ccEmbed.description, 'Welcome to AscendX!');
});

test('Phase 3: multi-owner authorization, guild admin bitfields, server-specific prefix, aliases, commandsettings, ignored channels, levelroles & XP admin', () => {
  resetBotStoreForTests();
  const prevOwners = process.env['DISCORD_OWNER_IDS'];
  process.env['DISCORD_OWNER_IDS'] = '111111111111111111, 222222222222222222';

  try {
    // Built-in owner 767746921565519893 + env owner IDs authorized; non-owner rejected
    assert.deepEqual(getConfiguredOwnerIds(), [
      '767746921565519893',
      '111111111111111111',
      '222222222222222222',
    ]);
    assert.equal(isBotOwner('767746921565519893'), true);
    assert.equal(isBotOwner('111111111111111111'), true);
    assert.equal(isBotOwner('222222222222222222'), true);
    assert.equal(isBotOwner('333333333333333333'), false);

    // Discord permission bitfields (MANAGE_GUILD = 0x20 = 32, ADMINISTRATOR = 0x8 = 8)
    assert.equal(hasGuildAdminPermission('32'), true);
    assert.equal(hasGuildAdminPermission('8'), true);
    assert.equal(hasGuildAdminPermission('0'), false);
    assert.equal(canManageGuild('222222222222222222', '0'), true);
    assert.equal(canManageGuild('333333333333333333', '0'), false);

    const adminUser = { id: 'admin-1', username: 'GuildAdmin', global_name: 'GuildAdmin' };
    const regularUser = { id: 'member-1', username: 'RegularPlayer', global_name: 'RegularPlayer' };
    const ownerTwo = { id: '222222222222222222', username: 'CoOwner', global_name: 'CoOwner' };

    // Regular member blocked from changing server prefix
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'prefix', options: [{ name: 'set', type: 1, options: [{ name: 'prefix', value: '!ax' }] }] },
        member: { user: regularUser, permissions: '0' },
        user: regularUser,
      },
      'https://ascendx.app',
    );
    assert.equal(getOrCreateGuildConfig('guild-A').prefix, 'ax<');

    // Guild Admin changes guild-A prefix to '!ax' while guild-B stays 'ax<'
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'prefix', options: [{ name: 'set', type: 1, options: [{ name: 'prefix', value: '!ax' }] }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    assert.equal(getOrCreateGuildConfig('guild-A').prefix, '!ax');
    assert.equal(getOrCreateGuildConfig('guild-B').prefix, 'ax<');

    // Server-specific prefix parsing works independently per guild
    const guildAConfig = getOrCreateGuildConfig('guild-A');
    const guildBConfig = getOrCreateGuildConfig('guild-B');
    assert.equal(parsePrefixMessage('ax<daily', { author: regularUser, guildPrefix: guildAConfig.prefix }), null);
    assert.equal(parsePrefixMessage('!ax daily', { author: regularUser, guildPrefix: guildAConfig.prefix })?.commandName, 'daily');
    assert.equal(parsePrefixMessage('ax<daily', { author: regularUser, guildPrefix: guildBConfig.prefix })?.commandName, 'daily');

    // Per-guild custom alias expansion (`!ax gacha` -> `/pull crate:mythic`)
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: {
          name: 'aliases',
          options: [
            {
              name: 'add',
              type: 1,
              options: [
                { name: 'key', value: 'gacha' },
                { name: 'value', value: 'pull mythic' },
              ],
            },
          ],
        },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    const aliasParsed = parsePrefixMessage('!ax gacha', {
      author: regularUser,
      guildPrefix: guildAConfig.prefix,
      guildAliases: guildAConfig.aliases,
      guildId: 'guild-A',
    });
    assert.equal(aliasParsed?.commandName, 'pull');
    assert.equal(aliasParsed?.payload.data?.options?.[0]?.value, 'mythic');

    // Disable command & custom cooldown enforcement for non-admins
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'commandsettings', options: [{ name: 'disable', type: 1, options: [{ name: 'key', value: 'pull' }] }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    const blockedPull = handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'pull' },
        member: { user: regularUser, permissions: '0' },
        user: regularUser,
      },
      'https://ascendx.app',
    );
    const blockedEmbed = (blockedPull.body.data as { embeds: Array<{ title: string }> }).embeds[0];
    assert.ok(blockedEmbed.title.includes('Disabled'));

    // Re-enable pull and set 30s cooldown on ping -> 1st run succeeds, 2nd run blocked by cooldown
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'commandsettings', options: [{ name: 'enable', type: 1, options: [{ name: 'key', value: 'pull' }] }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: {
          name: 'commandsettings',
          options: [
            {
              name: 'set',
              type: 1,
              options: [
                { name: 'key', value: 'ping' },
                { name: 'seconds', value: 30 },
              ],
            },
          ],
        },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    const ping1 = handleDiscordInteraction(
      { type: 2, guild_id: 'guild-A', data: { name: 'ping' }, member: { user: regularUser, permissions: '0' }, user: regularUser },
      'https://ascendx.app',
    );
    const ping2 = handleDiscordInteraction(
      { type: 2, guild_id: 'guild-A', data: { name: 'ping' }, member: { user: regularUser, permissions: '0' }, user: regularUser },
      'https://ascendx.app',
    );
    assert.ok((ping1.body.data as { embeds: Array<{ title: string }> }).embeds[0].title.includes('Online'));
    assert.ok((ping2.body.data as { embeds: Array<{ title: string }> }).embeds[0].title.includes('Cooldown'));

    // Ignored channel blocks regular users while admins bypass
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'ignore', options: [{ name: 'channel', type: 1, options: [{ name: 'channel', value: 'chan-muted' }] }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    const ignoredRes = handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        channel_id: 'chan-muted',
        data: { name: 'balance' },
        member: { user: regularUser, permissions: '0' },
        user: regularUser,
      },
      'https://ascendx.app',
    );
    assert.ok((ignoredRes.body.data as { embeds: Array<{ title: string }> }).embeds[0].title.includes('Ignored'));

    // Welcome, Level Roles, XP Multiplier, and Owner Grant AC (Owner 2 authorized; non-owner blocked)
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'levelroles', options: [{ name: 'add', type: 1, options: [{ name: 'level', value: 15 }, { name: 'role', value: 'Moon Knight' }] }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    assert.equal(getOrCreateGuildConfig('guild-A').levelRoles['15'], 'Moon Knight');

    const beforeOwnerGrant = getBotState().players['member-1'].acBalance;
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: {
          name: 'owner',
          options: [
            {
              name: 'grant_ac',
              type: 1,
              options: [
                { name: 'user', value: 'member-1' },
                { name: 'amount', value: 5000 },
              ],
            },
          ],
          resolved: { users: { 'member-1': regularUser } },
        },
        user: ownerTwo,
      },
      'https://ascendx.app',
    );
    assert.equal(getBotState().players['member-1'].acBalance, beforeOwnerGrant + 5000);

    // Prefix reset restores ax<
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: 'guild-A',
        data: { name: 'prefix', options: [{ name: 'reset', type: 1 }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    assert.equal(getOrCreateGuildConfig('guild-A').prefix, 'ax<');
  } finally {
    if (prevOwners !== undefined) process.env['DISCORD_OWNER_IDS'] = prevOwners;
    else delete process.env['DISCORD_OWNER_IDS'];
  }
});

test('Phase 4: rivals, friends, wishlist, showcase, activity heatmap, rewind, info encyclopedia, privacy & confirmed data deletion', () => {
  resetBotStoreForTests();
  const alice = { id: 'p4-alice', username: 'AliceMoon', global_name: 'AliceMoon' };
  const bob = { id: 'p4-bob', username: 'BobEclipse', global_name: 'BobEclipse' };

  // Friend request -> accept
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'friend',
        options: [{ name: 'request', type: 1, options: [{ name: 'user', value: bob.id }] }],
        resolved: { users: { [bob.id]: bob } },
      },
      user: alice,
    },
    'https://ascendx.app',
  );
  assert.ok(getBotState().players[bob.id].friendRequestsIn.includes(alice.id));

  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'friend',
        options: [{ name: 'accept', type: 1, options: [{ name: 'user', value: alice.id }] }],
        resolved: { users: { [alice.id]: alice } },
      },
      user: bob,
    },
    'https://ascendx.app',
  );
  assert.ok(getBotState().players[alice.id].friends.includes(bob.id));
  assert.ok(getBotState().players[bob.id].friends.includes(alice.id));

  // Rival request -> accept -> compare
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'rival',
        options: [{ name: 'request', type: 1, options: [{ name: 'user', value: bob.id }] }],
        resolved: { users: { [bob.id]: bob } },
      },
      user: alice,
    },
    'https://ascendx.app',
  );
  handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'rival',
        options: [{ name: 'accept', type: 1, options: [{ name: 'user', value: alice.id }] }],
        resolved: { users: { [alice.id]: alice } },
      },
      user: bob,
    },
    'https://ascendx.app',
  );
  assert.ok(getBotState().players[alice.id].rivals.includes(bob.id));
  const rivalCompare = handleDiscordInteraction(
    {
      type: 2,
      data: {
        name: 'rival',
        options: [{ name: 'compare', type: 1, options: [{ name: 'user', value: bob.id }] }],
        resolved: { users: { [bob.id]: bob } },
      },
      user: alice,
    },
    'https://ascendx.app',
  );
  assert.ok((rivalCompare.body.data as { embeds: Array<{ title: string }> }).embeds[0].title.includes('Rival Showdown'));

  // Wishlist add & favourite
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'wishlist', options: [{ name: 'add', type: 1, options: [{ name: 'card', value: 'Mizuki' }] }] },
      user: alice,
    },
    'https://ascendx.app',
  );
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'wishlist', options: [{ name: 'favourite', type: 1, options: [{ name: 'card', value: 'Mizuki' }] }] },
      user: alice,
    },
    'https://ascendx.app',
  );
  assert.ok(getBotState().players[alice.id].wishlist.includes('mizuki'));
  assert.equal(getBotState().players[alice.id].favouriteWishlistId, 'mizuki');

  // Showcase set & note
  const aliceStarterUid = getBotState().players[alice.id].cards[0].uid;
  handleDiscordInteraction(
    {
      type: 2,
      data: { name: 'showcase', options: [{ name: 'set', type: 1, options: [{ name: 'slot', value: 1 }, { name: 'card', value: aliceStarterUid }] }] },
      user: alice,
    },
    'https://ascendx.app',
  );
  assert.equal(getBotState().players[alice.id].showcase[0], aliceStarterUid);

  // Activity heatmap, Rewind, Hall of Fame, Info encyclopedia & Privacy toggle
  const heatmap = handleDiscordInteraction({ type: 2, data: { name: 'activity' }, user: alice }, 'https://ascendx.app');
  const rewind = handleDiscordInteraction({ type: 2, data: { name: 'rewind' }, user: alice }, 'https://ascendx.app');
  const hof = handleDiscordInteraction({ type: 2, data: { name: 'halloffame' }, user: alice }, 'https://ascendx.app');
  const infoRes = handleDiscordInteraction(
    { type: 2, data: { name: 'info', options: [{ name: 'topic', value: 'rarity' }] }, user: alice },
    'https://ascendx.app',
  );
  assert.equal(heatmap.status, 200);
  assert.equal(rewind.status, 200);
  assert.equal(hof.status, 200);
  assert.ok((infoRes.body.data as { embeds: Array<{ title: string }> }).embeds[0].title.includes('Rarity'));

  handleDiscordInteraction(
    { type: 2, data: { name: 'privacy', options: [{ name: 'visibility', type: 1, options: [{ name: 'mode', value: 'private' }] }] }, user: alice },
    'https://ascendx.app',
  );
  assert.equal(getBotState().players[alice.id].privacyPublic, false);

  // Data export + unconfirmed delete rejected + confirmed DELETE erases record
  const exportRes = handleDiscordInteraction(
    { type: 2, data: { name: 'data', options: [{ name: 'export', type: 1 }] }, user: alice },
    'https://ascendx.app',
  );
  assert.equal(exportRes.status, 200);

  handleDiscordInteraction(
    { type: 2, data: { name: 'data', options: [{ name: 'delete', type: 1, options: [{ name: 'confirm', value: 'NO' }] }] }, user: alice },
    'https://ascendx.app',
  );
  assert.ok(getBotState().players[alice.id]);

  handleDiscordInteraction(
    { type: 2, data: { name: 'data', options: [{ name: 'delete', type: 1, options: [{ name: 'confirm', value: 'DELETE' }] }] }, user: alice },
    'https://ascendx.app',
  );
  assert.equal(getBotState().players[alice.id], undefined);
});

test('botCardRenderer generates valid PNG Profile & Rank cards and resolves local /assets/aistudio URLs to Discord attachments', async () => {
  resetBotStoreForTests();
  const user = { id: 'render-u1', username: 'thekinggod', global_name: 'thekinggod' };
  const profileRes = handleDiscordInteraction({ type: 2, data: { name: 'profile' }, user }, 'https://ascendx.app');
  const rankRes = handleDiscordInteraction({ type: 2, data: { name: 'rank' }, user }, 'https://ascendx.app');

  assert.deepEqual(profileRes.renderHint, { kind: 'profile', targetUserId: 'render-u1' });
  assert.deepEqual(rankRes.renderHint, { kind: 'rank', targetUserId: 'render-u1' });

  const player = getBotState().players['render-u1'];
  player.equipped.background = 'frost-background';
  player.equipped.banner = 'eclipse-banner';
  player.equipped.effect = 'sakura-petals';

  const profilePng = await renderProfileCardPng(player);
  const rankPng = await renderRankCardPng(player);

  // PNG magic header: 89 50 4E 47 0D 0A 1A 0A
  assert.equal(profilePng.subarray(0, 4).toString('hex'), '89504e47');
  assert.equal(rankPng.subarray(0, 4).toString('hex'), '89504e47');
  assert.ok(profilePng.byteLength > 20_000, 'Profile PNG should contain rendered artwork & layers');
  assert.ok(rankPng.byteLength > 15_000, 'Rank PNG should contain rendered rank emblem & ladder');

  // Verify local asset URL rewriting to attachment://
  const embeds = (profileRes.body.data as { embeds: Array<Record<string, unknown>> }).embeds;
  const resolved = resolveEmbedLocalAssets(embeds);
  assert.ok(resolved.files.length >= 1);
  assert.ok(String((resolved.embeds[0].thumbnail as { url?: string })?.url).startsWith('attachment://'));
});

test('Live chat XP system awards XP, enforces cooldowns, honors ignored channels/roles, applies server & role multipliers, and updates Profile/Rank banners dynamically', async () => {
  resetBotStoreForTests();
  const guildId = 'guild-xp-live';
  const guild = getOrCreateGuildConfig(guildId);
  const t0 = 1_700_000_000_000;

  // 1. First chat message grants XP (starting cleanly from 0)
  const msg1 = awardMessageXp({
    userId: 'xp-u1',
    username: 'ChatHero',
    displayName: 'ChatHero',
    guildId,
    channelId: 'general',
    now: t0,
    rng: () => 0.5,
  });
  assert.equal(msg1.awarded, true);
  assert.ok((msg1.xpAdded ?? 0) >= 20 && (msg1.xpAdded ?? 0) <= 35);
  assert.equal(getBotState().players['xp-u1'].xp, msg1.xpAdded);

  // 2. Immediate second message blocked by cooldown
  const msg2 = awardMessageXp({
    userId: 'xp-u1',
    username: 'ChatHero',
    guildId,
    channelId: 'general',
    now: t0 + 2_000,
    rng: () => 0.5,
  });
  assert.equal(msg2.awarded, false);
  assert.equal(msg2.reason, 'cooldown');

  // 3. Ignored channel & ignored role skip XP
  guild.ignoredChannels.push('spam-chan');
  guild.ignoredRoles.push('muted');
  const ignoredCh = awardMessageXp({
    userId: 'xp-u1',
    username: 'ChatHero',
    guildId,
    channelId: 'spam-chan',
    now: t0 + MESSAGE_XP_COOLDOWN_MS + 100,
  });
  assert.equal(ignoredCh.awarded, false);
  assert.equal(ignoredCh.reason, 'ignored_channel');

  const ignoredRole = awardMessageXp({
    userId: 'xp-u1',
    username: 'ChatHero',
    guildId,
    channelId: 'general',
    roleNames: ['Muted'],
    now: t0 + MESSAGE_XP_COOLDOWN_MS + 100,
  });
  assert.equal(ignoredRole.awarded, false);
  assert.equal(ignoredRole.reason, 'ignored_role');

  // 4. Server 2x multiplier + Role 1.5x booster stacks to 3x chat XP after cooldown expires
  guild.xpMultiplier = 2;
  guild.roleXpMultipliers['booster'] = 1.5;
  const xpBeforeBoost = getBotState().players['xp-u1'].xp;
  const msg3 = awardMessageXp({
    userId: 'xp-u1',
    username: 'ChatHero',
    guildId,
    channelId: 'general',
    roleNames: ['Booster'],
    now: t0 + MESSAGE_XP_COOLDOWN_MS + 500,
    rng: () => 0, // base = 20 -> 20 * 3 = 60 XP
  });
  assert.equal(msg3.awarded, true);
  assert.equal(msg3.xpAdded, 60);
  assert.equal(getBotState().players['xp-u1'].xp, xpBeforeBoost + 60);

  // 5. Gameplay commands (/daily) also respect guild.xpMultiplier (2x)
  const xpBeforeDaily = getBotState().players['xp-u1'].xp;
  handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      data: { name: 'daily' },
      user: { id: 'xp-u1', username: 'ChatHero', global_name: 'ChatHero' },
    },
    'https://ascendx.app',
  );
  // Daily base is 150 on day-1 streak (0 streak bonus) -> 2x guild multiplier = 300 XP
  assert.equal(getBotState().players['xp-u1'].xp, xpBeforeDaily + 300);

  // 6. Prefix `ax<xp` shows live XP to regular user, and `ax<xp set @user 2250` works with @mention before amount
  const admin = { id: 'xp-admin', username: 'ServerMod', global_name: 'ServerMod' };
  const targetRef = { id: 'xp-u1', username: 'ChatHero', global_name: 'ChatHero' };

  const viewParsed = parsePrefixMessage('ax<xp', { author: targetRef, guildId });
  assert.ok(viewParsed);
  const viewRes = handleDiscordInteraction(viewParsed.payload, 'https://ascendx.app');
  const viewEmbed = (viewRes.body.data as { embeds: Array<{ title: string; description: string }> }).embeds[0];
  assert.ok(viewEmbed.title.includes('XP Progress'));

  const setParsed = parsePrefixMessage('ax<xp set <@123456789012345678> 2250', {
    author: admin,
    guildId,
    memberPermissions: '32',
    mentionedUsers: {
      '123456789012345678': { id: '123456789012345678', username: 'BronzeAce', global_name: 'BronzeAce' },
    },
  });
  assert.ok(setParsed);
  handleDiscordInteraction(setParsed.payload, 'https://ascendx.app');
  const bronzePlayer = getBotState().players['123456789012345678'];
  assert.equal(bronzePlayer.xp, 2250);
  assert.equal(bronzePlayer.level, 5);
  assert.equal(bronzePlayer.division, 'Bronze');

  // 7. Upgraded Level-Up Embed announcement (normal level-up + Bronze Division Promotion + bonus AC + badge thumbnail)
  const lvlPlayer = getBotState().players['xp-u1'];
  lvlPlayer.xp = 1990; // 10 XP away from Lv.5 Bronze Division Promotion!
  lvlPlayer.level = 4;
  lvlPlayer.division = 'Rookie';
  guild.levelRoles['5'] = 'Bronze Vanguard';
  const promoRes = awardMessageXp({
    userId: 'xp-u1',
    username: 'ChatHero',
    displayName: 'ChatHero',
    guildId,
    channelId: 'general',
    now: t0 + MESSAGE_XP_COOLDOWN_MS * 3,
    rng: () => 0.5,
  });
  assert.equal(promoRes.leveledUp, true);
  assert.equal(promoRes.newLevel, 5);
  assert.equal(promoRes.newDivision, 'Bronze');
  assert.ok((promoRes.levelUpBonusAc ?? 0) >= 200, 'Division promotion should grant level-up + division bonus AC');
  assert.ok(promoRes.announcementEmbed, 'Level-up should include rich division-themed embed');
  assert.ok(promoRes.announcementEmbed!.title.includes('DIVISION PROMOTION'));
  assert.ok(promoRes.announcementEmbed!.description.includes('Bronze Vanguard'));
  assert.ok(promoRes.announcementEmbed!.description.includes('▰') || promoRes.announcementEmbed!.description.includes('▱'));
  const resolvedLvl = resolveEmbedLocalAssets([
    promoRes.announcementEmbed as unknown as Record<string, unknown>,
  ]);
  assert.equal(resolvedLvl.files.length, 1, 'Division badge thumbnail should resolve to a Discord file attachment');

  // 8. Profile & Rank PNG cards visibly change when XP updates (not fixed!)
  const p = getBotState().players['xp-u1'];
  p.xp = 0;
  const profZero = await renderProfileCardPng(p);
  const rankZero = await renderRankCardPng(p);

  p.xp = 2350; // Lv.5 Bronze (350 / 500 XP = 70%)
  const profBronze = await renderProfileCardPng(p);
  const rankBronze = await renderRankCardPng(p);

  assert.equal(profZero.subarray(0, 4).toString('hex'), '89504e47');
  assert.equal(profBronze.subarray(0, 4).toString('hex'), '89504e47');
  assert.equal(rankZero.subarray(0, 4).toString('hex'), '89504e47');
  assert.equal(rankBronze.subarray(0, 4).toString('hex'), '89504e47');
  assert.notEqual(profZero.equals(profBronze), true, 'Profile PNG must visually update as XP changes');
  assert.notEqual(rankZero.equals(rankBronze), true, 'Rank PNG must visually update as XP changes');
});

test('Upgraded Leaderboard system: local vs global separation, 5 metrics, pagination, interactive buttons, Local & Support-Server Global channels, and PNG rendering', async () => {
  resetBotStoreForTests();
  const prevSupport = process.env['DISCORD_SUPPORT_GUILD_ID'];
  const prevOwners = process.env['DISCORD_OWNER_IDS'];
  process.env['DISCORD_OWNER_IDS'] = '999000111222333444';

  try {
    const guildA = 'guild-alpha-111';
    const guildB = 'guild-beta-222';
    const supportGuild = 'guild-support-777';

    // Seed 12 players across two servers to test local separation + pagination + podium + requester gap
    for (let i = 1; i <= 12; i++) {
      const uid = `lb-user-${i}`;
      const isGuildA = i <= 11;
      const gId = isGuildA ? guildA : guildB;
      const gName = isGuildA ? 'Miss Goku Gaming' : 'Shadow Realm';
      const user = { id: uid, username: `Player${i}`, global_name: `Ascender ${i}` };
      handleDiscordInteraction(
        { type: 2, guild_id: gId, guild_name: gName, data: { name: 'profile' }, user },
        'https://ascendx.app',
      );
      const p = getBotState().players[uid];
      p.xp = i * 1_000;
      p.guildXp[gId] = i * 500;
      p.acBalance = (13 - i) * 5_000;
      p.battleRating = 1000 + i * 45;
      p.battleWins = i * 2;
      p.battleLosses = 1;
      recordPlayerGuildMembership(p, gId, gName);
    }

    // Create a clan for clan leaderboard coverage
    const clanLead = { id: 'lb-user-1', username: 'Player1', global_name: 'Ascender 1' };
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildA,
        guild_name: 'Miss Goku Gaming',
        data: {
          name: 'clan',
          options: [
            {
              name: 'create',
              type: 1,
              options: [
                { name: 'name', value: 'Starlight Vanguard' },
                { name: 'tag', value: 'STAR' },
              ],
            },
          ],
        },
        user: clanLead,
      },
      'https://ascendx.app',
    );

    // 1. Local snapshot only includes guildA's 11 players and ranks by server-specific guildXp
    const localPage1 = getLeaderboardSnapshot({
      scope: 'local',
      metric: 'xp',
      guildId: guildA,
      guildName: 'Miss Goku Gaming',
      page: 1,
      pageSize: 10,
      requesterId: 'lb-user-1',
    });
    assert.equal(localPage1.scope, 'local');
    assert.equal(localPage1.totalEntries, 11);
    assert.equal(localPage1.totalPages, 2);
    assert.equal(localPage1.entries.length, 10);
    assert.equal(localPage1.entries[0].id, 'lb-user-11');
    assert.equal(localPage1.entries[0].primaryValue, 5_500);
    assert.equal(localPage1.requesterEntry?.rank, 11);
    assert.equal(localPage1.gapToNextRank, 500);

    // Page 2 returns the 11th player cleanly
    const localPage2 = getLeaderboardSnapshot({
      scope: 'local',
      metric: 'xp',
      guildId: guildA,
      page: 2,
      pageSize: 10,
      requesterId: 'lb-user-1',
    });
    assert.equal(localPage2.entries.length, 1);
    assert.equal(localPage2.entries[0].rank, 11);
    assert.equal(localPage2.entries[0].id, 'lb-user-1');

    // 2. Global snapshot includes guildB's #1 player (lb-user-12 with 12,000 global XP)
    const globalXp = getLeaderboardSnapshot({
      scope: 'global',
      metric: 'xp',
      page: 1,
      pageSize: 10,
      requesterId: 'lb-user-11',
    });
    assert.equal(globalXp.scope, 'global');
    assert.equal(globalXp.totalEntries, 12);
    assert.equal(globalXp.entries[0].id, 'lb-user-12');
    assert.equal(globalXp.entries[0].primaryValue, 12_000);
    assert.equal(globalXp.requesterEntry?.rank, 2);
    assert.equal(globalXp.gapToNextRank, 1_000);

    // 3. All 5 metrics work cleanly (coins, cards, battle, clans)
    // lb-user-1 started at 60,000 AC and spent 12,000 AC founding a clan (leaving 48,000 AC),
    // so lb-user-2 (55,000 AC) leads the coins leaderboard.
    const globalCoins = getLeaderboardSnapshot({ scope: 'global', metric: 'coins', page: 1 });
    assert.equal(globalCoins.entries[0].id, 'lb-user-2');
    const globalBattle = getLeaderboardSnapshot({ scope: 'global', metric: 'battle', page: 1 });
    assert.equal(globalBattle.entries[0].id, 'lb-user-12');
    const globalCards = getLeaderboardSnapshot({ scope: 'global', metric: 'cards', page: 1 });
    assert.ok(globalCards.totalEntries >= 12);
    const localClans = getLeaderboardSnapshot({ scope: 'local', metric: 'clans', guildId: guildA, page: 1 });
    assert.equal(localClans.totalEntries, 1);
    assert.ok(localClans.entries[0].name.includes('Starlight Vanguard'));

    // 4. Slash & Prefix commands (/leaderboard local, ax<llb, ax<glb) return leaderboardHint + 2 action rows
    const slashLocal = handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildA,
        guild_name: 'Miss Goku Gaming',
        data: { name: 'leaderboard', options: [{ name: 'local', type: 1, options: [{ name: 'metric', value: 'coins' }] }] },
        user: clanLead,
      },
      'https://ascendx.app',
    );
    assert.equal(slashLocal.status, 200);
    assert.equal(slashLocal.leaderboardHint?.scope, 'local');
    assert.equal(slashLocal.leaderboardHint?.metric, 'coins');
    const comps = (slashLocal.body.data as {
      components: Array<{ components: Array<{ type: number; custom_id?: string; options?: unknown[] }> }>;
    }).components;
    assert.equal(comps.length, 2);
    // Row 1: single String Select dropdown with 5 metrics
    assert.equal(comps[0].components.length, 1);
    assert.equal(comps[0].components[0].type, 3);
    assert.equal(comps[0].components[0].options?.length, 5);
    // Row 2 (multi-page): compact 4 buttons (Global, ◀, ▶, Refresh)
    assert.equal(comps[1].components.length, 4);
    const allIds = comps.flatMap((row) => row.components.map((b) => b.custom_id ?? ''));
    assert.equal(new Set(allIds).size, allIds.length, 'Every Discord component custom_id must be unique');
    for (const id of allIds) {
      assert.ok(id.length > 0 && id.length <= 100, `Invalid custom_id length: ${id}`);
    }

    // Verify single-page view is ultra-minimal: 1 select dropdown + just 2 buttons (Global + Refresh)
    const singlePageRes = handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildB,
        guild_name: 'Shadow Realm',
        data: { name: 'leaderboard' },
        user: { id: 'lb-user-12', username: 'Player12', global_name: 'Ascender 12' },
      },
      'https://ascendx.app',
    );
    const singlePageComps = (
      singlePageRes.body.data as {
        components: Array<{ components: Array<{ custom_id?: string }> }>;
      }
    ).components;
    assert.equal(singlePageComps[0].components.length, 1);
    assert.equal(singlePageComps[1].components.length, 2);
    const singlePageIds = singlePageComps.flatMap((row) => row.components.map((b) => b.custom_id ?? ''));
    assert.equal(new Set(singlePageIds).size, singlePageIds.length, 'Single-page leaderboard custom_ids must be unique');

    const pfxGlobal = parsePrefixMessage('ax<glb battle', {
      author: clanLead,
      guildId: guildA,
      guildName: 'Miss Goku Gaming',
    });
    assert.ok(pfxGlobal);
    const pfxGlobalRes = handleDiscordInteraction(pfxGlobal.payload, 'https://ascendx.app');
    assert.equal(pfxGlobalRes.leaderboardHint?.scope, 'global');
    assert.equal(pfxGlobalRes.leaderboardHint?.metric, 'battle');

    // 5. Interactive button `ax:lb:global:battle:1:sw` and dropdown `ax:lbsel:local:1` update in place (type 7)
    const btnSwitch = handleDiscordInteraction(
      {
        type: 3,
        guild_id: guildA,
        guild_name: 'Miss Goku Gaming',
        data: { custom_id: 'ax:lb:global:battle:1:sw' },
        user: clanLead,
      },
      'https://ascendx.app',
    );
    assert.equal(btnSwitch.body['type'], 7);
    assert.equal(btnSwitch.leaderboardHint?.scope, 'global');
    assert.equal(btnSwitch.leaderboardHint?.metric, 'battle');

    const selectSwitch = handleDiscordInteraction(
      {
        type: 3,
        guild_id: guildA,
        guild_name: 'Miss Goku Gaming',
        data: { custom_id: 'ax:lbsel:local:1', values: ['clans'] },
        user: clanLead,
      },
      'https://ascendx.app',
    );
    assert.equal(selectSwitch.body['type'], 7);
    assert.equal(selectSwitch.leaderboardHint?.scope, 'local');
    assert.equal(selectSwitch.leaderboardHint?.metric, 'clans');

    // Live channel board select menu returns 1 single action row (dropdown only)
    const boardSelectRes = handleDiscordInteraction(
      {
        type: 3,
        guild_id: supportGuild,
        guild_name: 'AscendX Support HQ',
        data: { custom_id: `ax:lbboardsel:global:${supportGuild}`, values: ['battle'] },
        user: clanLead,
      },
      'https://ascendx.app',
    );
    assert.equal(boardSelectRes.body['type'], 7);
    assert.equal(boardSelectRes.leaderboardHint?.isLiveChannelBoard, true);
    assert.equal(boardSelectRes.leaderboardHint?.metric, 'battle');
    const boardComps = (boardSelectRes.body.data as { components: Array<unknown> }).components;
    assert.equal(boardComps.length, 1);

    // 6. Local & Support-Server Global leaderboard channel setup, permissions, prefix binding, and clearing
    const adminUser = { id: 'admin-lb', username: 'ServerMod', global_name: 'ServerMod' };
    const regularUser = { id: 'reg-lb', username: 'Member', global_name: 'Member' };
    const ownerUser = { id: '999000111222333444', username: 'AscendOwner', global_name: 'AscendOwner' };

    // Non-admin rejected from set_local_channel
    const nonAdminLocal = handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildA,
        channel_id: '111222333444555666',
        data: { name: 'leaderboard', options: [{ name: 'set_local_channel', type: 1 }] },
        member: { user: regularUser, permissions: '0' },
        user: regularUser,
      },
      'https://ascendx.app',
    );
    assert.equal(nonAdminLocal.boardSyncHint, undefined);
    assert.equal(getOrCreateGuildConfig(guildA).localLeaderboardChannelId, '');

    // Admin binds local leaderboard channel via prefix with channel mention & metric in reverse order
    const pfxBindLocal = parsePrefixMessage('ax<lb set_local_channel coins <#222333444555666777>', {
      author: adminUser,
      guildId: guildA,
      guildName: 'Miss Goku Gaming',
      channelId: '111222333444555666',
      memberPermissions: '32',
    });
    assert.ok(pfxBindLocal);
    const bindLocalRes = handleDiscordInteraction(pfxBindLocal.payload, 'https://ascendx.app');
    assert.deepEqual(bindLocalRes.boardSyncHint, { scope: 'local', guildId: guildA });
    assert.equal(getOrCreateGuildConfig(guildA).localLeaderboardChannelId, '222333444555666777');
    assert.equal(getOrCreateGuildConfig(guildA).localLeaderboardMetric, 'coins');

    // With DISCORD_SUPPORT_GUILD_ID set, non-owner admin in a different server is blocked from binding global channel
    process.env['DISCORD_SUPPORT_GUILD_ID'] = supportGuild;
    const blockedGlobal = handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildA,
        channel_id: '333444555666777888',
        data: { name: 'leaderboard', options: [{ name: 'set_global_channel', type: 1 }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    assert.equal(blockedGlobal.boardSyncHint, undefined);
    assert.equal(getBotState().globalLeaderboardChannel.channelId, '');

    // Support Server admin OR Bot Owner succeeds in binding the Support Server Global Leaderboard Channel
    const bindGlobalRes = handleDiscordInteraction(
      {
        type: 2,
        guild_id: supportGuild,
        guild_name: 'AscendX Support HQ',
        channel_id: '777888999000111222',
        data: {
          name: 'leaderboard',
          options: [
            {
              name: 'set_global_channel',
              type: 1,
              options: [
                { name: 'channel', type: 7, value: '777888999000111222' },
                { name: 'metric', type: 3, value: 'xp' },
              ],
            },
          ],
        },
        member: { user: ownerUser, permissions: '0' },
        user: ownerUser,
      },
      'https://ascendx.app',
    );
    assert.deepEqual(bindGlobalRes.boardSyncHint, { scope: 'global', guildId: supportGuild });
    assert.equal(getBotState().globalLeaderboardChannel.channelId, '777888999000111222');
    assert.equal(getBotState().globalLeaderboardChannel.guildId, supportGuild);

    // Clicking live channel board metric button `ax:lbboard:global:guild-support-777:cards` updates stored metric & returns type 7
    const boardBtn = handleDiscordInteraction(
      {
        type: 3,
        guild_id: supportGuild,
        guild_name: 'AscendX Support HQ',
        data: { custom_id: `ax:lbboard:global:${supportGuild}:cards` },
        user: regularUser,
      },
      'https://ascendx.app',
    );
    assert.equal(boardBtn.body['type'], 7);
    assert.equal(boardBtn.leaderboardHint?.isLiveChannelBoard, true);
    assert.equal(boardBtn.leaderboardHint?.metric, 'cards');
    assert.equal(getBotState().globalLeaderboardChannel.metric, 'cards');

    // `/leaderboard channels` displays both local & global channel bindings, and `/leaderboard refresh` triggers sync
    const channelsRes = handleDiscordInteraction(
      { type: 2, guild_id: guildA, data: { name: 'leaderboard', options: [{ name: 'channels', type: 1 }] }, user: regularUser },
      'https://ascendx.app',
    );
    const chEmbed = (channelsRes.body.data as { embeds: Array<{ fields: Array<{ value: string }> }> }).embeds[0];
    assert.ok(chEmbed.fields[0].value.includes('222333444555666777'));
    assert.ok(chEmbed.fields[1].value.includes('777888999000111222'));

    const refreshRes = handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildA,
        data: { name: 'leaderboard', options: [{ name: 'refresh', type: 1, options: [{ name: 'scope', value: 'both' }] }] },
        member: { user: ownerUser, permissions: '0' },
        user: ownerUser,
      },
      'https://ascendx.app',
    );
    assert.deepEqual(refreshRes.boardSyncHint, { scope: 'both', guildId: guildA });

    // Clear local channel
    handleDiscordInteraction(
      {
        type: 2,
        guild_id: guildA,
        data: { name: 'leaderboard', options: [{ name: 'clear_channel', type: 1, options: [{ name: 'scope', value: 'local' }] }] },
        member: { user: adminUser, permissions: '32' },
        user: adminUser,
      },
      'https://ascendx.app',
    );
    assert.equal(getOrCreateGuildConfig(guildA).localLeaderboardChannelId, '');

    // 7. PNG Leaderboard Renderer produces valid, distinct PNG images for Local, Global Live Board, and Empty State
    const localPng = await renderLeaderboardCardPng(localPage1, { isLiveChannelBoard: false });
    const globalBoardPng = await renderLeaderboardCardPng(globalXp, { isLiveChannelBoard: true });
    const emptySnapshot = getLeaderboardSnapshot({
      scope: 'local',
      metric: 'xp',
      guildId: 'empty-guild-999',
      guildName: 'Fresh Server',
    });
    const emptyPng = await renderLeaderboardCardPng(emptySnapshot, { isLiveChannelBoard: false });

    assert.equal(localPng.subarray(0, 4).toString('hex'), '89504e47');
    assert.equal(globalBoardPng.subarray(0, 4).toString('hex'), '89504e47');
    assert.equal(emptyPng.subarray(0, 4).toString('hex'), '89504e47');
    assert.ok(localPng.byteLength > 20_000, 'Local leaderboard PNG should be rich and detailed');
    assert.ok(globalBoardPng.byteLength > 20_000, 'Global live board PNG should be rich and detailed');
    assert.notEqual(localPng.equals(globalBoardPng), true);
  } finally {
    if (prevSupport !== undefined) process.env['DISCORD_SUPPORT_GUILD_ID'] = prevSupport;
    else delete process.env['DISCORD_SUPPORT_GUILD_ID'];
    if (prevOwners !== undefined) process.env['DISCORD_OWNER_IDS'] = prevOwners;
    else delete process.env['DISCORD_OWNER_IDS'];
  }
});

test('Public site links default to https://ascendx.mayurbg.in across bot commands and link buttons', () => {
  const prevPublic = process.env['PUBLIC_SITE_URL'];
  delete process.env['PUBLIC_SITE_URL'];
  try {
    const publicUrl = getPublicSiteUrl();
    assert.equal(publicUrl, 'https://ascendx.mayurbg.in');

    const user = { id: 'domain-test-user', username: 'Mayur', global_name: 'Mayur' };

    for (const cmd of ['about', 'link', 'invite', 'support']) {
      const res = handleDiscordInteraction(
        { type: 2, data: { name: cmd }, user },
        publicUrl,
      );
      const data = res.body.data as {
        embeds?: Array<{ description?: string }>;
        components?: Array<{ components?: Array<{ url?: string }> }>;
      };
      const urls = (data.components ?? [])
        .flatMap((row) => row.components ?? [])
        .map((btn) => btn.url)
        .filter((u): u is string => Boolean(u));
      assert.ok(
        urls.some((u) => u.startsWith('https://ascendx.mayurbg.in')),
        `/${cmd} should include a button linking to https://ascendx.mayurbg.in`,
      );
      assert.ok(
        (data.embeds?.[0]?.description ?? '').includes('https://ascendx.mayurbg.in'),
        `/${cmd} embed description should reference https://ascendx.mayurbg.in`,
      );
    }

    const infoRes = handleDiscordInteraction(
      { type: 2, data: { name: 'info', options: [{ name: 'topic', value: 'website' }] }, user },
      publicUrl,
    );
    const infoData = infoRes.body.data as { embeds?: Array<{ description?: string }> };
    assert.ok((infoData.embeds?.[0]?.description ?? '').includes('https://ascendx.mayurbg.in'));
  } finally {
    if (prevPublic !== undefined) process.env['PUBLIC_SITE_URL'] = prevPublic;
    else delete process.env['PUBLIC_SITE_URL'];
  }
});

test('Cross-origin OAuth enforces strict allowlist, single-use state, and targeted postMessage without secrets', () => {
  assert.equal(isAllowedRequestOrigin('https://ascendx.mayurbg.in'), true);
  assert.equal(isAllowedRequestOrigin('https://evil.example'), false);
  assert.equal(isAllowedRequestOrigin('https://some-other-service.run.app'), false);

  // Same-origin state strictly requires cookie nonce and is single-use
  const same = createOAuthState();
  assert.equal(consumeOAuthStateDetailed(same.state, undefined).valid, false);
  const same2 = createOAuthState();
  assert.equal(consumeOAuthStateDetailed(same2.state, same2.nonce).valid, true);
  assert.equal(consumeOAuthStateDetailed(same2.state, same2.nonce).valid, false);

  // Allowlisted cross-origin flow from https://ascendx.mayurbg.in binds returnOrigin & SHA-256 clientNonceHash
  const nonceHash = crypto.createHash('sha256').update('test-client-nonce').digest('hex');
  const cross = createOAuthState({
    returnOrigin: 'https://ascendx.mayurbg.in',
    clientNonceHash: nonceHash,
  });
  const consumed = consumeOAuthStateDetailed(cross.state, undefined);
  assert.equal(consumed.valid, true);
  assert.equal(consumed.returnOrigin, 'https://ascendx.mayurbg.in');
  assert.equal(consumed.clientNonceHash, nonceHash);
  // Single-use: second attempt fails
  assert.equal(consumeOAuthStateDetailed(cross.state, cross.nonce).valid, false);

  const html = renderOAuthCallbackHtml(true, undefined, {
    targetOrigin: consumed.returnOrigin,
    nonceHash: consumed.clientNonceHash,
    user: {
      id: '123456789',
      username: 'mayur',
      globalName: 'Mayur',
      avatarUrl: 'https://cdn.discordapp.com/embed/avatars/0.png',
    },
  });
  assert.ok(html.includes('"https://ascendx.mayurbg.in"'));
  assert.ok(html.includes(nonceHash));
  assert.ok(!html.includes("'*'") && !html.includes('"*"'));
  assert.ok(!html.includes('access_token'));
});

test('Level-up announcements never repeat the same level and format cleanly without double mentions', () => {
  resetBotStoreForTests();
  const guildId = 'guild-anti-spam';
  getOrCreateGuildConfig(guildId);
  const t0 = 1_700_100_000_000;

  // Prime player right below Lv.2
  const init = awardMessageXp({
    userId: 'spam-u1',
    username: 'AntiSpam',
    displayName: 'AntiSpam',
    guildId,
    channelId: 'general',
    now: t0,
    rng: () => 0.5,
  });
  assert.equal(init.awarded, true);
  assert.equal(init.leveledUp, false);

  const player = getBotState().players['spam-u1'];
  player.xp = 490;
  player.level = 1;

  // First time reaching Lv.2 announces once with structured fields and no duplicate <@id> in embed body
  const firstLv2 = awardMessageXp({
    userId: 'spam-u1',
    username: 'AntiSpam',
    displayName: 'AntiSpam',
    guildId,
    channelId: 'general',
    now: t0 + MESSAGE_XP_COOLDOWN_MS + 1_000,
    rng: () => 0.5,
  });
  assert.equal(firstLv2.leveledUp, true);
  assert.equal(firstLv2.newLevel, 2);
  assert.equal(firstLv2.shouldAnnounceLevelUp, true);
  assert.equal(firstLv2.announcementPing, '<@spam-u1>');
  assert.ok(firstLv2.announcementEmbed);
  assert.ok(!firstLv2.announcementEmbed!.description.includes('<@spam-u1>'), 'Embed body must not duplicate the ping mention');
  assert.equal(firstLv2.announcementEmbed!.fields?.length, 4);
  assert.equal(player.lastAnnouncedLevel, 2);

  // Even if XP is somehow replayed back to 490 and crosses Lv.2 again, it MUST NOT re-announce Lv.2
  player.xp = 490;
  player.level = 1;
  const replayLv2 = awardMessageXp({
    userId: 'spam-u1',
    username: 'AntiSpam',
    displayName: 'AntiSpam',
    guildId,
    channelId: 'general',
    now: t0 + MESSAGE_XP_COOLDOWN_MS * 3,
    rng: () => 0.5,
  });
  assert.equal(replayLv2.leveledUp, true);
  assert.equal(replayLv2.newLevel, 2);
  assert.equal(replayLv2.shouldAnnounceLevelUp, false, 'Same level must never be announced twice');
});

function signTestJwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  privateKey: crypto.KeyObject,
): string {
  const b64url = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  const h = b64url(header);
  const p = b64url(payload);
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${h}.${p}`);
  signer.end();
  const sig = signer.sign(privateKey).toString('base64url');
  return `${h}.${p}.${sig}`;
}

test('ownerAuth verifies RS256 Firebase ID tokens strictly and enforces owner email allowlist', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const { privateKey: wrongKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pubPem = publicKey.export({ format: 'pem', type: 'spki' }).toString();
  const kid = 'test-kid-1';
  const certs = { [kid]: pubPem };
  const nowSec = Math.floor(Date.now() / 1000);
  const projectId = 'atomic-student-05zxv';

  // Valid token passes
  const validToken = signTestJwt(
    { alg: 'RS256', kid },
    {
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'owner-uid-1',
      email: 'thekinggodoflord@gmail.com',
      email_verified: true,
      iat: nowSec - 10,
      auth_time: nowSec - 10,
      exp: nowSec + 3600,
    },
    privateKey,
  );
  const verified = await verifyFirebaseIdToken(validToken, certs);
  assert.ok(verified);
  assert.equal(verified?.uid, 'owner-uid-1');
  assert.equal(verified?.email, 'thekinggodoflord@gmail.com');
  assert.equal(verified?.emailVerified, true);

  // Wrong RSA key rejected
  const forgedToken = signTestJwt(
    { alg: 'RS256', kid },
    {
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'attacker',
      email: 'thekinggodoflord@gmail.com',
      email_verified: true,
      iat: nowSec - 10,
      auth_time: nowSec - 10,
      exp: nowSec + 3600,
    },
    wrongKey,
  );
  assert.equal(await verifyFirebaseIdToken(forgedToken, certs), null);

  // Expired token rejected
  const expiredToken = signTestJwt(
    { alg: 'RS256', kid },
    {
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'owner-uid-1',
      email: 'thekinggodoflord@gmail.com',
      email_verified: true,
      iat: nowSec - 7200,
      auth_time: nowSec - 7200,
      exp: nowSec - 120,
    },
    privateKey,
  );
  assert.equal(await verifyFirebaseIdToken(expiredToken, certs), null);

  // Wrong audience rejected
  const wrongAudToken = signTestJwt(
    { alg: 'RS256', kid },
    {
      aud: 'other-project',
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'owner-uid-1',
      email: 'thekinggodoflord@gmail.com',
      email_verified: true,
      iat: nowSec - 10,
      auth_time: nowSec - 10,
      exp: nowSec + 3600,
    },
    privateKey,
  );
  assert.equal(await verifyFirebaseIdToken(wrongAudToken, certs), null);

  // alg=none rejected
  const algNoneToken = signTestJwt(
    { alg: 'none', kid },
    {
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'owner-uid-1',
      email: 'thekinggodoflord@gmail.com',
      email_verified: true,
      iat: nowSec - 10,
      auth_time: nowSec - 10,
      exp: nowSec + 3600,
    },
    privateKey,
  );
  assert.equal(await verifyFirebaseIdToken(algNoneToken, certs), null);

  // Owner email allowlist check
  assert.equal(isOwnerEmail('THEKINGGODOFLORD@GMAIL.COM'), true);
  assert.equal(isOwnerEmail('bikashmayur@gmail.com'), true);
  assert.equal(isOwnerEmail('random-visitor@example.com'), false);
  assert.equal(isOwnerEmail(''), false);
});

test('resetAllProgressForSeason wipes players and clans while preserving server configs', () => {
  resetBotStoreForTests();
  const guild = getOrCreateGuildConfig('guild-keep-1');
  guild.prefix = '!';
  guild.xpMultiplier = 2;

  const user = { id: 'reset-u1', username: 'SeasonTester', global_name: 'SeasonTester' };
  handleDiscordInteraction({ type: 2, guild_id: 'guild-keep-1', data: { name: 'daily' }, user }, 'https://ascendx.app');
  assert.equal(Object.keys(getBotState().players).length, 1);

  const summary = resetAllProgressForSeason(1, 'Season 1 — The Awakening');
  assert.equal(summary.clearedPlayers, 1);
  assert.equal(Object.keys(getBotState().players).length, 0);
  assert.equal(Object.keys(getBotState().clans).length, 0);
  assert.equal(getBotState().season.number, 1);
  assert.equal(getBotState().season.name, 'Season 1 — The Awakening');
  assert.equal(getBotState().guilds['guild-keep-1']?.prefix, '!');
  assert.equal(getBotState().guilds['guild-keep-1']?.xpMultiplier, 2);
});

test('rebalanced economy enforces harder prices, anti-farm cooldowns, and one-shot trivia buttons', () => {
  resetBotStoreForTests();
  const user = { id: 'econ-u1', username: 'Grinder', global_name: 'Grinder' };

  // Harder crate & shop prices
  assert.equal(CRATES.find((c) => c.id === 'adventurer')?.costAc, 1_000);
  assert.equal(CRATES.find((c) => c.id === 'singularity')?.costAc, 85_000);
  assert.ok(SHOP_COSMETICS.every((s) => s.price >= 8_000));

  // Starting player cannot immediately buy a crate without earning AC first
  const earlyPull = handleDiscordInteraction(
    { type: 2, data: { name: 'pull', options: [{ name: 'crate', value: 'adventurer' }] }, user },
    'https://ascendx.app',
  );
  const earlyEmbed = (earlyPull.body.data as { embeds: Array<{ title: string }> }).embeds[0];
  assert.ok(earlyEmbed.title.includes('Not Enough Ascend Coins'));

  // Battle Arena enforces 30s cooldown against rapid farming
  const battle1 = handleDiscordInteraction(
    { type: 2, data: { name: 'battle', options: [{ name: 'fight', type: 1 }] }, user },
    'https://ascendx.app',
    () => 0.4,
  );
  assert.equal(battle1.status, 200);
  const battle2 = handleDiscordInteraction(
    { type: 2, data: { name: 'battle', options: [{ name: 'fight', type: 1 }] }, user },
    'https://ascendx.app',
    () => 0.4,
  );
  const battle2Embed = (battle2.body.data as { embeds: Array<{ title: string }> }).embeds[0];
  assert.ok(battle2Embed.title.includes('Cooldown'));

  // RPS interactive buttons enforce 20s cooldown
  handleDiscordInteraction(
    { type: 3, data: { custom_id: 'ax:rps:rock' }, user },
    'https://ascendx.app',
    () => 0.9,
  );
  const rps2 = handleDiscordInteraction(
    { type: 3, data: { custom_id: 'ax:rps:paper' }, user },
    'https://ascendx.app',
    () => 0.9,
  );
  const rps2Embed = (rps2.body.data as { embeds: Array<{ title: string }> }).embeds[0];
  assert.ok(rps2Embed.title.includes('Cooldown'));

  // Trivia button answers update the message in place (type 7) and disable all 4 buttons so it cannot be farmed
  const triviaStart = handleDiscordInteraction(
    { type: 2, data: { name: 'game', options: [{ name: 'trivia', type: 1 }] }, user },
    'https://ascendx.app',
    () => 0,
  );
  const triviaRows = (triviaStart.body.data as { components: Array<{ components: Array<{ custom_id?: string }> }> }).components;
  const firstBtnId = triviaRows[0].components[0].custom_id!;
  assert.ok(firstBtnId.startsWith('ax:trivia:'));
  const triviaAnswer = handleDiscordInteraction(
    { type: 3, data: { custom_id: firstBtnId }, user },
    'https://ascendx.app',
  );
  assert.equal(triviaAnswer.body.type, 7);
  const answeredButtons = (
    triviaAnswer.body.data as { components: Array<{ components: Array<{ disabled?: boolean }> }> }
  ).components[0].components;
  assert.equal(answeredButtons.length, 4);
  assert.ok(answeredButtons.every((b) => b.disabled === true), 'All trivia buttons must lock after answering');
});

test('duplicate reply guards suppress repeated messages/interactions and expose opaque leader info', () => {
  assert.equal(markMessageProcessed('msg-dedupe-1'), true);
  assert.equal(markMessageProcessed('msg-dedupe-1'), false);
  assert.equal(markMessageProcessed('msg-dedupe-2'), true);

  assert.equal(markInteractionProcessed('int-dedupe-1'), true);
  assert.equal(markInteractionProcessed('int-dedupe-1'), false);
  assert.equal(markInteractionProcessed('int-dedupe-2'), true);

  const leader = getGatewayLeaderInfo();
  assert.equal(typeof leader.active, 'boolean');
  assert.ok(leader.instanceId.length >= 8);
  assert.equal(typeof leader.startedAt, 'number');
});

test('signed Discord session grants web admin access strictly to owner Discord ID 767746921565519893', async () => {
  const ownerUser = {
    id: '767746921565519893',
    username: 'thekinggod',
    globalName: 'thekinggod',
    avatarUrl: 'https://cdn.discordapp.com/embed/avatars/0.png',
  };
  const ownerToken = createSignedDiscordSessionToken(ownerUser);
  assert.deepEqual(verifySignedDiscordSessionToken(ownerToken), ownerUser);

  // Header-based cross-origin verification grants owner access
  const viaHeader = await resolveOwnerIdentity({
    headers: { [DISCORD_SESSION_HEADER]: ownerToken },
    cookies: {},
  } as unknown as Parameters<typeof resolveOwnerIdentity>[0]);
  assert.equal(viaHeader.isOwner, true);
  assert.equal(viaHeader.via, 'discord');
  assert.equal(viaHeader.uid, '767746921565519893');

  // Cookie-based verification grants owner access even without in-memory session map
  const viaCookie = await resolveOwnerIdentity({
    headers: {},
    cookies: { [SESSION_COOKIE_NAME]: ownerToken },
  } as unknown as Parameters<typeof resolveOwnerIdentity>[0]);
  assert.equal(viaCookie.isOwner, true);
  assert.equal(viaCookie.via, 'discord');

  // Tampered token is rejected
  const tampered = `${ownerToken.slice(0, -4)}AAAA`;
  assert.equal(verifySignedDiscordSessionToken(tampered), null);
  const tamperedIdentity = await resolveOwnerIdentity({
    headers: { [DISCORD_SESSION_HEADER]: tampered },
    cookies: {},
  } as unknown as Parameters<typeof resolveOwnerIdentity>[0]);
  assert.equal(tamperedIdentity.isOwner, false);

  // Expired token is rejected
  const expiredToken = createSignedDiscordSessionToken(ownerUser, -1000);
  assert.equal(verifySignedDiscordSessionToken(expiredToken), null);

  // Valid token for a non-owner Discord user does NOT grant admin access
  const regularToken = createSignedDiscordSessionToken({
    id: '999999999999999999',
    username: 'regularplayer',
    globalName: 'Regular',
    avatarUrl: '',
  });
  const regularIdentity = await resolveOwnerIdentity({
    headers: { [DISCORD_SESSION_HEADER]: regularToken },
    cookies: {},
  } as unknown as Parameters<typeof resolveOwnerIdentity>[0]);
  assert.equal(regularIdentity.isOwner, false);
});

test('leaderboard PNG renders stylized Unicode, Fraktur, Indic, CJK, and emoji names cleanly', async () => {
  resetBotStoreForTests();
  const fancyNames = [
    '𝕿𝖍𝖊 𝕾𝖎𝖑𝖊𝖓𝖙 𝕭𝖑𝖆𝖉𝖊',
    '𝓢𝓱𝓪𝓭𝓸𝔀 · ᴀꜱᴄᴇɴᴅ',
    '꧁★ 黒崎一護 ★꧂',
    'मयूर · ময়ূর',
    '🔥 King 💀 ❤️',
  ];
  fancyNames.forEach((name, idx) => {
    const uid = `uni-${idx + 1}`;
    const p = getOrCreatePlayer(uid, `user${idx + 1}`, name).player;
    p.xp = (fancyNames.length - idx) * 500;
  });

  const snap = getLeaderboardSnapshot({ scope: 'global', metric: 'xp', page: 1 });
  const png = await renderLeaderboardCardPng(snap);
  assert.equal(png.subarray(0, 4).toString('hex'), '89504e47');
  assert.ok(png.length > 25_000, 'Rendered Unicode leaderboard PNG should be non-trivial');
});

test('levelup channel picker, Profile Card level-up alert, and global level-up cosmetic rewards work end to end', async () => {
  resetBotStoreForTests();
  const siteUrl = 'https://ascendx.mayurbg.in';
  const guildId = 'guild-lvlup-1';
  const targetChannelId = 'chan-levelups-42';
  const adminMember = {
    permissions: '8', // Administrator
    user: { id: 'admin-1', username: 'ServerAdmin', global_name: 'Server Admin' },
  };

  // Native channel option auto-switches announcementMode to 'custom' without requiring mode
  const setRes = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      channel_id: 'chan-general-1',
      member: adminMember,
      data: {
        name: 'levelup',
        options: [
          {
            name: 'channel',
            type: 1,
            options: [{ name: 'channel', type: 7, value: targetChannelId }],
          },
        ],
      },
    },
    siteUrl,
  );
  assert.equal(setRes.body.type, 4);
  const guild = getOrCreateGuildConfig(guildId);
  assert.equal(guild.levelup.channelMode, 'custom');
  assert.equal(guild.levelup.channelId, targetChannelId);

  // Prefix alias `ax<levelchannel <#channelId>` parses cleanly into /levelup channel
  const parsedPrefix = parsePrefixMessage('ax<levelchannel <#998877665544332211>', {
    author: { id: 'admin-1', username: 'ServerAdmin', global_name: 'Server Admin' },
    guildId,
    channelId: 'chan-general-1',
  });
  assert.ok(parsedPrefix);
  assert.equal(parsedPrefix.commandName, 'levelup');
  const levelupSub = parsedPrefix.payload.data?.options?.[0];
  assert.equal(levelupSub?.name, 'channel');
  const chOpt = levelupSub?.options?.find((o) => o.name === 'channel');
  assert.equal(chOpt?.value, '998877665544332211');

  // Player nears Lv.2 (500 XP) and levels up via chat message XP
  const { player } = getOrCreatePlayer('lvl-user-1', 'ascendant', 'Ascendant');
  player.xp = 490;
  player.level = 1;
  player.lastAnnouncedLevel = 1;

  const xpRes = awardMessageXp({
    userId: 'lvl-user-1',
    username: 'ascendant',
    displayName: 'Ascendant',
    guildId,
    channelId: 'chan-general-1',
    now: 200_000,
    rng: () => 0.5,
  });

  assert.equal(xpRes.awarded, true);
  assert.equal(xpRes.leveledUp, true);
  assert.equal(xpRes.newLevel, 2);
  assert.equal(xpRes.announcementMode, 'custom');
  assert.equal(xpRes.announcementChannelId, targetChannelId);
  assert.ok(xpRes.player, 'awardMessageXp returns updated player for Profile Card rendering');
  assert.ok(xpRes.cosmeticsAwarded && xpRes.cosmeticsAwarded.some((c) => c.cosmeticId === 'pulse-banner'));
  assert.ok(player.cosmeticsOwned.includes('pulse-banner'));
  assert.ok(xpRes.announcementEmbed, 'Level-up embed should be generated');
  assert.ok(xpRes.announcementEmbed!.description.includes('pulse-banner'));

  // Render the user's fresh Profile Card PNG exactly as discordGateway attaches on level-up
  const levelUpProfilePng = await renderProfileCardPng(xpRes.player!);
  assert.equal(levelUpProfilePng.subarray(0, 4).toString('hex'), '89504e47');
  assert.ok(levelUpProfilePng.length > 20_000);

  // Climbing to Lv.15 unlocks multiple global banners/backgrounds/frames/effects with no duplicates
  addXpAndCheckMilestones(player, 100_000, { exact: true, guildId: 'guild-other-2' });
  const expectedByLv15 = GLOBAL_LEVEL_REWARDS.filter((r) => r.level <= player.level).flatMap(
    (r) => r.cosmeticIds,
  );
  for (const id of expectedByLv15) {
    assert.ok(player.cosmeticsOwned.includes(id), `Expected global level reward ${id} to be owned`);
    assert.equal(
      player.cosmeticsOwned.filter((owned) => owned === id).length,
      1,
      `Global reward ${id} should not be duplicated`,
    );
  }

  // `/rewards levels` displays global milestones and equip works on unlocked rewards
  const rewardsRes = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: 'guild-other-2',
      channel_id: 'chan-other',
      member: { user: { id: 'lvl-user-1', username: 'ascendant', global_name: 'Ascendant' } },
      data: { name: 'rewards', options: [{ name: 'levels', type: 1 }] },
    },
    siteUrl,
  );
  const rewardsEmbed = (
    rewardsRes.body.data as { embeds?: Array<{ title?: string; description?: string }> } | undefined
  )?.embeds?.[0];
  const rewardsDesc = rewardsEmbed?.description ?? '';
  assert.ok(rewardsDesc.includes('pulse-banner') || rewardsDesc.includes('Pulse Banner'));
  assert.ok(rewardsDesc.includes('frost-background') || rewardsDesc.includes('Frost Background'));

  const equipRes = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: 'guild-other-2',
      channel_id: 'chan-other',
      member: { user: { id: 'lvl-user-1', username: 'ascendant', global_name: 'Ascendant' } },
      data: {
        name: 'shop',
        options: [
          { name: 'equip', type: 1, options: [{ name: 'item', type: 3, value: 'pulse-banner' }] },
        ],
      },
    },
    siteUrl,
  );
  assert.equal(equipRes.body.type, 4);
  assert.equal(player.equipped.banner, 'pulse-banner');
});

test('wild chat card spawns enforce luck rarity odds, chat pacing/cooldowns, /collect, and /cardspawn admin controls', async () => {
  resetBotStoreForTests();
  const siteUrl = 'https://ascendx.mayurbg.in';
  const readEmbed = (res: Awaited<ReturnType<typeof handleDiscordInteraction>>) =>
    (res.body.data as { embeds?: Array<{ title?: string; description?: string }> } | undefined)
      ?.embeds?.[0];

  // 1. Verify luck-based rarity curve across 10,000 samples (rarer cards genuinely hard to spawn)
  const tierCounts: Record<number, number> = {};
  let seed = 1337;
  const deterministicRng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const samples = 10_000;
  for (let i = 0; i < samples; i++) {
    const rolled = rollWildSpawnCard(deterministicRng);
    tierCounts[rolled.card.tier] = (tierCounts[rolled.card.tier] || 0) + 1;
  }
  const commonAndUncommon = (tierCounts[0] || 0) + (tierCounts[1] || 0);
  const mythicPlus =
    (tierCounts[5] || 0) +
    (tierCounts[6] || 0) +
    (tierCounts[7] || 0) +
    (tierCounts[8] || 0) +
    (tierCounts[9] || 0);
  assert.ok(
    commonAndUncommon / samples > 0.72,
    `Common+Uncommon should dominate (got ${commonAndUncommon}/${samples})`,
  );
  assert.ok(
    mythicPlus / samples < 0.02,
    `Mythic+ should be genuinely rare <2% (got ${mythicPlus}/${samples})`,
  );

  // 2. Admin configures /cardspawn rate and channel
  const guildId = 'guild-spawn-1';
  const spawnChannelId = 'chan-spawns-99';
  const adminMember = {
    permissions: '8',
    user: { id: 'admin-spawn', username: 'Admin', global_name: 'Admin' },
  };

  const rateRes = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      channel_id: 'chan-chat-1',
      member: adminMember,
      data: {
        name: 'cardspawn',
        options: [
          {
            name: 'rate',
            type: 1,
            options: [
              { name: 'min_messages', type: 4, value: 15 },
              { name: 'max_messages', type: 4, value: 15 },
              { name: 'cooldown_sec', type: 4, value: 120 },
            ],
          },
        ],
      },
    },
    siteUrl,
  );
  assert.equal(rateRes.body.type, 4);

  const chanRes = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      channel_id: 'chan-chat-1',
      member: adminMember,
      data: {
        name: 'cardspawn',
        options: [
          {
            name: 'channel',
            type: 1,
            options: [{ name: 'channel', type: 7, value: spawnChannelId }],
          },
        ],
      },
    },
    siteUrl,
  );
  assert.equal(chanRes.body.type, 4);

  // 3. Anti-spam per-user pacing prevents rapid single-user spam from advancing counter
  let t = Date.now() - 14 * (WILD_SPAWN_USER_PACE_MS + 500) - 2_000;
  for (let i = 0; i < 20; i++) {
    const res = recordChatActivityForCardSpawn({
      guildId,
      channelId: 'chan-chat-1',
      userId: 'spammer-1',
      now: t + i * 100, // 100ms apart < 10s user pace
      rng: deterministicRng,
    });
    assert.equal(res.spawned, false);
  }

  // Sustained chatting across users reaches threshold of 15 and triggers a wild spawn
  let spawnedResult: ReturnType<typeof recordChatActivityForCardSpawn> = { spawned: false };
  for (let i = 0; i < 14; i++) {
    t += WILD_SPAWN_USER_PACE_MS + 500;
    spawnedResult = recordChatActivityForCardSpawn({
      guildId,
      channelId: 'chan-chat-1',
      userId: `chatter-${i % 4}`,
      now: t,
      rng: deterministicRng,
    });
  }
  assert.equal(spawnedResult.spawned, true);
  assert.equal(spawnedResult.targetChannelId, spawnChannelId);
  assert.ok(spawnedResult.spawn);

  // 4. Trying `/collect` in the wrong channel gives a helpful channel redirect
  const wrongChanRes = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      channel_id: 'chan-chat-1',
      member: { user: { id: 'collector-1', username: 'CollectorOne', global_name: 'Collector One' } },
      data: { name: 'collect' },
    },
    siteUrl,
  );
  assert.ok((readEmbed(wrongChanRes)?.description ?? '').includes(`<#${spawnChannelId}>`));

  // 5. Prefix aliases (`ax<collect`, `ax<catch`, `ax<grab`) all route to `collect`
  for (const msg of ['ax<collect', 'ax<catch', 'ax<grab']) {
    const parsed = parsePrefixMessage(msg, {
      author: { id: 'collector-1', username: 'CollectorOne' },
      guildId,
      channelId: spawnChannelId,
    });
    assert.ok(parsed);
    assert.equal(parsed.commandName, 'collect');
  }

  // 6. Collecting in the spawn channel adds the card to the player's vault and awards XP
  const collectRes = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      channel_id: spawnChannelId,
      member: { user: { id: 'collector-1', username: 'CollectorOne', global_name: 'Collector One' } },
      data: { name: 'collect' },
    },
    siteUrl,
  );
  assert.equal(collectRes.body.type, 4);
  assert.ok((readEmbed(collectRes)?.title ?? '').includes('Collected'));
  const collector = getOrCreatePlayer('collector-1', 'CollectorOne').player;
  assert.ok(
    collector.cards.some(
      (c) => c.cardId === spawnedResult.spawn!.cardId && c.acquiredVia === 'Wild Server Spawn',
    ),
  );

  // 7. A second user cannot double-collect the already-claimed spawn
  const secondCollect = await handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      channel_id: spawnChannelId,
      member: { user: { id: 'collector-2', username: 'CollectorTwo', global_name: 'Collector Two' } },
      data: { name: 'collect' },
    },
    siteUrl,
  );
  assert.ok((readEmbed(secondCollect)?.title ?? '').includes('No Wild Card'));

  // 8. Disabling `/cardspawn disable` stops further wild spawns
  await handleDiscordInteraction(
    {
      type: 2,
      guild_id: guildId,
      channel_id: spawnChannelId,
      member: adminMember,
      data: { name: 'cardspawn', options: [{ name: 'disable', type: 1 }] },
    },
    siteUrl,
  );
  assert.equal(getOrCreateGuildConfig(guildId).cardSpawn.enabled, false);

  // Helper spawnWildCardNow still supports instant test spawning when needed
  const manualSpawn = spawnWildCardNow({ guildId, channelId: spawnChannelId, rng: deterministicRng });
  assert.ok(manualSpawn.cardId);
});

test('botWebSync reflects admin coin grants, web daily/crate/favorite actions, and signed Discord auth', async () => {
  resetBotStoreForTests();
  const discordId = '767746921565519893';
  const { player } = getOrCreatePlayer(discordId, 'thekinggod', 'thekinggod');
  const startingAc = player.acBalance;

  // Simulate admin coin grant via adjustCoins (same path as /api/admin/grant-ac)
  adjustCoins(player, 25_000, 'Admin Grant (Owner Dashboard)');
  const afterGrant = buildBotPlayerSyncPayload(player);
  assert.equal(afterGrant.id, discordId);
  assert.equal(afterGrant.acBalance, startingAc + 25_000);
  assert.ok(afterGrant.cards.length >= 1);
  assert.ok(afterGrant.cards[0]!.id.startsWith('bot-'));

  // Web daily stipend awards +350 AC and prevents duplicate claims same day
  const daily1 = executeWebBotDailyClaim(discordId, 'thekinggod', 'thekinggod');
  assert.equal(daily1.ok, true);
  assert.equal(daily1.rewardAc, 350);
  assert.equal(daily1.player.acBalance, startingAc + 25_350);

  const daily2 = executeWebBotDailyClaim(discordId, 'thekinggod', 'thekinggod');
  assert.equal(daily2.ok, false);
  assert.equal(daily2.alreadyClaimed, true);
  assert.equal(daily2.player.acBalance, startingAc + 25_350);

  // Web crate opening deducts crate cost and adds card to vault
  const crateCost = CRATES[0]!.costAc;
  const crateRes = executeWebBotCrateOpen(discordId, CRATES[0]!.id, {
    username: 'thekinggod',
    displayName: 'thekinggod',
    rng: () => 0.42,
  });
  assert.equal(crateRes.ok, true);
  assert.ok(crateRes.pull?.cardId);
  assert.equal(crateRes.player?.acBalance, startingAc + 25_350 - crateCost);
  assert.equal(crateRes.player?.cardCount, afterGrant.cardCount + 1);

  // Toggling card favorite updates underlying player card lock state
  const targetCardId = crateRes.player!.cards[0]!.id;
  const fav1 = toggleWebBotCardFavorite(discordId, targetCardId);
  assert.equal(fav1.ok, true);
  assert.equal(fav1.favorite, true);
  const fav2 = toggleWebBotCardFavorite(discordId, targetCardId);
  assert.equal(fav2.ok, true);
  assert.equal(fav2.favorite, false);

  // Signed Discord session token authenticates actor with verified=true
  process.env['ASCENDX_SESSION_SECRET'] = 'test-web-sync-secret';
  const token = createSignedDiscordSessionToken({
    id: discordId,
    username: 'thekinggod',
    globalName: 'thekinggod',
    avatarUrl: 'https://cdn.discordapp.com/embed/avatars/0.png',
  });
  const verifiedActor = await resolveWebSyncDiscordActor(
    {
      headers: {
        'x-ascendx-discord-session': token,
      },
    } as any,
    discordId,
  );
  assert.ok(verifiedActor);
  assert.equal(verifiedActor.discordId, discordId);
  assert.equal(verifiedActor.verified, true);

  // Unauthenticated request returns null
  const unauthActor = await resolveWebSyncDiscordActor(
    {
      headers: {},
    } as any,
    discordId,
  );
  assert.equal(unauthActor, null);
});




