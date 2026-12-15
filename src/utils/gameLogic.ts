import {
  ALL_CARD_SOURCES,
  CARDS,
  DIVISIONS,
  FINISHES,
  RARITY_TIERS,
  type CardDefinition,
  type CrateDefinition,
  type FinishDefinition,
} from '../data/ascendxData.ts';

export interface LevelProgress {
  level: number;
  division: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  percent: number;
}

export function calculateLevelAndDivision(xp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(xp));
  const xpPerLevel = 500;
  const level = Math.min(999, Math.floor(safeXp / xpPerLevel) + 1);
  const xpIntoLevel = safeXp % xpPerLevel;
  const percent = Math.round((xpIntoLevel / xpPerLevel) * 100);

  let division: string = DIVISIONS[0].name;
  for (const div of DIVISIONS) {
    if (level >= div.level) {
      division = div.name;
    }
  }

  return {
    level,
    division,
    xpIntoLevel,
    xpForNextLevel: xpPerLevel,
    percent,
  };
}

export interface CratePullResult {
  card: CardDefinition;
  finish: FinishDefinition;
  rarityName: string;
  rarityColor: string;
  xpGained: number;
}

export function rollCratePull(
  crate: CrateDefinition,
  rng: () => number = Math.random,
): CratePullResult {
  const totalWeight = crate.entries.reduce((sum, entry) => sum + entry.weight, 0);
  let target = rng() * totalWeight;
  let selectedCardId = crate.entries[0].cardId;
  for (const entry of crate.entries) {
    target -= entry.weight;
    if (target <= 0) {
      selectedCardId = entry.cardId;
      break;
    }
  }

  const card = CARDS.find((c) => c.id === selectedCardId) ?? CARDS[0];

  const eligibleFinishes = FINISHES.filter((f) => (crate.moon ? f.moon > 0 : f.base > 0));
  const finishTotal = eligibleFinishes.reduce(
    (sum, f) => sum + (crate.moon ? f.moon : f.base),
    0,
  );
  let finishTarget = rng() * finishTotal;
  let finish = eligibleFinishes[0] ?? FINISHES[0];
  for (const f of eligibleFinishes) {
    finishTarget -= crate.moon ? f.moon : f.base;
    if (finishTarget <= 0) {
      finish = f;
      break;
    }
  }

  const tierInfo = RARITY_TIERS[card.tier] ?? RARITY_TIERS[0];
  const xpGained = Math.round(tierInfo.xpValue * finish.xpMultiplier);

  return {
    card,
    finish,
    rarityName: tierInfo.name,
    rarityColor: tierInfo.color,
    xpGained,
  };
}

export function calculateCardOdds(
  cardId: string,
  crateId: string,
  finishName: string,
): { cardChance: number; finishChance: number; combinedChance: number; eligible: boolean } {
  const crate = ALL_CARD_SOURCES.find((c) => c.id === crateId);
  const finish = FINISHES.find((f) => f.name === finishName);
  if (!crate || !finish) {
    return { cardChance: 0, finishChance: 0, combinedChance: 0, eligible: false };
  }

  const entry = crate.entries.find((e) => e.cardId === cardId);
  if (!entry) {
    return { cardChance: 0, finishChance: 0, combinedChance: 0, eligible: false };
  }

  const totalWeight = crate.entries.reduce((s, e) => s + e.weight, 0);
  const cardChance = entry.weight / totalWeight;
  const ppm = crate.moon ? finish.moon : finish.base;
  if (ppm <= 0) {
    return { cardChance, finishChance: 0, combinedChance: 0, eligible: false };
  }
  const finishChance = ppm / 1_000_000;
  return {
    cardChance,
    finishChance,
    combinedChance: cardChance * finishChance,
    eligible: true,
  };
}

export function formatPercent(probability: number): string {
  if (probability <= 0) return '0%';
  const pct = probability * 100;
  if (pct >= 1) return `${pct.toFixed(2)}%`;
  if (pct >= 0.01) return `${pct.toFixed(4)}%`;
  return `${pct.toFixed(6)}%`;
}

export function canClaimDaily(lastDailyClaim: string, todayIso: string): boolean {
  return lastDailyClaim !== todayIso;
}

export function validateSupportTicket(input: {
  subject: string;
  message: string;
  category: string;
  platform: string;
}): string | null {
  const subject = input.subject.trim();
  const message = input.message.trim();
  if (subject.length < 4 || subject.length > 100) {
    return 'Subject must be between 4 and 100 characters.';
  }
  if (message.length < 10 || message.length > 1500) {
    return 'Description must be between 10 and 1500 characters.';
  }
  const validCategories = ['Client Bug', 'Bot Issue', 'Account & API', 'Creator Mode', 'General'];
  if (!validCategories.includes(input.category)) {
    return 'Please select a valid support category.';
  }
  const validPlatforms = ['Windows 10/11', 'Linux', 'Discord', 'Web'];
  if (!validPlatforms.includes(input.platform)) {
    return 'Please select a valid platform.';
  }
  return null;
}

export function validateClanInput(input: {
  name: string;
  tag: string;
  motto: string;
}): string | null {
  const name = input.name.trim();
  const tag = input.tag.trim().toUpperCase();
  const motto = input.motto.trim();
  if (name.length < 2 || name.length > 48) {
    return 'Clan name must be between 2 and 48 characters.';
  }
  if (!/^[A-Z0-9]{2,8}$/.test(tag)) {
    return 'Clan tag must be 2 to 8 uppercase letters or numbers.';
  }
  if (motto.length < 2 || motto.length > 140) {
    return 'Clan motto must be between 2 and 140 characters.';
  }
  return null;
}

export function validateFeatureRequest(input: {
  title: string;
  description: string;
  product: string;
}): string | null {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < 4 || title.length > 100) {
    return 'Title must be between 4 and 100 characters.';
  }
  if (description.length < 10 || description.length > 600) {
    return 'Description must be between 10 and 600 characters.';
  }
  if (!['Bot', 'Client', 'Ecosystem'].includes(input.product)) {
    return 'Select Bot, Client, or Ecosystem.';
  }
  return null;
}

export function validateBetaSignup(input: {
  platform: string;
  minecraftIgn: string;
}): string | null {
  const validPlatforms = ['Windows 10/11', 'Linux AppImage', 'Linux DEB/RPM', 'Portable'];
  if (!validPlatforms.includes(input.platform)) {
    return 'Select a valid target platform.';
  }
  if (input.minecraftIgn.trim().length > 32) {
    return 'Minecraft username must be 32 characters or fewer.';
  }
  return null;
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex);
}
