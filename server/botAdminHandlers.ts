import { MILESTONE_PACKS } from '../src/data/ascendxData.ts';
import { ASCENDX_SLASH_COMMANDS } from './botCommands.ts';
import {
  canManageGuild,
  getConfiguredOwnerIds,
  isBotOwner,
} from './botPermissions.ts';
import {
  DEFAULT_GUILD_PREFIX,
  MESSAGE_XP_COOLDOWN_MS,
  MESSAGE_XP_MAX,
  MESSAGE_XP_MIN,
  WILD_SPAWN_TIER_WEIGHTS,
  addXpAndCheckMilestones,
  adjustCoins,
  findPackByQuery,
  getBotState,
  getOrCreateGuildConfig,
  getOrCreatePlayer,
  getWildSpawnStatus,
  resetAllProgressForSeason,
  scheduleBotStateSave,
  setPlayerXp,
  type BotGuildConfig,
  type BotPlayerRecord,
} from './botStore.ts';
import { calculateLevelAndDivision } from '../src/utils/gameLogic.ts';
import type { ExtendedHandlerHelpers } from './botExtendedHandlers.ts';
import type {
  DiscordInteractionPayload,
  DiscordInteractionResponse,
} from './discordBot.ts';

const SUPPORTED_LANGUAGES: Record<string, string> = {
  en: 'English',
  ja: 'Japanese (日本語)',
  es: 'Spanish (Español)',
  fr: 'French (Français)',
  de: 'German (Deutsch)',
  pt: 'Portuguese (Português)',
  ko: 'Korean (한국어)',
};

