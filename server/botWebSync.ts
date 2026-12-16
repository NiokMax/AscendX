import type { Request } from 'express';
import { CARDS, CRATES, DIVISIONS } from '../src/data/ascendxData.ts';
import { rollCratePull } from '../src/utils/gameLogic.ts';
import type { DiscordUserInfo } from './oauthHelpers.ts';
import {
  resolveDiscordSessionUser,
  resolveOwnerIdentity,
  verifyFirebaseIdToken,
} from './ownerAuth.ts';
import {
  addOwnedCard,
  addXpAndCheckMilestones,
  adjustCoins,
  checkAndCompleteGoals,
  flushBotStateSave,
  getBotState,
  getOrCreatePlayer,
  scheduleBotStateSave,
  utcDateKey,
  type BotPlayerRecord,
} from './botStore.ts';

export interface WebSyncDiscordActor {
  discordId: string;
  verified: boolean;
  discordUser?: DiscordUserInfo;
  ownerLabel?: string | null;
}

export async function resolveWebSyncDiscordActor(
  req: Request,
  rawRequestedDiscordId?: string | null,
): Promise<WebSyncDiscordActor | null> {
  const cleanRequested =
    typeof rawRequestedDiscordId === 'string' && /^\d{15,22}$/.test(rawRequestedDiscordId.trim())
      ? rawRequestedDiscordId.trim()
      : '';

  const discordUser = resolveDiscordSessionUser(req);
  if (discordUser && /^\d{15,22}$/.test(discordUser.id)) {
    return {
      discordId: discordUser.id,
      verified: true,
      discordUser,
    };
  }

  const owner = await resolveOwnerIdentity(req);
  if (owner.isOwner) {
    const resolvedId =
      cleanRequested || (owner.uid && /^\d{15,22}$/.test(owner.uid) ? owner.uid : '');
    if (resolvedId) {
      return {
        discordId: resolvedId,
        verified: true,
        ownerLabel: owner.label,
      };
    }
  }

  const authHeader = req.headers.authorization;
  if (
    cleanRequested &&
    typeof authHeader === 'string' &&
    authHeader.startsWith('Bearer ') &&
    !authHeader.startsWith('Bearer axd.')
  ) {
    try {
      const verifiedToken = await verifyFirebaseIdToken(authHeader.slice(7).trim());
      if (verifiedToken) {
        return {
          discordId: cleanRequested,
          verified: false,
        };
      }
    } catch {
      // ignore invalid Firebase token
    }
  }

  return null;
}

export interface WebSyncCardItem {
  id: string;
  uid: string;
  cardId: string;
  cardName: string;
  rarity: string;
  finish: string;
  edition: string;
  favorite: boolean;
  acquiredVia: string;
  tier: number;
  acquiredAt: string;
}

export interface WebBotPlayerSyncPayload {
  id: string;
  username: string;
  displayName: string;
  acBalance: number;
  xp: number;
  level: number;
  division: string;
  clanId: string;
  clanName: string;
  lastDailyDate: string;
  prestige: number;
  cardCount: number;
  uniqueCardCount: number;
  cards: WebSyncCardItem[];
  seasonEpoch: string;
  syncedAt: string;
}

const VALID_DIVISIONS = new Set<string>(DIVISIONS.map((d) => d.name));

function normalizeDivision(division: string): string {
  return VALID_DIVISIONS.has(division) ? division : 'Rookie';
}

export function buildBotPlayerSyncPayload(player: BotPlayerRecord): WebBotPlayerSyncPayload {
  const botState = getBotState();
  const clan = player.clanId ? botState.clans[player.clanId] : undefined;
  const uniqueCardCount = new Set(player.cards.map((c) => c.cardId)).size;

  const cards: WebSyncCardItem[] = player.cards.slice(0, 120).map((owned) => {
    const def = CARDS.find((c) => c.id === owned.cardId);
    return {
      id: `bot-${owned.uid}`,
      uid: owned.uid,
      cardId: owned.cardId,
      cardName: def?.name ?? owned.cardId,
      rarity: owned.rarityName,
      finish: owned.finishName,
      edition: def?.edition ?? 'Awakening',
      favorite: owned.locked,
      acquiredVia: owned.acquiredVia || 'Discord Bot',
      tier: owned.tier,
      acquiredAt: owned.acquiredAt,
    };
  });

  return {
    id: player.id,
    username: player.username,
    displayName: player.displayName,
    acBalance: Math.max(0, Math.floor(player.acBalance)),
    xp: Math.max(0, Math.floor(player.xp)),
    level: Math.max(1, Math.min(999, Math.floor(player.level))),
    division: normalizeDivision(player.division),
    clanId: player.clanId || '',
    clanName: clan?.name || '',
    lastDailyDate: player.lastDailyDate || '',
    prestige: player.prestige || 0,
    cardCount: player.cards.length,
    uniqueCardCount,
    cards,
    seasonEpoch: botState.season.epoch,
    syncedAt: new Date().toISOString(),
  };
}

