import {
  CARDS,
  CARD_SERIES,
  CRATES,
  DIVISIONS,
  FINISHES,
  MILESTONE_PACKS,
  RARITY_TIERS,
  SHOP_COSMETICS,
} from '../src/data/ascendxData.ts';
import { calculateLevelAndDivision } from '../src/utils/gameLogic.ts';
import { ASCENDX_SLASH_COMMANDS } from './botCommands.ts';
import {
  ACHIEVEMENT_CATALOG,
  GLOBAL_LEVEL_REWARDS,
  OFFICIAL_MILESTONES,
  addXpAndCheckMilestones,
  adjustCoins,
  deletePlayerData,
  findCardByQuery,
  findOwnedCard,
  formatAssetUrl,
  getBotState,
  getCardPower,
  getDivisionBadgePath,
  getOrCreatePlayer,
  grantGlobalLevelRewards,
  scheduleBotStateSave,
  utcDateKey,
  utcMonthKey,
  utcWeekKey,
  type BotGuildConfig,
  type BotOwnedCard,
  type BotPlayerRecord,
} from './botStore.ts';
import { renderInteractiveHelp, type ExtendedHandlerHelpers } from './botExtendedHandlers.ts';
import type {
  DiscordInteractionPayload,
  DiscordInteractionResponse,
} from './discordBot.ts';

function renderActivityHeatmap(player: BotPlayerRecord): string {
  const days: string[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(Date.now() - offset * 86_400_000);
    const key = utcDateKey(dt);
    const count = player.activityByDay[key] || 0;
    const block = count >= 12 ? '🟥' : count >= 6 ? '🟧' : count >= 3 ? '🟨' : count >= 1 ? '🟩' : '⬛';
    days.push(`${block} \`${key.slice(5)}\` — **${count}** action${count === 1 ? '' : 's'}`);
  }
  return days.join('\n');
}

