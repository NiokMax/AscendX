import fs from 'node:fs';
import path from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import {
  CARDS,
  DIVISIONS,
  RARITY_TIERS,
} from '../src/data/ascendxData.ts';
import { calculateLevelAndDivision } from '../src/utils/gameLogic.ts';
import {
  findCardByQuery,
  getBotState,
  getDivisionBadgePath,
  type BotPlayerRecord,
  type LeaderboardSnapshot,
} from './botStore.ts';

export interface RenderedDiscordFile {
  attachment: Buffer;
  name: string;
}

export interface CardRenderOptions {
  avatarUrl?: string | null;
}

interface ThemePalette {
  name: string;
  bgStart: string;
  bgEnd: string;
  bannerStart: string;
  bannerEnd: string;
  accent: string;
  accentSoft: string;
  barStart: string;
  barEnd: string;
  panelFill: string;
  border: string;
}

const THEME_PALETTES: Record<string, ThemePalette> = {
  pulse: {
    name: 'Sakura Pulse',
    bgStart: '#140c21',
    bgEnd: '#261036',
    bannerStart: '#ff5d9e',
    bannerEnd: '#9333ea',
    accent: '#ff87b2',
    accentSoft: 'rgba(255, 135, 178, 0.22)',
    barStart: '#ff5d9e',
    barEnd: '#ff9ec4',
    panelFill: 'rgba(17, 11, 28, 0.78)',
    border: 'rgba(255, 135, 178, 0.45)',
  },
  frost: {
    name: 'Frozen Dynasty',
    bgStart: '#081426',
    bgEnd: '#0f2744',
    bannerStart: '#38bdf8',
    bannerEnd: '#2563eb',
    accent: '#96e5ff',
    accentSoft: 'rgba(150, 229, 255, 0.22)',
    barStart: '#38bdf8',
    barEnd: '#a5f3fc',
    panelFill: 'rgba(10, 22, 40, 0.80)',
    border: 'rgba(150, 229, 255, 0.45)',
  },
  nova: {
    name: 'Astral Nova',
    bgStart: '#120b29',
    bgEnd: '#24144d',
    bannerStart: '#a855f7',
    bannerEnd: '#4f46e5',
    accent: '#c79bff',
    accentSoft: 'rgba(199, 155, 255, 0.22)',
    barStart: '#8b5cf6',
    barEnd: '#e879f9',
    panelFill: 'rgba(18, 11, 38, 0.80)',
    border: 'rgba(199, 155, 255, 0.45)',
  },
  solar: {
    name: 'Solar Dawn',
    bgStart: '#1c1108',
    bgEnd: '#331c0b',
    bannerStart: '#f59e0b',
    bannerEnd: '#ea580c',
    accent: '#ffd97d',
    accentSoft: 'rgba(255, 217, 125, 0.22)',
    barStart: '#f59e0b',
    barEnd: '#fde68a',
    panelFill: 'rgba(28, 17, 9, 0.82)',
    border: 'rgba(255, 217, 125, 0.48)',
  },
  prism: {
    name: 'Prismatic Spectrum',
    bgStart: '#0d1328',
    bgEnd: '#241236',
    bannerStart: '#38bdf8',
    bannerEnd: '#f472b6',
    accent: '#96e5ff',
    accentSoft: 'rgba(150, 229, 255, 0.22)',
    barStart: '#38bdf8',
    barEnd: '#f472b6',
    panelFill: 'rgba(14, 17, 34, 0.80)',
    border: 'rgba(244, 114, 182, 0.48)',
  },
  eclipse: {
    name: 'Crimson Eclipse',
    bgStart: '#1b0910',
    bgEnd: '#330d19',
    bannerStart: '#e11d48',
    bannerEnd: '#7f1d1d',
    accent: '#ff6b8b',
    accentSoft: 'rgba(255, 107, 139, 0.24)',
    barStart: '#e11d48',
    barEnd: '#fb7185',
    panelFill: 'rgba(27, 9, 16, 0.82)',
    border: 'rgba(255, 107, 139, 0.5)',
  },
  aether: {
    name: 'Jade Aether',
    bgStart: '#071b18',
    bgEnd: '#0f2f2b',
    bannerStart: '#10b981',
    bannerEnd: '#0d9488',
    accent: '#80dfbd',
    accentSoft: 'rgba(128, 223, 189, 0.22)',
    barStart: '#10b981',
    barEnd: '#6ee7b7',
    panelFill: 'rgba(8, 26, 23, 0.80)',
    border: 'rgba(128, 223, 189, 0.45)',
  },
};