export function executeWebBotDailyClaim(
  userId: string,
  username?: string,
  displayName?: string,
): {
  ok: boolean;
  alreadyClaimed?: boolean;
  rewardAc: number;
  xpEarned: number;
  message: string;
  player: WebBotPlayerSyncPayload;
} {
  const { player } = getOrCreatePlayer(
    userId,
    username || `User-${userId.slice(-4)}`,
    displayName || username || `User-${userId.slice(-4)}`,
  );
  const today = utcDateKey();
  if (player.lastDailyDate === today) {
    return {
      ok: false,
      alreadyClaimed: true,
      rewardAc: 0,
      xpEarned: 0,
      message: 'You already claimed today’s daily AC stipend. Come back after 00:00 UTC!',
      player: buildBotPlayerSyncPayload(player),
    };
  }

  const yesterday = utcDateKey(new Date(Date.now() - 86_400_000));
  player.dailyStreak = player.lastDailyDate === yesterday ? player.dailyStreak + 1 : 1;
  player.lastDailyDate = today;

  const streakBonus = Math.min(player.dailyStreak - 1, 7) * 50;
  const totalAc = 350 + streakBonus;
  adjustCoins(player, totalAc, `Daily Stipend (${player.dailyStreak}d streak · Web)`);
  const xpRes = addXpAndCheckMilestones(player, 150 + streakBonus / 2);
  flushBotStateSave();

  return {
    ok: true,
    rewardAc: totalAc,
    xpEarned: xpRes.xpAdded,
    message: `Claimed +${totalAc.toLocaleString()} AC & +${xpRes.xpAdded} XP (${player.dailyStreak}d streak)!`,
    player: buildBotPlayerSyncPayload(player),
  };
}

export function executeWebBotCrateOpen(
  userId: string,
  crateId: string,
  options?: { username?: string; displayName?: string; rng?: () => number },
): {
  ok: boolean;
  error?: string;
  statusCode?: number;
  pull?: {
    cardId: string;
    finishName: string;
    rarityName: string;
    rarityColor: string;
    xpGained: number;
  };
  player?: WebBotPlayerSyncPayload;
} {
  const crate = CRATES.find((c) => c.id === crateId);
  if (!crate) {
    return { ok: false, error: 'Unknown crate selected.', statusCode: 400 };
  }

  const { player } = getOrCreatePlayer(
    userId,
    options?.username || `User-${userId.slice(-4)}`,
    options?.displayName || options?.username || `User-${userId.slice(-4)}`,
  );

  const ownedCount = player.cratesOwned[crate.id] || 0;
  if (ownedCount > 0) {
    player.cratesOwned[crate.id] = ownedCount - 1;
  } else if (player.acBalance >= crate.costAc) {
    adjustCoins(player, -crate.costAc, `Opened ${crate.name} (Web Vault)`);
  } else {
    return {
      ok: false,
      error: `Not enough AC — need ${crate.costAc.toLocaleString()} AC (you have ${player.acBalance.toLocaleString()} AC).`,
      statusCode: 400,
      player: buildBotPlayerSyncPayload(player),
    };
  }

  const pull = rollCratePull(crate, options?.rng ?? Math.random);
  addOwnedCard(player, pull.card, pull.finish.name, pull.rarityName, crate.name);
  player.quests.pullsToday += 1;
  player.quests.pullsWeek += 1;

  const xpResult = addXpAndCheckMilestones(player, pull.xpGained);
  checkAndCompleteGoals(player);
  flushBotStateSave();

  return {
    ok: true,
    pull: {
      cardId: pull.card.id,
      finishName: pull.finish.name,
      rarityName: pull.rarityName,
      rarityColor: pull.rarityColor,
      xpGained: xpResult.xpAdded,
    },
    player: buildBotPlayerSyncPayload(player),
  };
}

export function toggleWebBotCardFavorite(
  userId: string,
  cardUid: string,
): { ok: boolean; error?: string; favorite?: boolean; player?: WebBotPlayerSyncPayload } {
  const botState = getBotState();
  const player = botState.players[userId];
  if (!player) {
    return { ok: false, error: 'Bot player record not found.' };
  }
  const cleanUid = cardUid.replace(/^bot-/, '').trim();
  const target = player.cards.find((c) => c.uid === cleanUid);
  if (!target) {
    return { ok: false, error: 'Card not found in bot vault.' };
  }
  target.locked = !target.locked;
  scheduleBotStateSave();
  return {
    ok: true,
    favorite: target.locked,
    player: buildBotPlayerSyncPayload(player),
  };
}
