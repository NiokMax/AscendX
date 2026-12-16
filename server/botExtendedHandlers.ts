import crypto from 'node:crypto';
import {
  CARDS,
  CARD_SERIES,
  DISCORD_INVITE_URL,
  DIVISIONS,
  FINISHES,
  MILESTONE_PACKS,
  RARITY_TIERS,
} from '../src/data/ascendxData.ts';
import { formatPercent } from '../src/utils/gameLogic.ts';
import { ASCENDX_SLASH_COMMANDS, type DiscordSlashCommandDef } from './botCommands.ts';
import {
  ACHIEVEMENT_CATALOG,
  CRAFT_RECIPES,
  addXpAndCheckMilestones,
  adjustCoins,
  checkAndAwardAchievements,
  checkAndCompleteGoals,
  checkGuildCommandCooldown,
  findCardByQuery,
  findOwnedCard,
  formatAssetUrl,
  getBotState,
  getCardPower,
  getDivisionBadgePath,
  getGoalCurrentValue,
  getOrCreatePlayer,
  getRarityColorHex,
  runCardBattle,
  scheduleBotStateSave,
  type BotGiveawayRecord,
  type BotGoalRecord,
  type BotOwnedCard,
  type BotPlayerRecord,
} from './botStore.ts';
import type {
  DiscordButtonDef,
  DiscordCardRenderHint,
  DiscordEmbed,
  DiscordEmbedField,
  DiscordInteractionPayload,
  DiscordInteractionResponse,
} from './discordBot.ts';

export interface ExtendedHandlerHelpers {
  buildResponse: (
    embed: DiscordEmbed,
    appUrl: string,
    opts?: {
      buttonLabel?: string;
      buttonPath?: string;
      extraButtons?: DiscordButtonDef[];
      responseType?: 4 | 7;
      ephemeral?: boolean;
      renderHint?: DiscordCardRenderHint;
    },
  ) => DiscordInteractionResponse;
  makeProgressBar: (current: number, max: number, segments?: number) => string;
  resolveTargetUser: (
    payload: DiscordInteractionPayload,
    rawUserId: string | number | boolean | undefined,
  ) => { id: string; username: string; displayName: string } | null;
}

type HelpCategoryId = 'cards' | 'economy' | 'ascension' | 'social' | 'community';

interface HelpCategoryMeta {
  id: HelpCategoryId;
  shortLabel: string;
  title: string;
  summary: string;
  color: number;
  fields: DiscordEmbedField[];
}

const HELP_CATEGORIES: Record<HelpCategoryId, HelpCategoryMeta> = {
  cards: {
    id: 'cards',
    shortLabel: '🎴 Cards & Craft',
    title: '🎴 Cards, Crates, Packs & Crafting',
    summary:
      'Collect 103 original anime cards across 7 factions, hunt 12 foil finishes (up to 1-in-1,000,000 Singularity), forge upgrades, and curate custom albums.',
    color: 0xff87b2,
    fields: [
      {
        name: 'Crates, Packs & Wild Chat Spawns',
        value:
          '`/pull [crate]` — Open a crate immediately\n`/collect` (`ax<collect`) — Catch wild cards that spawn after active server chatting\n`/crates shop|buy|open|inventory|odds` — All 6 crate tiers\n`/packs inventory|open|milestones|info` — Earned milestone & faction packs',
        inline: false,
      },
      {
        name: 'Card Vault & Evolution',
        value:
          '`/cards collection|inspect|rarest|sets` — Browse & inspect the 103-card codex\n`/cards evolve|showcase|lock|unlock|recycle` — Upgrade, protect & recycle cards\n`/book view|claim` — Complete faction sets for AC & XP bounties',
        inline: false,
      },
      {
        name: 'Foil Forge & Custom Albums',
        value:
          '`/craft recipes|forge` — Infuse Shiny, Holo, Sakura, Eclipse foils or forge packs\n`/album create|add|remove|view|list` — Build custom themed collector albums\n`/museum` — Global showcase of the rarest cards ever pulled',
        inline: false,
      },
    ],
  },
  economy: {
    id: 'economy',
    shortLabel: '💰 Economy',
    title: '💰 Economy, Profile, Cosmetics & Goals',
    summary:
      'Earn Ascend Coins (AC), climb 12 seasonal divisions from Rookie to Immortal, equip 62 cosmetics, and hit personal progression goals.',
    color: 0x80dfbd,
    fields: [
      {
        name: 'Stipends, Economy & Challenges',
        value:
          '`/start` · `/hub` · `/rewards view|claim` — Onboard, Hub & stipend tracker\n`/daily` · `/weekly` · `/monthly` · `/claim` — Collect all AC, XP & pack stipends\n`/balance` · `/economy stats|history` · `/transactions` — Wallet & ledger\n`/progress` · `/challenges` · `/goals add|view|remove` — XP bar, challenges & goals',
        inline: false,
      },
      {
        name: 'Profile, Ranks, Showcase & Shop',
        value:
          '`/profile [user]` · `/passport [user]` · `/stats [user]` · `/showcase view|set` — Cards & showcase\n`/rank [user]` · `/leaderboard [metric]` · `/compare <user>` · `/halloffame` — Ladders & legends\n`/activity heatmap|streak` · `/rewind monthly|yearly` — Activity analytics & recaps\n`/shop browse|buy|inventory|equip|unequip` · `/prestige` · `/achievements` · `/season`',
        inline: false,
      },
    ],
  },
  ascension: {
    id: 'ascension',
    shortLabel: '⚔️ Battles',
    title: '⚔️ Battle Arena, Rivals, Raids, Clans & Trading',
    summary:
      'Fight in the 3-Card Battle Arena with faction synergy bonuses, challenge Rivals, defeat the Ninth Bell Raid Boss together, lead a Clan, and trade cards 1-for-1.',
    color: 0xb8a4ff,
    fields: [
      {
        name: '3-Card Battle Arena & Rivals',
        value:
          '`/battle fight [user]` — 3-round card duel vs NPCs or players (+15% faction synergy)\n`/battle status|leaderboard|rewards` — Check your Arena ELO & top duelists\n`/rival request|accept|list|compare|remove` — Head-to-head rivalries',
        inline: false,
      },
      {
        name: 'Ninth Bell Raid Boss & Quests',
        value:
          '`/raid status|attack|leaderboard` — Co-op monthly boss with Moon Court Pack drops\n`/quests view|claim` — Daily & weekly RPG missions',
        inline: false,
      },
      {
        name: 'Clans & Card Trading',
        value:
          '`/clan create|join|leave|info|leaderboard` — Found & grow an AscendX Clan\n`/trade offer|list|accept|cancel` — Safe 1-for-1 card swaps',
        inline: false,
      },
    ],
  },
  social: {
    id: 'social',
    shortLabel: '🎮 Arcade',
    title: '🎮 Arcade Minigames, Social, Wishlist & Lore',
    summary:
      'Play interactive button minigames for AC & XP, commend friends with Rep, curate your Wishlist, send anime reactions, and explore the AscendX Chronicle.',
    color: 0xffd97d,
    fields: [
      {
        name: 'Interactive Arcade',
        value:
          '`/game trivia` · `/game rps` — Clickable Discord button trivia & RPS\n`/game guess` · `/game fortune` · `/game 8ball` · `/game roll` · `/game coinflip` · `/game choose`',
        inline: false,
      },
      {
        name: 'Friends, Rep, Wishlist & Reactions',
        value:
          '`/friend request|accept|list|leaderboard|remove` · `/rep give|profile` — Friends & daily Rep\n`/wishlist add|remove|view|favourite` · `/social match` — Card wishlist & affinity\n`/react <action> [user]` — Hug, Pat, High Five, Wave, Poke, Cheer, Dance, Blush\n`/birthday set|view|remove` — Save your birthday on your passport',
        inline: false,
      },
      {
        name: 'AscendX Lore Codex',
        value: '`/lore universe|faction|character` — Read world chronicles & all 103 character bios',
        inline: false,
      },
    ],
  },
  community: {
    id: 'community',
    shortLabel: '⚙️ Admin & Utility',
    title: '⚙️ Server Admin, Prefix, Events & Privacy',
    summary:
      'Customize your server prefix (default `ax<`), aliases, XP multipliers, welcome messages, level roles, giveaways, polls, and personal privacy controls.',
    color: 0x7dd3fc,
    fields: [
      {
        name: 'Server Admin & Per-Guild Prefix',
        value:
          '`/prefix view|set|reset` · `/aliases add|remove|list` — Custom server prefix & shortcuts\n`/setup` · `/settings` · `/welcome set|toggle|preview` · `/levelroles add|remove|list|mode`\n`/xp add|remove|set|multiplier` · `/commandsettings disable|enable|set|reset|list`\n`/ignore channel|role|list` · `/levelup settings|channel|enable|disable` · `/cardspawn status|channel|rate`\n`/rewards levels` — Global level-up banners, backgrounds, frames & effects · `/language` · `/owner`',
        inline: false,
      },
      {
        name: 'Community Events & Custom Commands',
        value:
          '`/giveaway start|list|end` · `/poll <question> <options...>` · `/remind create|list|cancel`\n`/customcommand create|run|list|delete` · `/server profile|welcome|levelrole`',
        inline: false,
      },
      {
        name: 'Encyclopedia, Privacy & Data Controls',
        value:
          '`/info [topic]` · `/help [topic|command]` · `/link` · `/about` · `/ping` · `/invite` · `/support`\n`/preferences view|set` · `/privacy view|visibility` · `/data export|delete`',
        inline: false,
      },
    ],
  },
};