const PUBLIC_ASSETS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
const DIST_ASSETS_DIR = path.resolve(process.cwd(), 'dist', 'assets', 'aistudio');
const ASSET_ROOT_DIRS = [PUBLIC_ASSETS_DIR, DIST_ASSETS_DIR];
const DEFAULT_BG_FILENAME = 'moonrise_23d2779e.jpg';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(1, max - 1))}…`;
}

function familyFromCosmeticId(id?: string): string | null {
  if (!id) return null;
  const prefix = id.toLowerCase().split('-')[0];
  return THEME_PALETTES[prefix] ? prefix : null;
}

function resolvePlayerPalette(player: BotPlayerRecord): ThemePalette {
  const eq = player.equipped;
  const themeKey =
    familyFromCosmeticId(eq.theme) ??
    familyFromCosmeticId(eq.background) ??
    'pulse';
  const base = { ...THEME_PALETTES[themeKey] };

  const bgFamily = familyFromCosmeticId(eq.background);
  if (bgFamily) {
    base.bgStart = THEME_PALETTES[bgFamily].bgStart;
    base.bgEnd = THEME_PALETTES[bgFamily].bgEnd;
  }

  const bannerFamily = familyFromCosmeticId(eq.banner);
  if (bannerFamily) {
    base.bannerStart = THEME_PALETTES[bannerFamily].bannerStart;
    base.bannerEnd = THEME_PALETTES[bannerFamily].bannerEnd;
  }

  const accentFamily = familyFromCosmeticId(eq.accent) ?? familyFromCosmeticId(eq.frame);
  if (accentFamily) {
    base.accent = THEME_PALETTES[accentFamily].accent;
    base.accentSoft = THEME_PALETTES[accentFamily].accentSoft;
    base.border = THEME_PALETTES[accentFamily].border;
  }

  const barFamily = familyFromCosmeticId(eq.bar);
  if (barFamily) {
    base.barStart = THEME_PALETTES[barFamily].barStart;
    base.barEnd = THEME_PALETTES[barFamily].barEnd;
  }

  return base;
}

function renderEffectSvg(effectId: string | undefined, accent: string, width: number, height: number): string {
  const eff = (effectId || 'soft-sparkles').toLowerCase();

  if (eff === 'sakura-petals') {
    const petals = [
      [110, 48, 18], [260, 74, -22], [430, 38, 35], [580, 92, -12],
      [710, 52, 24], [890, 68, -30], [180, 370, 40], [520, 395, -18], [670, 320, 15],
    ];
    return petals
      .map(
        ([x, y, rot]) =>
          `<ellipse cx="${x}" cy="${y}" rx="9" ry="4.5" fill="#ff9ec4" fill-opacity="0.42" transform="rotate(${rot} ${x} ${y})" />`,
      )
      .join('');
  }

  if (eff === 'snowfall') {
    const flakes = [
      [95, 42, 4], [210, 88, 3], [340, 36, 5], [470, 75, 3], [610, 44, 4.5],
      [740, 82, 3], [870, 48, 4], [140, 360, 3.5], [420, 390, 4], [650, 350, 3],
    ];
    return flakes
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e0f2fe" fill-opacity="0.52" />`)
      .join('');
  }

  if (eff === 'crimson-embers') {
    const embers = [
      [120, 390, 4], [240, 345, 3], [380, 405, 5], [510, 365, 3.5], [640, 398, 4.5],
      [190, 110, 2.5], [440, 72, 3], [690, 98, 3.5], [840, 380, 4],
    ];
    return embers
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fb7185" fill-opacity="0.58" />`)
      .join('');
  }

  if (eff === 'celestial-orbit') {
    return `
      <ellipse cx="${Math.round(width * 0.48)}" cy="${Math.round(height * 0.52)}" rx="390" ry="120" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.5" transform="rotate(-11 ${Math.round(width * 0.48)} ${Math.round(height * 0.52)})" />
      <ellipse cx="${Math.round(width * 0.48)}" cy="${Math.round(height * 0.52)}" rx="310" ry="86" fill="none" stroke="#ffd97d" stroke-opacity="0.18" stroke-width="1.2" transform="rotate(8 ${Math.round(width * 0.48)} ${Math.round(height * 0.52)})" />
      <circle cx="215" cy="64" r="3" fill="#ffd97d" fill-opacity="0.7" />
      <circle cx="675" cy="54" r="3.5" fill="${accent}" fill-opacity="0.7" />
    `;
  }

  if (eff === 'eclipse-halo') {
    return `
      <circle cx="96" cy="112" r="78" fill="none" stroke="#ff5d7e" stroke-opacity="0.45" stroke-width="3" />
      <circle cx="96" cy="112" r="94" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="8 6" />
    `;
  }

  // Default: soft-sparkles
  const stars = [
    [130, 44, 3], [295, 62, 2.5], [460, 34, 3.5], [615, 58, 2.5],
    [760, 40, 3], [895, 76, 2.5], [220, 388, 2.5], [565, 402, 3],
  ];
  return stars
    .map(
      ([x, y, r]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" fill-opacity="0.48" /><circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="${accent}" fill-opacity="0.16" />`,
    )
    .join('');
}

function resolvePublicAssetFile(assetPath: string | undefined): string | null {
  if (!assetPath) return null;
  const match = /\/assets\/aistudio\/([a-zA-Z0-9._-]+)/.exec(assetPath);
  if (!match) return null;
  for (const rootDir of ASSET_ROOT_DIRS) {
    const fullPath = path.resolve(rootDir, match[1]);
    if (!fullPath.startsWith(rootDir)) continue;
    if (fs.existsSync(fullPath)) return fullPath;
  }
  return null;
}

