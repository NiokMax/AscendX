import { ASCENDX_SLASH_COMMANDS, type DiscordCommandOptionDef, type DiscordSlashCommandDef } from './botCommands.ts';
import { getBotState } from './botStore.ts';
import type {
  DiscordInteractionOption,
  DiscordInteractionPayload,
  DiscordUserRef,
} from './discordBot.ts';

export const BOT_PREFIX = 'ax<';

const COMMAND_ALIASES: Record<string, { cmd: string; sub?: string }> = {
  h: { cmd: 'help' },
  commands: { cmd: 'help' },
  p: { cmd: 'pull' },
  roll: { cmd: 'pull' },
  d: { cmd: 'daily' },
  w: { cmd: 'weekly' },
  m: { cmd: 'monthly' },
  bal: { cmd: 'balance' },
  wallet: { cmd: 'balance' },
  coins: { cmd: 'balance' },
  pf: { cmd: 'profile' },
  me: { cmd: 'profile' },
  inv: { cmd: 'cards', sub: 'collection' },
  col: { cmd: 'cards', sub: 'collection' },
  collection: { cmd: 'cards', sub: 'collection' },
  inspect: { cmd: 'cards', sub: 'inspect' },
  evolve: { cmd: 'cards', sub: 'evolve' },
  lb: { cmd: 'leaderboard' },
  top: { cmd: 'leaderboard' },
  b: { cmd: 'battle', sub: 'fight' },
  fight: { cmd: 'battle', sub: 'fight' },
  arena: { cmd: 'battle', sub: 'fight' },
  r: { cmd: 'raid', sub: 'attack' },
  attack: { cmd: 'raid', sub: 'attack' },
  q: { cmd: 'quests', sub: 'view' },
  gw: { cmd: 'giveaway' },
  cc: { cmd: 'customcommand' },
  trivia: { cmd: 'game', sub: 'trivia' },
  rps: { cmd: 'game', sub: 'rps' },
  fortune: { cmd: 'game', sub: 'fortune' },
  '8ball': { cmd: 'game', sub: '8ball' },
  coinflip: { cmd: 'game', sub: 'coinflip' },
  cf: { cmd: 'game', sub: 'coinflip' },
  forge: { cmd: 'craft', sub: 'forge' },
  recipes: { cmd: 'craft', sub: 'recipes' },
  hug: { cmd: 'react', sub: 'hug' },
  pat: { cmd: 'react', sub: 'pat' },
  highfive: { cmd: 'react', sub: 'highfive' },
  wave: { cmd: 'react', sub: 'wave' },
  poke: { cmd: 'react', sub: 'poke' },
  cheer: { cmd: 'react', sub: 'cheer' },
  dance: { cmd: 'react', sub: 'dance' },
  blush: { cmd: 'react', sub: 'blush' },
  inventory: { cmd: 'shop', sub: 'inventory' },
  buy: { cmd: 'shop', sub: 'buy' },
  equip: { cmd: 'shop', sub: 'equip' },
  unequip: { cmd: 'shop', sub: 'unequip' },
  customize: { cmd: 'shop', sub: 'browse' },
  'role-reward': { cmd: 'levelroles', sub: 'list' },
  match: { cmd: 'social', sub: 'match' },
  character: { cmd: 'lore', sub: 'character' },
  hof: { cmd: 'halloffame', sub: 'history' },
  wl: { cmd: 'wishlist', sub: 'view' },
  sc: { cmd: 'showcase', sub: 'view' },
  friends: { cmd: 'friend', sub: 'list' },
  prefs: { cmd: 'preferences', sub: 'view' },
  lang: { cmd: 'language', sub: 'view' },
  tx: { cmd: 'transactions' },
  cmdsettings: { cmd: 'commandsettings', sub: 'list' },
  ranks: { cmd: 'rank' },
  rankcard: { cmd: 'rank' },
  bg: { cmd: 'shop', sub: 'browse' },
  background: { cmd: 'shop', sub: 'browse' },
  cosmetics: { cmd: 'shop', sub: 'browse' },
  exp: { cmd: 'xp', sub: 'view' },
  level: { cmd: 'xp', sub: 'view' },
  lvl: { cmd: 'xp', sub: 'view' },
  llb: { cmd: 'leaderboard', sub: 'local' },
  glb: { cmd: 'leaderboard', sub: 'global' },
  lbchannels: { cmd: 'leaderboard', sub: 'channels' },
  catch: { cmd: 'collect' },
  grab: { cmd: 'collect' },
  claimcard: { cmd: 'collect' },
  spawns: { cmd: 'cardspawn', sub: 'status' },
  levelchannel: { cmd: 'levelup', sub: 'channel' },
  levelupchannel: { cmd: 'levelup', sub: 'channel' },
  setlevelchannel: { cmd: 'levelup', sub: 'channel' },
  levelrewards: { cmd: 'rewards', sub: 'levels' },
};