function makeHelpButtons(activeTopic?: HelpCategoryId | ''): DiscordButtonDef[] {
  const order: HelpCategoryId[] = ['cards', 'economy', 'ascension', 'social', 'community'];
  return order.map((id) => ({
    type: 2,
    style: activeTopic === id ? 1 : 2,
    label: HELP_CATEGORIES[id].shortLabel,
    custom_id: `ax:help:${id}`,
  }));
}

function formatCommandDetails(cmd: DiscordSlashCommandDef): DiscordEmbedField[] {
  const fields: DiscordEmbedField[] = [];
  if (!cmd.options || cmd.options.length === 0) {
    fields.push({
      name: 'Usage',
      value: `\`/${cmd.name}\``,
      inline: false,
    });
    return fields;
  }

  const hasSubcommands = cmd.options.some((opt) => opt.type === 1);
  if (hasSubcommands) {
    const lines = cmd.options.map((sub) => {
      const subArgs = (sub.options ?? [])
        .map((o) => (o.required ? `<${o.name}>` : `[${o.name}]`))
        .join(' ');
      return `\`/${cmd.name} ${sub.name}${subArgs ? ` ${subArgs}` : ''}\` — ${sub.description}`;
    });
    fields.push({
      name: `Subcommands (${cmd.options.length})`,
      value: lines.join('\n').slice(0, 1020),
      inline: false,
    });
  } else {
    const argSig = cmd.options
      .map((o) => (o.required ? `<${o.name}>` : `[${o.name}]`))
      .join(' ');
    fields.push({
      name: 'Usage',
      value: `\`/${cmd.name} ${argSig}\``,
      inline: false,
    });
    fields.push({
      name: 'Options',
      value: cmd.options
        .map(
          (o) =>
            `• \`${o.name}\` (${o.required ? 'required' : 'optional'}) — ${o.description}`,
        )
        .join('\n')
        .slice(0, 1020),
      inline: false,
    });
  }

  return fields;
}