async function fetchAvatarBuffer(avatarUrl: string | null | undefined): Promise<Buffer | null> {
  if (!avatarUrl || !/^https:\/\/cdn\.discordapp\.com\//.test(avatarUrl)) {
    return null;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2200);
  try {
    const res = await fetch(avatarUrl, { signal: controller.signal });
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 4 * 1024 * 1024) return null;
    return Buffer.from(arrayBuf);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function createRoundedImage(
  source: string | Buffer,
  width: number,
  height: number,
  radius: number,
  fit: 'cover' | 'contain' = 'cover',
): Promise<Buffer> {
  const maskSvg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#ffffff"/></svg>`,
  );
  return sharp(source)
    .resize(width, height, {
      fit,
      position: 'top',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .ensureAlpha()
    .composite([{ input: maskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function createBackgroundCanvas(
  width: number,
  height: number,
  palette: ThemePalette,
): Promise<Buffer> {
  const gradSvg = Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette.bgStart}" stop-opacity="0.90" />
          <stop offset="100%" stop-color="${palette.bgEnd}" stop-opacity="0.88" />
        </linearGradient>
        <radialGradient id="glowL" cx="15%" cy="18%" r="48%">
          <stop offset="0%" stop-color="${palette.bannerStart}" stop-opacity="0.34" />
          <stop offset="100%" stop-color="${palette.bannerStart}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="glowR" cx="88%" cy="85%" r="52%">
          <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.26" />
          <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgGrad)" />
      <rect width="${width}" height="${height}" fill="url(#glowL)" />
      <rect width="${width}" height="${height}" fill="url(#glowR)" />
    </svg>
  `);

  const defaultBgPath = resolvePublicAssetFile(`/assets/aistudio/${DEFAULT_BG_FILENAME}`);
  if (defaultBgPath) {
    return sharp(defaultBgPath)
      .resize(width, height, { fit: 'cover', position: 'center' })
      .blur(2.5)
      .modulate({ brightness: 0.45, saturation: 1.15 })
      .composite([{ input: gradSvg }])
      .png()
      .toBuffer();
  }

  return sharp({
    create: { width, height, channels: 4, background: { r: 16, g: 11, b: 29, alpha: 1 } },
  })
    .composite([{ input: gradSvg }])
    .png()
    .toBuffer();
}

function formatCosmeticLabel(id: string | undefined, fallback: string, stripSlotSuffix = false): string {
  if (!id) return fallback;
  const cleaned = stripSlotSuffix
    ? id.replace(/-(background|banner|frame|accent|bar|theme|title|badge)$/i, '')
    : id;
  return cleaned
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

export async function renderProfileCardPng(
  player: BotPlayerRecord,
  options?: CardRenderOptions,
): Promise<Buffer> {
  const width = 960;
  const height = 440;
  const palette = resolvePlayerPalette(player);
  const state = getBotState();
  const sorted = Object.values(state.players).sort((a, b) => b.xp - a.xp);
  const rankPos = Math.max(1, sorted.findIndex((p) => p.id === player.id) + 1);
  const totalPlayers = Math.max(1, sorted.length);
  const prog = calculateLevelAndDivision(player.xp);
  const uniqueCards = new Set(player.cards.map((c) => c.cardId)).size;
  const clan = player.clanId ? state.clans[player.clanId] : null;

  const featuredOwned =
    player.cards.find((c) => c.cardId === player.equipped.featuredCardId) ?? player.cards[0];
  const featuredDef = findCardByQuery(
    featuredOwned?.cardId || player.equipped.featuredCardId || 'ren',
  );
  const rarityInfo = RARITY_TIERS[featuredDef?.tier ?? 0] ?? RARITY_TIERS[0];

  const badgePath = resolvePublicAssetFile(getDivisionBadgePath(prog.division));
  const cardArtPath = resolvePublicAssetFile(featuredDef?.image);
  const avatarBuf = await fetchAvatarBuffer(options?.avatarUrl);

  const bgLayer = await createBackgroundCanvas(width, height, palette);

  const xpTrackWidth = 522;
  const xpRatio =
    prog.xpForNextLevel > 0 ? Math.max(0, Math.min(1, prog.xpIntoLevel / prog.xpForNextLevel)) : 0;
  const xpFillWidth =
    prog.xpIntoLevel <= 0
      ? 0
      : Math.min(xpTrackWidth, Math.max(8, Math.round(xpRatio * xpTrackWidth)));
  const totalXpDisplay = Math.max(0, Math.floor(player.xp)).toLocaleString();
  const titleText = truncateText(formatCosmeticLabel(player.equipped.title, 'Wayfinder'), 24);
  const displayName = truncateText(player.displayName || player.username, 20);
  const clanTag = clan ? `[${clan.tag}] ` : '';
  const prestigeTag = player.prestige > 0 ? `  ★ P${player.prestige}` : '';
  const cosmeticsSummary = [
    `BG: ${formatCosmeticLabel(player.equipped.background, 'Moonrise', true)}`,
    `Banner: ${formatCosmeticLabel(player.equipped.banner, 'Default', true)}`,
    `Frame: ${formatCosmeticLabel(player.equipped.frame, 'Default', true)}`,
    `Effect: ${formatCosmeticLabel(player.equipped.effect, 'Sparkles')}`,
  ].join('  ·  ');

  const initialLetter = escapeXml((player.displayName || player.username || 'A')[0].toUpperCase());

  const overlaySvg = Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bannerBar" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.bannerStart}" stop-opacity="0.88" />
          <stop offset="100%" stop-color="${palette.bannerEnd}" stop-opacity="0.58" />
        </linearGradient>
        <linearGradient id="xpFill" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.barStart}" />
          <stop offset="100%" stop-color="${palette.barEnd}" />
        </linearGradient>
      </defs>

      <!-- Outer Card Border -->
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="24" fill="none" stroke="${palette.border}" stroke-width="2" />

      <!-- Top Banner Strip -->
      <path d="M 11 34 Q 11 11 34 11 L ${width - 34} 11 Q ${width - 11} 11 ${width - 11} 34 L ${width - 11} 102 L 11 102 Z" fill="url(#bannerBar)" fill-opacity="0.45" />
      <line x1="12" y1="102" x2="${width - 12}" y2="102" stroke="${palette.accent}" stroke-opacity="0.35" stroke-width="1.5" />

      <!-- Effect Layer -->
      ${renderEffectSvg(player.equipped.effect, palette.accent, width, height)}

      <!-- Brand & Rank Top Pill -->
      <text x="172" y="42" fill="${palette.accent}" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" font-size="13" font-weight="700" letter-spacing="2">ASCENDX DEFINITIVE PROFILE</text>
      <rect x="526" y="24" width="166" height="30" rx="15" fill="${palette.panelFill}" stroke="${palette.accent}" stroke-opacity="0.65" stroke-width="1.2" />
      <text x="609" y="44" text-anchor="middle" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">RANK #${rankPos} / ${totalPlayers}</text>

      <!-- Display Name & Title -->
      <text x="172" y="84" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="34" font-weight="800">${escapeXml(clanTag + displayName)}</text>
      <rect x="172" y="114" width="210" height="28" rx="14" fill="${palette.accentSoft}" stroke="${palette.accent}" stroke-opacity="0.6" stroke-width="1" />
      <text x="277" y="133" text-anchor="middle" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="14" font-weight="700">${escapeXml(titleText)}${escapeXml(prestigeTag)}</text>

      <!-- Avatar Frame Circle -->
      <circle cx="96" cy="96" r="60" fill="${palette.bgStart}" stroke="${palette.accent}" stroke-width="4" />
      ${!avatarBuf ? `<text x="96" y="112" text-anchor="middle" fill="${palette.accent}" font-family="Noto Sans, sans-serif" font-size="46" font-weight="800">${initialLetter}</text>` : ''}

      <!-- Rank Division & XP Panel -->
      <rect x="34" y="172" width="658" height="106" rx="18" fill="${palette.panelFill}" stroke="${palette.border}" stroke-width="1.2" />
      <text x="148" y="205" fill="${palette.accent}" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" letter-spacing="1.5">DIVISION RANK</text>
      <text x="670" y="205" text-anchor="end" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">${totalXpDisplay} TOTAL XP</text>
      <text x="148" y="233" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="25" font-weight="800">${escapeXml(prog.division.toUpperCase())}  ·  LV. ${prog.level}</text>
      <text x="670" y="232" text-anchor="end" fill="#e2dcf2" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">${prog.xpIntoLevel} / ${prog.xpForNextLevel} XP (${prog.percent}%)</text>

      <!-- XP Progress Bar -->
      <rect x="148" y="247" width="${xpTrackWidth}" height="14" rx="7" fill="rgba(255,255,255,0.12)" />
      ${xpFillWidth > 0 ? `<rect x="148" y="247" width="${xpFillWidth}" height="14" rx="7" fill="url(#xpFill)" />` : ''}

      <!-- 4 Stat Cards -->
      <rect x="34" y="294" width="155" height="84" rx="16" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      <text x="50" y="320" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">ASCEND COINS</text>
      <text x="50" y="352" fill="#ffd97d" font-family="Noto Sans, sans-serif" font-size="22" font-weight="800">${escapeXml(player.acBalance.toLocaleString())}</text>
      <text x="50" y="369" fill="#9a8fb0" font-family="JetBrains Mono, monospace" font-size="11">AC WALLET</text>

      <rect x="202" y="294" width="155" height="84" rx="16" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      <text x="218" y="320" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">CODEX VAULT</text>
      <text x="218" y="352" fill="#ff87b2" font-family="Noto Sans, sans-serif" font-size="22" font-weight="800">${uniqueCards} / ${CARDS.length}</text>
      <text x="218" y="369" fill="#9a8fb0" font-family="JetBrains Mono, monospace" font-size="11">${player.cards.length} TOTAL CARDS</text>

      <rect x="370" y="294" width="155" height="84" rx="16" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      <text x="386" y="320" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">ARENA ELO</text>
      <text x="386" y="352" fill="#96e5ff" font-family="Noto Sans, sans-serif" font-size="22" font-weight="800">${player.battleRating}</text>
      <text x="386" y="369" fill="#9a8fb0" font-family="JetBrains Mono, monospace" font-size="11">${player.battleWins}W · ${player.battleLosses}L</text>

      <rect x="538" y="294" width="154" height="84" rx="16" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      <text x="554" y="320" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">REP &amp; STREAK</text>
      <text x="554" y="352" fill="#80dfbd" font-family="Noto Sans, sans-serif" font-size="22" font-weight="800">${player.repReceived} REP</text>
      <text x="554" y="369" fill="#9a8fb0" font-family="JetBrains Mono, monospace" font-size="11">${player.dailyStreak}D STREAK</text>

      <!-- Cosmetics Footer Strip -->
      <text x="36" y="408" fill="#cfc7df" font-family="JetBrains Mono, monospace" font-size="12">${escapeXml(truncateText(cosmeticsSummary, 74))}</text>

      <!-- Right Featured Card Frame -->
      <rect x="714" y="28" width="216" height="384" rx="20" fill="${palette.panelFill}" stroke="${rarityInfo.color}" stroke-width="2.5" />
      <text x="822" y="54" text-anchor="middle" fill="${rarityInfo.color}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" letter-spacing="1.5">FEATURED CARD</text>
      <text x="822" y="378" text-anchor="middle" fill="#ffffff" font-family="Noto Sans, sans-serif" font-size="18" font-weight="800">${escapeXml(truncateText(featuredDef?.name ?? 'Ren', 16))}</text>
      <text x="822" y="398" text-anchor="middle" fill="${rarityInfo.color}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">${escapeXml((featuredOwned?.finishName ?? 'Standard').toUpperCase())}</text>
    </svg>
  `);

  const composites: OverlayOptions[] = [{ input: overlaySvg, top: 0, left: 0 }];

  if (avatarBuf) {
    try {
      const roundedAvatar = await createRoundedImage(avatarBuf, 112, 112, 56, 'cover');
      composites.push({ input: roundedAvatar, top: 40, left: 40 });
    } catch {
      // Fallback monogram already rendered on SVG
    }
  }

  if (badgePath) {
    try {
      const badgeBuf = await sharp(badgePath)
        .resize(84, 84, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      composites.push({ input: badgeBuf, top: 183, left: 50 });
    } catch {
      // Skip if badge unreadable
    }
  }

  if (cardArtPath) {
    try {
      const cardBuf = await createRoundedImage(cardArtPath, 192, 286, 14, 'cover');
      composites.push({ input: cardBuf, top: 66, left: 726 });
    } catch {
      // Skip if art unreadable
    }
  }

  return sharp(bgLayer).composite(composites).png({ compressionLevel: 7 }).toBuffer();
}

export async function renderRankCardPng(
  player: BotPlayerRecord,
  options?: CardRenderOptions,
): Promise<Buffer> {
  const width = 960;
  const height = 340;
  const palette = resolvePlayerPalette(player);
  const state = getBotState();
  const sorted = Object.values(state.players).sort((a, b) => b.xp - a.xp);
  const rankPos = Math.max(1, sorted.findIndex((p) => p.id === player.id) + 1);
  const totalPlayers = Math.max(1, sorted.length);
  const prog = calculateLevelAndDivision(player.xp);
  const nextDiv = DIVISIONS.find((d) => d.level > prog.level);
  const currentDivIdx = Math.max(
    0,
    DIVISIONS.findIndex((d) => d.name.toLowerCase() === prog.division.toLowerCase()),
  );

  const badgePath = resolvePublicAssetFile(getDivisionBadgePath(prog.division));
  const avatarBuf = await fetchAvatarBuffer(options?.avatarUrl);
  const bgLayer = await createBackgroundCanvas(width, height, palette);

  const displayName = truncateText(player.displayName || player.username, 22);
  const initialLetter = escapeXml((player.displayName || player.username || 'A')[0].toUpperCase());
  const barWidth = 574;
  const innerBarWidth = barWidth - 36;
  const rankXpRatio =
    prog.xpForNextLevel > 0 ? Math.max(0, Math.min(1, prog.xpIntoLevel / prog.xpForNextLevel)) : 0;
  const rankBarFill =
    prog.xpIntoLevel <= 0
      ? 0
      : Math.min(innerBarWidth, Math.max(8, Math.round(rankXpRatio * innerBarWidth)));
  const totalXpDisplay = Math.max(0, Math.floor(player.xp)).toLocaleString();

  const DIVISION_SHORT_LABELS: Record<string, string> = {
    rookie: 'ROOKIE',
    bronze: 'BRONZE',
    silver: 'SILVER',
    gold: 'GOLD',
    platinum: 'PLAT',
    diamond: 'DIAMOND',
    master: 'MASTER',
    grandmaster: 'G.MASTER',
    champion: 'CHAMP',
    legend: 'LEGEND',
    mythic: 'MYTHIC',
    immortal: 'IMMORTAL',
  };

  // Build 12-Division Ladder nodes along the bottom
  const ladderNodes = DIVISIONS.map((div, idx) => {
    const cx = 62 + idx * 76;
    const isReached = idx <= currentDivIdx;
    const isCurrent = idx === currentDivIdx;
    const fill = isCurrent ? palette.accent : isReached ? '#80dfbd' : 'rgba(255,255,255,0.16)';
    const labelColor = isCurrent ? '#ffffff' : isReached ? '#d8d2e8' : '#7b7291';
    const shortName = DIVISION_SHORT_LABELS[div.id] ?? div.name.toUpperCase();
    return `
      ${idx > 0 ? `<line x1="${cx - 76}" y1="274" x2="${cx}" y2="274" stroke="${isReached ? palette.accent : 'rgba(255,255,255,0.14)'}" stroke-width="3" />` : ''}
      <circle cx="${cx}" cy="274" r="${isCurrent ? 10 : 6.5}" fill="${fill}" stroke="${isCurrent ? '#ffffff' : 'none'}" stroke-width="2" />
      <text x="${cx}" y="302" text-anchor="middle" fill="${labelColor}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="${isCurrent ? '700' : '500'}">${escapeXml(shortName)}</text>
      <text x="${cx}" y="316" text-anchor="middle" fill="#8b82a2" font-family="JetBrains Mono, monospace" font-size="9">Lv.${div.level}</text>
    `;
  }).join('');

  const overlaySvg = Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="rankBanner" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.bannerStart}" stop-opacity="0.82" />
          <stop offset="100%" stop-color="${palette.bannerEnd}" stop-opacity="0.45" />
        </linearGradient>
        <linearGradient id="rankXp" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.barStart}" />
          <stop offset="100%" stop-color="${palette.barEnd}" />
        </linearGradient>
      </defs>

      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="24" fill="none" stroke="${palette.border}" stroke-width="2" />
      <path d="M 11 34 Q 11 11 34 11 L ${width - 34} 11 Q ${width - 11} 11 ${width - 11} 34 L ${width - 11} 76 L 11 76 Z" fill="url(#rankBanner)" fill-opacity="0.38" />
      ${renderEffectSvg(player.equipped.effect, palette.accent, width, height)}

      <!-- Header -->
      <text x="172" y="42" fill="${palette.accent}" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" letter-spacing="2">ASCENDX SEASON 5 RANK CARD</text>
      <text x="172" y="88" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="34" font-weight="800">${escapeXml(displayName)}</text>
      <text x="172" y="118" fill="#dcd4ee" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700">GLOBAL #${rankPos} OF ${totalPlayers}  ·  ${escapeXml(prog.division.toUpperCase())} DIVISION  ·  LV. ${prog.level}</text>

      <!-- Avatar Frame -->
      <circle cx="96" cy="112" r="58" fill="${palette.bgStart}" stroke="${palette.accent}" stroke-width="4" />
      ${!avatarBuf ? `<text x="96" y="128" text-anchor="middle" fill="${palette.accent}" font-family="Noto Sans, sans-serif" font-size="44" font-weight="800">${initialLetter}</text>` : ''}

      <!-- Division Emblem Frame (Right) -->
      <rect x="768" y="30" width="158" height="178" rx="20" fill="${palette.panelFill}" stroke="${palette.accent}" stroke-width="2" />
      <text x="847" y="182" text-anchor="middle" fill="#ffffff" font-family="Noto Sans, sans-serif" font-size="17" font-weight="800">${escapeXml(prog.division.toUpperCase())}</text>
      <text x="847" y="199" text-anchor="middle" fill="${palette.accent}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">${nextDiv ? `NEXT: ${nextDiv.name.toUpperCase()} LV.${nextDiv.level}` : 'PEAK IMMORTAL'}</text>

      <!-- XP Progress Section -->
      <rect x="172" y="138" width="${barWidth}" height="70" rx="16" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      <text x="190" y="164" fill="#cfc7df" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">LEVEL ${prog.level} PROGRESS  (${totalXpDisplay} TOTAL XP)</text>
      <text x="728" y="164" text-anchor="end" fill="${palette.accent}" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">${prog.xpIntoLevel} / ${prog.xpForNextLevel} XP (${prog.percent}%)</text>
      <rect x="190" y="178" width="${innerBarWidth}" height="14" rx="7" fill="rgba(255,255,255,0.12)" />
      ${rankBarFill > 0 ? `<rect x="190" y="178" width="${rankBarFill}" height="14" rx="7" fill="url(#rankXp)" />` : ''}

      <!-- 12-Division Ladder Strip -->
      <rect x="26" y="232" width="${width - 52}" height="92" rx="16" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
      <text x="44" y="252" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" letter-spacing="1.2">12 OFFICIAL ASCENDX RANK DIVISIONS</text>
      ${ladderNodes}
    </svg>
  `);

  const composites: OverlayOptions[] = [{ input: overlaySvg, top: 0, left: 0 }];

  if (avatarBuf) {
    try {
      const roundedAvatar = await createRoundedImage(avatarBuf, 108, 108, 54, 'cover');
      composites.push({ input: roundedAvatar, top: 58, left: 42 });
    } catch {
      // Fallback monogram already in SVG
    }
  }

  if (badgePath) {
    try {
      const badgeBuf = await sharp(badgePath)
        .resize(116, 116, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      composites.push({ input: badgeBuf, top: 44, left: 789 });
    } catch {
      // Skip if badge missing
    }
  }

  return sharp(bgLayer).composite(composites).png({ compressionLevel: 7 }).toBuffer();
}

export interface LeaderboardRenderOptions {
  isLiveChannelBoard?: boolean;
}

export async function renderLeaderboardCardPng(
  snapshot: LeaderboardSnapshot,
  options?: LeaderboardRenderOptions,
): Promise<Buffer> {
  const width = 960;
  const isGlobal = snapshot.scope === 'global';
  const showPodium = snapshot.page === 1 && snapshot.entries.length > 0;
  const podiumEntries = showPodium ? snapshot.entries.slice(0, 3) : [];
  const tableEntries = showPodium ? snapshot.entries.slice(3) : snapshot.entries;

  const rowHeight = 40;
  const rowGap = 6;
  const tableStartY = showPodium ? 274 : 124;
  const tableHeight =
    tableEntries.length > 0
      ? tableEntries.length * rowHeight + (tableEntries.length - 1) * rowGap
      : showPodium
        ? 0
        : 120;
  const footerHeight = 52;
  const height = Math.max(
    360,
    tableStartY + tableHeight + (tableHeight > 0 ? 20 : 12) + footerHeight + 24,
  );

  const palette: ThemePalette = isGlobal
    ? {
        name: 'Global Prestige',
        bgStart: '#140c21',
        bgEnd: '#271439',
        bannerStart: '#ffd97d',
        bannerEnd: '#ff87b2',
        accent: '#ffd97d',
        accentSoft: 'rgba(255, 217, 125, 0.16)',
        barStart: '#ffd97d',
        barEnd: '#ff87b2',
        panelFill: 'rgba(19, 13, 33, 0.86)',
        border: 'rgba(255, 217, 125, 0.42)',
      }
    : {
        name: 'Local Server',
        bgStart: '#0d1526',
        bgEnd: '#1a1230',
        bannerStart: '#80dfbd',
        bannerEnd: '#b8a4ff',
        accent: '#80dfbd',
        accentSoft: 'rgba(128, 223, 189, 0.16)',
        barStart: '#80dfbd',
        barEnd: '#7dd3fc',
        panelFill: 'rgba(15, 19, 36, 0.86)',
        border: 'rgba(128, 223, 189, 0.4)',
      };

  const bgLayer = await createBackgroundCanvas(width, height, palette);

  const scopePillText = isGlobal ? 'GLOBAL NETWORK BOARD' : 'LOCAL SERVER BOARD';
  const titleBase = isGlobal
    ? `ASCENDX GLOBAL · ${snapshot.metricTitle.toUpperCase()}`
    : `${truncateText(snapshot.guildName, 24).toUpperCase()} · ${snapshot.metricTitle.toUpperCase()}`;
  const headerTitle = truncateText(titleBase, 44);
  const utcClock = new Date().toISOString().slice(11, 16);

  const PODIUM_STYLES = [
    { rankLabel: '#1 CHAMPION', border: '#ffd97d', fill: 'rgba(255, 217, 125, 0.10)', badge: '#ffd97d' },
    { rankLabel: '#2 RUNNER-UP', border: '#d4deed', fill: 'rgba(212, 222, 237, 0.08)', badge: '#e2eaf6' },
    { rankLabel: '#3 PODIUM', border: '#f0a875', fill: 'rgba(240, 168, 117, 0.09)', badge: '#f4b486' },
  ];

  const composites: OverlayOptions[] = [];
  const badgeOverlayJobs: Array<{ path: string; top: number; left: number; size: number }> = [];

  const podiumSvg = podiumEntries
    .map((entry, idx) => {
      const cardW = 288;
      const x = 32 + idx * (cardW + 16);
      const y = 122;
      const st = PODIUM_STYLES[idx] ?? PODIUM_STYLES[2];
      const highlightStroke = entry.isRequester ? '#ff87b2' : st.border;

      const badgePath =
        snapshot.metric !== 'clans'
          ? resolvePublicAssetFile(getDivisionBadgePath(entry.division))
          : null;
      if (badgePath) {
        badgeOverlayJobs.push({ path: badgePath, top: y + 50, left: x + 16, size: 54 });
      }

      const nameX = badgePath ? x + 82 : x + 20;
      const nameMax = badgePath ? 15 : 20;
      const subMax = badgePath ? 21 : 26;

      return `
        <rect x="${x}" y="${y}" width="${cardW}" height="134" rx="18" fill="${palette.panelFill}" stroke="${highlightStroke}" stroke-width="${idx === 0 ? 2.2 : 1.5}" />
        <rect x="${x}" y="${y}" width="${cardW}" height="34" rx="18" fill="${st.fill}" />
        <text x="${x + 16}" y="${y + 22}" fill="${st.badge}" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" letter-spacing="1.2">${st.rankLabel}</text>
        ${entry.isRequester ? `<text x="${x + cardW - 14}" y="${y + 22}" text-anchor="end" fill="#ff87b2" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">YOU</text>` : ''}
        <text x="${nameX}" y="${y + 72}" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="20" font-weight="800">${escapeXml(truncateText(entry.name, nameMax))}</text>
        <text x="${nameX}" y="${y + 94}" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600">${escapeXml(truncateText(entry.secondaryLabel, subMax))}</text>
        <text x="${x + cardW - 16}" y="${y + 120}" text-anchor="end" fill="${st.badge}" font-family="JetBrains Mono, monospace" font-size="15.5" font-weight="700">${escapeXml(entry.primaryLabel)}</text>
      `;
    })
    .join('');

  const tableSvg =
    snapshot.entries.length === 0
      ? `
        <rect x="32" y="${tableStartY}" width="${width - 64}" height="120" rx="18" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.12)" stroke-width="1.2" />
        <text x="${width / 2}" y="${tableStartY + 52}" text-anchor="middle" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="20" font-weight="800">No Rankings Recorded Yet</text>
        <text x="${width / 2}" y="${tableStartY + 80}" text-anchor="middle" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="13">Chat in this server or run /daily, /pull, and /battle to claim #1!</text>
      `
      : tableEntries
          .map((entry, idx) => {
            const y = tableStartY + idx * (rowHeight + rowGap);
            const rowFill = entry.isRequester
              ? 'rgba(255, 135, 178, 0.16)'
              : idx % 2 === 0
                ? 'rgba(19, 14, 34, 0.84)'
                : 'rgba(28, 20, 48, 0.72)';
            const rowStroke = entry.isRequester ? '#ff87b2' : 'rgba(255,255,255,0.09)';
            const ratio =
              snapshot.topScore > 0
                ? Math.max(0.04, Math.min(1, entry.primaryValue / snapshot.topScore))
                : 0;
            const miniBarMax = 110;
            const miniBarFill = Math.round(ratio * miniBarMax);

            return `
              <rect x="32" y="${y}" width="${width - 64}" height="${rowHeight}" rx="12" fill="${rowFill}" stroke="${rowStroke}" stroke-width="${entry.isRequester ? 1.6 : 1}" />
              <text x="54" y="${y + 25}" fill="${palette.accent}" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">#${entry.rank}</text>
              <text x="108" y="${y + 25}" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="15.5" font-weight="700">${escapeXml(truncateText(entry.name, 24))}</text>
              <text x="415" y="${y + 25}" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600">${escapeXml(truncateText(entry.secondaryLabel, 28))}</text>
              <rect x="650" y="${y + 16}" width="${miniBarMax}" height="8" rx="4" fill="rgba(255,255,255,0.10)" />
              ${miniBarFill > 0 ? `<rect x="650" y="${y + 16}" width="${miniBarFill}" height="8" rx="4" fill="url(#lbBar)" />` : ''}
              <text x="${width - 48}" y="${y + 25}" text-anchor="end" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">${escapeXml(entry.primaryLabel)}</text>
            `;
          })
          .join('');

  const footerY = height - footerHeight - 20;
  let footerLeft = '';
  let footerRight = `UPDATED ${utcClock} UTC`;

  if (options?.isLiveChannelBoard) {
    footerLeft = isGlobal
      ? 'LIVE GLOBAL SUPPORT SERVER LEADERBOARD  ·  AUTO-UPDATES ACROSS ALL SERVERS'
      : `LIVE LOCAL LEADERBOARD FOR ${truncateText(snapshot.guildName, 26).toUpperCase()}  ·  AUTO-UPDATES LIVE`;
  } else if (snapshot.requesterEntry) {
    const req = snapshot.requesterEntry;
    const gapText =
      snapshot.gapToNextRank !== null
        ? `  ·  ${snapshot.gapToNextRank.toLocaleString()} ${snapshot.gapUnit} BEHIND #${req.rank - 1}`
        : '  ·  CURRENT #1 LEADER';
    footerLeft = `YOUR RANK #${req.rank}  ·  ${truncateText(req.name, 18).toUpperCase()}  ·  ${req.primaryLabel}${gapText}`;
  } else {
    footerLeft = 'TAP BUTTONS BELOW TO SWITCH LOCAL / GLOBAL · METRICS · PAGES';
  }

  const overlaySvg = Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="lbBanner" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.bannerStart}" stop-opacity="0.72" />
          <stop offset="100%" stop-color="${palette.bannerEnd}" stop-opacity="0.38" />
        </linearGradient>
        <linearGradient id="lbBar" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.barStart}" />
          <stop offset="100%" stop-color="${palette.barEnd}" />
        </linearGradient>
      </defs>

      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="24" fill="none" stroke="${palette.border}" stroke-width="2" />
      <path d="M 11 34 Q 11 11 34 11 L ${width - 34} 11 Q ${width - 11} 11 ${width - 11} 34 L ${width - 11} 102 L 11 102 Z" fill="url(#lbBanner)" fill-opacity="0.34" />
      <line x1="12" y1="102" x2="${width - 12}" y2="102" stroke="${palette.accent}" stroke-opacity="0.35" stroke-width="1.5" />

      <!-- Header -->
      <rect x="32" y="24" width="${isGlobal ? 204 : 186}" height="24" rx="12" fill="${palette.accentSoft}" stroke="${palette.accent}" stroke-opacity="0.7" stroke-width="1" />
      <text x="${32 + (isGlobal ? 102 : 93)}" y="40" text-anchor="middle" fill="${palette.accent}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" letter-spacing="1.2">${scopePillText}</text>

      <rect x="698" y="24" width="230" height="28" rx="14" fill="${palette.panelFill}" stroke="${palette.border}" stroke-width="1.2" />
      <text x="813" y="42" text-anchor="middle" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">PAGE ${snapshot.page}/${snapshot.totalPages}  ·  ${snapshot.totalEntries} RANKED</text>

      <text x="32" y="84" fill="#ffffff" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="28" font-weight="800">${escapeXml(headerTitle)}</text>

      <!-- Podium & Ranked Table -->
      ${podiumSvg}
      ${tableSvg}

      <!-- Footer Strip -->
      <rect x="32" y="${footerY}" width="${width - 64}" height="${footerHeight}" rx="14" fill="${palette.panelFill}" stroke="${palette.border}" stroke-width="1.2" />
      <text x="50" y="${footerY + 31}" fill="${palette.accent}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">${escapeXml(truncateText(footerLeft, 76))}</text>
      <text x="${width - 50}" y="${footerY + 31}" text-anchor="end" fill="#b7adc9" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600">${escapeXml(footerRight)}</text>
    </svg>
  `);

  composites.push({ input: overlaySvg, top: 0, left: 0 });

  for (const job of badgeOverlayJobs) {
    try {
      const badgeBuf = await sharp(job.path)
        .resize(job.size, job.size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      composites.push({ input: badgeBuf, top: job.top, left: job.left });
    } catch {
      // Skip if badge missing
    }
  }

  return sharp(bgLayer).composite(composites).png({ compressionLevel: 7 }).toBuffer();
}

/**
 * Rewrites any local `/assets/aistudio/...` URLs inside Discord embeds to real
 * `attachment://<filename>` uploads so Discord displays every card, crate, pack,
 * and rank badge even when the web app runs on an auth-gated dev URL.
 */