function requireGuildAdmin(
  payload: DiscordInteractionPayload,
  player: BotPlayerRecord,
  appUrl: string,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse | null {
  const perms = payload.member?.permissions;
  if (canManageGuild(player.id, perms)) {
    return null;
  }
  return helpers.buildResponse(
    {
      title: 'Administrator Permission Required',
      description:
        'Only server **Administrators** (`Manage Server` / `Administrator`) or configured **AscendX Bot Owners** can modify server settings.',
      color: 0xff6b8b,
    },
    appUrl,
    { ephemeral: true },
  );
}

function requireBotOwner(
  player: BotPlayerRecord,
  appUrl: string,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse | null {
  if (isBotOwner(player.id)) {
    return null;
  }
  const configured = getConfiguredOwnerIds().length;
  return helpers.buildResponse(
    {
      title: 'Bot Owner Only',
      description:
        configured === 0
          ? 'This command is restricted to AscendX Bot Owners. Set both owner Discord IDs in `DISCORD_OWNER_IDS` (AI Studio Settings → Secrets) to activate owner controls.'
          : 'This command is restricted to configured AscendX Bot Owners.',
      color: 0xff6b8b,
    },
    appUrl,
    { ephemeral: true },
  );
}

export function handleAdminCommand(
  commandName: string,
  subcommand: string | null,
  args: Record<string, string | number | boolean>,
  payload: DiscordInteractionPayload,
  player: BotPlayerRecord,
  guild: BotGuildConfig,
  appUrl: string,
  helpers: ExtendedHandlerHelpers,
): DiscordInteractionResponse | null {
  const state = getBotState();

  switch (commandName) {
    case 'prefix': {
      if (subcommand === 'set') {
        const denied = requireGuildAdmin(payload, player, appUrl, helpers);
        if (denied) return denied;
        const nextPrefix = String(args['prefix'] || '').trim();
        if (!nextPrefix || nextPrefix.length > 10 || /\s/.test(nextPrefix)) {
          return helpers.buildResponse(
            {
              title: 'Invalid Prefix',
              description: 'Prefix must be 1–10 non-whitespace characters (default: `ax<`).',
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        guild.prefix = nextPrefix;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '⚙️ Server Prefix Updated',
            description: `This server's command prefix is now \`${guild.prefix}\`.\nTry \`${guild.prefix}help\` or \`/help\` anytime!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'reset') {
        const denied = requireGuildAdmin(payload, player, appUrl, helpers);
        if (denied) return denied;
        guild.prefix = DEFAULT_GUILD_PREFIX;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '⚙️ Server Prefix Reset',
            description: `Restored this server's command prefix to the official AscendX default: \`${DEFAULT_GUILD_PREFIX}\`.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      // view
      return helpers.buildResponse(
        {
          title: '⚙️ Server Command Prefix',
          description: `Active prefix for this server: \`${guild.prefix}\`\nExamples: \`${guild.prefix}help\`, \`${guild.prefix}pull mythic\`, \`${guild.prefix}battle\`\nSlash commands (\`/\`) and bot mentions (\`@AscendX\`) also work everywhere.`,
          color: 0x7dd3fc,
          footer: { text: 'Admins can update this per server with /prefix set or /prefix reset.' },
        },
        appUrl,
      );
    }

    case 'welcome': {
      if (subcommand === 'preview') {
        const rendered = guild.welcome.message.replace(/\{user\}/gi, `**${player.displayName}**`);
        return helpers.buildResponse(
          {
            title: '👋 Welcome Message Preview',
            description: rendered,
            color: 0xff87b2,
            fields: [
              { name: 'Status', value: guild.welcome.enabled ? 'Enabled' : 'Disabled', inline: true },
              {
                name: 'Channel',
                value: guild.welcome.channelId ? `<#${guild.welcome.channelId}>` : 'Not set',
                inline: true,
              },
            ],
          },
          appUrl,
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'enable') {
        guild.welcome.enabled = true;
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '👋 Welcome Messages Enabled', description: 'New members will receive your AscendX welcome greeting.', color: 0x80dfbd },
          appUrl,
        );
      }

      if (subcommand === 'disable') {
        guild.welcome.enabled = false;
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '👋 Welcome Messages Disabled', description: 'Automatic welcome banners have been paused for this server.', color: 0xffd97d },
          appUrl,
        );
      }

      if (subcommand === 'channel') {
        const rawChannel = String(args['channel'] || '').trim().replace(/[<#>]/g, '');
        if (!rawChannel || rawChannel.length > 32) {
          return helpers.buildResponse(
            { title: 'Invalid Channel', description: 'Provide a Discord channel ID or mention (e.g. `#welcome`).', color: 0xffd97d },
            appUrl,
          );
        }
        guild.welcome.channelId = rawChannel;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '👋 Welcome Channel Set',
            description: `Welcome greetings will post to ${/^\d{15,22}$/.test(rawChannel) ? `<#${rawChannel}>` : `\`#${rawChannel}\``}.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'message') {
        const msg = String(args['value'] || '').trim().slice(0, 240);
        if (!msg) {
          return helpers.buildResponse(
            { title: 'Message Required', description: 'Provide a welcome message (`{user}` inserts the member name).', color: 0xffd97d },
            appUrl,
          );
        }
        guild.welcome.message = msg;
        guild.welcome.enabled = true;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '👋 Welcome Message Updated',
            description: `**Preview:**\n${msg.replace(/\{user\}/gi, `**${player.displayName}**`)}`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      return helpers.buildResponse(
        {
          title: '👋 Welcome Configuration',
          description: `**Enabled:** ${guild.welcome.enabled ? 'Yes' : 'No'}\n**Channel:** ${guild.welcome.channelId ? `<#${guild.welcome.channelId}>` : 'Default'}\n**Message:** ${guild.welcome.message}`,
          color: 0x7dd3fc,
        },
        appUrl,
      );
    }

    case 'levelroles': {
      if (subcommand === 'list' || !subcommand) {
        const entries = Object.entries(guild.levelRoles).sort((a, b) => Number(a[0]) - Number(b[0]));
        return helpers.buildResponse(
          {
            title: '🎖️ Server Level Roles',
            description:
              entries.length > 0
                ? entries.map(([lvl, role]) => `• **Lv.${lvl}** → **${role}**`).join('\n')
                : 'No level roles configured yet. Add one with `/levelroles add level:10 role:"Silver Vanguard"`.',
            color: 0xb8a4ff,
            fields: [
              { name: 'Mode', value: guild.levelRolesMode === 'stack' ? 'Stack Roles' : 'Replace Previous', inline: true },
              { name: 'Retain on Prestige', value: guild.levelRolesRetain ? 'Yes' : 'No', inline: true },
            ],
          },
          appUrl,
        );
      }

      if (subcommand === 'preview') {
        const level = Math.min(500, Math.max(1, Math.round(Number(args['level'] ?? player.level) || 1)));
        const eligible = Object.entries(guild.levelRoles)
          .filter(([lvl]) => Number(lvl) <= level)
          .sort((a, b) => Number(a[0]) - Number(b[0]));
        const awarded =
          guild.levelRolesMode === 'replace' && eligible.length > 0
            ? [eligible[eligible.length - 1]]
            : eligible;
        return helpers.buildResponse(
          {
            title: `🎖️ Level ${level} Role Preview`,
            description:
              awarded.length > 0
                ? awarded.map(([lvl, role]) => `• **${role}** (unlocked at Lv.${lvl})`).join('\n')
                : `No level roles unlocked at Level ${level}.`,
            color: 0xb8a4ff,
          },
          appUrl,
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'add' || subcommand === 'edit') {
        const level = Math.min(500, Math.max(1, Math.round(Number(args['level'] ?? 5) || 5)));
        const role = String(args['role'] || '').trim().slice(0, 48);
        if (role.length < 2) {
          return helpers.buildResponse(
            { title: 'Invalid Role Name', description: 'Role name must be 2–48 characters.', color: 0xffd97d },
            appUrl,
          );
        }
        guild.levelRoles[String(level)] = role;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `🎖️ Level Role ${subcommand === 'edit' ? 'Updated' : 'Added'}`,
            description: `**Level ${level}** now grants **${role}** (mode: \`${guild.levelRolesMode}\`).`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        const level = String(Math.round(Number(args['level'] ?? 0) || 0));
        if (!guild.levelRoles[level]) {
          return helpers.buildResponse(
            { title: 'Not Found', description: `No level role exists at Level ${level}.`, color: 0xffd97d },
            appUrl,
          );
        }
        const removed = guild.levelRoles[level];
        delete guild.levelRoles[level];
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '🎖️ Level Role Removed', description: `Removed **${removed}** from Level ${level}.`, color: 0xb8a4ff },
          appUrl,
        );
      }

      if (subcommand === 'mode') {
        const mode = String(args['mode'] || 'stack').toLowerCase() === 'replace' ? 'replace' : 'stack';
        guild.levelRolesMode = mode;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🎖️ Level Role Mode Updated',
            description: `Level roles will now **${mode === 'stack' ? 'stack cumulatively' : 'replace the previous tier role'}**.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'settings') {
        const retain = String(args['retain'] || 'true').toLowerCase() !== 'false';
        guild.levelRolesRetain = retain;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🎖️ Level Role Retention Updated',
            description: `Prestige retention is now **${retain ? 'Enabled (keep roles)' : 'Disabled (reset roles)'}**.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'reset') {
        guild.levelRoles = {};
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '🎖️ Level Roles Cleared', description: 'All configured level roles for this server were reset.', color: 0xffd97d },
          appUrl,
        );
      }

      // sync
      const tracked = Object.values(state.players).length;
      const roleCount = Object.keys(guild.levelRoles).length;
      return helpers.buildResponse(
        {
          title: '🎖️ Level Roles Synced',
          description: `Validated **${roleCount}** level-role threshold(s) across **${tracked}** tracked AscendX player(s).`,
          color: 0x80dfbd,
        },
        appUrl,
      );
    }

    case 'aliases': {
      if (subcommand === 'list' || !subcommand) {
        const entries = Object.entries(guild.aliases);
        return helpers.buildResponse(
          {
            title: `⚡ Server Command Aliases (Prefix: ${guild.prefix})`,
            description:
              entries.length > 0
                ? entries.map(([k, v]) => `• \`${guild.prefix}${k}\` → \`${v}\``).join('\n')
                : `No server-specific aliases yet! Add one with \`/aliases add key:gacha value:pull mythic\`.`,
            color: 0x7dd3fc,
          },
          appUrl,
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'add') {
        const key = String(args['key'] || '').trim().toLowerCase();
        const target = String(args['value'] || '').trim().replace(/^\/+/, '').slice(0, 64);
        if (!/^[a-z0-9_-]{1,20}$/.test(key) || !target) {
          return helpers.buildResponse(
            {
              title: 'Invalid Alias',
              description: 'Alias key must be 1–20 letters/numbers, and target must be a valid command (e.g. `pull mythic`).',
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        if (Object.keys(guild.aliases).length >= 30 && !guild.aliases[key]) {
          return helpers.buildResponse(
            { title: 'Alias Limit Reached', description: 'Maximum 30 custom server aliases allowed.', color: 0xffd97d },
            appUrl,
          );
        }
        guild.aliases[key] = target;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '⚡ Server Alias Added',
            description: `Members can now type \`${guild.prefix}${key}\` to run \`${target}\`!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        const key = String(args['key'] || '').trim().toLowerCase();
        if (!guild.aliases[key]) {
          return helpers.buildResponse(
            { title: 'Alias Not Found', description: `No alias named \`${key}\` exists in this server.`, color: 0xffd97d },
            appUrl,
          );
        }
        delete guild.aliases[key];
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '⚡ Server Alias Removed', description: `Deleted alias \`${key}\`.`, color: 0xb8a4ff },
          appUrl,
        );
      }

      return null;
    }

    case 'commandsettings': {
      if (subcommand === 'list' || !subcommand) {
        const entries = Object.entries(guild.commandSettings);
        return helpers.buildResponse(
          {
            title: '🔧 Server Command Settings',
            description:
              entries.length > 0
                ? entries
                    .map(
                      ([cmd, cfg]) =>
                        `• \`/${cmd}\` — ${cfg.enabled ? '✅ Enabled' : '🚫 Disabled'} · Cooldown: **${cfg.cooldownSec}s**${cfg.channel ? ` · Channel: \`#${cfg.channel}\`` : ''}`,
                    )
                    .join('\n')
                : 'All commands are currently running with default settings and 0s extra server cooldown.',
            color: 0x7dd3fc,
          },
          appUrl,
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      const key = String(args['key'] || '').trim().toLowerCase().replace(/^\/+/, '');
      if (!/^[a-z0-9_-]{1,32}$/.test(key)) {
        return helpers.buildResponse(
          { title: 'Invalid Command Name', description: 'Provide a valid command name (e.g. `pull`, `battle`, `giveaway`).', color: 0xffd97d },
          appUrl,
        );
      }

      if (subcommand === 'reset') {
        delete guild.commandSettings[key];
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: `🔧 Reset /${key}`, description: `Restored \`/${key}\` to default server settings.`, color: 0x80dfbd },
          appUrl,
        );
      }

      if (subcommand === 'enable' || subcommand === 'disable') {
        if (key === 'commandsettings' || key === 'help' || key === 'owner') {
          return helpers.buildResponse(
            { title: 'Protected Command', description: `\`/${key}\` cannot be disabled so admins never get locked out.`, color: 0xffd97d },
            appUrl,
          );
        }
        const cur = guild.commandSettings[key] ?? { enabled: true, cooldownSec: 0 };
        cur.enabled = subcommand === 'enable';
        guild.commandSettings[key] = cur;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `🔧 /${key} ${cur.enabled ? 'Enabled' : 'Disabled'}`,
            description: `Command \`/${key}\` (and \`${guild.prefix}${key}\`) is now **${cur.enabled ? 'enabled' : 'disabled'}** in this server.`,
            color: cur.enabled ? 0x80dfbd : 0xffd97d,
          },
          appUrl,
        );
      }

      if (subcommand === 'set') {
        const seconds = Math.min(3600, Math.max(0, Math.round(Number(args['seconds'] ?? 0) || 0)));
        const role = args['role'] ? String(args['role']).trim().slice(0, 40) : undefined;
        const channel = args['channel']
          ? String(args['channel']).trim().replace(/[<#>]/g, '').slice(0, 32)
          : undefined;
        const prev = guild.commandSettings[key];
        guild.commandSettings[key] = {
          enabled: prev?.enabled ?? true,
          cooldownSec: seconds,
          role,
          channel,
        };
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `🔧 Updated /${key} Settings`,
            description: `Cooldown set to **${seconds}s**${role ? ` · Role: **${role}**` : ''}${channel ? ` · Channel: \`#${channel}\`` : ''}.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      return null;
    }

    case 'xp': {
      if (subcommand === 'view' || !subcommand) {
        const targetRef = helpers.resolveTargetUser(payload, args['user']);
        const target = targetRef
          ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
          : player;
        const prog = calculateLevelAndDivision(target.xp);
        const prestigePct = target.prestige * 15;
        const cooldownSec = Math.round(MESSAGE_XP_COOLDOWN_MS / 1000);
        const roleMults = Object.entries(guild.roleXpMultipliers);
        const roleLine =
          roleMults.length > 0
            ? roleMults.map(([r, m]) => `\`${r}\` (${m}×)`).join(', ')
            : 'None configured';

        return helpers.buildResponse(
          {
            title: `⚡ XP Progress — ${target.displayName}`,
            description: `**${prog.division}** · **Level ${prog.level}** (${target.xp.toLocaleString()} Total XP)\n\`${helpers.makeProgressBar(prog.xpIntoLevel, prog.xpForNextLevel, 14)}\` **${prog.xpIntoLevel} / ${prog.xpForNextLevel} XP (${prog.percent}%)**`,
            color: 0x80dfbd,
            fields: [
              {
                name: 'Chat XP Rate',
                value: `**${MESSAGE_XP_MIN}–${MESSAGE_XP_MAX} XP** + 10–25 AC per message (${cooldownSec}s cooldown)`,
                inline: true,
              },
              {
                name: 'Multipliers',
                value: `Server: **${guild.xpMultiplier}×** · Prestige: **+${prestigePct}%**`,
                inline: true,
              },
              {
                name: 'Role Boosts',
                value: roleLine,
                inline: false,
              },
            ],
            footer: {
              text: `Chat in any server channel or run /daily, /pull, /battle, /raid to earn live XP.`,
            },
          },
          appUrl,
          {
            extraButtons: [
              { type: 2, style: 2, label: 'Rank Card', custom_id: `ax:card:rank:${target.id}` },
              { type: 2, style: 2, label: 'Profile Card', custom_id: `ax:card:profile:${target.id}` },
            ],
          },
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'multiplier') {
        const val = Number(args['value'] ?? 1);
        if (!Number.isFinite(val) || val < 0.25 || val > 5) {
          return helpers.buildResponse(
            { title: 'Invalid Multiplier', description: 'XP multiplier must be between `0.25` and `5.0`.', color: 0xffd97d },
            appUrl,
          );
        }
        const role = args['role'] ? String(args['role']).trim().slice(0, 40) : '';
        if (role) {
          guild.roleXpMultipliers[role] = Number(val.toFixed(2));
        } else {
          guild.xpMultiplier = Number(val.toFixed(2));
        }
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '⚡ Server XP Multiplier Updated',
            description: role
              ? `Role **${role}** now grants **${val.toFixed(2)}× XP** in this server.`
              : `Server-wide XP multiplier is now **${val.toFixed(2)}×** for chat & gameplay XP!`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;

      if (subcommand === 'reset') {
        setPlayerXp(target, 0);
        return helpers.buildResponse(
          {
            title: '⚡ Player XP Reset',
            description: `Reset **${target.displayName}** to **0 XP** (Lv.${target.level} · ${target.division}).`,
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      const rawAmount = Number(args['amount']);
      if (!Number.isFinite(rawAmount) || rawAmount < 0) {
        return helpers.buildResponse(
          {
            title: 'Valid Amount Required',
            description: `Provide an XP amount, e.g. \`${guild.prefix}xp ${subcommand} 500\` or \`/xp ${subcommand} amount:500 user:@member\`.`,
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      if (subcommand === 'set') {
        const clamped = Math.min(5_000_000, Math.max(0, Math.floor(rawAmount)));
        setPlayerXp(target, clamped);
        const prog = calculateLevelAndDivision(target.xp);
        return helpers.buildResponse(
          {
            title: `⚡ Set XP to ${target.xp.toLocaleString()}`,
            description: `**${target.displayName}** is now **Lv.${prog.level}** (${prog.division} · ${prog.xpIntoLevel}/${prog.xpForNextLevel} XP).`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      const amount = Math.min(250_000, Math.max(1, Math.round(rawAmount)));
      if (subcommand === 'add') {
        const res = addXpAndCheckMilestones(target, amount, { exact: true });
        const prog = calculateLevelAndDivision(target.xp);
        return helpers.buildResponse(
          {
            title: `⚡ Granted +${res.xpAdded.toLocaleString()} XP`,
            description: `**${target.displayName}** is now **Lv.${prog.level}** (${prog.division} · ${target.xp.toLocaleString()} Total XP · ${prog.xpIntoLevel}/${prog.xpForNextLevel} XP).`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        setPlayerXp(target, Math.max(0, target.xp - amount));
        const prog = calculateLevelAndDivision(target.xp);
        return helpers.buildResponse(
          {
            title: `⚡ Removed ${amount.toLocaleString()} XP`,
            description: `**${target.displayName}** now has **${target.xp.toLocaleString()} XP** (Lv.${prog.level} · ${prog.division}).`,
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      return null;
    }

    case 'ignore': {
      if (subcommand === 'list' || !subcommand) {
        return helpers.buildResponse(
          {
            title: '🔇 Ignored Channels & Roles',
            description: `**Ignored Channels:** ${guild.ignoredChannels.length ? guild.ignoredChannels.map((c) => `\`#${c}\``).join(', ') : 'None'}\n**Ignored Roles:** ${guild.ignoredRoles.length ? guild.ignoredRoles.map((r) => `\`@${r}\``).join(', ') : 'None'}`,
            color: 0x7dd3fc,
          },
          appUrl,
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'channel') {
        const ch = String(args['channel'] || '').trim().replace(/[<#>]/g, '').slice(0, 32);
        if (!ch) {
          return helpers.buildResponse({ title: 'Channel Required', description: 'Provide a channel ID or name.', color: 0xffd97d }, appUrl);
        }
        const idx = guild.ignoredChannels.indexOf(ch);
        if (idx >= 0) {
          guild.ignoredChannels.splice(idx, 1);
          scheduleBotStateSave();
          return helpers.buildResponse(
            { title: '🔊 Channel Unignored', description: `AscendX will resume responding in \`#${ch}\`.`, color: 0x80dfbd },
            appUrl,
          );
        }
        guild.ignoredChannels.push(ch);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '🔇 Channel Ignored', description: `AscendX will ignore non-admin commands in \`#${ch}\`.`, color: 0xffd97d },
          appUrl,
        );
      }

      if (subcommand === 'role') {
        const role = String(args['role'] || '').trim().slice(0, 40);
        if (!role) {
          return helpers.buildResponse({ title: 'Role Required', description: 'Provide a role name or ID.', color: 0xffd97d }, appUrl);
        }
        const idx = guild.ignoredRoles.indexOf(role);
        if (idx >= 0) {
          guild.ignoredRoles.splice(idx, 1);
          scheduleBotStateSave();
          return helpers.buildResponse(
            { title: '🔊 Role Unignored', description: `Removed **${role}** from XP ignore list.`, color: 0x80dfbd },
            appUrl,
          );
        }
        guild.ignoredRoles.push(role);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '🔇 Role Ignored', description: `Added **${role}** to the server XP ignore list.`, color: 0xffd97d },
          appUrl,
        );
      }

      return null;
    }

    case 'levelup': {
      if (subcommand === 'settings' || !subcommand) {
        const deliveryLabel =
          guild.levelup.channelMode === 'custom' && guild.levelup.channelId
            ? `Custom (<#${guild.levelup.channelId}>)`
            : guild.levelup.channelMode === 'dm'
              ? 'Direct Message (DM)'
              : 'Current Chat Channel';
        return helpers.buildResponse(
          {
            title: '🔔 Level-Up Announcement Settings',
            description: `**Message:** ${guild.levelup.message}\nEvery level-up announcement automatically renders and attaches the player's **AscendX Profile Card** + unlocked global cosmetics.`,
            color: 0xb8a4ff,
            fields: [
              { name: 'Status', value: guild.levelup.enabled ? 'Enabled' : 'Disabled', inline: true },
              { name: 'Channel', value: deliveryLabel, inline: true },
              {
                name: 'Policy',
                value: `Min Lv.${guild.levelup.minLevel} · ${guild.levelup.milestonesOnly ? 'Milestones Only' : 'Every Level'}`,
                inline: true,
              },
            ],
            footer: { text: 'Set a channel with /levelup channel channel:#level-ups' },
          },
          appUrl,
        );
      }

      if (subcommand === 'preview') {
        const nextLevel = player.level + 1;
        const tpl = args['value'] ? String(args['value']).slice(0, 220) : guild.levelup.message;
        const rendered = tpl
          .replace(/\{user\}/gi, `**${player.displayName}**`)
          .replace(/\{level\}/gi, String(nextLevel))
          .replace(/\{division\}/gi, player.division)
          .replace(/\{xp\}/gi, player.xp.toLocaleString());
        return helpers.buildResponse(
          {
            title: `✦ LEVEL UP · Level ${nextLevel} (Preview)`,
            description: `${rendered}\n\`▰▰▰▰▰▱▱▱▱▱\` **250/500 XP** (50%) to Lv.${nextLevel + 1}`,
            color: 0xff87b2,
            fields: [
              { name: 'Level', value: `Lv.${player.level} → **Lv.${nextLevel}**`, inline: true },
              { name: 'Division', value: `**${player.division}**`, inline: true },
              { name: 'Bonus Reward', value: `**+${Math.min(300, 25 + nextLevel * 8).toLocaleString()} AC**`, inline: true },
            ],
            footer: { text: `Live level-ups also attach the player's rendered Profile Card PNG` },
          },
          appUrl,
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'enable' || subcommand === 'disable') {
        guild.levelup.enabled = subcommand === 'enable';
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `🔔 Level-Up Announcements ${guild.levelup.enabled ? 'Enabled' : 'Disabled'}`,
            description: `Level-up notices are now **${guild.levelup.enabled ? 'active' : 'muted'}** in this server.`,
            color: guild.levelup.enabled ? 0x80dfbd : 0xffd97d,
          },
          appUrl,
        );
      }

      if (subcommand === 'channel') {
        const ch = args['channel']
          ? String(args['channel']).trim().replace(/[<#>]/g, '').slice(0, 32)
          : '';
        const modeRaw = args['mode'] ? String(args['mode']).toLowerCase() : '';
        const mode: 'current' | 'custom' | 'dm' =
          modeRaw === 'current' || modeRaw === 'dm' || modeRaw === 'custom'
            ? modeRaw
            : ch
              ? 'custom'
              : 'current';

        if (mode === 'custom' && !ch && !guild.levelup.channelId) {
          const fallbackCh = payload.channel_id?.trim() || '';
          if (fallbackCh) {
            guild.levelup.channelMode = 'custom';
            guild.levelup.channelId = fallbackCh;
            scheduleBotStateSave();
            return helpers.buildResponse(
              {
                title: '🔔 Level-Up Channel Bound',
                description: `Level-up profile card announcements will now post in <#${fallbackCh}>.`,
                color: 0x80dfbd,
              },
              appUrl,
            );
          }
          return helpers.buildResponse(
            {
              title: 'Channel Required',
              description: 'Pick a target channel with `/levelup channel channel:#level-ups` or choose `mode:current`.',
              color: 0xffd97d,
            },
            appUrl,
          );
        }

        guild.levelup.channelMode = mode;
        if (ch) {
          guild.levelup.channelId = ch;
        } else if (mode !== 'custom') {
          guild.levelup.channelId = '';
        }
        scheduleBotStateSave();

        const targetLabel =
          mode === 'custom' && guild.levelup.channelId
            ? `<#${guild.levelup.channelId}>`
            : mode === 'dm'
              ? '**Direct Message (DM)**'
              : '**Current Chat Channel**';
        return helpers.buildResponse(
          {
            title: '🔔 Level-Up Channel Updated',
            description: `Level-up announcements (with rendered **Profile Cards**) will now be sent to ${targetLabel}.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'message') {
        const msg = String(args['value'] || '').trim().slice(0, 220);
        if (!msg) {
          return helpers.buildResponse({ title: 'Message Required', description: 'Include a level-up template.', color: 0xffd97d }, appUrl);
        }
        guild.levelup.message = msg;
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '🔔 Level-Up Template Saved', description: msg, color: 0x80dfbd },
          appUrl,
        );
      }

      if (subcommand === 'policy') {
        const minLevel = Math.min(500, Math.max(1, Math.round(Number(args['minimum'] ?? 1) || 1)));
        const milestonesOnly = String(args['milestones'] || 'false').toLowerCase() === 'true';
        guild.levelup.minLevel = minLevel;
        guild.levelup.milestonesOnly = milestonesOnly;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🔔 Level-Up Policy Saved',
            description: `Minimum announced level: **Lv.${minLevel}** · Mode: **${milestonesOnly ? 'Milestone Levels Only' : 'Every Level Up'}**.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      return null;
    }

    case 'cardspawn': {
      if (subcommand === 'status' || !subcommand) {
        const st = getWildSpawnStatus(guild.guildId, payload.channel_id);
        const totalWeight = WILD_SPAWN_TIER_WEIGHTS.reduce((s, e) => s + e.weight, 0);
        const oddsSummary = [
          `Common **${((5200 / totalWeight) * 100).toFixed(1)}%**`,
          `Uncommon **${((2700 / totalWeight) * 100).toFixed(1)}%**`,
          `Rare **${((1250 / totalWeight) * 100).toFixed(1)}%**`,
          `Epic **${((550 / totalWeight) * 100).toFixed(1)}%**`,
          `Legendary **${((210 / totalWeight) * 100).toFixed(2)}%**`,
          `Mythic **${((68 / totalWeight) * 100).toFixed(2)}%**`,
          `Divine+ **${(((16 + 4 + 1.5 + 0.5) / totalWeight) * 100).toFixed(2)}%**`,
        ].join(' · ');

        return helpers.buildResponse(
          {
            title: '🎴 Wild Chat Card Spawn Settings',
            description:
              'As members chat actively in this server, wild collectible cards materialize for the first person to run `/collect` or `ax<collect`.',
            color: st.enabled ? 0x80dfbd : 0xffd97d,
            fields: [
              { name: 'Status', value: st.enabled ? 'Enabled' : 'Disabled', inline: true },
              {
                name: 'Spawn Channel',
                value: st.channelId ? `<#${st.channelId}>` : 'Active Chat Channel',
                inline: true,
              },
              {
                name: 'Activity Rate',
                value: `${st.minMessages}–${st.maxMessages} msgs · ${Math.round(st.cooldownSec / 60)}m min cooldown`,
                inline: true,
              },
              {
                name: 'Current Chat Progress',
                value: `${st.currentMessages} / ${st.nextThreshold} qualifying messages${st.cooldownRemainingSec > 0 ? ` (${st.cooldownRemainingSec}s cooldown)` : ''}`,
                inline: true,
              },
              {
                name: 'Active Wild Card',
                value: st.activeSpawn
                  ? `**${st.activeSpawn.cardName}** (${st.activeSpawn.rarityName}) in <#${st.activeSpawn.channelId}>`
                  : 'None right now — keep chatting!',
                inline: true,
              },
              {
                name: 'Luck Rarity Odds',
                value: oddsSummary,
                inline: false,
              },
            ],
            footer: { text: 'Admins can configure with /cardspawn enable|disable|channel|rate' },
          },
          appUrl,
        );
      }

      const denied = requireGuildAdmin(payload, player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'enable' || subcommand === 'disable') {
        guild.cardSpawn.enabled = subcommand === 'enable';
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `🎴 Wild Card Spawns ${guild.cardSpawn.enabled ? 'Enabled' : 'Disabled'}`,
            description: guild.cardSpawn.enabled
              ? 'Wild collectible cards will spawn automatically after active server chatting! Claim them with `/collect` or `ax<collect`.'
              : 'Wild chat card spawns are paused in this server.',
            color: guild.cardSpawn.enabled ? 0x80dfbd : 0xffd97d,
          },
          appUrl,
        );
      }

      if (subcommand === 'channel') {
        const ch = args['channel']
          ? String(args['channel']).trim().replace(/[<#>]/g, '').slice(0, 32)
          : '';
        guild.cardSpawn.channelId = ch;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🎴 Wild Card Spawn Channel Updated',
            description: ch
              ? `All wild chat card spawns will now appear in <#${ch}>.`
              : 'Wild chat card spawns reset to appear directly in whichever active chat channel triggers them.',
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'rate') {
        const minM = Math.max(15, Math.min(200, Math.round(Number(args['min_messages'] ?? 35) || 35)));
        const rawMax = args['max_messages'] !== undefined ? Number(args['max_messages']) : minM + 20;
        const maxM = Math.max(minM, Math.min(300, Math.round(rawMax || minM + 20)));
        const cooldownMin =
          args['cooldown_minutes'] !== undefined
            ? Math.max(2, Math.min(60, Math.round(Number(args['cooldown_minutes']) || 7)))
            : Math.round(guild.cardSpawn.cooldownSec / 60);

        guild.cardSpawn.minMessages = minM;
        guild.cardSpawn.maxMessages = maxM;
        guild.cardSpawn.cooldownSec = cooldownMin * 60;
        scheduleBotStateSave();

        return helpers.buildResponse(
          {
            title: '🎴 Wild Card Spawn Rate Updated',
            description: `Wild cards will spawn after **${minM}–${maxM}** qualifying chat messages with at least **${cooldownMin} min** between spawns.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      return null;
    }

    case 'language': {
      if (subcommand === 'personal') {
        const code = String(args['value'] || 'en').trim().toLowerCase();
        if (!SUPPORTED_LANGUAGES[code]) {
          return helpers.buildResponse(
            {
              title: 'Unsupported Language',
              description: `Choose one of: ${Object.entries(SUPPORTED_LANGUAGES)
                .map(([k, v]) => `\`${k}\` (${v})`)
                .join(', ')}`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        player.language = code;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🌐 Personal Language Saved',
            description: `Your AscendX language preference is now **${SUPPORTED_LANGUAGES[code]}** (\`${code}\`).`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'server') {
        const denied = requireGuildAdmin(payload, player, appUrl, helpers);
        if (denied) return denied;
        const code = String(args['value'] || 'en').trim().toLowerCase();
        if (!SUPPORTED_LANGUAGES[code]) {
          return helpers.buildResponse(
            {
              title: 'Unsupported Language',
              description: `Choose one of: ${Object.keys(SUPPORTED_LANGUAGES).map((k) => `\`${k}\``).join(', ')}`,
              color: 0xffd97d,
            },
            appUrl,
          );
        }
        guild.language = code;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🌐 Server Language Saved',
            description: `Server default language updated to **${SUPPORTED_LANGUAGES[code]}** (\`${code}\`).`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      return helpers.buildResponse(
        {
          title: '🌐 AscendX Language Settings',
          description: `**Personal:** ${SUPPORTED_LANGUAGES[player.language] || player.language} (\`${player.language}\`)\n**Server Default:** ${SUPPORTED_LANGUAGES[guild.language] || guild.language} (\`${guild.language}\`)`,
          color: 0x7dd3fc,
        },
        appUrl,
      );
    }

    case 'setup':
    case 'settings': {
      return helpers.buildResponse(
        {
          title: commandName === 'setup' ? '🛠️ AscendX Server Setup Wizard' : '⚙️ AscendX Server Settings',
          description:
            commandName === 'setup'
              ? `Quick-configure AscendX for this server using the commands below. Current prefix is \`${guild.prefix}\`.`
              : `Live persistent configuration for guild \`${guild.guildId}\`.`,
          color: 0xb8a4ff,
          fields: [
            { name: 'Prefix & Language', value: `\`${guild.prefix}\` · ${SUPPORTED_LANGUAGES[guild.language] || guild.language}`, inline: true },
            { name: 'XP Multiplier', value: `${guild.xpMultiplier}×`, inline: true },
            { name: 'Welcome Banner', value: guild.welcome.enabled ? 'Enabled' : 'Disabled', inline: true },
            { name: 'Level-Up Notices', value: `${guild.levelup.enabled ? 'Enabled' : 'Disabled'} (${guild.levelup.channelMode})`, inline: true },
            { name: 'Level Roles', value: `${Object.keys(guild.levelRoles).length} configured (${guild.levelRolesMode})`, inline: true },
            { name: 'Aliases & Rules', value: `${Object.keys(guild.aliases).length} aliases · ${Object.keys(guild.commandSettings).length} rules`, inline: true },
            {
              name: 'Admin Commands',
              value: '`/prefix` · `/welcome` · `/levelup` · `/levelroles` · `/aliases` · `/commandsettings` · `/xp` · `/ignore`',
              inline: false,
            },
          ],
        },
        appUrl,
      );
    }

    case 'owner': {
      const denied = requireBotOwner(player, appUrl, helpers);
      if (denied) return denied;

      if (subcommand === 'grant_ac') {
        const targetRef = helpers.resolveTargetUser(payload, args['user']);
        const amount = Math.min(1_000_000, Math.max(1, Math.round(Number(args['amount'] ?? 0) || 0)));
        if (!targetRef) {
          return helpers.buildResponse({ title: 'User Required', description: 'Tag a target player.', color: 0xffd97d }, appUrl, { ephemeral: true });
        }
        const target = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;
        adjustCoins(target, amount, `Owner Grant by ${player.displayName}`);
        return helpers.buildResponse(
          {
            title: '👑 Owner AC Grant Complete',
            description: `Granted **+${amount.toLocaleString()} AC** to **${target.displayName}** (new balance: **${target.acBalance.toLocaleString()} AC**).`,
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      if (subcommand === 'grant_pack') {
        const targetRef = helpers.resolveTargetUser(payload, args['user']);
        const pack = findPackByQuery(String(args['pack'] || '')) ?? MILESTONE_PACKS[0];
        if (!targetRef) {
          return helpers.buildResponse({ title: 'User Required', description: 'Tag a target player.', color: 0xffd97d }, appUrl, { ephemeral: true });
        }
        const target = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;
        target.packsOwned[pack.id] = (target.packsOwned[pack.id] || 0) + 1;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '👑 Owner Pack Grant Complete',
            description: `Granted **1× ${pack.name}** to **${target.displayName}**.`,
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      if (subcommand === 'guilds') {
        const guildList = Object.values(state.guilds);
        return helpers.buildResponse(
          {
            title: '👑 Persisted Guild Configurations',
            description:
              guildList.length > 0
                ? guildList
                    .slice(0, 15)
                    .map((g) => `• \`${g.guildId}\` — prefix \`${g.prefix}\` · XP ${g.xpMultiplier}× · ${Object.keys(g.aliases).length} aliases`)
                    .join('\n')
                : 'No guild configs persisted yet.',
            color: 0xffd97d,
          },
          appUrl,
          { ephemeral: true },
        );
      }

      if (subcommand === 'reset_season') {
        const confirmText = String(args['confirm'] || '').trim().toUpperCase();
        if (confirmText !== 'RESET') {
          return helpers.buildResponse(
            {
              title: 'Confirmation Required',
              description:
                'To reset all player progress, clans, and raid data, pass `confirm: RESET` (e.g. `/owner reset_season confirm:RESET season_number:1`).',
              color: 0xffd97d,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        const nextNum = Number(args['season_number'] ?? 1) || 1;
        const nextName = args['season_name'] ? String(args['season_name']) : undefined;
        const result = resetAllProgressForSeason(nextNum, nextName);
        return helpers.buildResponse(
          {
            title: `🌙 ${result.season.name} — Global Reset Complete`,
            description: `Cleared **${result.clearedPlayers}** player profile(s), **${result.clearedClans}** clan(s), and reset the Ninth Bell Raid back to Tier 1.\nAll server prefixes, welcome banners, level roles, and leaderboard channel bindings were preserved.`,
            color: 0x80dfbd,
            fields: [
              { name: 'Active Season', value: result.season.name, inline: true },
              { name: 'Started', value: result.season.startedAt.slice(0, 10), inline: true },
            ],
          },
          appUrl,
        );
      }

      // status
      const owners = getConfiguredOwnerIds();
      return helpers.buildResponse(
        {
          title: '👑 AscendX Owner Control Panel',
          description: `Verified owner **${player.displayName}** (\`${player.id}\`).\n**Active Season:** ${state.season.name}`,
          color: 0xffd97d,
          fields: [
            { name: 'Configured Owners', value: `${owners.length} owner ID(s)`, inline: true },
            { name: 'Slash Commands', value: `${ASCENDX_SLASH_COMMANDS.length} groups`, inline: true },
            { name: 'Tracked Players', value: `${Object.keys(state.players).length}`, inline: true },
            { name: 'Guild Configs', value: `${Object.keys(state.guilds).length}`, inline: true },
            { name: 'Active Raid', value: `Tier ${state.raid.tier} ${state.raid.bossName}`, inline: true },
            { name: 'Clans & Giveaways', value: `${Object.keys(state.clans).length} clans · ${Object.keys(state.giveaways).length} giveaways`, inline: true },
          ],
        },
        appUrl,
        { ephemeral: true },
      );
    }

    default:
      return null;
  }
}
