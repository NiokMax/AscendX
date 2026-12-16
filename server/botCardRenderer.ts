import fs from 'node:fs';
import path from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { Resvg } from '@resvg/resvg-js';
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
    name: 'Sakura Ink',
    bgStart: '#0d0e13',
    bgEnd: '#13151d',
    bannerStart: '#e84c7f',
    bannerEnd: '#b83b6a',
    accent: '#e84c7f',
    accentSoft: 'rgba(232, 76, 127, 0.14)',
    barStart: '#e84c7f',
    barEnd: '#f28aad',
    panelFill: '#12141c',
    border: 'rgba(255, 255, 255, 0.12)',
  },
  frost: {
    name: 'Frozen Dynasty',
    bgStart: '#0b0f16',
    bgEnd: '#111824',
    bannerStart: '#5cc4f0',
    bannerEnd: '#3588c9',
    accent: '#6ccdf5',
    accentSoft: 'rgba(108, 205, 245, 0.14)',
    barStart: '#5cc4f0',
    barEnd: '#a5e4fc',
    panelFill: '#101621',
    border: 'rgba(255, 255, 255, 0.12)',
  },
  nova: {
    name: 'Astral Nova',
    bgStart: '#0d0d16',
    bgEnd: '#141524',
    bannerStart: '#9b8bf0',
    bannerEnd: '#6b5fd1',
    accent: '#a99bf5',
    accentSoft: 'rgba(169, 155, 245, 0.14)',
    barStart: '#9b8bf0',
    barEnd: '#c8bdfa',
    panelFill: '#121320',
    border: 'rgba(255, 255, 255, 0.12)',
  },
  solar: {
    name: 'Solar Dawn',
    bgStart: '#110f0d',
    bgEnd: '#191511',
    bannerStart: '#e3b34c',
    bannerEnd: '#c2832b',
    accent: '#e6ba5a',
    accentSoft: 'rgba(230, 186, 90, 0.14)',
    barStart: '#e3b34c',
    barEnd: '#f3d48c',
    panelFill: '#161310',
    border: 'rgba(255, 255, 255, 0.12)',
  },
  prism: {
    name: 'Prismatic Spectrum',
    bgStart: '#0d1016',
    bgEnd: '#141822',
    bannerStart: '#68c8eb',
    bannerEnd: '#e06d9f',
    accent: '#7cd2f0',
    accentSoft: 'rgba(124, 210, 240, 0.14)',
    barStart: '#68c8eb',
    barEnd: '#e88bb4',
    panelFill: '#12161f',
    border: 'rgba(255, 255, 255, 0.12)',
  },
  eclipse: {
    name: 'Crimson Eclipse',
    bgStart: '#120b0e',
    bgEnd: '#1b1115',
    bannerStart: '#df4862',
    bannerEnd: '#9e263d',
    accent: '#e85d75',
    accentSoft: 'rgba(232, 93, 117, 0.15)',
    barStart: '#df4862',
    barEnd: '#f28b9c',
    panelFill: '#170f13',
    border: 'rgba(255, 255, 255, 0.12)',
  },
  aether: {
    name: 'Jade Aether',
    bgStart: '#0a1110',
    bgEnd: '#101b19',
    bannerStart: '#4ecba0',
    bannerEnd: '#2e9c7c',
    accent: '#5ad4aa',
    accentSoft: 'rgba(90, 212, 170, 0.14)',
    barStart: '#4ecba0',
    barEnd: '#96e6c9',
    panelFill: '#0f1816',
    border: 'rgba(255, 255, 255, 0.12)',
  },
};

const PUBLIC_ASSETS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
const DIST_ASSETS_DIR = path.resolve(process.cwd(), 'dist', 'assets', 'aistudio');
const ASSET_ROOT_DIRS = [PUBLIC_ASSETS_DIR, DIST_ASSETS_DIR];

const UNICODE_FALLBACK_FONTS =
  'Noto Sans, DejaVu Sans, Noto Sans Math, Noto Sans Symbols, Noto Sans Symbols2, Noto Sans Devanagari, Noto Sans Bengali, Noto Sans Arabic, Unifont, Unifont Upper';
const SANS_FONT = `Liberation Sans, ${UNICODE_FALLBACK_FONTS}, sans-serif`;
const MONO_FONT = `JetBrains Mono, ${UNICODE_FALLBACK_FONTS}, monospace`;

const CORE_FONT_NAMES = new Set([
  'DejaVuSans-Bold.ttf',
  'JetBrainsMono-Bold.ttf',
  'JetBrainsMono-Regular.ttf',
  'LiberationSans-Bold.ttf',
  'LiberationSans-Regular.ttf',
]);

const BUNDLED_FONT_DIR = path.resolve(process.cwd(), 'server', 'fonts');
const BUNDLED_FONT_FILES: string[] = (() => {
  try {
    if (!fs.existsSync(BUNDLED_FONT_DIR)) return [];
    return fs
      .readdirSync(BUNDLED_FONT_DIR)
      .filter((f) => /\.(ttf|otf)$/i.test(f))
      .sort()
      .map((f) => path.join(BUNDLED_FONT_DIR, f));
  } catch {
    return [];
  }
})();

const CORE_FONT_FILES: string[] = BUNDLED_FONT_FILES.filter((filePath) =>
  CORE_FONT_NAMES.has(path.basename(filePath)),
);

const EXTENDED_UNICODE_RE = /[^\t\n\r\x20-\x7E\u00A0-\u00FF\u00B7\u2026]/;

interface RawLayer {
  data: Buffer;
  width: number;
  height: number;
  channels: 4;
}

// Bounded in-memory caches (stored as raw RGBA so compositing has ZERO intermediate PNG decode/encode overhead)
const bgCanvasCache = new Map<string, RawLayer>();
const badgeBufferCache = new Map<string, RawLayer>();
const cardArtBufferCache = new Map<string, RawLayer>();
const avatarBufferCache = new Map<string, { layer: RawLayer | null; expiresAt: number }>();
const embedAssetBufferCache = new Map<string, Buffer>();