const DEFAULT_SUBCOMMANDS: Record<string, string> = {
  crates: 'shop',
  packs: 'inventory',
  cards: 'collection',
  book: 'view',
  shop: 'browse',
  quests: 'view',
  clan: 'info',
  raid: 'status',
  trade: 'list',
  game: 'trivia',
  social: 'wishlist_view',
  lore: 'universe',
  battle: 'fight',
  craft: 'recipes',
  album: 'list',
  giveaway: 'list',
  goals: 'view',
  remind: 'list',
  birthday: 'view',
  customcommand: 'list',
  server: 'profile',
  // Phase 3 Server Administration & Prefix
  prefix: 'view',
  welcome: 'preview',
  levelroles: 'list',
  aliases: 'list',
  commandsettings: 'list',
  ignore: 'list',
  levelup: 'settings',
  language: 'view',
  owner: 'status',
  xp: 'view',
  // Phase 4 Ascension, Social, Economy & Privacy
  rival: 'list',
  halloffame: 'history',
  activity: 'heatmap',
  rewind: 'monthly',
  wishlist: 'view',
  showcase: 'view',
  friend: 'list',
  rep: 'profile',
  economy: 'stats',
  rewards: 'view',
  preferences: 'view',
  privacy: 'view',
  data: 'export',
  leaderboard: 'view',
  cardspawn: 'status',
};

const COMMAND_MAP = new Map<string, DiscordSlashCommandDef>(
  ASCENDX_SLASH_COMMANDS.map((cmd) => [cmd.name, cmd]),
);

export interface PrefixParseContext {
  author: DiscordUserRef;
  mentionedUsers?: Record<string, DiscordUserRef>;
  botId?: string | null;
  guildPrefix?: string | null;
  guildAliases?: Record<string, string> | null;
  guildId?: string | null;
  guildName?: string | null;
  channelId?: string | null;
  memberPermissions?: string | null;
}

export interface PrefixParseResult {
  matchedPrefix: string;
  commandName: string;
  payload: DiscordInteractionPayload;
}

/**
 * Tokenizes a command argument string while preserving quoted phrases.
 * Supports `"double quotes"` and `'single quotes'`.
 */