export function resolveEmbedLocalAssets(
  embeds: Array<Record<string, unknown>>,
): {
  embeds: Array<Record<string, unknown>>;
  files: RenderedDiscordFile[];
} {
  const files: RenderedDiscordFile[] = [];
  const attachedNames = new Set<string>();

  const attachIfLocal = (rawUrl: unknown): string | null => {
    if (typeof rawUrl !== 'string') return null;
    const match = /\/assets\/aistudio\/([a-zA-Z0-9._-]+)/.exec(rawUrl);
    if (!match) return null;
    const filename = match[1];
    const fullPath = path.resolve(PUBLIC_ASSETS_DIR, filename);
    if (!fullPath.startsWith(PUBLIC_ASSETS_DIR) || !fs.existsSync(fullPath)) {
      return null;
    }
    if (!attachedNames.has(filename)) {
      attachedNames.add(filename);
      files.push({
        attachment: fs.readFileSync(fullPath),
        name: filename,
      });
    }
    return `attachment://${filename}`;
  };

  const rewritten = embeds.map((orig) => {
    const clone: Record<string, unknown> = { ...orig };
    const img = clone['image'] as { url?: string } | undefined;
    if (img?.url) {
      const localUrl = attachIfLocal(img.url);
      if (localUrl) {
        clone['image'] = { url: localUrl };
      }
    }
    const thumb = clone['thumbnail'] as { url?: string } | undefined;
    if (thumb?.url) {
      const localUrl = attachIfLocal(thumb.url);
      if (localUrl) {
        clone['thumbnail'] = { url: localUrl };
      }
    }
    return clone;
  });

  return { embeds: rewritten, files };
}