export function renderInteractiveHelp(
  topicRaw: string,
  commandQueryRaw: string,
  appUrl: string,
  isUpdate: boolean,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse {
  const commandQuery = commandQueryRaw.trim().replace(/^\/+/, '').toLowerCase();
  if (commandQuery) {
    const matched =
      ASCENDX_SLASH_COMMANDS.find((c) => c.name === commandQuery) ||
      ASCENDX_SLASH_COMMANDS.find((c) => c.name.includes(commandQuery));

    if (!matched) {
      return helpers.buildResponse(
        {
          title: `Command Not Found: /${commandQuery}`,
          description: `No slash command matched \`${commandQuery}\`. Click a category button below or run \`/help\` to browse all **${ASCENDX_SLASH_COMMANDS.length}** commands.`,
          color: 0xffd97d,
          footer: { text: 'Examples: /help command:pull · /help command:battle · /help command:craft' },
        },
        appUrl,
        {
          buttonLabel: '',
          extraButtons: makeHelpButtons(''),
          responseType: isUpdate ? 7 : 4,
        },
      );
    }

    return helpers.buildResponse(
      {
        title: `📘 Command Guide — /${matched.name}`,
        description: matched.description,
        color: 0xff87b2,
        fields: [
          ...formatCommandDetails(matched),
          {
            name: 'Prefix Equivalent (`ax<`)',
            value: `\`ax<${matched.name}\` works anywhere in chat with the same subcommands & buttons!`,
            inline: false,
          },
        ],
        footer: {
          text: `AscendX Bot v5.0 · Slash (/) & Prefix (ax<) · ${ASCENDX_SLASH_COMMANDS.length} commands live`,
        },
      },
      appUrl,
      {
        buttonLabel: '',
        extraButtons: makeHelpButtons(''),
        responseType: isUpdate ? 7 : 4,
      },
    );
  }

  const topic = topicRaw.trim().toLowerCase() as HelpCategoryId | '';
  if (topic && topic in HELP_CATEGORIES) {
    const cat = HELP_CATEGORIES[topic as HelpCategoryId];
    return helpers.buildResponse(
      {
        title: cat.title,
        description: cat.summary,
        color: cat.color,
        fields: cat.fields,
        footer: {
          text: `Supports both /slash and ax< prefix (e.g. ax<help battle) · ${ASCENDX_SLASH_COMMANDS.length} command groups live`,
        },
      },
      appUrl,
      {
        buttonLabel: '',
        extraButtons: makeHelpButtons(cat.id),
        responseType: isUpdate ? 7 : 4,
      },
    );
  }

  // Overview screen listing all 5 categories + interactive tabs
  return helpers.buildResponse(
    {
      title: `AscendX Bot v5.0 — Interactive Help (${ASCENDX_SLASH_COMMANDS.length} Commands)`,
      description:
        'Works with both **Slash Commands** (`/`) and **Prefix Commands** (`ax<` — e.g. `ax<pull mythic`, `ax<battle`, `ax<help battle`).\nClick any category button below to browse detailed commands!',
      color: 0xff87b2,
      fields: [
        {
          name: '🎴 Cards, Crates & Forge',
          value: '`/pull` · `/crates` · `/packs` · `/cards` · `/book` · `/craft` · `/album` · `/museum`',
          inline: false,
        },
        {
          name: '💰 Economy, Profile & Goals',
          value:
            '`/start` · `/hub` · `/profile` · `/passport` · `/stats` · `/daily` · `/weekly` · `/monthly` · `/claim` · `/balance` · `/shop` · `/rank` · `/leaderboard` · `/compare` · `/prestige` · `/achievements` · `/goals` · `/season`',
          inline: false,
        },
        {
          name: '⚔️ Battles, Raids, Clans & Trading',
          value: '`/battle` · `/raid` · `/clan` · `/quests` · `/trade`',
          inline: false,
        },
        {
          name: '🎮 Arcade, Social & Lore',
          value: '`/game` · `/social` · `/react` · `/birthday` · `/lore`',
          inline: false,
        },
        {
          name: '⚙️ Community & Utility',
          value:
            '`/giveaway` · `/poll` · `/remind` · `/customcommand` · `/server` · `/link` · `/invite` · `/support` · `/about` · `/ping`',
          inline: false,
        },
      ],
      footer: { text: 'Start with /start or /hub · Tap a category button below to switch pages!' },
    },
    appUrl,
    {
      buttonLabel: '',
      extraButtons: makeHelpButtons(''),
      responseType: isUpdate ? 7 : 4,
    },
  );
}

function renderGiveawayEmbed(
  gw: BotGiveawayRecord,
  appUrl: string,
  isUpdate: boolean,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse {
  const entrantList = Object.values(gw.entrants);
  const unixEnd = Math.floor(gw.endsAt / 1000);
  const isClosed = gw.ended || Date.now() >= gw.endsAt;

  const buttons: DiscordButtonDef[] = isClosed
    ? []
    : [
        {
          type: 2,
          style: 3,
          label: `🎉 Enter Giveaway (${entrantList.length})`,
          custom_id: `ax:giveaway:enter:${gw.id}`,
        },
      ];

  return helpers.buildResponse(
    {
      title: gw.ended ? `🏆 Giveaway Ended — ${gw.prize}` : `🎉 Giveaway — ${gw.prize}`,
      description: gw.ended
        ? gw.winners.length > 0
          ? `Congratulations to our winner${gw.winners.length === 1 ? '' : 's'}: ${gw.winners.map((w) => `**${w}**`).join(', ')}!`
          : 'No entrants joined before the giveaway closed.'
        : `Click **Enter Giveaway** below to join! Hosted by **${gw.hostName}**.`,
      color: gw.ended ? 0xffd97d : 0x80dfbd,
      fields: [
        { name: 'Giveaway ID', value: `\`${gw.id}\``, inline: true },
        { name: 'Winners', value: `${gw.winnersCount}`, inline: true },
        { name: 'Entrants', value: `${entrantList.length}`, inline: true },
        {
          name: gw.ended ? 'Status' : 'Ends',
          value: gw.ended ? 'Completed' : `<t:${unixEnd}:R>`,
          inline: true,
        },
      ],
      footer: {
        text: gw.ended
          ? 'AscendX Giveaways · Verified random draw'
          : `Host can draw winners early with /giveaway end id:${gw.id}`,
      },
    },
    appUrl,
    {
      buttonLabel: '',
      extraButtons: buttons,
      responseType: isUpdate ? 7 : 4,
    },
  );
}

function renderBattleFight(
  player: BotPlayerRecord,
  opponent: BotPlayerRecord | null,
  appUrl: string,
  rng: () => number,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse {
  const waitSec = checkGuildCommandCooldown('global', player.id, 'battle_fight', 30);
  if (waitSec > 0) {
    return helpers.buildResponse(
      {
        title: 'Arena Cooldown Active',
        description: `Your squad is recovering! Enter the Arena again in **${waitSec}s**.`,
        color: 0xffd97d,
      },
      appUrl,
      { ephemeral: true },
    );
  }

  const res = runCardBattle(player, opponent, rng);
  const completedGoals = checkAndCompleteGoals(player);
  const leadCard = findCardByQuery(res.leadCardId);
  const thumbUrl = leadCard ? formatAssetUrl(appUrl, leadCard.image) : undefined;

  const goalNote =
    completedGoals.length > 0
      ? `\n\n🎯 **Goal Completed!** Earned **+${(completedGoals.length * 200).toLocaleString()} AC**!`
      : '';

  return helpers.buildResponse(
    {
      title: res.won
        ? `⚔️ Arena Victory vs ${res.opponentName}!`
        : `🛡️ Arena Defeat vs ${res.opponentName}`,
      description: `${res.rounds.join('\n')}${res.synergyBonus ? '\n\n✨ **Faction Synergy Active (+15% Squad Power)!**' : ''}${goalNote}`,
      color: res.won ? 0x80dfbd : 0xff6b8b,
      thumbnail: thumbUrl ? { url: thumbUrl } : undefined,
      fields: [
        { name: 'Squad Power', value: `⚡ ${res.challengerPower} vs ${res.opponentPower}`, inline: true },
        {
          name: 'Arena ELO',
          value: `${player.battleRating} (${res.ratingDelta >= 0 ? '+' : ''}${res.ratingDelta})`,
          inline: true,
        },
        { name: 'Record', value: `${player.battleWins}W - ${player.battleLosses}L`, inline: true },
        { name: 'Rewards', value: `+${res.acReward} AC · +${res.xpReward} XP`, inline: true },
      ],
      footer: { text: 'Top 3 cards by power enter automatically · Match 2+ faction cards for +15% Synergy!' },
    },
    appUrl,
    {
      buttonLabel: 'Open Web Vault',
      extraButtons: [
        { type: 2, style: 1, label: '⚔️ Battle Again', custom_id: 'ax:battle:fight' },
      ],
    },
  );
}

export function handleExtendedButton(
  parts: string[],
  player: BotPlayerRecord,
  appUrl: string,
  rng: () => number,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse | null {
  const action = parts[1];

  if (action === 'help') {
    const topic = parts[2] || '';
    return renderInteractiveHelp(topic, '', appUrl, true, helpers);
  }

  if (action === 'battle' && parts[2] === 'fight') {
    return renderBattleFight(player, null, appUrl, rng, helpers);
  }

  if (action === 'giveaway' && parts[2] === 'enter') {
    const gwId = (parts[3] || '').toUpperCase();
    const gw = getBotState().giveaways[gwId];
    if (!gw) {
      return helpers.buildResponse(
        { title: 'Giveaway Not Found', description: `Giveaway \`${gwId}\` no longer exists.`, color: 0xffd97d },
        appUrl,
        { ephemeral: true },
      );
    }
    if (gw.ended || Date.now() >= gw.endsAt) {
      return helpers.buildResponse(
        { title: 'Giveaway Closed', description: `Giveaway \`${gwId}\` is no longer accepting entries.`, color: 0xffd97d },
        appUrl,
        { ephemeral: true },
      );
    }
    gw.entrants[player.id] = player.displayName;
    scheduleBotStateSave();
    return renderGiveawayEmbed(gw, appUrl, true, helpers);
  }

  return null;
}

function normalizeAlbumKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isValidBirthdayMmDd(value: string): boolean {
  const m = /^(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return false;
  const month = Number(m[1]);
  const day = Number(m[2]);
  if (month < 1 || month > 12) return false;
  const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= daysInMonth[month - 1];
}

export function handleExtendedCommand(
  commandName: string,
  subcommand: string | null,
  args: Record<string, string | number | boolean>,
  payload: DiscordInteractionPayload,
  player: BotPlayerRecord,
  appUrl: string,
  rng: () => number,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse | null {
  const state = getBotState();

  switch (commandName) {
    case 'help': {
      const topic = args['topic'] ? String(args['topic']) : '';
      const cmdQuery = args['command'] ? String(args['command']) : '';
      return renderInteractiveHelp(topic, cmdQuery, appUrl, false, helpers);
    }

    case 'battle': {
      if (subcommand === 'status') {
        const squad = [...player.cards]
          .sort((a, b) => getCardPower(b) - getCardPower(a))
          .slice(0, 3);
        const seriesSet = new Map<string, number>();
        let totalPower = 0;
        const squadLines = squad.map((c, idx) => {
          const def = findCardByQuery(c.cardId);
          if (def) seriesSet.set(def.series, (seriesSet.get(def.series) || 0) + 1);
          const pwr = getCardPower(c);
          totalPower += pwr;
          return `${idx + 1}. **${def?.name ?? c.cardId}** (${c.finishName}) · ⚡ ${pwr} · *${def?.series ?? 'Unknown'}*`;
        });
        const hasSynergy = [...seriesSet.values()].some((cnt) => cnt >= 2);
        const totalMatches = player.battleWins + player.battleLosses;
        const winRate = totalMatches > 0 ? `${Math.round((player.battleWins / totalMatches) * 100)}%` : '—';

        return helpers.buildResponse(
          {
            title: `⚔️ Arena Profile — ${player.displayName}`,
            description: `**Active 3-Card Squad:**\n${squadLines.join('\n') || 'Pull cards with `/pull` to build your squad!'}\n\n${hasSynergy ? '✨ **Faction Synergy Active (+15% Power)**' : 'Tip: Collect 2+ top cards from the same faction for +15% Synergy.'}`,
            color: 0xb8a4ff,
            fields: [
              { name: 'Arena ELO', value: `${player.battleRating}`, inline: true },
              { name: 'Record', value: `${player.battleWins}W - ${player.battleLosses}L (${winRate})`, inline: true },
              { name: 'Base Squad Power', value: `⚡ ${totalPower}`, inline: true },
            ],
          },
          appUrl,
          {
            extraButtons: [{ type: 2, style: 1, label: '⚔️ Enter Battle', custom_id: 'ax:battle:fight' }],
          },
        );
      }

      if (subcommand === 'leaderboard') {
        const ranked = Object.values(state.players)
          .sort((a, b) => b.battleRating - a.battleRating || b.battleWins - a.battleWins)
          .slice(0, 10);
        const lines = ranked.map(
          (p, i) => `**#${i + 1}** **${p.displayName}** — **${p.battleRating} ELO** (${p.battleWins}W-${p.battleLosses}L)`,
        );
        return helpers.buildResponse(
          {
            title: '🏆 AscendX Battle Arena Leaderboard',
            description: lines.join('\n') || 'No Arena matches recorded yet — be the first with `/battle fight`!',
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      if (subcommand === 'rewards') {
        return helpers.buildResponse(
          {
            title: '⚔️ Battle Arena Rules & Rewards',
            description:
              'Your top **3 cards by Power** automatically enter a 3-round duel against an NPC Ascendant or a tagged Discord player.',
            color: 0xb8a4ff,
            fields: [
              { name: 'Victory Reward', value: '+160 AC · +140 XP · +24 ELO', inline: true },
              { name: 'Participation Reward', value: '+35 AC · +45 XP · -12 ELO', inline: true },
              { name: 'Cooldown & Synergy', value: '30s cooldown · 2+ squad cards from the same series = **+15% Power**', inline: false },
            ],
          },
          appUrl,
          {
            extraButtons: [{ type: 2, style: 1, label: '⚔️ Fight Now', custom_id: 'ax:battle:fight' }],
          },
        );
      }

      // Default: fight
      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      let opponent: BotPlayerRecord | null = null;
      if (targetRef && targetRef.id !== player.id) {
        opponent = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;
      }
      return renderBattleFight(player, opponent, appUrl, rng, helpers);
    }

    case 'craft': {
      if (subcommand === 'forge') {
        const recipeId = String(args['recipe'] || '').trim().toLowerCase();
        const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
        if (!recipe) {
          return helpers.buildResponse(
            {
              title: 'Recipe Not Found',
              description: 'Run `/craft recipes` to view all available foil infusions and pack recipes.',
              color: 0xffd97d,
            },
            appUrl,
          );
        }

        if (player.acBalance < recipe.costAc) {
          return helpers.buildResponse(
            {
              title: 'Insufficient Ascend Coins',
              description: `**${recipe.name}** costs **${recipe.costAc.toLocaleString()} AC**, and you have **${player.acBalance.toLocaleString()} AC**.`,
              color: 0xff6b8b,
            },
            appUrl,
          );
        }

        if (recipe.kind === 'pack') {
          adjustCoins(player, -recipe.costAc, `Crafted ${recipe.name}`);
          player.packsOwned[recipe.packId] = (player.packsOwned[recipe.packId] || 0) + 1;
          player.craftsCompleted += 1;
          const xpRes = addXpAndCheckMilestones(player, 120);
          const packDef = MILESTONE_PACKS.find((p) => p.id === recipe.packId);
          const thumb = packDef ? formatAssetUrl(appUrl, packDef.image) : undefined;
          scheduleBotStateSave();

          return helpers.buildResponse(
            {
              title: `🔨 Forged ${packDef?.name ?? recipe.name}!`,
              description: `**${player.displayName}** synthesized **1× ${packDef?.name ?? recipe.packId}** into their pack inventory! Open it anytime with \`/packs open pack:${recipe.packId}\`.`,
              color: 0x80dfbd,
              thumbnail: thumb ? { url: thumb } : undefined,
              fields: [
                { name: 'Cost', value: `-${recipe.costAc.toLocaleString()} AC`, inline: true },
                { name: 'Owned Packs', value: `${player.packsOwned[recipe.packId]}×`, inline: true },
                { name: 'XP Earned', value: `+${xpRes.xpAdded} XP`, inline: true },
              ],
            },
            appUrl,
          );
        }

        // Foil finish infusion
        const cardQuery = String(args['card'] || '').trim();
        if (!cardQuery) {
          return helpers.buildResponse(
            {
              title: 'Card Required for Foil Infusion',
              description: `Specify an unlocked card from your vault: \`/craft forge recipe:${recipe.id} card:<name or UID>\`.`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }

        const owned = findOwnedCard(player, cardQuery);
        if (!owned) {
          return helpers.buildResponse(
            {
              title: 'Card Not In Vault',
              description: `Could not find \`${cardQuery}\` in your vault. Check \`/cards collection\` for exact names or UIDs.`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        if (owned.locked) {
          return helpers.buildResponse(
            {
              title: 'Card Is Locked',
              description: `Unlock \`${owned.uid}\` first with \`/cards unlock card:${owned.uid}\` before infusing it in the Forge.`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        if (owned.finishName.toLowerCase() === recipe.targetFinish.toLowerCase()) {
          return helpers.buildResponse(
            {
              title: 'Already Infused',
              description: `That card already carries the **${owned.finishName}** finish!`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }

        const prevFinish = owned.finishName;
        adjustCoins(player, -recipe.costAc, `Forged ${recipe.targetFinish} on ${owned.cardId}`);
        owned.finishName = recipe.targetFinish;
        owned.locked = true; // Auto-protect newly infused foil
        player.craftsCompleted += 1;
        const xpRes = addXpAndCheckMilestones(player, 180);
        checkAndAwardAchievements(player);
        scheduleBotStateSave();

        const def = findCardByQuery(owned.cardId);
        const artUrl = def ? formatAssetUrl(appUrl, def.image) : undefined;
        return helpers.buildResponse(
          {
            title: `✨ Foil Infusion Complete — ${def?.name ?? owned.cardId}!`,
            description: `**${player.displayName}** transformed **${def?.name ?? owned.cardId}** (\`${owned.uid}\`) from **${prevFinish}** → **${owned.finishName}** and auto-locked it!`,
            color: 0xff87b2,
            image: artUrl ? { url: artUrl } : undefined,
            fields: [
              { name: 'New Power', value: `⚡ ${getCardPower(owned)}`, inline: true },
              { name: 'Cost', value: `-${recipe.costAc.toLocaleString()} AC`, inline: true },
              { name: 'XP Earned', value: `+${xpRes.xpAdded} XP`, inline: true },
            ],
          },
          appUrl,
        );
      }

      // Default: recipes
      return helpers.buildResponse(
        {
          title: '🔨 AscendX Foil Forge & Pack Crafting',
          description:
            'Spend Ascend Coins (AC) to infuse unlocked cards with rare collector finishes or synthesize Elite & Moon Court Packs.',
          color: 0xff87b2,
          fields: CRAFT_RECIPES.map((r) => ({
            name: `${r.name} — ${r.costAc.toLocaleString()} AC`,
            value: `${r.description}\n\`/craft forge recipe:${r.id}${r.kind === 'finish' ? ' card:<name>' : ''}\``,
            inline: false,
          })),
          footer: { text: `Total crafts completed by ${player.displayName}: ${player.craftsCompleted}` },
        },
        appUrl,
      );
    }

    case 'album': {
      if (subcommand === 'create') {
        const rawName = String(args['name'] || '').trim().slice(0, 32);
        if (rawName.length < 2) {
          return helpers.buildResponse(
            { title: 'Invalid Album Name', description: 'Album titles must be 2–32 characters.', color: 0xffd97d },
            appUrl,
          );
        }
        const key = normalizeAlbumKey(rawName);
        if (player.albums[key]) {
          return helpers.buildResponse(
            { title: 'Album Already Exists', description: `You already have an album named **${player.albums[key].name}**.`, color: 0xffd97d },
            appUrl,
          );
        }
        if (Object.keys(player.albums).length >= 12) {
          return helpers.buildResponse(
            { title: 'Album Limit Reached', description: 'You can maintain up to 12 custom collector albums.', color: 0xffd97d },
            appUrl,
          );
        }
        player.albums[key] = {
          name: rawName,
          cardUids: [],
          createdAt: new Date().toISOString(),
        };
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `📖 Created Album — ${rawName}`,
            description: `Add owned cards anytime using \`/album add album:${rawName} card:<name or UID>\`.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'add') {
        const albumKey = normalizeAlbumKey(String(args['album'] || ''));
        const album = player.albums[albumKey];
        if (!album) {
          return helpers.buildResponse(
            { title: 'Album Not Found', description: `No album named \`${args['album']}\`. Create one with \`/album create\`.`, color: 0xffd97d },
            appUrl,
          );
        }
        const owned = findOwnedCard(player, String(args['card'] || ''));
        if (!owned) {
          return helpers.buildResponse(
            { title: 'Card Not In Vault', description: 'You can only add cards currently in your vault.', color: 0xffd97d },
            appUrl,
          );
        }
        if (album.cardUids.includes(owned.uid)) {
          return helpers.buildResponse(
            { title: 'Already In Album', description: `Card \`${owned.uid}\` is already inside **${album.name}**.`, color: 0xffd97d },
            appUrl,
          );
        }
        if (album.cardUids.length >= 20) {
          return helpers.buildResponse(
            { title: 'Album Full', description: 'Each custom album holds up to 20 cards.', color: 0xffd97d },
            appUrl,
          );
        }
        album.cardUids.push(owned.uid);
        scheduleBotStateSave();
        const def = findCardByQuery(owned.cardId);
        return helpers.buildResponse(
          {
            title: `Added to ${album.name}`,
            description: `Pinned **${def?.name ?? owned.cardId}** (${owned.finishName}, \`${owned.uid}\`) into **${album.name}** (${album.cardUids.length}/20).`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        const albumKey = normalizeAlbumKey(String(args['album'] || ''));
        const album = player.albums[albumKey];
        if (!album) {
          return helpers.buildResponse(
            { title: 'Album Not Found', description: `No album named \`${args['album']}\`.`, color: 0xffd97d },
            appUrl,
          );
        }
        const owned = findOwnedCard(player, String(args['card'] || ''));
        const targetUid = owned ? owned.uid : String(args['card'] || '').trim().toUpperCase();
        const idx = album.cardUids.indexOf(targetUid);
        if (idx === -1) {
          return helpers.buildResponse(
            { title: 'Card Not In Album', description: `Card \`${args['card']}\` was not found inside **${album.name}**.`, color: 0xffd97d },
            appUrl,
          );
        }
        album.cardUids.splice(idx, 1);
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `Removed from ${album.name}`,
            description: `Removed card \`${targetUid}\` from **${album.name}**.`,
            color: 0xb8a4ff,
          },
          appUrl,
        );
      }

      if (subcommand === 'view') {
        const albumKey = normalizeAlbumKey(String(args['album'] || ''));
        const album = player.albums[albumKey];
        if (!album) {
          return helpers.buildResponse(
            { title: 'Album Not Found', description: `No album named \`${args['album']}\`. Use \`/album list\` to see your albums.`, color: 0xffd97d },
            appUrl,
          );
        }
        const ownedCards = album.cardUids
          .map((uid) => player.cards.find((c) => c.uid === uid))
          .filter((c): c is BotOwnedCard => Boolean(c));
        const totalPower = ownedCards.reduce((sum, c) => sum + getCardPower(c), 0);
        const leadDef = ownedCards[0] ? findCardByQuery(ownedCards[0].cardId) : undefined;
        const thumbUrl = leadDef ? formatAssetUrl(appUrl, leadDef.image) : undefined;

        return helpers.buildResponse(
          {
            title: `📖 Collector Album — ${album.name}`,
            description:
              ownedCards.length > 0
                ? ownedCards
                    .map((c) => {
                      const d = findCardByQuery(c.cardId);
                      return `• \`${c.uid}\` **${d?.name ?? c.cardId}** · *${c.rarityName}* · ${c.finishName} (⚡${getCardPower(c)})`;
                    })
                    .join('\n')
                : 'This album is empty. Add cards with `/album add`!',
            color: 0xff87b2,
            thumbnail: thumbUrl ? { url: thumbUrl } : undefined,
            fields: [
              { name: 'Cards', value: `${ownedCards.length} / 20`, inline: true },
              { name: 'Total Album Power', value: `⚡ ${totalPower.toLocaleString()}`, inline: true },
            ],
          },
          appUrl,
        );
      }

      // Default / list
      const albumEntries = Object.values(player.albums);
      return helpers.buildResponse(
        {
          title: `📖 ${player.displayName}'s Custom Albums`,
          description:
            albumEntries.length > 0
              ? albumEntries.map((a) => `• **${a.name}** — ${a.cardUids.length} card${a.cardUids.length === 1 ? '' : 's'}`).join('\n')
              : 'You have not created a custom album yet!\nStart one with `/album create name:Moon Favorites`.',
          color: 0xff87b2,
          fields: [
            {
              name: '12 Collector Finishes',
              value: FINISHES.map((f) => {
                const odds = f.moon > 0 && f.base === 0 ? f.moon : f.base;
                return `${f.name} (${formatPercent(odds / 1_000_000)})`;
              }).join(' · '),
              inline: false,
            },
          ],
        },
        appUrl,
      );
    }

    case 'giveaway': {
      if (subcommand === 'start') {
        const prize = String(args['prize'] || '').trim().slice(0, 100);
        const minutes = Math.min(10080, Math.max(1, Number(args['minutes'] ?? 60) || 60));
        const winnersCount = Math.min(5, Math.max(1, Number(args['winners'] ?? 1) || 1));
        if (prize.length < 2) {
          return helpers.buildResponse(
            { title: 'Invalid Prize', description: 'Provide a prize description (2–100 chars).', color: 0xffd97d },
            appUrl,
          );
        }
        const id = `GW-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        const gw: BotGiveawayRecord = {
          id,
          prize,
          hostName: player.displayName,
          hostId: player.id,
          winnersCount,
          endsAt: Date.now() + minutes * 60_000,
          entrants: {},
          ended: false,
          winners: [],
        };
        state.giveaways[id] = gw;
        scheduleBotStateSave();
        return renderGiveawayEmbed(gw, appUrl, false, helpers);
      }

      if (subcommand === 'end') {
        const id = String(args['id'] || '').trim().toUpperCase();
        const gw = state.giveaways[id];
        if (!gw) {
          return helpers.buildResponse(
            { title: 'Giveaway Not Found', description: `No giveaway with ID \`${id}\`.`, color: 0xffd97d },
            appUrl,
          );
        }
        if (gw.hostId !== player.id) {
          return helpers.buildResponse(
            { title: 'Host Only', description: `Only **${gw.hostName}** can end giveaway \`${gw.id}\`.`, color: 0xff6b8b },
            appUrl,
          );
        }
        if (gw.ended) {
          return renderGiveawayEmbed(gw, appUrl, false, helpers);
        }

        const pool = Object.entries(gw.entrants);
        const picked: string[] = [];
        const copy = [...pool];
        while (picked.length < gw.winnersCount && copy.length > 0) {
          const idx = Math.floor(rng() * copy.length) % copy.length;
          const [chosen] = copy.splice(idx, 1);
          picked.push(chosen[1]);
        }
        gw.ended = true;
        gw.winners = picked;
        scheduleBotStateSave();
        return renderGiveawayEmbed(gw, appUrl, false, helpers);
      }

      // list
      const all = Object.values(state.giveaways).slice(-8).reverse();
      return helpers.buildResponse(
        {
          title: '🎉 AscendX Giveaways',
          description:
            all.length > 0
              ? all
                  .map(
                    (g) =>
                      `• \`${g.id}\` **${g.prize}** — ${Object.keys(g.entrants).length} entrant(s) · ${g.ended ? `Ended (Winners: ${g.winners.join(', ') || 'None'})` : `Ends <t:${Math.floor(g.endsAt / 1000)}:R>`}`,
                  )
                  .join('\n')
              : 'No giveaways yet! Launch one with `/giveaway start prize:"5,000 AC" minutes:60`.',
          color: 0x80dfbd,
        },
        appUrl,
      );
    }

    case 'goals': {
      if (subcommand === 'add') {
        const metric = String(args['metric'] || 'level') as BotGoalRecord['metric'];
        const allowed: BotGoalRecord['metric'][] = ['level', 'coins', 'cards', 'streak', 'battles'];
        if (!allowed.includes(metric)) {
          return helpers.buildResponse(
            { title: 'Invalid Metric', description: 'Pick level, coins, cards, streak, or battles.', color: 0xffd97d },
            appUrl,
          );
        }
        const target = Math.min(10_000_000, Math.max(1, Math.round(Number(args['target'] ?? 1) || 1)));
        if (player.goals.length >= 8) {
          return helpers.buildResponse(
            { title: 'Goal Limit Reached', description: 'Remove an existing goal with `/goals remove` first (max 8).', color: 0xffd97d },
            appUrl,
          );
        }
        const goal: BotGoalRecord = {
          id: `G-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
          metric,
          target,
          completed: false,
          createdAt: new Date().toISOString(),
        };
        player.goals.push(goal);
        const completedNow = checkAndCompleteGoals(player);
        scheduleBotStateSave();
        const cur = getGoalCurrentValue(player, metric);

        return helpers.buildResponse(
          {
            title: completedNow.length > 0 ? `🎯 Goal Already Met! (+200 AC)` : `🎯 Goal Created — ${goal.id}`,
            description: `Target: Reach **${target.toLocaleString()} ${metric}**\n\`${helpers.makeProgressBar(cur, target, 12)}\` (${cur.toLocaleString()} / ${target.toLocaleString()})`,
            color: completedNow.length > 0 ? 0x80dfbd : 0xb8a4ff,
            footer: { text: 'Completing any goal automatically pays +200 AC & +150 XP!' },
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        const id = String(args['id'] || '').trim().toUpperCase();
        const idx = player.goals.findIndex((g) => g.id === id);
        if (idx === -1) {
          return helpers.buildResponse(
            { title: 'Goal Not Found', description: `No goal with ID \`${id}\`. Check \`/goals view\`.`, color: 0xffd97d },
            appUrl,
          );
        }
        player.goals.splice(idx, 1);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: `Goal ${id} Removed`, description: 'Your goals list has been updated.', color: 0xb8a4ff },
          appUrl,
        );
      }

      // view
      const freshlyCompleted = checkAndCompleteGoals(player);
      const lines = player.goals.map((g) => {
        const cur = getGoalCurrentValue(player, g.metric);
        const icon = g.completed ? '✅' : '🎯';
        return `${icon} \`${g.id}\` **${g.metric.toUpperCase()} ${g.target.toLocaleString()}** — \`${helpers.makeProgressBar(cur, g.target, 10)}\` (${cur.toLocaleString()}/${g.target.toLocaleString()})`;
      });

      return helpers.buildResponse(
        {
          title: `🎯 ${player.displayName}'s Progression Goals`,
          description:
            (freshlyCompleted.length > 0
              ? `🎉 **Completed ${freshlyCompleted.length} goal(s)!** Awarded **+${(freshlyCompleted.length * 200).toLocaleString()} AC**!\n\n`
              : '') +
            (lines.join('\n') || 'No active goals yet. Create one with `/goals add` to earn +200 AC bonuses!'),
          color: 0x80dfbd,
        },
        appUrl,
      );
    }

    case 'remind': {
      if (subcommand === 'create') {
        const minutes = Math.min(10080, Math.max(1, Math.round(Number(args['minutes'] ?? 15) || 15)));
        const note = String(args['note'] || '').trim().slice(0, 140);
        if (!note) {
          return helpers.buildResponse(
            { title: 'Note Required', description: 'Include what you want to be reminded about.', color: 0xffd97d },
            appUrl,
          );
        }
        if (player.reminders.length >= 10) {
          return helpers.buildResponse(
            { title: 'Reminder Limit Reached', description: 'Cancel an old reminder first (max 10).', color: 0xffd97d },
            appUrl,
          );
        }
        const dueAt = Date.now() + minutes * 60_000;
        const id = `RM-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        player.reminders.push({
          id,
          note,
          dueAt,
          createdAt: new Date().toISOString(),
        });
        scheduleBotStateSave();
        const unix = Math.floor(dueAt / 1000);
        return helpers.buildResponse(
          {
            title: `⏰ Reminder Scheduled — ${id}`,
            description: `**"${note}"**\nDue <t:${unix}:R> (<t:${unix}:t>).`,
            color: 0x7dd3fc,
          },
          appUrl,
        );
      }

      if (subcommand === 'cancel') {
        const id = String(args['id'] || '').trim().toUpperCase();
        const idx = player.reminders.findIndex((r) => r.id === id);
        if (idx === -1) {
          return helpers.buildResponse(
            { title: 'Reminder Not Found', description: `No reminder with ID \`${id}\`.`, color: 0xffd97d },
            appUrl,
          );
        }
        player.reminders.splice(idx, 1);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: `Reminder ${id} Cancelled`, description: 'Removed from your active reminders.', color: 0xb8a4ff },
          appUrl,
        );
      }

      // list
      const active = player.reminders.filter((r) => r.dueAt > Date.now() - 86_400_000);
      return helpers.buildResponse(
        {
          title: `⏰ ${player.displayName}'s Reminders`,
          description:
            active.length > 0
              ? active
                  .map((r) => `• \`${r.id}\` **${r.note}** — <t:${Math.floor(r.dueAt / 1000)}:R>`)
                  .join('\n')
              : 'No active reminders. Set one with `/remind create minutes:30 note:"Claim daily"`.',
          color: 0x7dd3fc,
        },
        appUrl,
      );
    }

    case 'birthday': {
      if (subcommand === 'set') {
        const rawDate = String(args['date'] || '').trim();
        if (!isValidBirthdayMmDd(rawDate)) {
          return helpers.buildResponse(
            {
              title: 'Invalid Date Format',
              description: 'Use `MM-DD` format (for example `04-18` or `11-05`).',
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        player.birthday = rawDate;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🎂 Birthday Saved!',
            description: `Your AscendX Passport birthday is now set to **${rawDate}**.`,
            color: 0xff87b2,
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        player.birthday = '';
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: 'Birthday Cleared', description: 'Removed your birthday from your AscendX Passport.', color: 0xb8a4ff },
          appUrl,
        );
      }

      const community = Object.values(state.players)
        .filter((p) => Boolean(p.birthday))
        .slice(0, 10)
        .map((p) => `• **${p.displayName}** — \`${p.birthday}\``);
      return helpers.buildResponse(
        {
          title: '🎂 AscendX Birthdays',
          description: `**Your Birthday:** ${player.birthday ? `\`${player.birthday}\`` : 'Not set (`/birthday set date:MM-DD`)'}\n\n**Community Birthdays:**\n${community.join('\n') || 'None saved yet!'}`,
          color: 0xff87b2,
        },
        appUrl,
      );
    }

    case 'customcommand': {
      if (subcommand === 'create') {
        const key = String(args['key'] || '').trim().toLowerCase().replace(/^\/+/, '');
        const reply = String(args['reply'] || '').trim().slice(0, 400);
        if (!/^[a-z0-9_-]{2,24}$/.test(key)) {
          return helpers.buildResponse(
            {
              title: 'Invalid Keyword',
              description: 'Command keys must be 2–24 lowercase letters, numbers, `-`, or `_`.',
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        if (!reply) {
          return helpers.buildResponse(
            { title: 'Reply Required', description: 'Provide response text for this custom command.', color: 0xffd97d },
            appUrl,
          );
        }
        if (!state.customCommands[key] && Object.keys(state.customCommands).length >= 40) {
          return helpers.buildResponse(
            { title: 'Custom Command Limit Reached', description: 'Delete an unused custom command first (max 40).', color: 0xffd97d },
            appUrl,
          );
        }
        state.customCommands[key] = {
          key,
          reply,
          authorName: player.displayName,
          uses: state.customCommands[key]?.uses ?? 0,
          createdAt: new Date().toISOString(),
        };
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `⚙️ Custom Command Saved — ${key}`,
            description: `Trigger it anytime with \`/customcommand run key:${key}\`.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'run') {
        const key = String(args['key'] || '').trim().toLowerCase();
        const cc = state.customCommands[key];
        if (!cc) {
          return helpers.buildResponse(
            { title: 'Custom Command Not Found', description: `No custom command \`${key}\`. Run \`/customcommand list\`.`, color: 0xffd97d },
            appUrl,
          );
        }
        cc.uses += 1;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `💬 ${cc.key}`,
            description: cc.reply,
            color: 0xb8a4ff,
            footer: { text: `Created by ${cc.authorName} · Used ${cc.uses} time${cc.uses === 1 ? '' : 's'}` },
          },
          appUrl,
        );
      }

      if (subcommand === 'delete') {
        const key = String(args['key'] || '').trim().toLowerCase();
        if (!state.customCommands[key]) {
          return helpers.buildResponse(
            { title: 'Not Found', description: `No custom command \`${key}\` exists.`, color: 0xffd97d },
            appUrl,
          );
        }
        delete state.customCommands[key];
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: `Deleted Custom Command — ${key}`, description: 'Removed from server commands.', color: 0xb8a4ff },
          appUrl,
        );
      }

      const list = Object.values(state.customCommands);
      return helpers.buildResponse(
        {
          title: '⚙️ Custom Server Commands',
          description:
            list.length > 0
              ? list.map((c) => `• \`${c.key}\` — by **${c.authorName}** (${c.uses} uses)`).join('\n')
              : 'No custom commands yet! Add one with `/customcommand create key:rules reply:"Be kind and Rise Above!"`.',
          color: 0x7dd3fc,
        },
        appUrl,
      );
    }

    case 'server': {
      if (subcommand === 'welcome') {
        const msg = String(args['message'] || '').trim().slice(0, 220);
        if (!msg) {
          return helpers.buildResponse(
            { title: 'Message Required', description: 'Provide a welcome message.', color: 0xffd97d },
            appUrl,
          );
        }
        state.serverSettings.welcomeMessage = msg;
        state.serverSettings.welcomeEnabled = true;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '⚙️ Server Welcome Message Updated',
            description: `**Preview:**\n${msg.replace(/\{user\}/gi, `**${player.displayName}**`)}`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'levelrole') {
        const level = Math.min(500, Math.max(1, Math.round(Number(args['level'] ?? 5) || 5)));
        const role = String(args['role'] || '').trim().slice(0, 40);
        if (role.length < 2) {
          return helpers.buildResponse(
            { title: 'Invalid Role Title', description: 'Role name must be 2–40 characters.', color: 0xffd97d },
            appUrl,
          );
        }
        state.serverSettings.levelRoles[String(level)] = role;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `🎖️ Level-Role Milestone Saved`,
            description: `Players reaching **Level ${level}** now earn the **${role}** milestone role!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      const totalCards = Object.values(state.players).reduce((s, p) => s + p.cards.length, 0);
      const activeGws = Object.values(state.giveaways).filter((g) => !g.ended).length;
      const roleLines = Object.entries(state.serverSettings.levelRoles)
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([lvl, role]) => `Lv.${lvl} → **${role}**`)
        .join(' · ');

      return helpers.buildResponse(
        {
          title: '🏛️ AscendX Community Server Profile',
          description: `**Welcome Banner:** ${state.serverSettings.welcomeMessage.replace(/\{user\}/gi, player.displayName)}`,
          color: 0xb8a4ff,
          fields: [
            { name: 'Tracked Players', value: `${Object.keys(state.players).length}`, inline: true },
            { name: 'Clans & Giveaways', value: `${Object.keys(state.clans).length} clans · ${activeGws} active giveaways`, inline: true },
            { name: 'Total Cards Pulled', value: `${totalCards.toLocaleString()}`, inline: true },
            { name: 'Level-Role Milestones', value: roleLines || 'None configured', inline: false },
          ],
        },
        appUrl,
      );
    }

    case 'stats': {
      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      const foilCount = target.cards.filter((c) => c.finishName !== 'Standard').length;
      const uniqueCount = new Set(target.cards.map((c) => c.cardId)).size;
      const raidContrib = state.raid.contributors[target.id]?.damage ?? 0;

      return helpers.buildResponse(
        {
          title: `📊 Detailed RPG Stats — ${target.displayName}`,
          description: `Division **${target.division}** · Lv.${target.level} · Prestige **★${target.prestige}**`,
          color: 0xb8a4ff,
          fields: [
            { name: 'Total XP', value: `${target.xp.toLocaleString()} XP`, inline: true },
            { name: 'Lifetime Earned', value: `${target.lifetimeEarned.toLocaleString()} AC`, inline: true },
            { name: 'Lifetime Spent', value: `${target.lifetimeSpent.toLocaleString()} AC`, inline: true },
            { name: 'Codex & Foils', value: `${uniqueCount}/${CARDS.length} unique · ${foilCount} foils`, inline: true },
            { name: 'Battle Arena', value: `${target.battleRating} ELO (${target.battleWins}W-${target.battleLosses}L)`, inline: true },
            { name: 'Forge & Raid', value: `${target.craftsCompleted} crafts · ${raidContrib.toLocaleString()} raid DMG`, inline: true },
            { name: 'Achievements', value: `${target.achievements.length} / ${ACHIEVEMENT_CATALOG.length}`, inline: true },
            { name: 'Albums & Goals', value: `${Object.keys(target.albums).length} albums · ${target.goals.filter((g) => g.completed).length} goals done`, inline: true },
            { name: 'Streak & Rep', value: `🔥 ${target.dailyStreak}d · ${target.repReceived} Rep`, inline: true },
          ],
        },
        appUrl,
      );
    }

    case 'season': {
      const totalPlayers = Object.keys(state.players).length;
      const totalBattles = Object.values(state.players).reduce(
        (sum, p) => sum + p.battleWins + p.battleLosses,
        0,
      );
      return helpers.buildResponse(
        {
          title: `🌙 ${state.season.name}`,
          description:
            `Welcome to **Season ${state.season.number}**! Everyone starts fresh on an even playing field — collect all 103 cards, chase 12 collector foil mutations (up to 1-in-1,000,000 Singularity), battle in the 3-Card Arena, and rally your clan against the Ninth Bell Raid.`,
          color: 0xff87b2,
          fields: [
            { name: 'Season Launched', value: state.season.startedAt.slice(0, 10), inline: true },
            { name: 'Factions & Codex', value: `${CARD_SERIES.length} factions · ${CARDS.length} cards`, inline: true },
            { name: 'Ranked Divisions', value: `${DIVISIONS.length} tiers (Rookie → Immortal)`, inline: true },
            { name: 'Foil Finishes', value: `${FINISHES.length} finishes (up to 1-in-1,000,000)`, inline: true },
            { name: 'Active Raid Boss', value: `Tier ${state.raid.tier} ${state.raid.bossName} (${state.raid.defeatedCount} defeated)`, inline: true },
            { name: 'Season Activity', value: `${totalPlayers} players · ${totalBattles} arena battles`, inline: true },
          ],
          footer: { text: `Season ${state.season.number} · Use /packs milestones to check every seasonal pack reward up to Lv.500.` },
        },
        appUrl,
      );
    }

    case 'passport': {
      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      const clan = target.clanId ? state.clans[target.clanId] : null;
      const uniqueCount = new Set(target.cards.map((c) => c.cardId)).size;
      const codexPct = Math.round((uniqueCount / Math.max(1, CARDS.length)) * 100);
      const badgeUrl = formatAssetUrl(appUrl, getDivisionBadgePath(target.division));
      const featured = findCardByQuery(target.equipped.featuredCardId || target.cards[0]?.cardId || 'ren');
      const artUrl = featured ? formatAssetUrl(appUrl, featured.image) : undefined;

      return helpers.buildResponse(
        {
          title: `🪪 AscendX Wayfinder Passport — ${target.displayName}`,
          description: `**Title:** ${target.equipped.title || 'Wayfinder'}\n**Passport ID:** \`AX-${target.id.slice(-6).toUpperCase()}\` · **Joined:** ${target.createdAt.slice(0, 10)}`,
          color: 0xff87b2,
          thumbnail: badgeUrl ? { url: badgeUrl } : undefined,
          image: artUrl ? { url: artUrl } : undefined,
          fields: [
            { name: 'Division', value: `${target.division} (Lv.${target.level})`, inline: true },
            { name: 'Clan', value: clan ? `[${clan.tag}] ${clan.name}` : 'Freelance', inline: true },
            { name: 'Birthday', value: target.birthday || 'Not set', inline: true },
            { name: 'Codex Completion', value: `${uniqueCount}/${CARDS.length} (${codexPct}%)`, inline: true },
            { name: 'Arena ELO', value: `${target.battleRating} (${target.battleWins}W)`, inline: true },
            { name: 'Custom Albums', value: `${Object.keys(target.albums).length}`, inline: true },
          ],
          footer: { text: 'Official AscendX Wayfinder Credential · Update with /birthday set & /cards showcase' },
        },
        appUrl,
        {
          buttonLabel: 'Open Profile Studio',
          renderHint: { kind: 'profile', targetUserId: target.id },
        },
      );
    }

    case 'museum': {
      const entries: Array<{ owner: string; card: BotOwnedCard; power: number }> = [];
      for (const p of Object.values(state.players)) {
        for (const c of p.cards) {
          entries.push({ owner: p.displayName, card: c, power: getCardPower(c) });
        }
      }
      entries.sort((a, b) => b.power - a.power || b.card.tier - a.card.tier);
      const top = entries.slice(0, 8);
      const leadDef = top[0] ? findCardByQuery(top[0].card.cardId) : findCardByQuery('io');
      const artUrl = leadDef ? formatAssetUrl(appUrl, leadDef.image) : undefined;

      const exhibitLines =
        top.length > 0
          ? top.map((e, i) => {
              const def = findCardByQuery(e.card.cardId);
              return `**#${i + 1}** **${def?.name ?? e.card.cardId}** (*${e.card.rarityName}* · **${e.card.finishName}**) — ⚡${e.power} · pulled by **${e.owner}**`;
            })
          : CARDS.filter((c) => c.tier >= 6)
              .slice(0, 5)
              .map(
                (c, i) =>
                  `**#${i + 1}** **${c.name}** (*${RARITY_TIERS[c.tier]?.name}*) — Unclaimed Exhibit! Hunt in \`/pull\`.`,
              );

      return helpers.buildResponse(
        {
          title: '🏛️ Global AscendX Collector Museum',
          description: `The rarest and highest-power cards ever pulled or forged across AscendX:\n\n${exhibitLines.join('\n')}`,
          color: 0xffd97d,
          thumbnail: artUrl ? { url: artUrl } : undefined,
          footer: { text: 'Pull Mythic foils or use /craft forge to claim the #1 Museum pedestal!' },
        },
        appUrl,
      );
    }

    case 'invite':
      return helpers.buildResponse(
        {
          title: '✨ Invite AscendX Bot v5.0 to Your Server',
          description:
            `Bring all **${ASCENDX_SLASH_COMMANDS.length} slash command groups** — 103 anime cards, 12 collector foils, 3-Card Battle Arena, Ninth Bell Raids, Clans, Giveaways & Polls — to any Discord community.\nOfficial Website: **${appUrl}**`,
          color: 0xff87b2,
          fields: [
            { name: 'Slash & Prefix Support', value: 'Full Slash Commands + customizable `ax<` prefix', inline: true },
            { name: 'Web Vault Sync', value: `Visit [${appUrl.replace(/^https?:\/\//, '')}](${appUrl}) or run \`/link\``, inline: true },
          ],
          footer: { text: `AscendX — Rise Above · ${appUrl.replace(/^https?:\/\//, '')}` },
        },
        appUrl,
        {
          buttonLabel: 'Open AscendX Website',
          buttonPath: '/',
          extraButtons: [
            {
              type: 2,
              style: 5,
              label: 'Invite AscendX Bot',
              url: DISCORD_INVITE_URL,
            },
          ],
        },
      );

    case 'support':
      return helpers.buildResponse(
        {
          title: '🛟 AscendX Support & Quick-Start Guide',
          description:
            `Need help with crate odds, foil crafting, Discord linking, or server setup? Visit **${appUrl}** or explore the quick guides below:`,
          color: 0x7dd3fc,
          fields: [
            {
              name: '1. Getting Started (Slash / or Prefix ax<)',
              value: 'Run `/start` or `ax<start`, then `ax<daily`, `ax<pull`, and `ax<help` to browse all 5 command categories.',
              inline: false,
            },
            {
              name: '2. Official Website & Dashboard',
              value: `Open [${appUrl.replace(/^https?:\/\//, '')}](${appUrl}) → **AscendX Bot** to browse the 103-card codex, profile studio, and bot dashboard.`,
              inline: false,
            },
            {
              name: '3. Command Syntax Lookup',
              value: 'Use `/help command:<name>` (e.g. `/help command:battle` or `/help command:craft`) for exact parameters.',
              inline: false,
            },
          ],
          footer: { text: `AscendX Bot v5.0 · ${appUrl.replace(/^https?:\/\//, '')}` },
        },
        appUrl,
        {
          buttonLabel: 'Open Web Dashboard',
          extraButtons: [
            { type: 2, style: 1, label: 'Open Interactive Help', custom_id: 'ax:help:cards' },
            { type: 2, style: 5, label: 'Invite Bot', url: DISCORD_INVITE_URL },
          ],
        },
      );

    default:
      return null;
  }
}