export function tokenizePrefixArgs(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

function stripUserMention(token: string): string | null {
  const m = /^<@!?(\d{15,22})>$/.exec(token.trim());
  if (m) return m[1];
  if (/^\d{15,22}$/.test(token.trim())) return token.trim();
  return null;
}

function coerceOptionValue(
  optDef: DiscordCommandOptionDef,
  rawToken: string,
): string | number | undefined {
  const trimmed = rawToken.trim();
  if (!trimmed) return undefined;

  // Type 4 = INTEGER
  if (optDef.type === 4) {
    const parsed = Number.parseInt(trimmed.replace(/,/g, ''), 10);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  // Type 6 = USER
  if (optDef.type === 6) {
    const mentionId = stripUserMention(trimmed);
    return mentionId ?? trimmed;
  }

  // Type 7 = CHANNEL
  if (optDef.type === 7) {
    const chMatch = /^<#(\d{15,22})>$/.exec(trimmed);
    if (chMatch) return chMatch[1];
    if (/^\d{15,22}$/.test(trimmed)) return trimmed;
    return undefined;
  }

  // Type 3 = STRING (with optional choices fuzzy matching)
  if (optDef.choices && optDef.choices.length > 0) {
    const lower = trimmed.toLowerCase();
    const exactVal = optDef.choices.find((c) => String(c.value).toLowerCase() === lower);
    if (exactVal) return exactVal.value;
    const exactName = optDef.choices.find((c) => c.name.toLowerCase() === lower);
    if (exactName) return exactName.value;
    const prefixMatch = optDef.choices.find(
      (c) =>
        String(c.value).toLowerCase().startsWith(lower) ||
        c.name.toLowerCase().startsWith(lower),
    );
    if (prefixMatch) return prefixMatch.value;
    const partialMatch = optDef.choices.find(
      (c) =>
        String(c.value).toLowerCase().includes(lower) ||
        c.name.toLowerCase().includes(lower),
    );
    if (partialMatch) return partialMatch.value;
  }

  return trimmed;
}

function mapTokensToOptions(
  optionDefs: DiscordCommandOptionDef[] | undefined,
  tokens: string[],
): DiscordInteractionOption[] {
  if (!optionDefs || optionDefs.length === 0 || tokens.length === 0) {
    return [];
  }

  const mapped = new Map<string, DiscordInteractionOption>();
  const positional: string[] = [];

  // 1. Extract explicit key:value or key=value named arguments
  for (const token of tokens) {
    const kv = /^([a-z0-9_-]{1,32})[:=](.+)$/i.exec(token);
    if (kv) {
      const key = kv[1].toLowerCase();
      const def = optionDefs.find((o) => o.name === key);
      if (def) {
        const coerced = coerceOptionValue(def, kv[2]);
        if (coerced !== undefined) {
          mapped.set(def.name, { name: def.name, type: def.type, value: coerced });
          continue;
        }
      }
    }
    positional.push(token);
  }

  // 2. Pre-bind explicit <@user> and <#channel> mention tokens to unassigned USER (type 6) / CHANNEL (type 7) options regardless of argument order
  const remainingPositional: string[] = [];
  for (const token of positional) {
    const trimmed = token.trim();
    const isExplicitUserMention = /^<@!?\d{15,22}>$/.test(trimmed);
    if (isExplicitUserMention) {
      const userDef = optionDefs.find((def) => def.type === 6 && !mapped.has(def.name));
      if (userDef) {
        const coerced = coerceOptionValue(userDef, trimmed);
        if (coerced !== undefined) {
          mapped.set(userDef.name, { name: userDef.name, type: userDef.type, value: coerced });
          continue;
        }
      }
    }
    const isExplicitChannelMention = /^<#\d{15,22}>$/.test(trimmed);
    if (isExplicitChannelMention) {
      const channelDef = optionDefs.find((def) => def.type === 7 && !mapped.has(def.name));
      if (channelDef) {
        const coerced = coerceOptionValue(channelDef, trimmed);
        if (coerced !== undefined) {
          mapped.set(channelDef.name, { name: channelDef.name, type: channelDef.type, value: coerced });
          continue;
        }
      }
    }
    remainingPositional.push(token);
  }

  // 3. Assign remaining positional tokens to remaining option definitions
  const unassignedDefs = optionDefs.filter((def) => !mapped.has(def.name));
  let posIdx = 0;

  for (let i = 0; i < unassignedDefs.length && posIdx < remainingPositional.length; i++) {
    const def = unassignedDefs[i];
    const isLastDef = i === unassignedDefs.length - 1;

    // For optional non-matching leading args like `ax<help battle` (where `topic` is choice-restricted and `command` is freeform)
    if (def.choices && def.choices.length > 0 && !def.required && !isLastDef) {
      const lower = remainingPositional[posIdx].toLowerCase();
      const matchesChoiceValue = def.choices.some(
        (c) => String(c.value).toLowerCase() === lower,
      );
      if (!matchesChoiceValue) {
        continue;
      }
    }

    // If this is the last string option (without choices), join all remaining tokens so multi-word phrases work without quotes
    if (isLastDef && def.type === 3 && (!def.choices || def.choices.length === 0)) {
      const joined = remainingPositional.slice(posIdx).join(' ').trim();
      if (joined) {
        mapped.set(def.name, { name: def.name, type: def.type, value: joined });
      }
      posIdx = remainingPositional.length;
      break;
    }

    const coerced = coerceOptionValue(def, remainingPositional[posIdx]);
    if (coerced !== undefined) {
      mapped.set(def.name, { name: def.name, type: def.type, value: coerced });
      posIdx += 1;
    } else if (!def.required) {
      continue;
    } else {
      posIdx += 1;
    }
  }

  return Array.from(mapped.values());
}

export function parsePrefixMessage(
  rawContent: string,
  ctx: PrefixParseContext,
): PrefixParseResult | null {
  const content = rawContent.trim();
  if (!content || content.length > 600) return null;

  let remainder = '';
  let matchedPrefix = '';
  const activePrefix = (ctx.guildPrefix?.trim() || BOT_PREFIX).toLowerCase();

  // 1. Primary server-specific prefix (defaults to ax<, case-insensitive)
  if (content.slice(0, activePrefix.length).toLowerCase() === activePrefix) {
    matchedPrefix = ctx.guildPrefix?.trim() || BOT_PREFIX;
    remainder = content.slice(activePrefix.length);
    // Avoid false-positive on heart emoticon `ax<3` when using default ax<
    if (activePrefix === BOT_PREFIX && /^3(?:\s|$)/.test(remainder)) {
      return null;
    }
    remainder = remainder.trim();
  } else if (ctx.botId) {
    // 2. Fallback mention prefix: `@AscendX help` (works even without Message Content Intent or if prefix was changed)
    const mentionRegex = new RegExp(`^<@!?${ctx.botId}>(?:\\s+|$)`);
    const m = mentionRegex.exec(content);
    if (!m) return null;
    matchedPrefix = `<@${ctx.botId}>`;
    remainder = content.slice(m[0].length).trim();
  } else {
    return null;
  }

  const baseMeta = {
    guild_id: ctx.guildId ?? undefined,
    guild_name: ctx.guildName ?? undefined,
    channel_id: ctx.channelId ?? undefined,
    member: ctx.memberPermissions
      ? { user: ctx.author, permissions: ctx.memberPermissions }
      : undefined,
  };

  // Typing just `<prefix>` or `@AscendX` opens interactive /help
  if (!remainder) {
    return {
      matchedPrefix,
      commandName: 'help',
      payload: {
        type: 2,
        ...baseMeta,
        data: { name: 'help' },
        user: ctx.author,
      },
    };
  }

  let tokens = tokenizePrefixArgs(remainder);
  if (tokens.length === 0) return null;

  let firstRaw = tokens[0].toLowerCase().replace(/^\/+/, '');
  // Must look like a command identifier (letters/numbers, not pure punctuation)
  if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(firstRaw)) {
    return null;
  }

  // Server-specific custom alias expansion (configured via /aliases add)
  const guildAliasTarget = ctx.guildAliases?.[firstRaw];
  if (guildAliasTarget) {
    const expanded = tokenizePrefixArgs(guildAliasTarget);
    if (expanded.length > 0) {
      tokens = [...expanded, ...tokens.slice(1)];
      firstRaw = tokens[0].toLowerCase().replace(/^\/+/, '');
    }
  }

  let commandName = firstRaw;
  let forcedSub: string | undefined;
  let argTokens = tokens.slice(1);

  const alias = COMMAND_ALIASES[firstRaw];
  if (alias) {
    commandName = alias.cmd;
    forcedSub = alias.sub;
    // Special case: react shortcuts like `ax<hug @user` pass `action: 'hug'` rather than subcommand
    if (alias.cmd === 'react' && alias.sub) {
      argTokens = [alias.sub, ...argTokens];
      forcedSub = undefined;
    }
  }

  // Check if command exists in official slash commands
  const cmdDef = COMMAND_MAP.get(commandName);

  // If not a built-in command, check if it matches a saved server custom command (e.g. `ax<rules`)
  if (!cmdDef) {
    const customCmd = getBotState().customCommands[firstRaw];
    if (customCmd) {
      return {
        matchedPrefix,
        commandName: 'customcommand',
        payload: {
          type: 2,
          ...baseMeta,
          data: {
            name: 'customcommand',
            options: [
              {
                name: 'run',
                type: 1,
                options: [{ name: 'key', type: 3, value: customCmd.key }],
              },
            ],
          },
          user: ctx.author,
        },
      };
    }

    // Pass unknown command cleanly to handleDiscordInteraction so the bot guides the user to <prefix>help
    return {
      matchedPrefix,
      commandName: firstRaw,
      payload: {
        type: 2,
        ...baseMeta,
        data: { name: firstRaw },
        user: ctx.author,
      },
    };
  }

  let options: DiscordInteractionOption[] | undefined;
  const hasSubcommands = Boolean(cmdDef.options?.some((o) => o.type === 1));

  if (hasSubcommands && cmdDef.options) {
    let subDef: DiscordCommandOptionDef | undefined;

    if (forcedSub) {
      subDef = cmdDef.options.find((o) => o.type === 1 && o.name === forcedSub);
    } else if (argTokens.length > 0) {
      const candidate = argTokens[0].toLowerCase();
      subDef = cmdDef.options.find((o) => o.type === 1 && o.name === candidate);
      if (subDef) {
        argTokens = argTokens.slice(1);
      }
    }

    if (!subDef) {
      const defaultSubName = DEFAULT_SUBCOMMANDS[cmdDef.name];
      subDef =
        cmdDef.options.find((o) => o.type === 1 && o.name === defaultSubName) ||
        cmdDef.options.find((o) => o.type === 1);
    }

    if (subDef) {
      const leafOptions = mapTokensToOptions(subDef.options, argTokens);
      options = [
        {
          name: subDef.name,
          type: 1,
          options: leafOptions,
        },
      ];
    }
  } else {
    const mapped = mapTokensToOptions(cmdDef.options, argTokens);
    if (mapped.length > 0) {
      options = mapped;
    }
  }

  return {
    matchedPrefix,
    commandName: cmdDef.name,
    payload: {
      type: 2,
      ...baseMeta,
      data: {
        name: cmdDef.name,
        options,
        resolved: ctx.mentionedUsers ? { users: ctx.mentionedUsers } : undefined,
      },
      user: ctx.author,
    },
  };
}