export function handleAscensionCommand(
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
    case 'rival': {
      if (subcommand === 'list' || !subcommand) {
        const rivalNames = player.rivals.map((id) => {
          const p = state.players[id];
          return p ? `• **${p.displayName}** — Lv.${p.level} · ⚡ ${p.battleRating} ELO` : `• \`${id}\``;
        });
        const pending = player.rivalRequestsIn.map((id) => {
          const p = state.players[id];
          return p ? `• **${p.displayName}** (\`/rival accept user:@${p.username}\`)` : `• \`${id}\``;
        });
        return helpers.buildResponse(
          {
            title: `⚔️ ${player.displayName}'s Rivals`,
            description:
              (rivalNames.length ? `**Active Rivals:**\n${rivalNames.join('\n')}` : 'No active rivals yet. Challenge someone with `/rival request`!') +
              (pending.length ? `\n\n**Incoming Requests:**\n${pending.join('\n')}` : ''),
            color: 0xff6b8b,
          },
          appUrl,
        );
      }

      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      if (!targetRef || targetRef.id === player.id) {
        return helpers.buildResponse(
          { title: 'Pick Another Player', description: 'Tag another Discord user for your rivalry.', color: 0xffd97d },
          appUrl,
        );
      }
      const target = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;

      if (subcommand === 'request') {
        if (player.rivals.includes(target.id)) {
          return helpers.buildResponse(
            { title: 'Already Rivals', description: `You and **${target.displayName}** are already rivals!`, color: 0xffd97d },
            appUrl,
          );
        }
        if (!target.rivalRequestsIn.includes(player.id)) {
          target.rivalRequestsIn.push(player.id);
          scheduleBotStateSave();
        }
        return helpers.buildResponse(
          {
            title: '⚔️ Rivalry Challenge Sent!',
            description: `**${player.displayName}** challenged **${target.displayName}** to become AscendX Rivals!\nThey can accept with \`/rival accept user:@${player.username}\`.`,
            color: 0xff6b8b,
          },
          appUrl,
        );
      }

      if (subcommand === 'accept') {
        const idx = player.rivalRequestsIn.indexOf(target.id);
        if (idx === -1) {
          return helpers.buildResponse(
            { title: 'No Pending Request', description: `No incoming rivalry request from **${target.displayName}**.`, color: 0xffd97d },
            appUrl,
          );
        }
        player.rivalRequestsIn.splice(idx, 1);
        if (!player.rivals.includes(target.id)) player.rivals.push(target.id);
        if (!target.rivals.includes(player.id)) target.rivals.push(player.id);
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '⚔️ Rivalry Forged!',
            description: `**${player.displayName}** and **${target.displayName}** are now official AscendX Rivals! Compare progress anytime with \`/rival compare\`.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        player.rivals = player.rivals.filter((id) => id !== target.id);
        target.rivals = target.rivals.filter((id) => id !== player.id);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: 'Rivalry Ended', description: `Removed **${target.displayName}** from your rivals list.`, color: 0xb8a4ff },
          appUrl,
        );
      }

      // compare
      return helpers.buildResponse(
        {
          title: `⚔️ Rival Showdown — ${player.displayName} vs ${target.displayName}`,
          description: `Head-to-head Ascension comparison:`,
          color: 0xff6b8b,
          fields: [
            { name: 'Level & XP', value: `**${player.displayName}:** Lv.${player.level} (${player.xp.toLocaleString()})\n**${target.displayName}:** Lv.${target.level} (${target.xp.toLocaleString()})`, inline: true },
            { name: 'Arena ELO', value: `**${player.displayName}:** ${player.battleRating} (${player.battleWins}W)\n**${target.displayName}:** ${target.battleRating} (${target.battleWins}W)`, inline: true },
            { name: 'Vault & AC', value: `**${player.displayName}:** ${player.cards.length} cards · ${player.acBalance.toLocaleString()} AC\n**${target.displayName}:** ${target.cards.length} cards · ${target.acBalance.toLocaleString()} AC`, inline: true },
          ],
        },
        appUrl,
      );
    }

    case 'halloffame': {
      const players = Object.values(state.players);
      const topXp = [...players].sort((a, b) => b.xp - a.xp).slice(0, 3);
      const topElo = [...players].sort((a, b) => b.battleRating - a.battleRating).slice(0, 3);
      const topCards = [...players].sort((a, b) => b.cards.length - a.cards.length).slice(0, 3);

      return helpers.buildResponse(
        {
          title: `🏛️ AscendX Hall of Fame — Season ${state.season.number} Legends`,
          description: `Season ${state.season.number} record holders across Ascension XP, 3-Card Battle Arena ELO, and Card Vault collecting.`,
          color: 0xffd97d,
          fields: [
            {
              name: '👑 Top Ascension XP',
              value: topXp.map((p, i) => `**#${i + 1}** ${p.displayName} — Lv.${p.level} (${p.xp.toLocaleString()} XP)`).join('\n') || 'No entries yet',
              inline: false,
            },
            {
              name: '⚔️ Arena Champions',
              value: topElo.map((p, i) => `**#${i + 1}** ${p.displayName} — ${p.battleRating} ELO (${p.battleWins}W)`).join('\n') || 'No entries yet',
              inline: false,
            },
            {
              name: '🎴 Master Archivists',
              value: topCards.map((p, i) => `**#${i + 1}** ${p.displayName} — ${p.cards.length} cards`).join('\n') || 'No entries yet',
              inline: false,
            },
          ],
        },
        appUrl,
      );
    }

    case 'activity': {
      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      const total7d = Object.values(target.activityByDay).reduce((a, b) => a + b, 0);

      return helpers.buildResponse(
        {
          title: `🔥 7-Day Activity Heatmap — ${target.displayName}`,
          description: renderActivityHeatmap(target),
          color: 0xff87b2,
          fields: [
            { name: 'Daily Streak', value: `🔥 ${target.dailyStreak} day(s)`, inline: true },
            { name: 'Tracked Actions', value: `${total7d.toLocaleString()}`, inline: true },
            { name: 'Today Pulls', value: `${target.quests.pullsToday}`, inline: true },
          ],
        },
        appUrl,
      );
    }

    case 'rewind': {
      const period = subcommand === 'yearly' ? 'Yearly' : 'Monthly';
      const periodKey = subcommand === 'yearly' ? utcDateKey().slice(0, 4) : utcMonthKey();
      const uniqueCards = new Set(player.cards.map((c) => c.cardId)).size;
      const foilCount = player.cards.filter((c) => c.finishName !== 'Standard').length;

      return helpers.buildResponse(
        {
          title: `🎞️ AscendX ${period} Rewind (${periodKey}) — ${player.displayName}`,
          description: `Your highlight reel as **${player.equipped.title || 'Wayfinder'}** in **${player.division}**!`,
          color: 0xff87b2,
          fields: [
            { name: 'Ascension Level', value: `Lv.${player.level} (${player.xp.toLocaleString()} XP)`, inline: true },
            { name: 'Vault & Foils', value: `${player.cards.length} cards (${uniqueCards} unique · ${foilCount} foils)`, inline: true },
            { name: 'Arena Record', value: `${player.battleWins}W-${player.battleLosses}L (${player.battleRating} ELO)`, inline: true },
            { name: 'Economy Flow', value: `+${player.lifetimeEarned.toLocaleString()} earned / -${player.lifetimeSpent.toLocaleString()} spent`, inline: true },
            { name: 'Forge & Achievements', value: `${player.craftsCompleted} crafts · ${player.achievements.length}/${ACHIEVEMENT_CATALOG.length} badges`, inline: true },
            { name: 'Streak & Rep', value: `🔥 ${player.dailyStreak}d · ${player.repReceived} Rep`, inline: true },
          ],
          footer: { text: `Keep climbing ${state.season.name}!` },
        },
        appUrl,
      );
    }

    case 'wishlist': {
      if (subcommand === 'add' || subcommand === 'favourite') {
        const card = findCardByQuery(String(args['card'] || ''));
        if (!card) {
          return helpers.buildResponse(
            { title: 'Card Not Found', description: 'Specify one of the 103 AscendX cards (e.g. `Mizuki`, `Yua`, `Io`).', color: 0xffd97d },
            appUrl,
          );
        }
        if (!player.wishlist.includes(card.id)) {
          if (player.wishlist.length >= 15) {
            return helpers.buildResponse(
              { title: 'Wishlist Full', description: 'Remove a card first (max 15 wishlisted cards).', color: 0xffd97d },
              appUrl,
            );
          }
          player.wishlist.push(card.id);
        }
        if (subcommand === 'favourite') {
          player.favouriteWishlistId = card.id;
        }
        scheduleBotStateSave();
        const artUrl = formatAssetUrl(appUrl, card.image);
        return helpers.buildResponse(
          {
            title: subcommand === 'favourite' ? `💖 Top Chase Card Set — ${card.name}` : `💖 Added to Wishlist — ${card.name}`,
            description: `You'll receive a special celebration banner if you pull **${card.name}** (*${card.title}*)!`,
            color: 0xff87b2,
            thumbnail: artUrl ? { url: artUrl } : undefined,
          },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        const card = findCardByQuery(String(args['card'] || ''));
        const idToRemove = card?.id ?? String(args['card'] || '').trim().toLowerCase();
        const before = player.wishlist.length;
        player.wishlist = player.wishlist.filter((id) => id !== idToRemove);
        if (player.favouriteWishlistId === idToRemove) player.favouriteWishlistId = '';
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: before > player.wishlist.length ? 'Wishlist Updated' : 'Card Not On Wishlist',
            description:
              before > player.wishlist.length
                ? `Removed **${card?.name ?? idToRemove}** from your chase wishlist.`
                : `\`${idToRemove}\` was not in your wishlist.`,
            color: 0xb8a4ff,
          },
          appUrl,
        );
      }

      // view
      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      const lines = target.wishlist.map((id) => {
        const c = findCardByQuery(id);
        const fav = target.favouriteWishlistId === id ? '⭐ ' : '💖 ';
        return `${fav}**${c?.name ?? id}** — *${c?.title ?? 'Card'}* (${RARITY_TIERS[c?.tier ?? 0]?.name ?? 'Rare'})`;
      });
      return helpers.buildResponse(
        {
          title: `💖 ${target.displayName}'s Chase Wishlist`,
          description: lines.join('\n') || 'Wishlist is empty! Add chase cards with `/wishlist add card:Mizuki`.',
          color: 0xff87b2,
        },
        appUrl,
      );
    }

    case 'showcase': {
      if (subcommand === 'add') {
        const owned = findOwnedCard(player, String(args['card'] || ''));
        if (!owned) {
          return helpers.buildResponse({ title: 'Card Not Owned', description: 'Only cards from your vault can be showcased.', color: 0xffd97d }, appUrl);
        }
        if (player.showcase.includes(owned.uid)) {
          return helpers.buildResponse({ title: 'Already Showcased', description: `Card \`${owned.uid}\` is already in your showcase.`, color: 0xffd97d }, appUrl);
        }
        if (player.showcase.length >= 6) {
          return helpers.buildResponse({ title: 'Showcase Full', description: 'Your showcase holds up to 6 featured cards. Remove one first.', color: 0xffd97d }, appUrl);
        }
        player.showcase.push(owned.uid);
        scheduleBotStateSave();
        const def = findCardByQuery(owned.cardId);
        return helpers.buildResponse(
          { title: '✨ Added to Showcase', description: `Featured **${def?.name ?? owned.cardId}** (${owned.finishName}, \`${owned.uid}\`) in your gallery (${player.showcase.length}/6).`, color: 0x80dfbd },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        const owned = findOwnedCard(player, String(args['card'] || ''));
        const uid = owned?.uid ?? String(args['card'] || '').trim().toUpperCase();
        player.showcase = player.showcase.filter((id) => id !== uid);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: 'Showcase Updated', description: `Removed \`${uid}\` from your showcase.`, color: 0xb8a4ff },
          appUrl,
        );
      }

      if (subcommand === 'edit') {
        const note = String(args['note'] || '').trim().slice(0, 120);
        if (!note) {
          return helpers.buildResponse({ title: 'Caption Required', description: 'Provide a showcase tagline (up to 120 chars).', color: 0xffd97d }, appUrl);
        }
        player.showcaseNote = note;
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '✨ Showcase Caption Saved', description: `"${note}"`, color: 0x80dfbd },
          appUrl,
        );
      }

      if (subcommand === 'visibility') {
        const isPublic = String(args['mode'] || 'public').toLowerCase() !== 'private';
        player.showcasePublic = isPublic;
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '✨ Showcase Visibility Updated', description: `Your showcase is now **${isPublic ? 'Public' : 'Private'}**.`, color: 0x80dfbd },
          appUrl,
        );
      }

      // view
      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      if (target.id !== player.id && !target.showcasePublic) {
        return helpers.buildResponse(
          { title: 'Private Showcase', description: `**${target.displayName}** has set their card showcase to Private.`, color: 0xffd97d },
          appUrl,
        );
      }
      const cards = target.showcase
        .map((uid) => target.cards.find((c) => c.uid === uid))
        .filter((c): c is BotOwnedCard => Boolean(c));
      const lead = cards[0] ? findCardByQuery(cards[0].cardId) : undefined;
      const artUrl = lead ? formatAssetUrl(appUrl, lead.image) : undefined;

      return helpers.buildResponse(
        {
          title: `✨ ${target.displayName}'s Card Showcase`,
          description: `*${target.showcaseNote || 'Featured AscendX Gallery'}*\n\n${
            cards.length
              ? cards
                  .map((c, i) => {
                    const d = findCardByQuery(c.cardId);
                    return `**${i + 1}.** **${d?.name ?? c.cardId}** · *${c.rarityName}* · **${c.finishName}** (⚡${getCardPower(c)})`;
                  })
                  .join('\n')
              : 'No cards pinned yet — use `/showcase add`!'
          }`,
          color: 0xff87b2,
          thumbnail: artUrl ? { url: artUrl } : undefined,
        },
        appUrl,
      );
    }

    case 'friend': {
      if (subcommand === 'list' || !subcommand) {
        const list = player.friends.map((id) => {
          const f = state.players[id];
          return f ? `• **${f.displayName}** — Lv.${f.level} (${f.division})` : `• \`${id}\``;
        });
        const pending = player.friendRequestsIn.map((id) => {
          const f = state.players[id];
          return f ? `• **${f.displayName}** (\`/friend accept user:@${f.username}\`)` : `• \`${id}\``;
        });
        return helpers.buildResponse(
          {
            title: `🤝 ${player.displayName}'s Friends (${player.friends.length})`,
            description:
              (list.join('\n') || 'No friends added yet. Send a request with `/friend request`!') +
              (pending.length ? `\n\n**Incoming Friend Requests:**\n${pending.join('\n')}` : ''),
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'leaderboard') {
        const circle = [player, ...player.friends.map((id) => state.players[id]).filter((p): p is BotPlayerRecord => Boolean(p))];
        circle.sort((a, b) => b.xp - a.xp);
        return helpers.buildResponse(
          {
            title: `🏆 Friends Circle Leaderboard`,
            description: circle
              .slice(0, 10)
              .map((p, i) => `**#${i + 1}** **${p.displayName}** — Lv.${p.level} (${p.xp.toLocaleString()} XP) · ${p.cards.length} cards`)
              .join('\n'),
            color: 0xffd97d,
          },
          appUrl,
        );
      }

      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      if (!targetRef || targetRef.id === player.id) {
        return helpers.buildResponse({ title: 'Pick Another Player', description: 'Tag another Discord user.', color: 0xffd97d }, appUrl);
      }
      const target = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;

      if (subcommand === 'request') {
        if (player.friends.includes(target.id)) {
          return helpers.buildResponse({ title: 'Already Friends', description: `You and **${target.displayName}** are already friends.`, color: 0xffd97d }, appUrl);
        }
        if (!target.friendRequestsIn.includes(player.id)) {
          target.friendRequestsIn.push(player.id);
          scheduleBotStateSave();
        }
        return helpers.buildResponse(
          {
            title: '🤝 Friend Request Sent',
            description: `Sent a friend request to **${target.displayName}**. They can accept with \`/friend accept user:@${player.username}\`.`,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'accept') {
        const idx = player.friendRequestsIn.indexOf(target.id);
        if (idx === -1) {
          return helpers.buildResponse({ title: 'No Pending Request', description: `No incoming friend request from **${target.displayName}**.`, color: 0xffd97d }, appUrl);
        }
        player.friendRequestsIn.splice(idx, 1);
        if (!player.friends.includes(target.id)) player.friends.push(target.id);
        if (!target.friends.includes(player.id)) target.friends.push(player.id);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: '🤝 Friend Request Accepted!', description: `You and **${target.displayName}** are now AscendX Friends!`, color: 0x80dfbd },
          appUrl,
        );
      }

      if (subcommand === 'remove') {
        player.friends = player.friends.filter((id) => id !== target.id);
        target.friends = target.friends.filter((id) => id !== player.id);
        scheduleBotStateSave();
        return helpers.buildResponse(
          { title: 'Friend Removed', description: `Removed **${target.displayName}** from your friends list.`, color: 0xb8a4ff },
          appUrl,
        );
      }

      return null;
    }

    case 'rep': {
      if (subcommand === 'give') {
        const targetRef = helpers.resolveTargetUser(payload, args['user']);
        if (!targetRef || targetRef.id === player.id) {
          return helpers.buildResponse({ title: 'Pick Another Player', description: 'You cannot give Reputation to yourself!', color: 0xffd97d }, appUrl);
        }
        const today = utcDateKey();
        if (player.lastRepDate === today) {
          return helpers.buildResponse({ title: 'Daily Rep Already Used', description: 'You can commend another player after 00:00 UTC.', color: 0xffd97d }, appUrl);
        }
        const target = getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player;
        player.lastRepDate = today;
        target.repReceived += 1;
        adjustCoins(target, 75, `Rep gift from ${player.displayName}`);
        addXpAndCheckMilestones(player, 40);
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: `⭐ +1 Reputation to ${target.displayName}!`,
            description: `**${player.displayName}** commended **${target.displayName}** (+1 Rep & +75 AC)!`,
            color: 0xff87b2,
          },
          appUrl,
        );
      }

      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      return helpers.buildResponse(
        {
          title: `⭐ Reputation Profile — ${target.displayName}`,
          description: `**Total Reputation:** **${target.repReceived} Rep**\n**Daily Rep Available:** ${target.lastRepDate === utcDateKey() ? 'Used today' : 'Ready (`/rep give`)'}`,
          color: 0xffd97d,
        },
        appUrl,
      );
    }

    case 'economy':
    case 'transactions': {
      if (commandName === 'transactions' || subcommand === 'history') {
        const lines = player.transactions
          .slice(0, 12)
          .map((t) => `${t.delta >= 0 ? '🟢' : '🔴'} **${t.delta >= 0 ? '+' : ''}${t.delta.toLocaleString()} AC** — ${t.reason}`);
        return helpers.buildResponse(
          {
            title: `📜 Ascend Coins Ledger — ${player.displayName}`,
            description: lines.join('\n') || 'No transactions recorded yet.',
            color: 0x80dfbd,
            fields: [
              { name: 'Current Balance', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
              { name: 'Lifetime Earned', value: `${player.lifetimeEarned.toLocaleString()} AC`, inline: true },
              { name: 'Lifetime Spent', value: `${player.lifetimeSpent.toLocaleString()} AC`, inline: true },
            ],
          },
          appUrl,
        );
      }

      // stats
      const allPlayers = Object.values(state.players);
      const totalCirculation = allPlayers.reduce((s, p) => s + p.acBalance, 0);
      const totalEarned = allPlayers.reduce((s, p) => s + p.lifetimeEarned, 0);
      return helpers.buildResponse(
        {
          title: '💰 AscendX Economy Overview',
          description: `Global & personal Ascend Coins (AC) metrics across **${allPlayers.length}** players.`,
          color: 0x80dfbd,
          fields: [
            { name: 'Your Balance', value: `${player.acBalance.toLocaleString()} AC`, inline: true },
            { name: 'Global Circulation', value: `${totalCirculation.toLocaleString()} AC`, inline: true },
            { name: 'Global Earned', value: `${totalEarned.toLocaleString()} AC`, inline: true },
          ],
        },
        appUrl,
      );
    }

    case 'rewards': {
      const today = utcDateKey();
      const week = utcWeekKey();
      const month = utcMonthKey();
      const dailyReady = player.lastDailyDate !== today;
      const weeklyReady = player.lastWeeklyKey !== week;
      const monthlyReady = player.lastMonthlyKey !== month;

      if (subcommand === 'levels') {
        const retroactive = grantGlobalLevelRewards(player);
        const lines = GLOBAL_LEVEL_REWARDS.map((r) => {
          const unlocked = player.level >= r.level;
          const ids = r.cosmeticIds.map((id) => `\`${id}\``).join(', ');
          return `${unlocked ? '✅' : '🔒'} **Lv.${r.level}** — ${r.label} (${ids})`;
        });
        const retroBanner =
          retroactive.length > 0
            ? `🎉 **Synced ${retroactive.length} earned global reward(s) to your wardrobe!**\n\n`
            : '';

        return helpers.buildResponse(
          {
            title: `🎨 Global Level-Up Cosmetic Rewards (Your Level: Lv.${player.level})`,
            description: `${retroBanner}${lines.join('\n')}`,
            color: 0xff87b2,
            footer: { text: 'Unlocked globally across all servers · Equip any item via /shop equip item:<id>' },
          },
          appUrl,
        );
      }

      if (subcommand === 'claim') {
        let ac = 0;
        const notes: string[] = [];
        const retroactive = grantGlobalLevelRewards(player);
        if (retroactive.length > 0) {
          notes.push(
            `Global Level Cosmetics (${retroactive.map((c) => `\`${c.cosmeticId}\``).join(', ')})`,
          );
        }
        if (dailyReady) {
          player.lastDailyDate = today;
          player.dailyStreak += 1;
          const dailyAc = 350 + Math.min(player.dailyStreak - 1, 7) * 50;
          ac += dailyAc;
          notes.push(`Daily (+${dailyAc.toLocaleString()} AC)`);
        }
        if (weeklyReady) {
          player.lastWeeklyKey = week;
          ac += 1500;
          player.packsOwned['ascension'] = (player.packsOwned['ascension'] || 0) + 1;
          notes.push('Weekly (+1,500 AC & Ascension Pack)');
        }
        if (monthlyReady) {
          player.lastMonthlyKey = month;
          ac += 5000;
          player.packsOwned['moon'] = (player.packsOwned['moon'] || 0) + 1;
          notes.push('Monthly (+5,000 AC & Moon Court Pack)');
        }
        if (notes.length === 0) {
          return helpers.buildResponse(
            { title: 'All Stipends Claimed', description: 'Come back after 00:00 UTC for your next daily drop, or check `/rewards levels` for global level unlocks!', color: 0xffd97d },
            appUrl,
          );
        }
        if (ac > 0) {
          adjustCoins(player, ac, 'Claimed Stipend Rewards');
          const xpRes = addXpAndCheckMilestones(player, 250);
          if (xpRes.cosmeticsAwarded.length > 0) {
            notes.push(
              `Level-Up Cosmetics (${xpRes.cosmeticsAwarded.map((c) => `\`${c.cosmeticId}\``).join(', ')})`,
            );
          }
        }
        return helpers.buildResponse(
          {
            title: ac > 0 ? `🎁 Claimed +${ac.toLocaleString()} AC!` : '🎨 Claimed Global Level Cosmetics!',
            description: notes.map((n) => `• ${n}`).join('\n'),
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      if (subcommand === 'upcoming') {
        const upcomingPacks = OFFICIAL_MILESTONES.filter((m) => m.level > player.level).slice(0, 5);
        const upcomingCosmetics = GLOBAL_LEVEL_REWARDS.filter((r) => r.level > player.level).slice(0, 6);
        return helpers.buildResponse(
          {
            title: '🎁 Upcoming Global Level-Up Rewards',
            description: 'Level up globally across any server to automatically unlock banners, backgrounds, frames, effects, themes, and milestone packs!',
            color: 0xff87b2,
            fields: [
              {
                name: 'Upcoming Global Cosmetics',
                value:
                  upcomingCosmetics
                    .map((r) => `• **Lv.${r.level}** → **${r.label}** (${r.level - player.level} lvls away)`)
                    .join('\n') || 'All global cosmetic rewards unlocked!',
                inline: false,
              },
              {
                name: 'Upcoming Milestone Packs',
                value:
                  upcomingPacks
                    .map((m) => `• **Lv.${m.level}** → **${m.count}× ${m.packId} pack** (${m.level - player.level} lvls away)`)
                    .join('\n') || 'You have unlocked every pack milestone through Level 500!',
                inline: false,
              },
            ],
            footer: { text: 'Run /rewards levels to see the full Lv.2–Lv.500 cosmetic track' },
          },
          appUrl,
        );
      }

      if (subcommand === 'history') {
        const claimedPacks = [...player.claimedMilestones].sort((a, b) => a - b);
        const claimedCosmetics = [...(player.claimedCosmeticLevels ?? [])].sort((a, b) => a - b);
        return helpers.buildResponse(
          {
            title: '📜 Claimed Global Milestone History',
            description:
              claimedCosmetics.length > 0 || claimedPacks.length > 0
                ? [
                    ...claimedCosmetics.map((lvl) => {
                      const entry = GLOBAL_LEVEL_REWARDS.find((r) => r.level === lvl);
                      return `• 🎨 Lv.${lvl} Global Reward: **${entry?.label ?? 'Cosmetic'}**`;
                    }),
                    ...claimedPacks.map((lvl) => `• 🎁 Lv.${lvl} Milestone Pack`),
                  ].join('\n')
                : 'Reach Level 2 to unlock your first global cosmetic (`pulse-banner`) and Level 5 for your first Starter Pack!',
            color: 0xb8a4ff,
          },
          appUrl,
        );
      }

      // view
      const nextCosmetic = GLOBAL_LEVEL_REWARDS.find((r) => r.level > player.level);
      return helpers.buildResponse(
        {
          title: `🎁 Available Rewards — ${player.displayName}`,
          description: [
            `• **Daily Stipend:** ${dailyReady ? '✅ Ready (`+350 AC + streak`)' : '⏳ Claimed today'}`,
            `• **Weekly Drop:** ${weeklyReady ? '✅ Ready (`+1,500 AC + Ascension Pack`)' : '⏳ Claimed this week'}`,
            `• **Monthly Drop:** ${monthlyReady ? '✅ Ready (`+5,000 AC + Moon Court Pack`)' : '⏳ Claimed this month'}`,
            `• **Next Global Cosmetic:** ${nextCosmetic ? `**Lv.${nextCosmetic.level}** → ${nextCosmetic.label}` : 'All Lv.2–Lv.500 global cosmetics unlocked!'}`,
          ].join('\n'),
          color: 0x80dfbd,
          footer: { text: 'Run /rewards claim or /rewards levels to inspect global level unlocks' },
        },
        appUrl,
        { extraButtons: [{ type: 2, style: 3, label: 'Claim All Bonuses', custom_id: 'ax:claim' }] },
      );
    }

    case 'progress': {
      const targetRef = helpers.resolveTargetUser(payload, args['user']);
      const target = targetRef
        ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
        : player;
      const prog = calculateLevelAndDivision(target.xp);
      const uniqueCards = new Set(target.cards.map((c) => c.cardId)).size;
      const badgeUrl = formatAssetUrl(appUrl, getDivisionBadgePath(target.division));

      return helpers.buildResponse(
        {
          title: `📈 Ascension Progress — ${target.displayName}`,
          description: `**Division:** ${target.division} (Lv.${target.level})\n**Next Level XP:** \`${helpers.makeProgressBar(prog.xpIntoLevel, prog.xpForNextLevel, 12)}\` (${prog.xpIntoLevel}/${prog.xpForNextLevel})\n**Codex:** \`${helpers.makeProgressBar(uniqueCards, CARDS.length, 12)}\` (${uniqueCards}/${CARDS.length})\n**Achievements:** \`${helpers.makeProgressBar(target.achievements.length, ACHIEVEMENT_CATALOG.length, 12)}\` (${target.achievements.length}/${ACHIEVEMENT_CATALOG.length})`,
          color: 0xff87b2,
          thumbnail: badgeUrl ? { url: badgeUrl } : undefined,
        },
        appUrl,
      );
    }

    case 'challenges': {
      const q = player.quests;
      return helpers.buildResponse(
        {
          title: `🎯 Active Daily & Weekly Challenges — ${player.displayName}`,
          description: [
            `**Daily Pulls:** \`${helpers.makeProgressBar(q.pullsToday, 2, 10)}\` (${Math.min(2, q.pullsToday)}/2)`,
            `**Daily Raid Strike:** \`${helpers.makeProgressBar(q.raidHitsToday, 1, 10)}\` (${Math.min(1, q.raidHitsToday)}/1)`,
            `**Daily Battle / Arcade Win:** \`${helpers.makeProgressBar(q.gamesWonToday, 1, 10)}\` (${Math.min(1, q.gamesWonToday)}/1)`,
            `**Weekly Collector Sprint:** \`${helpers.makeProgressBar(q.pullsWeek, 10, 10)}\` (${Math.min(10, q.pullsWeek)}/10)`,
          ].join('\n'),
          color: 0xb8a4ff,
          footer: { text: 'Claim completed challenge rewards with /quests claim!' },
        },
        appUrl,
      );
    }

    case 'info': {
      if (args['command']) {
        return renderInteractiveHelp('', String(args['command']), appUrl, false, helpers);
      }
      const topic = String(args['topic'] || 'bot').toLowerCase();
      if (topic === 'user') {
        const targetRef = helpers.resolveTargetUser(payload, args['user']);
        const target = targetRef
          ? getOrCreatePlayer(targetRef.id, targetRef.username, targetRef.displayName).player
          : player;
        return helpers.buildResponse(
          {
            title: `ℹ️ User Info — ${target.displayName}`,
            description: `**Username:** \`@${target.username}\` · **ID:** \`${target.id}\`\n**Division:** ${target.division} (Lv.${target.level}) · **Joined:** ${target.createdAt.slice(0, 10)}`,
            color: 0x7dd3fc,
          },
          appUrl,
        );
      }

      const infoCatalog: Record<string, { title: string; body: string }> = {
        bot: {
          title: 'ℹ️ AscendX Bot v5.0 — Definitive Edition',
          body: `**${ASCENDX_SLASH_COMMANDS.length} slash command groups** + server-specific \`${guild.prefix}\` prefix commands, persistent RPG vault, 103 anime cards, 12 collector foils, 3-Card Battle Arena, Ninth Bell Raids, Clans, Giveaways & Discord OAuth2 Web Vault.`,
        },
        crates: {
          title: 'ℹ️ AscendX Crates (6 Tiers)',
          body: CRATES.map((c) => `• **${c.name}** (${c.costAc.toLocaleString()} AC) — ${c.subtitle}`).join('\n'),
        },
        packs: {
          title: 'ℹ️ Milestone & Faction Packs (13 Packs)',
          body: MILESTONE_PACKS.slice(0, 10).map((p) => `• **${p.name}** — ${p.subtitle}`).join('\n'),
        },
        cards: {
          title: 'ℹ️ AscendX Card Codex (103 Cards)',
          body: `**${CARDS.length} unique characters** across **${CARD_SERIES.length} factions**: ${CARD_SERIES.join(', ')}. Inspect any card with \`/cards inspect\`.`,
        },
        mutations: {
          title: 'ℹ️ 12 Collector Foil Finishes & Mutations',
          body: FINISHES.map((f) => `• **${f.name}** (${f.xpMultiplier}× power/XP)`).join('\n'),
        },
        rarity: {
          title: 'ℹ️ 10 Card Rarity Tiers',
          body: RARITY_TIERS.map((r, i) => `**T${i}** ${r.name}`).join(' → '),
        },
        ranks: {
          title: 'ℹ️ 12 Ranked Divisions',
          body: DIVISIONS.map((d) => `• **${d.name}**`).join(' · '),
        },
        levels: {
          title: 'ℹ️ Leveling & XP Progression',
          body: `Earn XP from crate pulls, battles, raids, quests, and daily stipends. Server multiplier: **${guild.xpMultiplier}×**. Prestige unlocks at **Lv.100** (+15% permanent XP).`,
        },
        xp: {
          title: 'ℹ️ XP Multipliers & Rewards',
          body: `Base Prestige bonus: **+${player.prestige * 15}%** · Server XP Multiplier: **${guild.xpMultiplier}×**. Admins configure multipliers with \`/xp multiplier\`.`,
        },
        economy: {
          title: 'ℹ️ Ascend Coins (AC) Economy',
          body: 'Earn AC from `/daily` (+350), `/weekly` (+1,500), `/monthly` (+5,000), `/battle fight`, `/raid attack`, `/quests`, `/goals`, `/game`, and `/cards recycle`.',
        },
        customization: {
          title: 'ℹ️ Profile Studio & 62 Cosmetics',
          body: `Browse **${SHOP_COSMETICS.length}** official banners, backgrounds, accents, frames, titles, badges, XP bars, themes & effects with \`/shop browse\`.`,
        },
        effects: {
          title: 'ℹ️ Visual Foil & Profile Effects',
          body: 'Collect 12 collector foils (including Sakura Bloom, Moonlit, Eclipse & 1-in-1,000,000 Singularity) and equip profile effects from `/shop browse slot:effect`.',
        },
        levelroles: {
          title: 'ℹ️ Server Level Roles',
          body: `This server has **${Object.keys(guild.levelRoles).length}** configured level-role reward(s) in \`${guild.levelRolesMode}\` mode. View them with \`/levelroles list\`.`,
        },
        customcommands: {
          title: 'ℹ️ Custom Server Commands',
          body: `Create custom commands with \`/customcommand create\` and trigger them directly via \`${guild.prefix}<key>\` or \`/customcommand run\`.`,
        },
        rewards: {
          title: 'ℹ️ Stipends & Milestone Rewards',
          body: 'Run `/rewards view`, `/claim`, and `/packs milestones` to track every AC stipend and level milestone pack up to Lv.500.',
        },
        season: {
          title: `ℹ️ ${state.season.name}`,
          body: `Season ${state.season.number} launched ${state.season.startedAt.slice(0, 10)} with a fresh reset across all 7 factions, 12 collector foil mutations, Ninth Bell Raid rotation, and 3-Card Battle Arena ELO rankings.`,
        },
        collection: {
          title: 'ℹ️ 7 Faction Collections',
          body: `${CARD_SERIES.join(' · ')}. Complete full faction sets in \`/book view\` to claim up to **12,000 AC** per collection bounty!`,
        },
        profile: {
          title: 'ℹ️ Profiles, Passports & Showcases',
          body: 'Customize your public card with `/profile`, `/passport`, `/showcase`, `/birthday`, and `/shop equip`.',
        },
        website: {
          title: 'ℹ️ AscendX Web Vault & Client Ecosystem',
          body: `Visit **${appUrl}** to inspect all 103 3D foil cards, run crate odds, configure Minecraft Creator HUDs, customize your Profile Studio, and sync your Discord account (\`/link\`).`,
        },
        privacy: {
          title: 'ℹ️ Privacy & Data Controls',
          body: 'AscendX stores only your Discord ID, display name, and RPG progress. Manage visibility with `/privacy` or export/erase your data anytime with `/data export` & `/data delete`.',
        },
        updates: {
          title: 'ℹ️ AscendX v5.0 Latest Updates',
          body: '• Interactive 5-tab `/help` menu\n• Per-server customizable `ax<` prefix & aliases\n• 3-Card Battle Arena, Foil Forge, Giveaways, Rivals, Showcase & Full Admin Suite!',
        },
        feature: {
          title: 'ℹ️ AscendX Core Features',
          body: '103-card anime gacha RPG · 12 collector foils · 3-Card Battle Arena · Ninth Bell Co-op Raids · Clans · Trading · Giveaways · Polls · Server Admin Suite.',
        },
        server: {
          title: 'ℹ️ Server Configuration Summary',
          body: `Prefix: \`${guild.prefix}\` · Language: \`${guild.language}\` · XP Multiplier: **${guild.xpMultiplier}×** · Tracked Players: **${Object.keys(state.players).length}**.`,
        },
      };

      const entry = infoCatalog[topic] ?? infoCatalog['bot'];
      return helpers.buildResponse(
        {
          title: entry.title,
          description: entry.body,
          color: 0x7dd3fc,
          footer: { text: `Use /info topic:<name> or /help for all ${ASCENDX_SLASH_COMMANDS.length} commands` },
        },
        appUrl,
      );
    }

    case 'preferences': {
      if (subcommand === 'set') {
        if (args['dm_alerts'] !== undefined) {
          player.dmNotifications = String(args['dm_alerts']).toLowerCase() !== 'off';
        }
        if (args['levelup_pings'] !== undefined) {
          player.levelUpPings = String(args['levelup_pings']).toLowerCase() !== 'off';
        }
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '⚙️ Personal Preferences Updated',
            description: `**DM Alerts:** ${player.dmNotifications ? 'On' : 'Off'}\n**Level-Up Pings:** ${player.levelUpPings ? 'On' : 'Off'}\n**Language:** \`${player.language}\``,
            color: 0x80dfbd,
          },
          appUrl,
        );
      }

      return helpers.buildResponse(
        {
          title: `⚙️ ${player.displayName}'s Preferences`,
          description: `**DM Alerts:** ${player.dmNotifications ? 'On' : 'Off'}\n**Level-Up Pings:** ${player.levelUpPings ? 'On' : 'Off'}\n**Public Profile:** ${player.privacyPublic ? 'Public' : 'Private'}\n**Showcase:** ${player.showcasePublic ? 'Public' : 'Private'}\n**Language:** \`${player.language}\``,
          color: 0x7dd3fc,
        },
        appUrl,
      );
    }

    case 'privacy': {
      if (subcommand === 'visibility') {
        const isPublic = String(args['mode'] || 'public').toLowerCase() !== 'private';
        player.privacyPublic = isPublic;
        player.showcasePublic = isPublic;
        scheduleBotStateSave();
        return helpers.buildResponse(
          {
            title: '🔒 Privacy Updated',
            description: `Your AscendX profile and showcase visibility is now set to **${isPublic ? 'Public' : 'Private'}**.`,
            color: 0x80dfbd,
          },
          appUrl,
          { ephemeral: true },
        );
      }

      return helpers.buildResponse(
        {
          title: '🔒 AscendX Privacy Controls',
          description: `**Profile Visibility:** ${player.privacyPublic ? 'Public' : 'Private'}\n**Showcase Visibility:** ${player.showcasePublic ? 'Public' : 'Private'}\n\nUse \`/privacy visibility mode:private\` to hide your profile, or \`/data export\` / \`/data delete\` to control your stored RPG data.`,
          color: 0x7dd3fc,
        },
        appUrl,
        { ephemeral: true },
      );
    }

    case 'data': {
      if (subcommand === 'delete') {
        const confirm = String(args['confirm'] || '').trim().toUpperCase();
        if (confirm !== 'DELETE') {
          return helpers.buildResponse(
            {
              title: '⚠️ Confirm Permanent Data Deletion',
              description:
                'This permanently erases your AscendX bot RPG vault, coins, cards, albums, and stats.\nTo confirm, run `/data delete confirm:DELETE`.',
              color: 0xff6b8b,
            },
            appUrl,
            { ephemeral: true },
          );
        }
        deletePlayerData(player.id);
        return helpers.buildResponse(
          {
            title: '🗑️ AscendX Bot Data Erased',
            description: `All persisted RPG records for **${player.displayName}** (\`${player.id}\`) have been permanently deleted.`,
            color: 0xff6b8b,
          },
          appUrl,
          { ephemeral: true },
        );
      }

      // export
      return helpers.buildResponse(
        {
          title: `📦 Personal Data Export — ${player.displayName}`,
          description: `Summary of all AscendX bot data stored for \`${player.id}\`:`,
          color: 0x7dd3fc,
          fields: [
            { name: 'Identity', value: `Username: ${player.username}\nJoined: ${player.createdAt.slice(0, 10)}\nBirthday: ${player.birthday || 'None'}`, inline: true },
            { name: 'Progression', value: `Lv.${player.level} (${player.division})\n${player.xp.toLocaleString()} XP · ${player.acBalance.toLocaleString()} AC`, inline: true },
            { name: 'Collections', value: `${player.cards.length} cards · ${Object.keys(player.albums).length} albums\n${player.wishlist.length} wishlist · ${player.goals.length} goals`, inline: true },
            { name: 'Social & Privacy', value: `${player.friends.length} friends · ${player.rivals.length} rivals\nPublic: ${player.privacyPublic ? 'Yes' : 'No'} · Lang: ${player.language}`, inline: true },
          ],
          footer: { text: 'To permanently erase your bot record, run /data delete confirm:DELETE.' },
        },
        appUrl,
        { ephemeral: true },
      );
    }

    default:
      return null;
  }
}