const MAX_BG_CACHE = 24;
const MAX_BADGE_CACHE = 48;
const MAX_CARD_ART_CACHE = 64;
const MAX_AVATAR_CACHE = 200;
const MAX_EMBED_ASSET_CACHE = 128;
const AVATAR_CACHE_TTL_MS = 15 * 60_000;

function setBoundedCache<K, V>(cache: Map<K, V>, key: K, value: V, maxSize: number): void {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  if (cache.size > maxSize) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

/**
 * Rasterizes an SVG overlay using @resvg/resvg-js with our bundled TrueType fonts
 * in `server/fonts/` directly to a raw RGBA buffer (zero PNG encoding overhead).
 */
function rasterizeSvgToRaw(svgMarkup: string): RawLayer {
  const needsExtendedFonts = EXTENDED_UNICODE_RE.test(svgMarkup);
  const selectedFonts =
    needsExtendedFonts || CORE_FONT_FILES.length === 0 ? BUNDLED_FONT_FILES : CORE_FONT_FILES;
  const useBundled = selectedFonts.length > 0;
  const resvg = new Resvg(svgMarkup, {
    font: {
      fontFiles: selectedFonts,
      loadSystemFonts: !useBundled,
      defaultFontFamily: useBundled ? 'Liberation Sans' : 'sans-serif',
      sansSerifFamily: useBundled ? 'Liberation Sans' : 'sans-serif',
      monospaceFamily: useBundled ? 'JetBrains Mono' : 'monospace',
    },
  });
  const rendered = resvg.render();
  return {
    data: Buffer.from(rendered.pixels),
    width: rendered.width,
    height: rendered.height,
    channels: 4,
  };
}

function rawOverlay(layer: RawLayer, top = 0, left = 0): OverlayOptions {
  return {
    input: layer.data,
    raw: { width: layer.width, height: layer.height, channels: 4 },
    top,
    left,
  };
}

function sanitizeSvgText(value: string): string {
  // Strip invisible variation selectors, zero-width joiners/spaces, control chars,
  // and unpaired UTF-16 surrogates that render as missing-glyph tofu boxes in SVG.
  let cleaned = value
    .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE0E\uFE0F\uFEFF]/g, '')
    .replace(/[\u{E0000}-\u{E007F}]/gu, '');
  // Guard against lone surrogates
  cleaned = Array.from(cleaned)
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp < 0xd800 || cp > 0xdfff;
    })
    .join('');
  return cleaned;
}

function escapeXml(value: string): string {
  return sanitizeSvgText(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateText(text: string, max: number): string {
  const cleaned = sanitizeSvgText(text);
  const chars = Array.from(cleaned);
  if (chars.length <= max) return cleaned;
  return `${chars.slice(0, Math.max(1, max - 1)).join('')}…`;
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
      [580, 36, 24], [630, 72, -18], [658, 128, 32],
      [612, 164, -26], [662, 230, 15], [642, 348, -22],
    ];
    return petals
      .map(
        ([x, y, rot]) =>
          `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="2.8" fill="#f089ad" fill-opacity="0.26" transform="rotate(${rot} ${x} ${y})" />`,
      )
      .join('');
  }

  if (eff === 'snowfall') {
    const flakes = [
      [540, 42], [615, 78], [656, 136], [590, 210], [648, 336],
    ];
    return flakes
      .map(
        ([x, y]) =>
          `<g stroke="#bae6fd" stroke-opacity="0.28" stroke-width="1"><line x1="${x - 4}" y1="${y}" x2="${x + 4}" y2="${y}" /><line x1="${x}" y1="${y - 4}" x2="${x}" y2="${y + 4}" /></g>`,
      )
      .join('');
  }

  if (eff === 'crimson-embers') {
    return `
      <g stroke="#e85d75" stroke-opacity="0.18" stroke-width="1.2">
        <line x1="${width - 330}" y1="${height - 14}" x2="${width - 280}" y2="${height - 64}" />
        <line x1="${width - 314}" y1="${height - 14}" x2="${width - 270}" y2="${height - 58}" />
        <line x1="${width - 298}" y1="${height - 14}" x2="${width - 266}" y2="${height - 46}" />
      </g>
    `;
  }

  if (eff === 'celestial-orbit') {
    const cx = Math.round(width * 0.56);
    const cy = Math.round(height * 0.5);
    return `
      <circle cx="${cx}" cy="${cy}" r="185" fill="none" stroke="${accent}" stroke-opacity="0.11" stroke-width="1" stroke-dasharray="4 6" />
      <circle cx="${cx}" cy="${cy}" r="132" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1" />
    `;
  }

  if (eff === 'eclipse-halo') {
    return `
      <rect x="30" y="66" width="112" height="112" rx="8" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="6 4" />
    `;
  }

  // Default: minimal studio registration ticks (zero AI sparkle clutter)
  return `
    <g stroke="${accent}" stroke-opacity="0.24" stroke-width="1">
      <line x1="654" y1="26" x2="664" y2="26" />
      <line x1="659" y1="21" x2="659" y2="31" />
    </g>
  `;
}

function renderCornerMarksSvg(width: number, height: number, accent: string): string {
  const m = 12;
  const len = 12;
  return `
    <g stroke="${accent}" stroke-opacity="0.55" stroke-width="1.5" fill="none">
      <path d="M ${m} ${m + len} L ${m} ${m} L ${m + len} ${m}" />
      <path d="M ${width - m - len} ${m} L ${width - m} ${m} L ${width - m} ${m + len}" />
      <path d="M ${m} ${height - m - len} L ${m} ${height - m} L ${m + len} ${height - m}" />
      <path d="M ${width - m - len} ${height - m} L ${width - m} ${height - m} L ${width - m} ${height - m - len}" />
    </g>
  `;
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
  const timeout = setTimeout(() => controller.abort(), 3500);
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

async function createRoundedRawLayer(
  source: string | Buffer,
  width: number,
  height: number,
  radius: number,
  fit: 'cover' | 'contain' = 'cover',
): Promise<RawLayer> {
  const maskRaw = rasterizeSvgToRaw(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#ffffff"/></svg>`,
  );
  const data = await sharp(source)
    .resize(width, height, {
      fit,
      position: 'top',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .ensureAlpha()
    .composite([
      {
        input: maskRaw.data,
        raw: { width: maskRaw.width, height: maskRaw.height, channels: 4 },
        blend: 'dest-in',
      },
    ])
    .raw()
    .toBuffer();
  return { data, width, height, channels: 4 };
}

async function getCachedRoundedAvatar(
  avatarUrl: string | null | undefined,
  size: number,
  radius = 8,
): Promise<RawLayer | null> {
  if (!avatarUrl || !/^https:\/\/cdn\.discordapp\.com\//.test(avatarUrl)) {
    return null;
  }
  const cacheKey = `${avatarUrl}:${size}:r${radius}`;
  const now = Date.now();
  const cached = avatarBufferCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.layer;
  }
  const raw = await fetchAvatarBuffer(avatarUrl);
  if (!raw) {
    setBoundedCache(avatarBufferCache, cacheKey, { layer: null, expiresAt: now + 30_000 }, MAX_AVATAR_CACHE);
    return null;
  }
  try {
    const rounded = await createRoundedRawLayer(raw, size, size, radius, 'cover');
    setBoundedCache(
      avatarBufferCache,
      cacheKey,
      { layer: rounded, expiresAt: now + AVATAR_CACHE_TTL_MS },
      MAX_AVATAR_CACHE,
    );
    return rounded;
  } catch {
    return null;
  }
}

async function getCachedBadgeBuffer(badgePath: string | null, size: number): Promise<RawLayer | null> {
  if (!badgePath) return null;
  const cacheKey = `${badgePath}:${size}`;
  const cached = badgeBufferCache.get(cacheKey);
  if (cached) return cached;
  try {
    const data = await sharp(badgePath)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .ensureAlpha()
      .raw()
      .toBuffer();
    const layer: RawLayer = { data, width: size, height: size, channels: 4 };
    setBoundedCache(badgeBufferCache, cacheKey, layer, MAX_BADGE_CACHE);
    return layer;
  } catch {
    return null;
  }
}

async function getCachedRoundedCardArt(
  cardArtPath: string | null,
  width: number,
  height: number,
  radius: number,
): Promise<RawLayer | null> {
  if (!cardArtPath) return null;
  const cacheKey = `${cardArtPath}:${width}x${height}:${radius}`;
  const cached = cardArtBufferCache.get(cacheKey);
  if (cached) return cached;
  try {
    const layer = await createRoundedRawLayer(cardArtPath, width, height, radius, 'cover');
    setBoundedCache(cardArtBufferCache, cacheKey, layer, MAX_CARD_ART_CACHE);
    return layer;
  } catch {
    return null;
  }
}

async function createBackgroundCanvas(
  width: number,
  height: number,
  palette: ThemePalette,
): Promise<RawLayer> {
  const cacheKey = `editorial-v2:${width}x${height}:${palette.bgStart}:${palette.bgEnd}:${palette.accent}`;
  const cached = bgCanvasCache.get(cacheKey);
  if (cached) return cached;

  // Build subtle architectural hairline grid lines (every 48px)
  const vLines: string[] = [];
  for (let x = 48; x < width; x += 48) {
    vLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="#ffffff" stroke-opacity="0.025" stroke-width="1" />`);
  }
  const hLines: string[] = [];
  for (let y = 48; y < height; y += 48) {
    hLines.push(`<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="#ffffff" stroke-opacity="0.025" stroke-width="1" />`);
  }

  const bgRaw = rasterizeSvgToRaw(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgStock" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette.bgStart}" />
          <stop offset="100%" stop-color="${palette.bgEnd}" />
        </linearGradient>
        <linearGradient id="topRule" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.bannerStart}" />
          <stop offset="55%" stop-color="${palette.accent}" />
          <stop offset="100%" stop-color="${palette.bannerEnd}" stop-opacity="0.45" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgStock)" />
      ${vLines.join('')}
      ${hLines.join('')}
      <line x1="${width - 260}" y1="0" x2="${width}" y2="260" stroke="${palette.accent}" stroke-opacity="0.06" stroke-width="1" />
      <rect x="0" y="0" width="${width}" height="4" fill="url(#topRule)" />
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
    </svg>
  `);

  setBoundedCache(bgCanvasCache, cacheKey, bgRaw, MAX_BG_CACHE);
  return bgRaw;
}

export async function warmCardRendererAssets(): Promise<void> {
  try {
    const rookieBadge = resolvePublicAssetFile(getDivisionBadgePath('Rookie'));
    const starterCard = resolvePublicAssetFile(findCardByQuery('ren')?.image);
    await Promise.all([
      createBackgroundCanvas(960, 440, THEME_PALETTES.pulse),
      createBackgroundCanvas(960, 340, THEME_PALETTES.pulse),
      getCachedBadgeBuffer(rookieBadge, 64),
      getCachedBadgeBuffer(rookieBadge, 48),
      getCachedRoundedCardArt(starterCard, 196, 292, 6),
    ]);
  } catch {
    // Non-fatal startup warmup
  }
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

function renderNotchedBarSvg(
  x: number,
  y: number,
  trackWidth: number,
  fillWidth: number,
  barHeight: number,
  gradId: string,
  segments = 10,
): string {
  const ticks: string[] = [];
  for (let i = 1; i < segments; i++) {
    const tx = Math.round(x + (trackWidth * i) / segments);
    ticks.push(
      `<line x1="${tx}" y1="${y}" x2="${tx}" y2="${y + barHeight}" stroke="#0b0c10" stroke-opacity="0.72" stroke-width="1.5" />`,
    );
  }
  return `
    <rect x="${x}" y="${y}" width="${trackWidth}" height="${barHeight}" rx="1.5" fill="rgba(255,255,255,0.14)" />
    ${fillWidth > 0 ? `<rect x="${x}" y="${y}" width="${fillWidth}" height="${barHeight}" rx="1.5" fill="url(#${gradId})" />` : ''}
    ${ticks.join('')}
  `;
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

  const [bgLayer, squareAvatar, badgeBuf, cardBuf] = await Promise.all([
    createBackgroundCanvas(width, height, palette),
    getCachedRoundedAvatar(options?.avatarUrl, 96, 6),
    getCachedBadgeBuffer(badgePath, 64),
    getCachedRoundedCardArt(cardArtPath, 196, 292, 6),
  ]);

  const xpTrackWidth = 576;
  const xpRatio =
    prog.xpForNextLevel > 0 ? Math.max(0, Math.min(1, prog.xpIntoLevel / prog.xpForNextLevel)) : 0;
  const xpFillWidth =
    prog.xpIntoLevel <= 0
      ? 0
      : Math.min(xpTrackWidth, Math.max(6, Math.round(xpRatio * xpTrackWidth)));
  const totalXpDisplay = Math.max(0, Math.floor(player.xp)).toLocaleString();
  const titleText = truncateText(formatCosmeticLabel(player.equipped.title, 'Wayfinder'), 24).toUpperCase();
  const displayName = truncateText(player.displayName || player.username, 20);
  const clanPrefix = clan ? `[${clan.tag}] ` : '';
  const prestigeMeta = player.prestige > 0 ? `  /  PRESTIGE P${player.prestige}` : '';
  const cosmeticsSummary = [
    `BG ${formatCosmeticLabel(player.equipped.background, 'Obsidian', true).toUpperCase()}`,
    `BANNER ${formatCosmeticLabel(player.equipped.banner, 'Default', true).toUpperCase()}`,
    `FRAME ${formatCosmeticLabel(player.equipped.frame, 'Default', true).toUpperCase()}`,
    `FX ${formatCosmeticLabel(player.equipped.effect, 'Clean').toUpperCase()}`,
  ].join('   ·   ');

  const initialLetter = escapeXml((player.displayName || player.username || 'A')[0].toUpperCase());
  const rankFormatted = String(rankPos).padStart(2, '0');
  const totalFormatted = String(totalPlayers).padStart(2, '0');

  const overlayRaw = rasterizeSvgToRaw(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="xpFill" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.barStart}" />
          <stop offset="100%" stop-color="${palette.barEnd}" />
        </linearGradient>
      </defs>

      <!-- Subtle Editorial Effect & Registration Marks -->
      ${renderEffectSvg(player.equipped.effect, palette.accent, width, height)}
      ${renderCornerMarksSvg(width, height, palette.accent)}

      <!-- Vertical Column Hairline Divider (Left Dossier | Right Specimen) -->
      <line x1="704" y1="22" x2="704" y2="${height - 22}" stroke="rgba(255,255,255,0.11)" stroke-width="1" />

      <!-- Top Editorial Header Row -->
      <rect x="30" y="30" width="7" height="7" fill="${palette.accent}" />
      <text x="46" y="38" fill="#d4d7e1" font-family="${MONO_FONT}" font-size="11.5" font-weight="700" letter-spacing="2">ASCENDX  /  SEASON ${state.season.number} DOSSIER</text>
      <text x="684" y="38" text-anchor="end" fill="#ffffff" font-family="${MONO_FONT}" font-size="12" font-weight="700" letter-spacing="1">GLOBAL RANK  <tspan fill="${palette.accent}">#${rankFormatted}</tspan> / ${totalFormatted}</text>
      <line x1="30" y1="54" x2="684" y2="54" stroke="rgba(255,255,255,0.11)" stroke-width="1" />

      <!-- Identity Block -->
      <rect x="30" y="72" width="100" height="100" rx="7" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.2)" stroke-width="1.2" />
      <path d="M 30 88 L 30 72 L 46 72" fill="none" stroke="${palette.accent}" stroke-width="2" />
      <path d="M 114 172 L 130 172 L 130 156" fill="none" stroke="${palette.accent}" stroke-width="2" />
      ${!squareAvatar ? `<text x="80" y="136" text-anchor="middle" fill="${palette.accent}" font-family="${SANS_FONT}" font-size="42" font-weight="700">${initialLetter}</text>` : ''}

      <text x="150" y="96" fill="${palette.accent}" font-family="${MONO_FONT}" font-size="11.5" font-weight="700" letter-spacing="1.6">${escapeXml(titleText)}${escapeXml(prestigeMeta)}</text>
      <text x="150" y="138" fill="#ffffff" font-family="${SANS_FONT}" font-size="34" font-weight="700">${escapeXml(clanPrefix + displayName)}</text>
      <text x="150" y="164" fill="#9ea3b2" font-family="${MONO_FONT}" font-size="12" font-weight="700">${escapeXml(prog.division.toUpperCase())} DIVISION  ·  LEVEL ${prog.level}  ·  ${totalXpDisplay} TOTAL XP</text>

      <!-- Division & XP Band (Hairline-Bounded, Zero Bubble Box) -->
      <line x1="30" y1="192" x2="684" y2="192" stroke="rgba(255,255,255,0.11)" stroke-width="1" />
      <rect x="30" y="206" width="68" height="68" rx="6" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.1)" stroke-width="1" />

      <text x="112" y="222" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.4">DIVISION STANDING</text>
      <text x="684" y="222" text-anchor="end" fill="#d4d7e1" font-family="${MONO_FONT}" font-size="11.5" font-weight="700">${prog.xpIntoLevel.toLocaleString()} / ${prog.xpForNextLevel.toLocaleString()} XP  <tspan fill="${palette.accent}">${prog.percent}%</tspan></text>

      <text x="112" y="247" fill="#ffffff" font-family="${SANS_FONT}" font-size="21" font-weight="700">${escapeXml(prog.division.toUpperCase())}  ·  LV. ${prog.level}</text>
      ${renderNotchedBarSvg(112, 260, xpTrackWidth - 4, xpFillWidth, 10, 'xpFill', 10)}

      <!-- 4-Column Metric Strip (Single Hairline-Divided Ledger) -->
      <line x1="30" y1="290" x2="684" y2="290" stroke="rgba(255,255,255,0.11)" stroke-width="1" />
      <line x1="193" y1="302" x2="193" y2="378" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
      <line x1="357" y1="302" x2="357" y2="378" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
      <line x1="520" y1="302" x2="520" y2="378" stroke="rgba(255,255,255,0.09)" stroke-width="1" />

      <text x="32" y="314" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.2">ASCEND COINS</text>
      <text x="32" y="348" fill="#e6c27a" font-family="${SANS_FONT}" font-size="24" font-weight="700">${escapeXml(player.acBalance.toLocaleString())}</text>
      <text x="32" y="370" fill="#777c8d" font-family="${MONO_FONT}" font-size="10.5">AC WALLET</text>

      <text x="210" y="314" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.2">CODEX VAULT</text>
      <text x="210" y="348" fill="#f5f6fa" font-family="${SANS_FONT}" font-size="24" font-weight="700">${uniqueCards} <tspan fill="#777c8d" font-size="16">/ ${CARDS.length}</tspan></text>
      <text x="210" y="370" fill="#777c8d" font-family="${MONO_FONT}" font-size="10.5">${player.cards.length} OWNED</text>

      <text x="374" y="314" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.2">ARENA ELO</text>
      <text x="374" y="348" fill="#f5f6fa" font-family="${SANS_FONT}" font-size="24" font-weight="700">${player.battleRating}</text>
      <text x="374" y="370" fill="#777c8d" font-family="${MONO_FONT}" font-size="10.5">${player.battleWins}W – ${player.battleLosses}L</text>

      <text x="538" y="314" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.2">REPUTATION</text>
      <text x="538" y="348" fill="#f5f6fa" font-family="${SANS_FONT}" font-size="24" font-weight="700">${player.repReceived} <tspan fill="#777c8d" font-size="14">REP</tspan></text>
      <text x="538" y="370" fill="#777c8d" font-family="${MONO_FONT}" font-size="10.5">${player.dailyStreak}D STREAK</text>

      <!-- Loadout Spec Footer -->
      <line x1="30" y1="392" x2="684" y2="392" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
      <text x="30" y="414" fill="#7e8394" font-family="${MONO_FONT}" font-size="10.5" letter-spacing="0.6">${escapeXml(truncateText(cosmeticsSummary, 76))}</text>

      <!-- Right Specimen Column (Featured Collectible Card) -->
      <text x="728" y="38" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.5">FEATURED</text>
      <text x="928" y="38" text-anchor="end" fill="${rarityInfo.color}" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.2">${escapeXml(rarityInfo.name.toUpperCase())}</text>
      <line x1="728" y1="54" x2="928" y2="54" stroke="rgba(255,255,255,0.11)" stroke-width="1" />

      <rect x="729" y="69" width="198" height="294" rx="7" fill="#090a0e" stroke="${rarityInfo.color}" stroke-opacity="0.72" stroke-width="1.5" />

      <text x="728" y="388" fill="#ffffff" font-family="${SANS_FONT}" font-size="18" font-weight="700">${escapeXml(truncateText(featuredDef?.name ?? 'Ren', 18))}</text>
      <text x="728" y="408" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1">${escapeXml((featuredOwned?.finishName ?? 'Standard').toUpperCase())} FINISH</text>
      <rect x="916" y="378" width="12" height="3" fill="${rarityInfo.color}" />
    </svg>
  `);

  const composites: OverlayOptions[] = [rawOverlay(overlayRaw, 0, 0)];
  if (squareAvatar) composites.push(rawOverlay(squareAvatar, 74, 32));
  if (badgeBuf) composites.push(rawOverlay(badgeBuf, 208, 32));
  if (cardBuf) composites.push(rawOverlay(cardBuf, 70, 730));

  return sharp(bgLayer.data, {
    raw: { width: bgLayer.width, height: bgLayer.height, channels: 4 },
  })
    .composite(composites)
    .png({ compressionLevel: 1, adaptiveFiltering: false })
    .toBuffer();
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

  const [bgLayer, squareAvatar, badgeBuf] = await Promise.all([
    createBackgroundCanvas(width, height, palette),
    getCachedRoundedAvatar(options?.avatarUrl, 96, 6),
    getCachedBadgeBuffer(badgePath, 94),
  ]);

  const displayName = truncateText(player.displayName || player.username, 22);
  const initialLetter = escapeXml((player.displayName || player.username || 'A')[0].toUpperCase());
  const barWidth = 584;
  const rankXpRatio =
    prog.xpForNextLevel > 0 ? Math.max(0, Math.min(1, prog.xpIntoLevel / prog.xpForNextLevel)) : 0;
  const rankBarFill =
    prog.xpIntoLevel <= 0
      ? 0
      : Math.min(barWidth, Math.max(6, Math.round(rankXpRatio * barWidth)));
  const totalXpDisplay = Math.max(0, Math.floor(player.xp)).toLocaleString();
  const rankFormatted = String(rankPos).padStart(2, '0');
  const totalFormatted = String(totalPlayers).padStart(2, '0');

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

  // Precision diamond division ladder along the bottom band
  const ladderNodes = DIVISIONS.map((div, idx) => {
    const cx = 58 + idx * 76.5;
    const cy = 276;
    const isReached = idx <= currentDivIdx;
    const isCurrent = idx === currentDivIdx;
    const fill = isCurrent ? palette.accent : isReached ? '#d4d7e1' : '#404558';
    const labelColor = isCurrent ? '#ffffff' : isReached ? '#c5c9d6' : '#80869a';
    const shortName = DIVISION_SHORT_LABELS[div.id] ?? div.name.toUpperCase();
    const r = isCurrent ? 7 : 4.5;
    const diamond = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
    const outerReticle = isCurrent
      ? `<polygon points="${cx},${cy - 11.5} ${cx + 11.5},${cy} ${cx},${cy + 11.5} ${cx - 11.5},${cy}" fill="none" stroke="${palette.accent}" stroke-opacity="0.65" stroke-width="1.3" />`
      : '';
    return `
      ${idx > 0 ? `<line x1="${cx - 76.5}" y1="${cy}" x2="${cx}" y2="${cy}" stroke="${isReached ? palette.accent : 'rgba(255,255,255,0.22)'}" stroke-width="${isReached ? 2 : 1.3}" />` : ''}
      ${outerReticle}
      <polygon points="${diamond}" fill="${fill}" />
      <text x="${cx}" y="304" text-anchor="middle" fill="${labelColor}" font-family="${MONO_FONT}" font-size="9.5" font-weight="${isCurrent ? '700' : '400'}">${escapeXml(shortName)}</text>
      <text x="${cx}" y="318" text-anchor="middle" fill="#82889b" font-family="${MONO_FONT}" font-size="9">LV.${div.level}</text>
    `;
  }).join('');

  const overlayRaw = rasterizeSvgToRaw(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="rankXp" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.barStart}" />
          <stop offset="100%" stop-color="${palette.barEnd}" />
        </linearGradient>
      </defs>

      ${renderEffectSvg(player.equipped.effect, palette.accent, width, height)}
      ${renderCornerMarksSvg(width, height, palette.accent)}

      <!-- Top Editorial Header -->
      <rect x="30" y="26" width="7" height="7" fill="${palette.accent}" />
      <text x="46" y="34" fill="#d4d7e1" font-family="${MONO_FONT}" font-size="11.5" font-weight="700" letter-spacing="2">ASCENDX  /  SEASON ${state.season.number} RANKING</text>
      <text x="930" y="34" text-anchor="end" fill="#ffffff" font-family="${MONO_FONT}" font-size="12" font-weight="700" letter-spacing="1">GLOBAL <tspan fill="${palette.accent}">#${rankFormatted}</tspan> / ${totalFormatted}</text>
      <line x1="30" y1="48" x2="930" y2="48" stroke="rgba(255,255,255,0.11)" stroke-width="1" />

      <!-- Avatar Frame -->
      <rect x="30" y="72" width="100" height="100" rx="7" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.2)" stroke-width="1.2" />
      <path d="M 30 88 L 30 72 L 46 72" fill="none" stroke="${palette.accent}" stroke-width="2" />
      <path d="M 114 172 L 130 172 L 130 156" fill="none" stroke="${palette.accent}" stroke-width="2" />
      ${!squareAvatar ? `<text x="80" y="136" text-anchor="middle" fill="${palette.accent}" font-family="${SANS_FONT}" font-size="42" font-weight="700">${initialLetter}</text>` : ''}

      <!-- Identity & Progress -->
      <text x="150" y="96" fill="${palette.accent}" font-family="${MONO_FONT}" font-size="11.5" font-weight="700" letter-spacing="1.5">${escapeXml(prog.division.toUpperCase())} DIVISION  ·  LEVEL ${prog.level}</text>
      <text x="150" y="134" fill="#ffffff" font-family="${SANS_FONT}" font-size="33" font-weight="700">${escapeXml(displayName)}</text>

      <text x="150" y="164" fill="#8e93a4" font-family="${MONO_FONT}" font-size="11" font-weight="700">LEVEL ${prog.level} PROGRESS  ·  ${totalXpDisplay} TOTAL XP</text>
      <text x="734" y="164" text-anchor="end" fill="#e5e7f0" font-family="${MONO_FONT}" font-size="11.5" font-weight="700">${prog.xpIntoLevel.toLocaleString()} / ${prog.xpForNextLevel.toLocaleString()} XP  <tspan fill="${palette.accent}">${prog.percent}%</tspan></text>
      ${renderNotchedBarSvg(150, 176, barWidth, rankBarFill, 10, 'rankXp', 10)}

      <!-- Right Division Emblem Column -->
      <line x1="758" y1="62" x2="758" y2="210" stroke="rgba(255,255,255,0.11)" stroke-width="1" />
      <text x="844" y="182" text-anchor="middle" fill="#ffffff" font-family="${SANS_FONT}" font-size="17" font-weight="700">${escapeXml(prog.division.toUpperCase())}</text>
      <text x="844" y="200" text-anchor="middle" fill="${palette.accent}" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="0.8">${nextDiv ? `NEXT  ${nextDiv.name.toUpperCase()} LV.${nextDiv.level}` : 'PEAK IMMORTAL'}</text>

      <!-- Bottom 12-Division Ladder Band (Hairline Separated) -->
      <line x1="30" y1="224" x2="930" y2="224" stroke="rgba(255,255,255,0.11)" stroke-width="1" />
      <text x="30" y="244" fill="#8e93a4" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1.6">OFFICIAL 12-TIER DIVISION LADDER</text>
      <text x="930" y="244" text-anchor="end" fill="#686d7d" font-family="${MONO_FONT}" font-size="10.5">TIER ${currentDivIdx + 1} OF ${DIVISIONS.length}</text>
      ${ladderNodes}
    </svg>
  `);

  const composites: OverlayOptions[] = [rawOverlay(overlayRaw, 0, 0)];
  if (squareAvatar) composites.push(rawOverlay(squareAvatar, 74, 32));
  if (badgeBuf) composites.push(rawOverlay(badgeBuf, 64, 797));

  return sharp(bgLayer.data, {
    raw: { width: bgLayer.width, height: bgLayer.height, channels: 4 },
  })
    .composite(composites)
    .png({ compressionLevel: 1, adaptiveFiltering: false })
    .toBuffer();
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

  const rowHeight = 38;
  const headerBandY = showPodium ? 256 : 112;
  const tableStartY = headerBandY + 28;
  const tableHeight =
    tableEntries.length > 0
      ? tableEntries.length * rowHeight
      : showPodium
        ? 0
        : 108;
  const footerHeight = 46;
  const height = Math.max(
    360,
    tableStartY + tableHeight + (tableHeight > 0 ? 18 : 10) + footerHeight + 16,
  );

  const palette: ThemePalette = isGlobal
    ? {
        name: 'Global Standings',
        bgStart: '#0b0c10',
        bgEnd: '#11131a',
        bannerStart: '#e5c17b',
        bannerEnd: '#b88e47',
        accent: '#e5c17b',
        accentSoft: 'rgba(229, 193, 123, 0.14)',
        barStart: '#e5c17b',
        barEnd: '#f5dc9f',
        panelFill: '#12141d',
        border: 'rgba(255, 255, 255, 0.12)',
      }
    : {
        name: 'Local Server',
        bgStart: '#0a0f12',
        bgEnd: '#10171c',
        bannerStart: '#63d2b0',
        bannerEnd: '#3b9b82',
        accent: '#63d2b0',
        accentSoft: 'rgba(99, 210, 176, 0.14)',
        barStart: '#63d2b0',
        barEnd: '#9be7d0',
        panelFill: '#11181d',
        border: 'rgba(255, 255, 255, 0.12)',
      };

  const scopeKicker = isGlobal ? 'GLOBAL NETWORK STANDINGS' : 'LOCAL SERVER STANDINGS';
  const titleBase = isGlobal
    ? `ASCENDX GLOBAL  —  ${snapshot.metricTitle.toUpperCase()}`
    : `${truncateText(snapshot.guildName, 24).toUpperCase()}  —  ${snapshot.metricTitle.toUpperCase()}`;
  const headerTitle = truncateText(titleBase, 46);
  const utcClock = new Date().toISOString().slice(11, 16);

  const PODIUM_STYLES = [
    { index: '01', rankLabel: 'CHAMPION', bar: '#e5c17b', scoreColor: '#e5c17b' },
    { index: '02', rankLabel: 'RUNNER-UP', bar: '#c8d1e0', scoreColor: '#e4e8f0' },
    { index: '03', rankLabel: 'THIRD', bar: '#d4936a', scoreColor: '#e4b392' },
  ];

  const badgeOverlayJobs: Array<{ path: string; top: number; left: number; size: number }> = [];

  const podiumSvg = podiumEntries
    .map((entry, idx) => {
      const cardW = 290;
      const x = 30 + idx * (cardW + 15);
      const y = 114;
      const st = PODIUM_STYLES[idx] ?? PODIUM_STYLES[2];
      const topBarColor = entry.isRequester ? '#eb6f98' : st.bar;

      const badgePath =
        snapshot.metric !== 'clans'
          ? resolvePublicAssetFile(getDivisionBadgePath(entry.division))
          : null;
      if (badgePath) {
        badgeOverlayJobs.push({ path: badgePath, top: y + 48, left: x + 16, size: 48 });
      }

      const nameX = badgePath ? x + 76 : x + 18;
      const nameMax = badgePath ? 15 : 20;
      const subMax = badgePath ? 22 : 26;

      return `
        <rect x="${x}" y="${y}" width="${cardW}" height="124" rx="4" fill="${palette.panelFill}" stroke="${entry.isRequester ? 'rgba(235,111,152,0.55)' : 'rgba(255,255,255,0.10)'}" stroke-width="1" />
        <rect x="${x}" y="${y}" width="${cardW}" height="3" fill="${topBarColor}" />
        <text x="${x + 16}" y="${y + 26}" fill="${st.bar}" font-family="${MONO_FONT}" font-size="11" font-weight="700" letter-spacing="1.4">${st.index}  ·  ${st.rankLabel}</text>
        ${entry.isRequester ? `<text x="${x + cardW - 14}" y="${y + 26}" text-anchor="end" fill="#eb6f98" font-family="${MONO_FONT}" font-size="10.5" font-weight="700" letter-spacing="1">YOU</text>` : ''}
        <line x1="${x + 14}" y1="${y + 36}" x2="${x + cardW - 14}" y2="${y + 36}" stroke="rgba(255,255,255,0.08)" stroke-width="1" />
        <text x="${nameX}" y="${y + 68}" fill="#ffffff" font-family="${SANS_FONT}" font-size="19" font-weight="700">${escapeXml(truncateText(entry.name, nameMax))}</text>
        <text x="${nameX}" y="${y + 88}" fill="#8e93a4" font-family="${MONO_FONT}" font-size="11" font-weight="700">${escapeXml(truncateText(entry.secondaryLabel, subMax))}</text>
        <text x="${x + cardW - 16}" y="${y + 112}" text-anchor="end" fill="${st.scoreColor}" font-family="${MONO_FONT}" font-size="15.5" font-weight="700">${escapeXml(entry.primaryLabel)}</text>
      `;
    })
    .join('');

  const columnHeadersSvg =
    tableEntries.length > 0
      ? `
        <text x="48" y="${headerBandY + 14}" fill="#777c8d" font-family="${MONO_FONT}" font-size="10" font-weight="700" letter-spacing="1.4">RANK</text>
        <text x="112" y="${headerBandY + 14}" fill="#777c8d" font-family="${MONO_FONT}" font-size="10" font-weight="700" letter-spacing="1.4">PLAYER</text>
        <text x="415" y="${headerBandY + 14}" fill="#777c8d" font-family="${MONO_FONT}" font-size="10" font-weight="700" letter-spacing="1.4">STANDING</text>
        <text x="646" y="${headerBandY + 14}" fill="#777c8d" font-family="${MONO_FONT}" font-size="10" font-weight="700" letter-spacing="1.4">PACE</text>
        <text x="${width - 42}" y="${headerBandY + 14}" text-anchor="end" fill="#777c8d" font-family="${MONO_FONT}" font-size="10" font-weight="700" letter-spacing="1.4">SCORE</text>
        <line x1="30" y1="${headerBandY + 24}" x2="${width - 30}" y2="${headerBandY + 24}" stroke="rgba(255,255,255,0.14)" stroke-width="1" />
      `
      : '';

  const tableSvg =
    snapshot.entries.length === 0
      ? `
        <rect x="30" y="${tableStartY}" width="${width - 60}" height="108" rx="4" fill="${palette.panelFill}" stroke="rgba(255,255,255,0.10)" stroke-width="1" />
        <text x="${width / 2}" y="${tableStartY + 46}" text-anchor="middle" fill="#ffffff" font-family="${SANS_FONT}" font-size="19" font-weight="700">No Rankings Recorded Yet</text>
        <text x="${width / 2}" y="${tableStartY + 74}" text-anchor="middle" fill="#8e93a4" font-family="${MONO_FONT}" font-size="12">Chat in this server or run /daily, /pull, and /battle to claim #01.</text>
      `
      : tableEntries
          .map((entry, idx) => {
            const y = tableStartY + idx * rowHeight;
            const rowFill = entry.isRequester
              ? 'rgba(235, 111, 152, 0.11)'
              : idx % 2 === 0
                ? 'rgba(255, 255, 255, 0.015)'
                : 'rgba(255, 255, 255, 0.038)';
            const ratio =
              snapshot.topScore > 0
                ? Math.max(0.03, Math.min(1, entry.primaryValue / snapshot.topScore))
                : 0;
            const miniBarMax = 114;
            const miniBarFill = Math.round(ratio * miniBarMax);
            const rankStr = `#${String(entry.rank).padStart(2, '0')}`;

            return `
              <rect x="30" y="${y}" width="${width - 60}" height="${rowHeight}" fill="${rowFill}" />
              ${entry.isRequester ? `<rect x="30" y="${y}" width="3" height="${rowHeight}" fill="#eb6f98" />` : ''}
              <line x1="30" y1="${y + rowHeight}" x2="${width - 30}" y2="${y + rowHeight}" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
              <text x="48" y="${y + 24}" fill="${entry.isRequester ? '#eb6f98' : palette.accent}" font-family="${MONO_FONT}" font-size="13" font-weight="700">${rankStr}</text>
              <text x="112" y="${y + 24}" fill="#f5f6fa" font-family="${SANS_FONT}" font-size="15" font-weight="700">${escapeXml(truncateText(entry.name, 24))}</text>
              <text x="415" y="${y + 24}" fill="#9ea3b2" font-family="${MONO_FONT}" font-size="11.5" font-weight="700">${escapeXml(truncateText(entry.secondaryLabel, 26))}</text>
              <rect x="646" y="${y + 16}" width="${miniBarMax}" height="6" rx="1" fill="rgba(255,255,255,0.14)" />
              ${miniBarFill > 0 ? `<rect x="646" y="${y + 16}" width="${miniBarFill}" height="6" rx="1" fill="url(#lbBar)" />` : ''}
              <text x="${width - 42}" y="${y + 24}" text-anchor="end" fill="#ffffff" font-family="${MONO_FONT}" font-size="13.5" font-weight="700">${escapeXml(entry.primaryLabel)}</text>
            `;
          })
          .join('');

  const footerY = height - footerHeight - 10;
  let footerLeft = '';
  const footerRight = `UPDATED ${utcClock} UTC`;

  if (options?.isLiveChannelBoard) {
    footerLeft = isGlobal
      ? 'LIVE GLOBAL NETWORK BOARD  ·  AUTO-UPDATES ACROSS ALL SERVERS'
      : `LIVE LOCAL BOARD FOR ${truncateText(snapshot.guildName, 26).toUpperCase()}  ·  AUTO-UPDATES LIVE`;
  } else if (snapshot.requesterEntry) {
    const req = snapshot.requesterEntry;
    const gapText =
      snapshot.gapToNextRank !== null
        ? `  ·  ${snapshot.gapToNextRank.toLocaleString()} ${snapshot.gapUnit} BEHIND #${req.rank - 1}`
        : '  ·  CURRENT #01 LEADER';
    footerLeft = `YOUR STANDING #${String(req.rank).padStart(2, '0')}  ·  ${truncateText(req.name, 18).toUpperCase()}  ·  ${req.primaryLabel}${gapText}`;
  } else {
    footerLeft = 'USE CONTROLS BELOW TO SWITCH LOCAL / GLOBAL · METRICS · PAGES';
  }

  const [bgLayer, badgeBuffers] = await Promise.all([
    createBackgroundCanvas(width, height, palette),
    Promise.all(badgeOverlayJobs.map((job) => getCachedBadgeBuffer(job.path, job.size))),
  ]);

  const overlayRaw = rasterizeSvgToRaw(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="lbBar" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${palette.barStart}" />
          <stop offset="100%" stop-color="${palette.barEnd}" />
        </linearGradient>
      </defs>

      ${renderCornerMarksSvg(width, height, palette.accent)}

      <!-- Editorial Header (Zero Pills) -->
      <rect x="30" y="28" width="7" height="7" fill="${palette.accent}" />
      <text x="46" y="36" fill="${palette.accent}" font-family="${MONO_FONT}" font-size="11.5" font-weight="700" letter-spacing="2">${scopeKicker}</text>
      <text x="${width - 30}" y="36" text-anchor="end" fill="#cfd3df" font-family="${MONO_FONT}" font-size="11.5" font-weight="700" letter-spacing="1">PAGE ${snapshot.page}/${snapshot.totalPages}  ·  ${snapshot.totalEntries} RANKED</text>

      <text x="30" y="80" fill="#ffffff" font-family="${SANS_FONT}" font-size="27" font-weight="700">${escapeXml(headerTitle)}</text>
      <line x1="30" y1="96" x2="${width - 30}" y2="96" stroke="rgba(255,255,255,0.12)" stroke-width="1" />

      <!-- Podium & Broadcast Table -->
      ${podiumSvg}
      ${columnHeadersSvg}
      ${tableSvg}

      <!-- Hairline-Bounded Ticker Footer -->
      <line x1="30" y1="${footerY}" x2="${width - 30}" y2="${footerY}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      <text x="30" y="${footerY + 28}" fill="${palette.accent}" font-family="${MONO_FONT}" font-size="11.5" font-weight="700">${escapeXml(truncateText(footerLeft, 78))}</text>
      <text x="${width - 30}" y="${footerY + 28}" text-anchor="end" fill="#8e93a4" font-family="${MONO_FONT}" font-size="11" font-weight="700">${escapeXml(footerRight)}</text>
    </svg>
  `);

  const composites: OverlayOptions[] = [rawOverlay(overlayRaw, 0, 0)];
  badgeOverlayJobs.forEach((job, idx) => {
    const layer = badgeBuffers[idx];
    if (layer) composites.push(rawOverlay(layer, job.top, job.left));
  });

  return sharp(bgLayer.data, {
    raw: { width: bgLayer.width, height: bgLayer.height, channels: 4 },
  })
    .composite(composites)
    .png({ compressionLevel: 1, adaptiveFiltering: false })
    .toBuffer();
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
    const fullPath = resolvePublicAssetFile(`/assets/aistudio/${filename}`);
    if (!fullPath) return null;
    if (!attachedNames.has(filename)) {
      attachedNames.add(filename);
      let fileBuf = embedAssetBufferCache.get(filename);
      if (!fileBuf) {
        fileBuf = fs.readFileSync(fullPath);
        setBoundedCache(embedAssetBufferCache, filename, fileBuf, MAX_EMBED_ASSET_CACHE);
      }
      files.push({
        attachment: fileBuf,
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
