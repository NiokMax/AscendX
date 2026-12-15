// Generated from authentic AscendX assets in /public/assets/aistudio/
export const DISCORD_CLIENT_ID = "1580864417552400437";
export const DISCORD_INVITE_URL = "https://discord.com/oauth2/authorize?client_id=1580864417552400437&scope=bot%20applications.commands&permissions=52224";

export const BOT_RELEASES = [
  {
    "version": "5.0",
    "title": "The Definitive Edition preview",
    "text": "Explore six crates, the Rewards Centre, community tools and the new Arcade. Availability depends on your Discord installation."
  },
  {
    "version": "4.1",
    "title": "The Moon Court",
    "text": "Six additional collections, 89 new characters, four exclusive finishes and a new pack at earned levels 15, 45 and 95. Try /customize to compose a profile in Discord."
  },
  {
    "version": "4.0",
    "title": "The Ascension",
    "text": "Trading, albums, monthly raids, clans and Ren’s evolution line."
  }
] as const;

export const MEDIA_ASSETS = {
  "logo": "/assets/aistudio/ax_8fe24bcb.webp",
  "heroMoonrise": "/assets/aistudio/moonrise_23d2779e.jpg",
  "clientForest": "/assets/aistudio/forest_5aa6a6ae.webp",
  "clientForestSm": "/assets/aistudio/forest-sm_11d9a51c.webp",
  "minecraftWorld": "/assets/aistudio/world_63150c2f.webp",
  "demoHud": "/assets/aistudio/demo-hud_81c331aa.jpg",
  "phase3Home": "/assets/aistudio/phase3-home_4d6e70c5.jpg",
  "playerRose": "/assets/aistudio/player0_8ccf9812.png",
  "playerViolet": "/assets/aistudio/player1_e053fb32.png",
  "playerFrost": "/assets/aistudio/player2_dff57be3.png",
  "skinRose": "/assets/aistudio/skin0_1f2dd9b8.png",
  "skinViolet": "/assets/aistudio/skin1_d356fb7a.png",
  "skinFrost": "/assets/aistudio/skin2_4ee6d83b.png",
  "skinCape": "/assets/aistudio/skin3_41b306a3.png",
  "skinviewScript": "/assets/aistudio/skinview_e2a60ce6.js",
  "texturesScript": "/assets/aistudio/textures_7f6f8adb.js",
  "shotHome": "/assets/aistudio/home_edef2abc.webp",
  "shotMarket": "/assets/aistudio/market_af4bd947.webp",
  "shotInstances": "/assets/aistudio/instances_c68bf42a.webp",
  "shotStudio": "/assets/aistudio/studio_1aee8537.webp",
  "shotPerformance": "/assets/aistudio/performance_e5c189fd.webp",
  "shotHud": "/assets/aistudio/hud_f4afd593.webp"
} as const;

export const LAUNCHER_CAPTURES = [
  {
    "id": "home",
    "title": "Launcher Home",
    "caption": "Fast Rust dashboard showing active Fabric 1.21.11 instances, playtime, and quick-launch controls.",
    "image": "/assets/aistudio/home_edef2abc.webp",
    "tag": "Rust Shell"
  },
  {
    "id": "market",
    "title": "Modrinth Marketplace",
    "caption": "Search mods, shaders, resource packs, and modpacks with automatic Fabric dependency resolution.",
    "image": "/assets/aistudio/market_af4bd947.webp",
    "tag": "Auto-Deps"
  },
  {
    "id": "instances",
    "title": "Instance Manager",
    "caption": "Isolated Vanilla, PvP, SMP, and Creator profiles with clean per-world saves and JSON pack export.",
    "image": "/assets/aistudio/instances_c68bf42a.webp",
    "tag": "Isolated Worlds"
  },
  {
    "id": "studio",
    "title": "Skin Studio",
    "caption": "Organize local 64×64 PNG skins and preview Classic and Slim character rigs before launching.",
    "image": "/assets/aistudio/studio_1aee8537.webp",
    "tag": "Classic & Slim"
  },
  {
    "id": "performance",
    "title": "Performance & Java 21",
    "caption": "Managed Eclipse Temurin Java 21 runtime, RAM allocation sliders, and OpenGL / experimental Vulkan presets.",
    "image": "/assets/aistudio/performance_e5c189fd.webp",
    "tag": "Temurin 21"
  },
  {
    "id": "hud",
    "title": "Native HUD Editor",
    "caption": "Configure zero-bloat OpenGL overlays for FPS, ping, frame time, CPS, keystrokes, and potion timers.",
    "image": "/assets/aistudio/hud_f4afd593.webp",
    "tag": "OpenGL HUD"
  }
] as const;

export const RARITY_TIERS = [
  { name: 'Common', color: '#cbc5da', xpValue: 40 },
  { name: 'Uncommon', color: '#80dfbd', xpValue: 70 },
  { name: 'Rare', color: '#83bdff', xpValue: 120 },
  { name: 'Epic', color: '#c79bff', xpValue: 220 },
  { name: 'Legendary', color: '#ffcd77', xpValue: 420 },
  { name: 'Mythic', color: '#ff889d', xpValue: 850 },
  { name: 'Divine', color: '#ffecc5', xpValue: 1600 },
  { name: 'Celestial', color: '#96e5ff', xpValue: 3200 },
  { name: 'Transcendent', color: '#fcc5f9', xpValue: 6400 },
  { name: 'Singularity', color: '#fff7bc', xpValue: 12000 },
] as const;

export const CARD_SERIES = [
  'Awakening',
  'Moon Court',
  'Frozen Dynasty',
  'Azure Isles',
  'Crimson Eclipse',
  'Jade Rebellion',
  'Astral Order',
] as const;

export type CardSeries = (typeof CARD_SERIES)[number];

export interface FinishDefinition {
  name: string;
  description: string;
  base: number;
  moon: number;
  accent: string;
  xpMultiplier: number;
  foilImage: string;
}

export const FINISHES: FinishDefinition[] = [
  {
    "name": "Standard",
    "description": "Original print",
    "base": 888888,
    "moon": 900000,
    "accent": "#cfc8de",
    "xpMultiplier": 1,
    "foilImage": "/assets/aistudio/foil0_ae7abc75.webp"
  },
  {
    "name": "Shiny",
    "description": "Golden star glints",
    "base": 100000,
    "moon": 0,
    "accent": "#ffd97d",
    "xpMultiplier": 1.4,
    "foilImage": "/assets/aistudio/foil1_8c80d76d.webp"
  },
  {
    "name": "Holographic",
    "description": "Iridescent facets",
    "base": 10000,
    "moon": 0,
    "accent": "#83bdff",
    "xpMultiplier": 1.8,
    "foilImage": "/assets/aistudio/foil2_87c23b7e.webp"
  },
  {
    "name": "Manga",
    "description": "Halftone ink",
    "base": 1000,
    "moon": 0,
    "accent": "#f3f0ff",
    "xpMultiplier": 2.2,
    "foilImage": "/assets/aistudio/foil3_62b887ff.webp"
  },
  {
    "name": "Shadow",
    "description": "Crimson shards",
    "base": 100,
    "moon": 0,
    "accent": "#ff5d7e",
    "xpMultiplier": 3,
    "foilImage": "/assets/aistudio/foil4_1809dc37.webp"
  },
  {
    "name": "Celestial",
    "description": "Violet orbits",
    "base": 10,
    "moon": 0,
    "accent": "#c79bff",
    "xpMultiplier": 4.5,
    "foilImage": "/assets/aistudio/foil5_7928baf3.webp"
  },
  {
    "name": "Prismatic",
    "description": "Spectrum foil",
    "base": 1,
    "moon": 0,
    "accent": "#96e5ff",
    "xpMultiplier": 8,
    "foilImage": "/assets/aistudio/foil6_526bb1eb.webp"
  },
  {
    "name": "Singularity",
    "description": "Golden rings",
    "base": 1,
    "moon": 0,
    "accent": "#fff7bc",
    "xpMultiplier": 10,
    "foilImage": "/assets/aistudio/foil7_b351550d.webp"
  },
  {
    "name": "Sakura Bloom",
    "description": "Windblown petals",
    "base": 0,
    "moon": 80000,
    "accent": "#ff99bf",
    "xpMultiplier": 1.6,
    "foilImage": "/assets/aistudio/foil8_fed5017d.webp"
  },
  {
    "name": "Frozen Soul",
    "description": "Six-point ice crystals",
    "base": 0,
    "moon": 19000,
    "accent": "#96e5ff",
    "xpMultiplier": 2.1,
    "foilImage": "/assets/aistudio/foil9_4ebe6778.webp"
  },
  {
    "name": "Divine Gold",
    "description": "Gilded diamonds",
    "base": 0,
    "moon": 990,
    "accent": "#ffecc5",
    "xpMultiplier": 3.5,
    "foilImage": "/assets/aistudio/foil10_59ab4def.webp"
  },
  {
    "name": "Eclipse",
    "description": "Concentric violet eclipse",
    "base": 0,
    "moon": 10,
    "accent": "#b8a4ff",
    "xpMultiplier": 6,
    "foilImage": "/assets/aistudio/foil11_c8319692.webp"
  }
];

export interface CardDefinition {
  id: string;
  name: string;
  title: string;
  lore: string;
  tier: number;
  edition: string;
  series: string;
  faction: string;
  variant: string;
  forms: string[];
  image: string;
  isPreFramed: boolean;
  palette: [string, string, string];
  motif: string;
}

export const CARDS: CardDefinition[] = [
  {
    "id": "ren",
    "name": "Ren",
    "title": "The Wanderer",
    "lore": "He carries the last letter from a city erased at dawn.",
    "tier": 0,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Storm Vanguard",
    "variant": "Standard",
    "forms": [
      "The Wanderer",
      "Dawn Courier",
      "Keeper of the Sun"
    ],
    "image": "/assets/aistudio/ren_ae7abc75.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Storm Vanguard · Standard"
  },
  {
    "id": "yua",
    "name": "Yua",
    "title": "Sakura Guardian",
    "lore": "Each blossom in her hair remembers a promise the city forgot.",
    "tier": 1,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Sakura Covenant",
    "variant": "Standard",
    "forms": [
      "Sakura Guardian"
    ],
    "image": "/assets/aistudio/yua_2747a092.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Sakura Covenant · Standard"
  },
  {
    "id": "orin",
    "name": "Orin",
    "title": "Frostbound Knight",
    "lore": "He froze the eastern gate one second before the bells fell silent.",
    "tier": 2,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Frostbound",
    "variant": "Standard",
    "forms": [
      "Frostbound Knight"
    ],
    "image": "/assets/aistudio/orin_a6efbdcc.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Frostbound · Standard"
  },
  {
    "id": "zai",
    "name": "Zai",
    "title": "Stormcaller",
    "lore": "She hears the missing bell in every burst of static.",
    "tier": 3,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Storm Vanguard",
    "variant": "Standard",
    "forms": [
      "Stormcaller"
    ],
    "image": "/assets/aistudio/zai_584de454.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Storm Vanguard · Standard"
  },
  {
    "id": "kuro",
    "name": "Kuro",
    "title": "Phantom Ronin",
    "lore": "His shadow crossed the gate alone and came back wearing a mask.",
    "tier": 4,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Phantom Ronin"
    ],
    "image": "/assets/aistudio/kuro_d2322b8c.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "sera",
    "name": "Sera",
    "title": "Crimson Sovereign",
    "lore": "She traded her crown for a single minute of yesterday.",
    "tier": 5,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Crimson Sovereign"
    ],
    "image": "/assets/aistudio/sera_47fcb535.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "lune",
    "name": "Lune",
    "title": "Astral Empress",
    "lore": "Her star charts trace the streets of the vanished city.",
    "tier": 6,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Astral Empress"
    ],
    "image": "/assets/aistudio/lune_eaa83488.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "vey",
    "name": "Vey",
    "title": "Void Emperor",
    "lore": "He keeps the stolen dawn inside an empty sun.",
    "tier": 7,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "Voidborn",
    "variant": "Standard",
    "forms": [
      "Void Emperor"
    ],
    "image": "/assets/aistudio/vey_137246b6.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Voidborn · Standard"
  },
  {
    "id": "io",
    "name": "Io",
    "title": "The First Ascendant",
    "lore": "She opens the letter. In her own handwriting it reads, ring the ninth bell.",
    "tier": 9,
    "edition": "Awakening",
    "series": "Awakening",
    "faction": "The Ascendants",
    "variant": "Standard",
    "forms": [
      "The First Ascendant"
    ],
    "image": "/assets/aistudio/io_91ed88a8.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "The Ascendants · Standard"
  },
  {
    "id": "ren-founder",
    "name": "Ren",
    "title": "The Wanderer",
    "lore": "He carries the last letter from a city erased at dawn.",
    "tier": 2,
    "edition": "Founder",
    "series": "Awakening",
    "faction": "Storm Vanguard",
    "variant": "Manga",
    "forms": [
      "The Wanderer"
    ],
    "image": "/assets/aistudio/ren-founder_2672fb76.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Storm Vanguard · Manga"
  },
  {
    "id": "yua-sakura",
    "name": "Yua",
    "title": "Sakura Guardian",
    "lore": "Each blossom in her hair remembers a promise the city forgot.",
    "tier": 4,
    "edition": "Sakura",
    "series": "Awakening",
    "faction": "Sakura Covenant",
    "variant": "Petal foil",
    "forms": [
      "Sakura Guardian"
    ],
    "image": "/assets/aistudio/yua-sakura_6918c6a2.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Sakura Covenant · Petal foil"
  },
  {
    "id": "kuro-prestige",
    "name": "Kuro",
    "title": "Phantom Ronin",
    "lore": "His shadow crossed the gate alone and came back wearing a mask.",
    "tier": 6,
    "edition": "Prestige",
    "series": "Awakening",
    "faction": "Crimson Eclipse",
    "variant": "Monochrome",
    "forms": [
      "Phantom Ronin"
    ],
    "image": "/assets/aistudio/kuro-prestige_231f2d87.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Crimson Eclipse · Monochrome"
  },
  {
    "id": "io-prestige",
    "name": "Io",
    "title": "The First Ascendant",
    "lore": "She opens the letter. In her own handwriting it reads, ring the ninth bell.",
    "tier": 8,
    "edition": "Prestige",
    "series": "Awakening",
    "faction": "The Ascendants",
    "variant": "Prism",
    "forms": [
      "The First Ascendant"
    ],
    "image": "/assets/aistudio/io-prestige_9d65ab35.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "The Ascendants · Prism"
  },
  {
    "id": "yua-crane",
    "name": "Yua",
    "title": "Keeper of Wishes",
    "lore": "Each blossom in her hair remembers a promise the city forgot.",
    "tier": 4,
    "edition": "Crane Festival",
    "series": "Awakening",
    "faction": "Sakura Covenant",
    "variant": "Crafted",
    "forms": [
      "Keeper of Wishes"
    ],
    "image": "/assets/aistudio/yua-crane_57f3ec76.webp",
    "isPreFramed": true,
    "palette": [
      "#241744",
      "#b8a4ff",
      "#ff99bf"
    ],
    "motif": "Sakura Covenant · Crafted"
  },
  {
    "id": "nagi",
    "name": "Nagi",
    "title": "River Piper",
    "lore": "His tune calls drowned bridges back to the surface.",
    "tier": 0,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Reed Guild",
    "variant": "Standard",
    "forms": [
      "River Piper"
    ],
    "image": "/assets/aistudio/nagi_3418788f.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Reed Guild · Standard"
  },
  {
    "id": "koharu",
    "name": "Koharu",
    "title": "Foxfire Keeper",
    "lore": "She counts every lantern on the way home. Tonight there is one too many.",
    "tier": 1,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Reed Guild",
    "variant": "Standard",
    "forms": [
      "Foxfire Keeper"
    ],
    "image": "/assets/aistudio/koharu_65dcf5d8.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Reed Guild · Standard"
  },
  {
    "id": "daigo",
    "name": "Daigo",
    "title": "The Red Gate",
    "lore": "No army has crossed his bridge. Children pay a toll of one good joke.",
    "tier": 2,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Iron Vow",
    "variant": "Standard",
    "forms": [
      "The Red Gate"
    ],
    "image": "/assets/aistudio/daigo_47eb9c62.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Iron Vow · Standard"
  },
  {
    "id": "mizuki",
    "name": "Mizuki",
    "title": "Blade of Spring",
    "lore": "Her blade cuts the ribbon that binds the capital to its reflection.",
    "tier": 3,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Moon Court",
    "variant": "Standard",
    "forms": [
      "Blade of Spring"
    ],
    "image": "/assets/aistudio/mizuki_b70ccda2.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Moon Court · Standard"
  },
  {
    "id": "raku",
    "name": "Raku",
    "title": "Keeper of Crows",
    "lore": "Every crow carries a name he refused to give the emperor.",
    "tier": 4,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Night Watch",
    "variant": "Standard",
    "forms": [
      "Keeper of Crows"
    ],
    "image": "/assets/aistudio/raku_2fc52be0.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Night Watch · Standard"
  },
  {
    "id": "amara",
    "name": "Amara",
    "title": "Sun Weaver",
    "lore": "She braids the last light of each day into a map of tomorrow.",
    "tier": 5,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Sun Archive",
    "variant": "Standard",
    "forms": [
      "Sun Weaver"
    ],
    "image": "/assets/aistudio/amara_84711048.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Sun Archive · Standard"
  },
  {
    "id": "shion",
    "name": "Shion",
    "title": "Exiled Horn",
    "lore": "He waits beneath the red maple for a pardon he will never accept.",
    "tier": 6,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Iron Vow",
    "variant": "Standard",
    "forms": [
      "Exiled Horn"
    ],
    "image": "/assets/aistudio/shion_620d008f.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Iron Vow · Standard"
  },
  {
    "id": "eira",
    "name": "Eira",
    "title": "Winter Oracle",
    "lore": "The snow in her palm falls upward when a prophecy changes.",
    "tier": 7,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Night Watch",
    "variant": "Standard",
    "forms": [
      "Winter Oracle"
    ],
    "image": "/assets/aistudio/eira_0b7d922f.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Night Watch · Standard"
  },
  {
    "id": "isen",
    "name": "Isen",
    "title": "The Hollow Sun",
    "lore": "He swallowed the ninth bell to keep the moon from rising twice.",
    "tier": 9,
    "edition": "Moon Court",
    "series": "Moon Court",
    "faction": "Sun Archive",
    "variant": "Standard",
    "forms": [
      "The Hollow Sun"
    ],
    "image": "/assets/aistudio/isen_685a24bf.webp",
    "isPreFramed": true,
    "palette": [
      "#3d1d4f",
      "#ff87b2",
      "#e8d8ff"
    ],
    "motif": "Sun Archive · Standard"
  },
  {
    "id": "lumi",
    "name": "Lumi",
    "title": "Owl Post",
    "lore": "The owl will only deliver letters written on the first snow.",
    "tier": 0,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Owl Post"
    ],
    "image": "/assets/aistudio/lumi_4bba6f74.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "toma",
    "name": "Toma",
    "title": "Sled Racer",
    "lore": "He races the shadow of the mountain before it reaches the pass.",
    "tier": 0,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Sled Racer"
    ],
    "image": "/assets/aistudio/toma_d89afaa5.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "mina",
    "name": "Mina",
    "title": "Seal Keeper",
    "lore": "The little seal finds breathing holes in the palace floor.",
    "tier": 1,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Seal Keeper"
    ],
    "image": "/assets/aistudio/mina_abef476f.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "borin",
    "name": "Borin",
    "title": "Pass Keeper",
    "lore": "He marks the height of the glacier on his staff each winter.",
    "tier": 1,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Pass Keeper"
    ],
    "image": "/assets/aistudio/borin_bf4633a6.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "yori",
    "name": "Yori",
    "title": "Lantern Healer",
    "lore": "Her flame restores warmth at the cost of a summer memory.",
    "tier": 1,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Lantern Healer"
    ],
    "image": "/assets/aistudio/yori_726ad838.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "sven",
    "name": "Sven",
    "title": "Horn of Ice",
    "lore": "His horn sounds a day before the avalanche.",
    "tier": 2,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Horn of Ice"
    ],
    "image": "/assets/aistudio/sven_b04236b0.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "neve",
    "name": "Neve",
    "title": "Blind Oracle",
    "lore": "Her veil is woven from the paths she chose to forget.",
    "tier": 2,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Blind Oracle"
    ],
    "image": "/assets/aistudio/neve_4a6eb364.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "fenna",
    "name": "Fenna",
    "title": "Sable Fox",
    "lore": "She leaves two trails in the snow. Neither leads to her den.",
    "tier": 3,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Sable Fox"
    ],
    "image": "/assets/aistudio/fenna_5a457dfe.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "jin",
    "name": "Jin",
    "title": "Jade Archivist",
    "lore": "His jade tablet names a queen erased from every family tree.",
    "tier": 3,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Jade Archivist"
    ],
    "image": "/assets/aistudio/jin_71c492ce.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "ursa",
    "name": "Ursa",
    "title": "Polar Guard",
    "lore": "The royal vault is safe while the bear dreams.",
    "tier": 4,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Polar Guard"
    ],
    "image": "/assets/aistudio/ursa_406a41d1.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "haneul",
    "name": "Haneul",
    "title": "Night Queen",
    "lore": "Her coronation moon has hung in the sky for thirty years.",
    "tier": 4,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Night Queen"
    ],
    "image": "/assets/aistudio/haneul_aff88e56.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "runa",
    "name": "Runa",
    "title": "Scarlet Exile",
    "lore": "She stole the royal seal to sign a truce.",
    "tier": 5,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Scarlet Exile"
    ],
    "image": "/assets/aistudio/runa_5588e2b1.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "akiro",
    "name": "Akiro",
    "title": "Blue Tempest",
    "lore": "He was once a storm that wished to feel the cold.",
    "tier": 6,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Blue Tempest"
    ],
    "image": "/assets/aistudio/akiro_6357af81.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "kelan",
    "name": "Kelan",
    "title": "Winter Judge",
    "lore": "He weighs each lie against a feather of frost.",
    "tier": 7,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Winter Judge"
    ],
    "image": "/assets/aistudio/kelan_4adc301a.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "sola",
    "name": "Sola",
    "title": "Crystal Regent",
    "lore": "Her crown splinters whenever a subject leaves the valley.",
    "tier": 8,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "Crystal Regent"
    ],
    "image": "/assets/aistudio/sola_39d98592.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "vael",
    "name": "Vael",
    "title": "White Sovereign",
    "lore": "The mountains are the folded wings of his first form.",
    "tier": 9,
    "edition": "Frozen Dynasty",
    "series": "Frozen Dynasty",
    "faction": "Frozen Dynasty",
    "variant": "Standard",
    "forms": [
      "White Sovereign"
    ],
    "image": "/assets/aistudio/vael_5542f7b6.webp",
    "isPreFramed": true,
    "palette": [
      "#152540",
      "#83bdff",
      "#d6f1ff"
    ],
    "motif": "Frozen Dynasty · Standard"
  },
  {
    "id": "kai",
    "name": "Kai",
    "title": "Pearl Runner",
    "lore": "He can hear the harbour market inside a pearl.",
    "tier": 0,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Pearl Runner"
    ],
    "image": "/assets/aistudio/kai_e647d0c2.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "rin",
    "name": "Rin",
    "title": "Reef Diver",
    "lore": "She follows bubbles down instead of up.",
    "tier": 0,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Reef Diver"
    ],
    "image": "/assets/aistudio/rin_98c83c55.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "bran",
    "name": "Bran",
    "title": "Net Master",
    "lore": "Each morning he releases one dream caught in his nets.",
    "tier": 1,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Net Master"
    ],
    "image": "/assets/aistudio/bran_eaea2fd8.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "pico",
    "name": "Pico",
    "title": "Gull Courier",
    "lore": "He refuses payment until his passenger stops crying.",
    "tier": 1,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Gull Courier"
    ],
    "image": "/assets/aistudio/pico_7788fcdf.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "aoi",
    "name": "Aoi",
    "title": "Wave Singer",
    "lore": "She composes a new current for every departing ship.",
    "tier": 1,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Wave Singer"
    ],
    "image": "/assets/aistudio/aoi_94738fd4.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "nara",
    "name": "Nara",
    "title": "Captain of Noon",
    "lore": "Her crew navigates by the coins sewn to her coat.",
    "tier": 2,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Captain of Noon"
    ],
    "image": "/assets/aistudio/nara_41c7fe88.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "pip",
    "name": "Pip",
    "title": "Living Atlas",
    "lore": "Green ink crawls across her charts whenever a new island surfaces.",
    "tier": 2,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Living Atlas"
    ],
    "image": "/assets/aistudio/pip_45978c65.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "maris",
    "name": "Maris",
    "title": "Beacon Keeper",
    "lore": "She keeps a light burning for the ship that carried away the sun.",
    "tier": 3,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Beacon Keeper"
    ],
    "image": "/assets/aistudio/maris_46294dfd.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "irie",
    "name": "Irie",
    "title": "Coral Oracle",
    "lore": "Her crown grows a branch for every safe return.",
    "tier": 3,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Coral Oracle"
    ],
    "image": "/assets/aistudio/irie_a4437b0a.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "garr",
    "name": "Garr",
    "title": "Salt Admiral",
    "lore": "The fleet he commands sank before he was born.",
    "tier": 4,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Salt Admiral"
    ],
    "image": "/assets/aistudio/garr_4a1c146f.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "lyra",
    "name": "Lyra",
    "title": "Violet Siren",
    "lore": "The wrecks in her bay belong to sailors who stayed for an encore.",
    "tier": 4,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Violet Siren"
    ],
    "image": "/assets/aistudio/lyra_e5f0080a.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "reef",
    "name": "Reef",
    "title": "Shark Knight",
    "lore": "The treaty with the deep is etched inside his helm.",
    "tier": 5,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Shark Knight"
    ],
    "image": "/assets/aistudio/reef_db9cb812.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "seth",
    "name": "Seth",
    "title": "Serpent of Gold",
    "lore": "His scales pay a kingdom’s tribute to the tide.",
    "tier": 6,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Serpent of Gold"
    ],
    "image": "/assets/aistudio/seth_6a5a9d7a.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "nami",
    "name": "Nami",
    "title": "Jellyfish Veil",
    "lore": "Her court glows in the midnight zone.",
    "tier": 7,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Jellyfish Veil"
    ],
    "image": "/assets/aistudio/nami_2811f36a.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "marea",
    "name": "Marea",
    "title": "Empress Below",
    "lore": "She gave the ocean its name and kept its voice.",
    "tier": 8,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "Empress Below"
    ],
    "image": "/assets/aistudio/marea_b4d38d05.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "thal",
    "name": "Thal",
    "title": "The Last Conch",
    "lore": "A sea without shores waits inside his shell.",
    "tier": 9,
    "edition": "Azure Isles",
    "series": "Azure Isles",
    "faction": "Azure Isles",
    "variant": "Standard",
    "forms": [
      "The Last Conch"
    ],
    "image": "/assets/aistudio/thal_482561a2.webp",
    "isPreFramed": true,
    "palette": [
      "#132c3d",
      "#62d9df",
      "#c8f7ff"
    ],
    "motif": "Azure Isles · Standard"
  },
  {
    "id": "suzu",
    "name": "Suzu",
    "title": "Fox at Dusk",
    "lore": "A painted grin hides the name of a fallen house.",
    "tier": 0,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Fox at Dusk"
    ],
    "image": "/assets/aistudio/suzu_96f6e9da.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "emi",
    "name": "Emi",
    "title": "Little Spark",
    "lore": "She lights the signal fires with a snap of her fingers.",
    "tier": 0,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Little Spark"
    ],
    "image": "/assets/aistudio/emi_72e54efe.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "goro",
    "name": "Goro",
    "title": "Cinder Smith",
    "lore": "Every hammer stroke brings the furnace closer to waking.",
    "tier": 1,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Cinder Smith"
    ],
    "image": "/assets/aistudio/goro_9c6245aa.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "shu",
    "name": "Shu",
    "title": "Smoke Thief",
    "lore": "He left the treasury empty except for the tax records.",
    "tier": 1,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Smoke Thief"
    ],
    "image": "/assets/aistudio/shu_872adb3b.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "aya",
    "name": "Aya",
    "title": "Blue Cipher",
    "lore": "Her letters can only be read by firelight.",
    "tier": 1,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Blue Cipher"
    ],
    "image": "/assets/aistudio/aya_554bc0d9.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "mei",
    "name": "Mei",
    "title": "Fan of Crows",
    "lore": "One turn of her fan calls a hundred black wings.",
    "tier": 2,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Fan of Crows"
    ],
    "image": "/assets/aistudio/mei_bc6318d8.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "iwa",
    "name": "Iwa",
    "title": "Ash Elder",
    "lore": "His smoke rings frame scenes of the old capital.",
    "tier": 2,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Ash Elder"
    ],
    "image": "/assets/aistudio/iwa_06b5cbfd.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "zahra",
    "name": "Zahra",
    "title": "Sun Dancer",
    "lore": "The last step of her dance breaks the siege bell.",
    "tier": 3,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Sun Dancer"
    ],
    "image": "/assets/aistudio/zahra_8acd18ac.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "tori",
    "name": "Tori",
    "title": "Raven Priest",
    "lore": "He feeds the temple birds the names of lost pilgrims.",
    "tier": 3,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Raven Priest"
    ],
    "image": "/assets/aistudio/tori_60f733dc.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "saya",
    "name": "Saya",
    "title": "Red Whisper",
    "lore": "She can cross an autumn forest without stirring a leaf.",
    "tier": 4,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Red Whisper"
    ],
    "image": "/assets/aistudio/saya_a4c35e20.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "kenzo",
    "name": "Kenzo",
    "title": "Old Flame",
    "lore": "His scar aches when the south gate opens.",
    "tier": 4,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Old Flame"
    ],
    "image": "/assets/aistudio/kenzo_5482f45c.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "raiga",
    "name": "Raiga",
    "title": "Oni Keeper",
    "lore": "He puts on the mask so the spirit cannot escape.",
    "tier": 5,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Oni Keeper"
    ],
    "image": "/assets/aistudio/raiga_8e826bae.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "taro",
    "name": "Taro",
    "title": "Gilded Throne",
    "lore": "Gold melts from his crown into the city below.",
    "tier": 6,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Gilded Throne"
    ],
    "image": "/assets/aistudio/taro_92604941.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "yomi",
    "name": "Yomi",
    "title": "Ash Sorceress",
    "lore": "She grows a maple from the ashes of each fallen banner.",
    "tier": 7,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Ash Sorceress"
    ],
    "image": "/assets/aistudio/yomi_ea5b3eb8.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "akuma",
    "name": "Akuma",
    "title": "Horn of Dawn",
    "lore": "The rising sun catches on the tips of his horns.",
    "tier": 8,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Horn of Dawn"
    ],
    "image": "/assets/aistudio/akuma_7c73fb7b.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "hinata",
    "name": "Hinata",
    "title": "Phoenix Eternal",
    "lore": "Every century she returns to the same cold hearth.",
    "tier": 9,
    "edition": "Crimson Eclipse",
    "series": "Crimson Eclipse",
    "faction": "Crimson Eclipse",
    "variant": "Standard",
    "forms": [
      "Phoenix Eternal"
    ],
    "image": "/assets/aistudio/hinata_c54c6301.webp",
    "isPreFramed": true,
    "palette": [
      "#3d162c",
      "#ff6e91",
      "#ffcd77"
    ],
    "motif": "Crimson Eclipse · Standard"
  },
  {
    "id": "moss",
    "name": "Moss",
    "title": "Root Scholar",
    "lore": "His medicine blooms in the footprints of giants.",
    "tier": 0,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Root Scholar"
    ],
    "image": "/assets/aistudio/moss_4d81e06d.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "fia",
    "name": "Fia",
    "title": "Mushroom Guide",
    "lore": "She carries the roof of her first home on her head.",
    "tier": 0,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Mushroom Guide"
    ],
    "image": "/assets/aistudio/fia_d15f2af7.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "elio",
    "name": "Elio",
    "title": "Beetle Scribe",
    "lore": "He translates the tiny marks left in ancient bark.",
    "tier": 1,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Beetle Scribe"
    ],
    "image": "/assets/aistudio/elio_25f3dbf8.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "tull",
    "name": "Tull",
    "title": "Seed Elder",
    "lore": "The oldest oak still calls him grandfather.",
    "tier": 1,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Seed Elder"
    ],
    "image": "/assets/aistudio/tull_1de05e30.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "briar",
    "name": "Briar",
    "title": "Trail Warden",
    "lore": "She knots her braids at every fork in the path.",
    "tier": 1,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Trail Warden"
    ],
    "image": "/assets/aistudio/briar_a1ef7fd4.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "iris",
    "name": "Iris",
    "title": "Orchid Dryad",
    "lore": "Her tree flowers only when an oath is broken.",
    "tier": 2,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Orchid Dryad"
    ],
    "image": "/assets/aistudio/iris_9781a3f3.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "roa",
    "name": "Roa",
    "title": "Tiger Captain",
    "lore": "His laugh shakes the honey out of the canopy.",
    "tier": 2,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Tiger Captain"
    ],
    "image": "/assets/aistudio/roa_60462237.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "ash",
    "name": "Ash",
    "title": "Masked Envoy",
    "lore": "The trees taught him a language of silence.",
    "tier": 3,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Masked Envoy"
    ],
    "image": "/assets/aistudio/ash_545ea599.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "poppy",
    "name": "Poppy",
    "title": "Copper Fae",
    "lore": "She stores summer sunlight in her freckles.",
    "tier": 3,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Copper Fae"
    ],
    "image": "/assets/aistudio/poppy_b2b5c3f5.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "pan",
    "name": "Pan",
    "title": "Bramble Piper",
    "lore": "A single note can open the hedge maze.",
    "tier": 4,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Bramble Piper"
    ],
    "image": "/assets/aistudio/pan_47629553.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "delta",
    "name": "Delta",
    "title": "Pool Witch",
    "lore": "She lends her reflection to travellers without a face.",
    "tier": 4,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Pool Witch"
    ],
    "image": "/assets/aistudio/delta_53b3e444.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "idris",
    "name": "Idris",
    "title": "Emerald General",
    "lore": "His troops march to the rhythm of falling rain.",
    "tier": 5,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Emerald General"
    ],
    "image": "/assets/aistudio/idris_35bb24d2.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "alba",
    "name": "Alba",
    "title": "White Willow",
    "lore": "Her prayers drift like pollen across the frontier.",
    "tier": 6,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "White Willow"
    ],
    "image": "/assets/aistudio/alba_8e576ea1.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "lupin",
    "name": "Lupin",
    "title": "Wolf Prince",
    "lore": "He renounced his title at the first howl of winter.",
    "tier": 7,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Wolf Prince"
    ],
    "image": "/assets/aistudio/lupin_2db6ce2f.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "papillon",
    "name": "Papillon",
    "title": "Queen of Wings",
    "lore": "A thousand butterflies lift her train above the moss.",
    "tier": 8,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Queen of Wings"
    ],
    "image": "/assets/aistudio/papillon_c45d81bd.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "sylva",
    "name": "Sylva",
    "title": "Crown of Roots",
    "lore": "Her antlers hold up the forest sky.",
    "tier": 9,
    "edition": "Jade Rebellion",
    "series": "Jade Rebellion",
    "faction": "Jade Rebellion",
    "variant": "Standard",
    "forms": [
      "Crown of Roots"
    ],
    "image": "/assets/aistudio/sylva_faaa19bf.webp",
    "isPreFramed": true,
    "palette": [
      "#172e26",
      "#80dfbd",
      "#d4f7e8"
    ],
    "motif": "Jade Rebellion · Standard"
  },
  {
    "id": "leo",
    "name": "Leo",
    "title": "Sky Watch",
    "lore": "He first saw the missing star through a cracked lens.",
    "tier": 0,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Sky Watch"
    ],
    "image": "/assets/aistudio/leo_7427657f.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "mira",
    "name": "Mira",
    "title": "Stardust",
    "lore": "She counts a new constellation across her cheeks each spring.",
    "tier": 0,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Stardust"
    ],
    "image": "/assets/aistudio/mira_95729112.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "orr",
    "name": "Orr",
    "title": "Vault Keeper",
    "lore": "He oils the gears that turn the night.",
    "tier": 1,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Vault Keeper"
    ],
    "image": "/assets/aistudio/orr_85202423.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "vivi",
    "name": "Vivi",
    "title": "Comet Runner",
    "lore": "She walks the bright thread between two falling stars.",
    "tier": 1,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Comet Runner"
    ],
    "image": "/assets/aistudio/vivi_2fcc7726.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "rosa",
    "name": "Rosa",
    "title": "Arc of Light",
    "lore": "Her arrows draw the lines on the charts of heaven.",
    "tier": 1,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Arc of Light"
    ],
    "image": "/assets/aistudio/rosa_6861c1a4.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "alix",
    "name": "Alix",
    "title": "Fortune Teller",
    "lore": "Every reading ends with the same blank card.",
    "tier": 2,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Fortune Teller"
    ],
    "image": "/assets/aistudio/alix_f2ade71a.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "sol",
    "name": "Sol",
    "title": "Morning Guard",
    "lore": "He guards the east until the first ray touches his visor.",
    "tier": 2,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Morning Guard"
    ],
    "image": "/assets/aistudio/sol_f3f7af1b.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "iman",
    "name": "Iman",
    "title": "Star Reader",
    "lore": "She reads the sky reflected in a cup of tea.",
    "tier": 3,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Star Reader"
    ],
    "image": "/assets/aistudio/iman_29080b12.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "nyx",
    "name": "Nyx",
    "title": "Witch of Dusk",
    "lore": "The point of her hat always finds north.",
    "tier": 3,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Witch of Dusk"
    ],
    "image": "/assets/aistudio/nyx_e747498a.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "cael",
    "name": "Cael",
    "title": "Platinum Saint",
    "lore": "He answers prayers meant for forgotten stars.",
    "tier": 4,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Platinum Saint"
    ],
    "image": "/assets/aistudio/cael_29d72f3c.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "mau",
    "name": "Mau",
    "title": "Familiar",
    "lore": "He has spent eight lives chasing the tail of a comet.",
    "tier": 4,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Familiar"
    ],
    "image": "/assets/aistudio/mau_9ad932fb.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "vesper",
    "name": "Vesper",
    "title": "Heaven’s Gate",
    "lore": "No shadow crosses the threshold while he stands watch.",
    "tier": 5,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Heaven’s Gate"
    ],
    "image": "/assets/aistudio/vesper_b9a68693.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "selene",
    "name": "Selene",
    "title": "Dark Moon",
    "lore": "She keeps the hidden face of the moon warm.",
    "tier": 6,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Dark Moon"
    ],
    "image": "/assets/aistudio/selene_cdfe4ac5.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "altair",
    "name": "Altair",
    "title": "Crown of Stars",
    "lore": "He trades one jewel from his crown for every wish.",
    "tier": 7,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Crown of Stars"
    ],
    "image": "/assets/aistudio/altair_b8733807.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "aura",
    "name": "Aura",
    "title": "Goddess of Noon",
    "lore": "Her hair catches the first and last light of each world.",
    "tier": 8,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Goddess of Noon"
    ],
    "image": "/assets/aistudio/aura_fc244ae4.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  },
  {
    "id": "umbra",
    "name": "Umbra",
    "title": "Event Horizon",
    "lore": "Even the sound of the ninth bell cannot leave his orbit.",
    "tier": 9,
    "edition": "Astral Order",
    "series": "Astral Order",
    "faction": "Astral Order",
    "variant": "Standard",
    "forms": [
      "Event Horizon"
    ],
    "image": "/assets/aistudio/umbra_da4260b7.webp",
    "isPreFramed": true,
    "palette": [
      "#241948",
      "#ffecc5",
      "#c79bff"
    ],
    "motif": "Astral Order · Standard"
  }
];

export interface CrateDefinition {
  id: string;
  name: string;
  subtitle: string;
  costAc: number;
  slots: number;
  requirement: string;
  moon: boolean;
  accent: string;
  image: string;
  entries: { cardId: string; weight: number }[];
}

export const CRATES: CrateDefinition[] = [
  {
    "id": "adventurer",
    "name": "Adventurer Crate",
    "subtitle": "Starter Awakening Pool · 1 slot",
    "costAc": 500,
    "slots": 1,
    "requirement": "500 AC · /crates buy · starter pool",
    "moon": false,
    "accent": "#80dfbd",
    "image": "/assets/aistudio/pack-adventurer_fd5c671a.webp",
    "entries": [
      {
        "cardId": "ren",
        "weight": 60
      },
      {
        "cardId": "yua",
        "weight": 30
      },
      {
        "cardId": "orin",
        "weight": 10
      }
    ]
  },
  {
    "id": "elite-box",
    "name": "Elite Crate",
    "subtitle": "Mid-Tier Vanguard & Ronin · 3 slots",
    "costAc": 1750,
    "slots": 3,
    "requirement": "1750 AC · /crates buy · elite pool",
    "moon": false,
    "accent": "#83bdff",
    "image": "/assets/aistudio/pack-elite-box_459b0bbb.webp",
    "entries": [
      {
        "cardId": "orin",
        "weight": 60000
      },
      {
        "cardId": "zai",
        "weight": 30000
      },
      {
        "cardId": "kuro",
        "weight": 9000
      },
      {
        "cardId": "sera",
        "weight": 850
      },
      {
        "cardId": "lune",
        "weight": 120
      },
      {
        "cardId": "vey",
        "weight": 29
      },
      {
        "cardId": "io",
        "weight": 1
      }
    ]
  },
  {
    "id": "mythic",
    "name": "Mythic Crate",
    "subtitle": "Moon Court & Exclusive Finishes · 5 slots",
    "costAc": 4500,
    "slots": 5,
    "requirement": "4500 AC · /crates buy · moon pool",
    "moon": true,
    "accent": "#ff87b2",
    "image": "/assets/aistudio/pack-mythic_cc920dc0.webp",
    "entries": [
      {
        "cardId": "nagi",
        "weight": 480000
      },
      {
        "cardId": "koharu",
        "weight": 280000
      },
      {
        "cardId": "daigo",
        "weight": 150000
      },
      {
        "cardId": "mizuki",
        "weight": 75000
      },
      {
        "cardId": "raku",
        "weight": 13000
      },
      {
        "cardId": "amara",
        "weight": 1600
      },
      {
        "cardId": "shion",
        "weight": 350
      },
      {
        "cardId": "eira",
        "weight": 49
      },
      {
        "cardId": "isen",
        "weight": 1
      }
    ]
  },
  {
    "id": "celestial",
    "name": "Celestial Crate",
    "subtitle": "Frozen Dynasty High-Tier Pool · 8 slots",
    "costAc": 8500,
    "slots": 8,
    "requirement": "8500 AC · /crates buy · frost pool",
    "moon": false,
    "accent": "#96e5ff",
    "image": "/assets/aistudio/pack-celestial_4449fd6a.webp",
    "entries": [
      {
        "cardId": "lumi",
        "weight": 260000
      },
      {
        "cardId": "toma",
        "weight": 210000
      },
      {
        "cardId": "mina",
        "weight": 170000
      },
      {
        "cardId": "borin",
        "weight": 120000
      },
      {
        "cardId": "yori",
        "weight": 90000
      },
      {
        "cardId": "sven",
        "weight": 65000
      },
      {
        "cardId": "neve",
        "weight": 42000
      },
      {
        "cardId": "fenna",
        "weight": 25000
      },
      {
        "cardId": "jin",
        "weight": 11000
      },
      {
        "cardId": "ursa",
        "weight": 4800
      },
      {
        "cardId": "haneul",
        "weight": 1600
      },
      {
        "cardId": "runa",
        "weight": 450
      },
      {
        "cardId": "akiro",
        "weight": 120
      },
      {
        "cardId": "kelan",
        "weight": 25
      },
      {
        "cardId": "sola",
        "weight": 4
      },
      {
        "cardId": "vael",
        "weight": 1
      }
    ]
  },
  {
    "id": "ascendant",
    "name": "Ascendant Crate",
    "subtitle": "Astral Order Heavyweight Pool · 12 slots",
    "costAc": 16000,
    "slots": 12,
    "requirement": "16000 AC · /crates buy · astral pool",
    "moon": false,
    "accent": "#c79bff",
    "image": "/assets/aistudio/pack-ascendant_bcda6204.webp",
    "entries": [
      {
        "cardId": "leo",
        "weight": 260000
      },
      {
        "cardId": "mira",
        "weight": 210000
      },
      {
        "cardId": "orr",
        "weight": 170000
      },
      {
        "cardId": "vivi",
        "weight": 120000
      },
      {
        "cardId": "rosa",
        "weight": 90000
      },
      {
        "cardId": "alix",
        "weight": 65000
      },
      {
        "cardId": "sol",
        "weight": 42000
      },
      {
        "cardId": "iman",
        "weight": 25000
      },
      {
        "cardId": "nyx",
        "weight": 11000
      },
      {
        "cardId": "cael",
        "weight": 4800
      },
      {
        "cardId": "mau",
        "weight": 1600
      },
      {
        "cardId": "vesper",
        "weight": 450
      },
      {
        "cardId": "selene",
        "weight": 120
      },
      {
        "cardId": "altair",
        "weight": 25
      },
      {
        "cardId": "aura",
        "weight": 4
      },
      {
        "cardId": "umbra",
        "weight": 1
      }
    ]
  },
  {
    "id": "singularity",
    "name": "Singularity Crate",
    "subtitle": "Transcendent & First Ascendant · 20 slots",
    "costAc": 32000,
    "slots": 20,
    "requirement": "32000 AC · /crates buy · transcendent pool",
    "moon": false,
    "accent": "#fff7bc",
    "image": "/assets/aistudio/pack-singularity_7b88a97a.webp",
    "entries": [
      {
        "cardId": "sera",
        "weight": 5000
      },
      {
        "cardId": "lune",
        "weight": 3000
      },
      {
        "cardId": "vey",
        "weight": 1800
      },
      {
        "cardId": "io-prestige",
        "weight": 199
      },
      {
        "cardId": "io",
        "weight": 1
      }
    ]
  }
];

export const MILESTONE_PACKS: CrateDefinition[] = [
  {
    "id": "starter",
    "name": "Starter Pack",
    "subtitle": "Earned global level 5 · Awakening starter pool",
    "costAc": 0,
    "slots": 3,
    "requirement": "Global level 5",
    "moon": false,
    "accent": "#cbc5da",
    "image": "/assets/aistudio/pack-starter_227f2172.webp",
    "entries": [
      {
        "cardId": "ren",
        "weight": 60
      },
      {
        "cardId": "yua",
        "weight": 30
      },
      {
        "cardId": "orin",
        "weight": 10
      }
    ]
  },
  {
    "id": "ascension",
    "name": "Ascension Pack",
    "subtitle": "Earned global level 10 · Awakening full pool",
    "costAc": 0,
    "slots": 3,
    "requirement": "Global level 10, 20 and every ten levels outside special milestones",
    "moon": false,
    "accent": "#80dfbd",
    "image": "/assets/aistudio/pack-ascension_3520201d.webp",
    "entries": [
      {
        "cardId": "ren",
        "weight": 600000
      },
      {
        "cardId": "yua",
        "weight": 250000
      },
      {
        "cardId": "orin",
        "weight": 100000
      },
      {
        "cardId": "zai",
        "weight": 40000
      },
      {
        "cardId": "kuro",
        "weight": 9000
      },
      {
        "cardId": "sera",
        "weight": 800
      },
      {
        "cardId": "lune",
        "weight": 150
      },
      {
        "cardId": "vey",
        "weight": 49
      },
      {
        "cardId": "io",
        "weight": 1
      }
    ]
  },
  {
    "id": "elite",
    "name": "Elite Pack",
    "subtitle": "Earned global level 20 · Mid-to-high Awakening",
    "costAc": 0,
    "slots": 3,
    "requirement": "Levels 30, 50 and 75",
    "moon": false,
    "accent": "#83bdff",
    "image": "/assets/aistudio/pack-elite_b63271ba.webp",
    "entries": [
      {
        "cardId": "orin",
        "weight": 60000
      },
      {
        "cardId": "zai",
        "weight": 30000
      },
      {
        "cardId": "kuro",
        "weight": 9000
      },
      {
        "cardId": "sera",
        "weight": 850
      },
      {
        "cardId": "lune",
        "weight": 120
      },
      {
        "cardId": "vey",
        "weight": 29
      },
      {
        "cardId": "io",
        "weight": 1
      }
    ]
  },
  {
    "id": "prestige",
    "name": "Prestige Pack",
    "subtitle": "Earned global level 35 · Prestige & Legendary",
    "costAc": 0,
    "slots": 3,
    "requirement": "Prestige or levels 100 and 150",
    "moon": false,
    "accent": "#c79bff",
    "image": "/assets/aistudio/pack-prestige_c5dbc0ee.webp",
    "entries": [
      {
        "cardId": "kuro",
        "weight": 7000
      },
      {
        "cardId": "sera",
        "weight": 2200
      },
      {
        "cardId": "kuro-prestige",
        "weight": 650
      },
      {
        "cardId": "vey",
        "weight": 130
      },
      {
        "cardId": "io-prestige",
        "weight": 19
      },
      {
        "cardId": "io",
        "weight": 1
      }
    ]
  },
  {
    "id": "seasonal",
    "name": "Seasonal Pack",
    "subtitle": "Seasonal & Event editions · Sakura & Crane",
    "costAc": 0,
    "slots": 3,
    "requirement": "Season settlement with eligible XP",
    "moon": false,
    "accent": "#ff99bf",
    "image": "/assets/aistudio/pack-seasonal_2117ef38.webp",
    "entries": [
      {
        "cardId": "yua",
        "weight": 60
      },
      {
        "cardId": "yua-sakura",
        "weight": 30
      },
      {
        "cardId": "sera",
        "weight": 9
      },
      {
        "cardId": "lune",
        "weight": 1
      }
    ]
  },
  {
    "id": "founder",
    "name": "Founder Pack",
    "subtitle": "Exclusive Ren Founder commemorative pull",
    "costAc": 0,
    "slots": 1,
    "requirement": "Reach level 5 before 1 February 2027 UTC",
    "moon": false,
    "accent": "#ffd97d",
    "image": "/assets/aistudio/pack-founder_fb3e6bcd.webp",
    "entries": [
      {
        "cardId": "ren-founder",
        "weight": 100
      }
    ]
  },
  {
    "id": "moon",
    "name": "Moon Court Pack",
    "subtitle": "Earned levels 15, 45 & 95 · Moon Court exclusive",
    "costAc": 0,
    "slots": 3,
    "requirement": "Earned levels 15, 45 and 95",
    "moon": true,
    "accent": "#ff87b2",
    "image": "/assets/aistudio/pack-moon_f7affcf6.webp",
    "entries": [
      {
        "cardId": "nagi",
        "weight": 480000
      },
      {
        "cardId": "koharu",
        "weight": 280000
      },
      {
        "cardId": "daigo",
        "weight": 150000
      },
      {
        "cardId": "mizuki",
        "weight": 75000
      },
      {
        "cardId": "raku",
        "weight": 13000
      },
      {
        "cardId": "amara",
        "weight": 1600
      },
      {
        "cardId": "shion",
        "weight": 350
      },
      {
        "cardId": "eira",
        "weight": 49
      },
      {
        "cardId": "isen",
        "weight": 1
      }
    ]
  },
  {
    "id": "transcendent",
    "name": "Transcendent Pack",
    "subtitle": "Endgame Ascendants & Prestige Io",
    "costAc": 0,
    "slots": 3,
    "requirement": "Levels 200, 300 and 500",
    "moon": false,
    "accent": "#fff7bc",
    "image": "/assets/aistudio/pack-transcendent_e7ce0643.webp",
    "entries": [
      {
        "cardId": "sera",
        "weight": 5000
      },
      {
        "cardId": "lune",
        "weight": 3000
      },
      {
        "cardId": "vey",
        "weight": 1800
      },
      {
        "cardId": "io-prestige",
        "weight": 199
      },
      {
        "cardId": "io",
        "weight": 1
      }
    ]
  },
  {
    "id": "frost",
    "name": "Frozen Dynasty Pack",
    "subtitle": "16 characters of the Frozen Dynasty collection",
    "costAc": 0,
    "slots": 3,
    "requirement": "Earned global level 25",
    "moon": false,
    "accent": "#96e5ff",
    "image": "/assets/aistudio/pack-frost_43126ee5.webp",
    "entries": [
      {
        "cardId": "lumi",
        "weight": 260000
      },
      {
        "cardId": "toma",
        "weight": 210000
      },
      {
        "cardId": "mina",
        "weight": 170000
      },
      {
        "cardId": "borin",
        "weight": 120000
      },
      {
        "cardId": "yori",
        "weight": 90000
      },
      {
        "cardId": "sven",
        "weight": 65000
      },
      {
        "cardId": "neve",
        "weight": 42000
      },
      {
        "cardId": "fenna",
        "weight": 25000
      },
      {
        "cardId": "jin",
        "weight": 11000
      },
      {
        "cardId": "ursa",
        "weight": 4800
      },
      {
        "cardId": "haneul",
        "weight": 1600
      },
      {
        "cardId": "runa",
        "weight": 450
      },
      {
        "cardId": "akiro",
        "weight": 120
      },
      {
        "cardId": "kelan",
        "weight": 25
      },
      {
        "cardId": "sola",
        "weight": 4
      },
      {
        "cardId": "vael",
        "weight": 1
      }
    ]
  },
  {
    "id": "tide",
    "name": "Azure Isles Pack",
    "subtitle": "16 characters of the Azure Isles collection",
    "costAc": 0,
    "slots": 3,
    "requirement": "Earned global level 35",
    "moon": false,
    "accent": "#62d9df",
    "image": "/assets/aistudio/pack-tide_94aa8bea.webp",
    "entries": [
      {
        "cardId": "kai",
        "weight": 260000
      },
      {
        "cardId": "rin",
        "weight": 210000
      },
      {
        "cardId": "bran",
        "weight": 170000
      },
      {
        "cardId": "pico",
        "weight": 120000
      },
      {
        "cardId": "aoi",
        "weight": 90000
      },
      {
        "cardId": "nara",
        "weight": 65000
      },
      {
        "cardId": "pip",
        "weight": 42000
      },
      {
        "cardId": "maris",
        "weight": 25000
      },
      {
        "cardId": "irie",
        "weight": 11000
      },
      {
        "cardId": "garr",
        "weight": 4800
      },
      {
        "cardId": "lyra",
        "weight": 1600
      },
      {
        "cardId": "reef",
        "weight": 450
      },
      {
        "cardId": "seth",
        "weight": 120
      },
      {
        "cardId": "nami",
        "weight": 25
      },
      {
        "cardId": "marea",
        "weight": 4
      },
      {
        "cardId": "thal",
        "weight": 1
      }
    ]
  },
  {
    "id": "ember",
    "name": "Crimson Eclipse Pack",
    "subtitle": "16 characters of the Crimson Eclipse collection",
    "costAc": 0,
    "slots": 3,
    "requirement": "Earned global level 55",
    "moon": false,
    "accent": "#ff6e91",
    "image": "/assets/aistudio/pack-ember_0d84ec68.webp",
    "entries": [
      {
        "cardId": "suzu",
        "weight": 260000
      },
      {
        "cardId": "emi",
        "weight": 210000
      },
      {
        "cardId": "goro",
        "weight": 170000
      },
      {
        "cardId": "shu",
        "weight": 120000
      },
      {
        "cardId": "aya",
        "weight": 90000
      },
      {
        "cardId": "mei",
        "weight": 65000
      },
      {
        "cardId": "iwa",
        "weight": 42000
      },
      {
        "cardId": "zahra",
        "weight": 25000
      },
      {
        "cardId": "tori",
        "weight": 11000
      },
      {
        "cardId": "saya",
        "weight": 4800
      },
      {
        "cardId": "kenzo",
        "weight": 1600
      },
      {
        "cardId": "raiga",
        "weight": 450
      },
      {
        "cardId": "taro",
        "weight": 120
      },
      {
        "cardId": "yomi",
        "weight": 25
      },
      {
        "cardId": "akuma",
        "weight": 4
      },
      {
        "cardId": "hinata",
        "weight": 1
      }
    ]
  },
  {
    "id": "grove",
    "name": "Jade Rebellion Pack",
    "subtitle": "16 characters of the Jade Rebellion collection",
    "costAc": 0,
    "slots": 3,
    "requirement": "Earned global level 65",
    "moon": false,
    "accent": "#80dfbd",
    "image": "/assets/aistudio/pack-grove_69da23c2.webp",
    "entries": [
      {
        "cardId": "moss",
        "weight": 260000
      },
      {
        "cardId": "fia",
        "weight": 210000
      },
      {
        "cardId": "elio",
        "weight": 170000
      },
      {
        "cardId": "tull",
        "weight": 120000
      },
      {
        "cardId": "briar",
        "weight": 90000
      },
      {
        "cardId": "iris",
        "weight": 65000
      },
      {
        "cardId": "roa",
        "weight": 42000
      },
      {
        "cardId": "ash",
        "weight": 25000
      },
      {
        "cardId": "poppy",
        "weight": 11000
      },
      {
        "cardId": "pan",
        "weight": 4800
      },
      {
        "cardId": "delta",
        "weight": 1600
      },
      {
        "cardId": "idris",
        "weight": 450
      },
      {
        "cardId": "alba",
        "weight": 120
      },
      {
        "cardId": "lupin",
        "weight": 25
      },
      {
        "cardId": "papillon",
        "weight": 4
      },
      {
        "cardId": "sylva",
        "weight": 1
      }
    ]
  },
  {
    "id": "astral",
    "name": "Astral Order Pack",
    "subtitle": "16 characters of the Astral Order collection",
    "costAc": 0,
    "slots": 3,
    "requirement": "Earned global level 85",
    "moon": false,
    "accent": "#ffecc5",
    "image": "/assets/aistudio/pack-astral_db19e3e3.webp",
    "entries": [
      {
        "cardId": "leo",
        "weight": 260000
      },
      {
        "cardId": "mira",
        "weight": 210000
      },
      {
        "cardId": "orr",
        "weight": 170000
      },
      {
        "cardId": "vivi",
        "weight": 120000
      },
      {
        "cardId": "rosa",
        "weight": 90000
      },
      {
        "cardId": "alix",
        "weight": 65000
      },
      {
        "cardId": "sol",
        "weight": 42000
      },
      {
        "cardId": "iman",
        "weight": 25000
      },
      {
        "cardId": "nyx",
        "weight": 11000
      },
      {
        "cardId": "cael",
        "weight": 4800
      },
      {
        "cardId": "mau",
        "weight": 1600
      },
      {
        "cardId": "vesper",
        "weight": 450
      },
      {
        "cardId": "selene",
        "weight": 120
      },
      {
        "cardId": "altair",
        "weight": 25
      },
      {
        "cardId": "aura",
        "weight": 4
      },
      {
        "cardId": "umbra",
        "weight": 1
      }
    ]
  }
];

export const ALL_CARD_SOURCES: CrateDefinition[] = [...CRATES, ...MILESTONE_PACKS];

export interface DivisionDefinition {
  id: string;
  name: string;
  level: number;
  coins: number;
  badgeImage: string;
}

export const DIVISIONS: DivisionDefinition[] = [
  {
    "id": "rookie",
    "name": "Rookie",
    "level": 1,
    "coins": 0,
    "badgeImage": "/assets/aistudio/rank-rookie_7920ec98.webp"
  },
  {
    "id": "bronze",
    "name": "Bronze",
    "level": 5,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-bronze_97ba29a6.webp"
  },
  {
    "id": "silver",
    "name": "Silver",
    "level": 10,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-silver_7a322c72.webp"
  },
  {
    "id": "gold",
    "name": "Gold",
    "level": 20,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-gold_f2e854e8.webp"
  },
  {
    "id": "platinum",
    "name": "Platinum",
    "level": 35,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-platinum_4a3f862a.webp"
  },
  {
    "id": "diamond",
    "name": "Diamond",
    "level": 50,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-diamond_9c802958.webp"
  },
  {
    "id": "master",
    "name": "Master",
    "level": 75,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-master_cf4c5697.webp"
  },
  {
    "id": "grandmaster",
    "name": "Grandmaster",
    "level": 100,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-grandmaster_2dea55cf.webp"
  },
  {
    "id": "champion",
    "name": "Champion",
    "level": 150,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-champion_dcb77845.webp"
  },
  {
    "id": "legend",
    "name": "Legend",
    "level": 200,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-legend_a0eb9e4e.webp"
  },
  {
    "id": "mythic",
    "name": "Mythic",
    "level": 300,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-mythic_619958c8.webp"
  },
  {
    "id": "immortal",
    "name": "Immortal",
    "level": 500,
    "coins": 250,
    "badgeImage": "/assets/aistudio/rank-immortal_8d61fae4.webp"
  }
];

export interface BotCommandDefinition {
  cmd: string;
  name: string;
  category: string;
  access: string;
  desc: string;
  aliases: string[];
}

export const BOT_COMMANDS: BotCommandDefinition[] = [
  {
    "cmd": "/monthly",
    "name": "monthly",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Claim a monthly activity bonus.",
    "aliases": []
  },
  {
    "cmd": "/claim",
    "name": "claim",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Collect all eligible personal bonuses.",
    "aliases": []
  },
  {
    "cmd": "/wallet",
    "name": "wallet",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "See your private wallet and lifetime totals.",
    "aliases": []
  },
  {
    "cmd": "/economy stats",
    "name": "economy stats",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Inspect your private ledger.",
    "aliases": []
  },
  {
    "cmd": "/economy history",
    "name": "economy history",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Inspect your private ledger.",
    "aliases": []
  },
  {
    "cmd": "/crates shop",
    "name": "crates shop",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review exact odds and spend earned AC.",
    "aliases": []
  },
  {
    "cmd": "/crates buy <crate> [count]",
    "name": "crates buy",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review exact odds and spend earned AC.",
    "aliases": []
  },
  {
    "cmd": "/crates inventory",
    "name": "crates inventory",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review exact odds and spend earned AC.",
    "aliases": []
  },
  {
    "cmd": "/crates open <crate>",
    "name": "crates open",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review exact odds and spend earned AC.",
    "aliases": []
  },
  {
    "cmd": "/crates info <crate>",
    "name": "crates info",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review exact odds and spend earned AC.",
    "aliases": []
  },
  {
    "cmd": "/crates odds <crate>",
    "name": "crates odds",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review exact odds and spend earned AC.",
    "aliases": []
  },
  {
    "cmd": "/crates history",
    "name": "crates history",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review exact odds and spend earned AC.",
    "aliases": []
  },
  {
    "cmd": "/book view [collection]",
    "name": "book view",
    "category": "Player Hub",
    "access": "Member",
    "desc": "Complete collection chapters for rewards.",
    "aliases": []
  },
  {
    "cmd": "/book claim <collection>",
    "name": "book claim",
    "category": "Player Hub",
    "access": "Member",
    "desc": "Complete collection chapters for rewards.",
    "aliases": []
  },
  {
    "cmd": "/hub",
    "name": "hub",
    "category": "Player Hub",
    "access": "Member",
    "desc": "Open your player hub.",
    "aliases": []
  },
  {
    "cmd": "/start",
    "name": "start",
    "category": "Player Hub",
    "access": "Member",
    "desc": "Learn AscendX in ten steps.",
    "aliases": []
  },
  {
    "cmd": "/progress",
    "name": "progress",
    "category": "Player Hub",
    "access": "Member",
    "desc": "Check your next earned milestone and rank.",
    "aliases": []
  },
  {
    "cmd": "/passport",
    "name": "passport",
    "category": "Player Hub",
    "access": "Member",
    "desc": "View your adventure passport.",
    "aliases": []
  },
  {
    "cmd": "/museum",
    "name": "museum",
    "category": "Player Hub",
    "access": "Member",
    "desc": "Explore historical issuance records.",
    "aliases": []
  },
  {
    "cmd": "/friend request <user>",
    "name": "friend request",
    "category": "Social",
    "access": "Member",
    "desc": "Manage mutual friendships.",
    "aliases": []
  },
  {
    "cmd": "/friend accept <user>",
    "name": "friend accept",
    "category": "Social",
    "access": "Member",
    "desc": "Manage mutual friendships.",
    "aliases": []
  },
  {
    "cmd": "/friend remove <user>",
    "name": "friend remove",
    "category": "Social",
    "access": "Member",
    "desc": "Manage mutual friendships.",
    "aliases": []
  },
  {
    "cmd": "/friend list",
    "name": "friend list",
    "category": "Social",
    "access": "Member",
    "desc": "Manage mutual friendships.",
    "aliases": []
  },
  {
    "cmd": "/friend leaderboard",
    "name": "friend leaderboard",
    "category": "Social",
    "access": "Member",
    "desc": "Manage mutual friendships.",
    "aliases": []
  },
  {
    "cmd": "/rep give <user>",
    "name": "rep give",
    "category": "Social",
    "access": "Member",
    "desc": "Give appreciation without XP or coin rewards.",
    "aliases": []
  },
  {
    "cmd": "/rep profile [user]",
    "name": "rep profile",
    "category": "Social",
    "access": "Member",
    "desc": "Give appreciation without XP or coin rewards.",
    "aliases": []
  },
  {
    "cmd": "/goals add <metric> <target>",
    "name": "goals add",
    "category": "Social",
    "access": "Member",
    "desc": "Track a private progression target.",
    "aliases": []
  },
  {
    "cmd": "/goals view",
    "name": "goals view",
    "category": "Social",
    "access": "Member",
    "desc": "Track a private progression target.",
    "aliases": []
  },
  {
    "cmd": "/goals progress",
    "name": "goals progress",
    "category": "Social",
    "access": "Member",
    "desc": "Track a private progression target.",
    "aliases": []
  },
  {
    "cmd": "/goals remove",
    "name": "goals remove",
    "category": "Social",
    "access": "Member",
    "desc": "Track a private progression target.",
    "aliases": []
  },
  {
    "cmd": "/birthday set <date> [publish]",
    "name": "birthday set",
    "category": "Social",
    "access": "Member",
    "desc": "Set a month and day. Public greetings require opt-in.",
    "aliases": []
  },
  {
    "cmd": "/birthday view",
    "name": "birthday view",
    "category": "Social",
    "access": "Member",
    "desc": "Set a month and day. Public greetings require opt-in.",
    "aliases": []
  },
  {
    "cmd": "/birthday remove",
    "name": "birthday remove",
    "category": "Social",
    "access": "Member",
    "desc": "Set a month and day. Public greetings require opt-in.",
    "aliases": []
  },
  {
    "cmd": "/birthday channel <channel>",
    "name": "birthday channel",
    "category": "Social",
    "access": "Manage Server",
    "desc": "Set a month and day. Public greetings require opt-in.",
    "aliases": []
  },
  {
    "cmd": "/welcome channel <channel>",
    "name": "welcome channel",
    "category": "Community Tools",
    "access": "Manage Server",
    "desc": "Configure welcome messages for this server.",
    "aliases": []
  },
  {
    "cmd": "/welcome preview",
    "name": "welcome preview",
    "category": "Community Tools",
    "access": "Manage Server",
    "desc": "Configure welcome messages for this server.",
    "aliases": []
  },
  {
    "cmd": "/welcome message <value>",
    "name": "welcome message",
    "category": "Community Tools",
    "access": "Manage Server",
    "desc": "Configure welcome messages for this server.",
    "aliases": []
  },
  {
    "cmd": "/welcome enable",
    "name": "welcome enable",
    "category": "Community Tools",
    "access": "Manage Server",
    "desc": "Configure welcome messages for this server.",
    "aliases": []
  },
  {
    "cmd": "/welcome disable",
    "name": "welcome disable",
    "category": "Community Tools",
    "access": "Manage Server",
    "desc": "Configure welcome messages for this server.",
    "aliases": []
  },
  {
    "cmd": "/poll <hours> <multiple> <value>",
    "name": "poll",
    "category": "Community Tools",
    "access": "Manage Server",
    "desc": "Post a native poll. Separate the question and choices with |.",
    "aliases": []
  },
  {
    "cmd": "/giveaway <channel> <hours> <winners> [role] [value]",
    "name": "giveaway",
    "category": "Community Tools",
    "access": "Manage Server",
    "desc": "Host a free community recognition draw.",
    "aliases": []
  },
  {
    "cmd": "/remind create <minutes> <value>",
    "name": "remind create",
    "category": "Social",
    "access": "Member",
    "desc": "Schedule a private reminder in minutes.",
    "aliases": []
  },
  {
    "cmd": "/remind list",
    "name": "remind list",
    "category": "Social",
    "access": "Member",
    "desc": "Schedule a private reminder in minutes.",
    "aliases": []
  },
  {
    "cmd": "/remind cancel <id>",
    "name": "remind cancel",
    "category": "Social",
    "access": "Member",
    "desc": "Schedule a private reminder in minutes.",
    "aliases": []
  },
  {
    "cmd": "/game guess",
    "name": "game guess",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Play a friendly game without wagers.",
    "aliases": []
  },
  {
    "cmd": "/game trivia",
    "name": "game trivia",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Play a friendly game without wagers.",
    "aliases": []
  },
  {
    "cmd": "/game tic <user>",
    "name": "game tic",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Play a friendly game without wagers.",
    "aliases": []
  },
  {
    "cmd": "/game rps <user>",
    "name": "game rps",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Play a friendly game without wagers.",
    "aliases": []
  },
  {
    "cmd": "/game number",
    "name": "game number",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Play a friendly game without wagers.",
    "aliases": []
  },
  {
    "cmd": "/hug [user]",
    "name": "hug",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a hug reaction.",
    "aliases": []
  },
  {
    "cmd": "/pat [user]",
    "name": "pat",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a pat reaction.",
    "aliases": []
  },
  {
    "cmd": "/highfive [user]",
    "name": "highfive",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a highfive reaction.",
    "aliases": []
  },
  {
    "cmd": "/wave [user]",
    "name": "wave",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a wave reaction.",
    "aliases": []
  },
  {
    "cmd": "/poke [user]",
    "name": "poke",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a poke reaction.",
    "aliases": []
  },
  {
    "cmd": "/cheer [user]",
    "name": "cheer",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a cheer reaction.",
    "aliases": []
  },
  {
    "cmd": "/dance [user]",
    "name": "dance",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a dance reaction.",
    "aliases": []
  },
  {
    "cmd": "/blush [user]",
    "name": "blush",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a blush reaction.",
    "aliases": []
  },
  {
    "cmd": "/laugh [user]",
    "name": "laugh",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a laugh reaction.",
    "aliases": []
  },
  {
    "cmd": "/cry [user]",
    "name": "cry",
    "category": "Reactions",
    "access": "Member",
    "desc": "Send a cry reaction.",
    "aliases": []
  },
  {
    "cmd": "/fortune",
    "name": "fortune",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Receive a fictional fortune.",
    "aliases": []
  },
  {
    "cmd": "/character",
    "name": "character",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Meet your anime counterpart.",
    "aliases": []
  },
  {
    "cmd": "/match <user>",
    "name": "match",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Fictional compatibility for fun.",
    "aliases": []
  },
  {
    "cmd": "/8ball <value>",
    "name": "8ball",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Ask a fictional oracle.",
    "aliases": []
  },
  {
    "cmd": "/roll [sides]",
    "name": "roll",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Roll a die for fun.",
    "aliases": []
  },
  {
    "cmd": "/coinflip",
    "name": "coinflip",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Flip a coin for fun.",
    "aliases": []
  },
  {
    "cmd": "/choose <value>",
    "name": "choose",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Choose between options separated by |.",
    "aliases": []
  },
  {
    "cmd": "/random [limit]",
    "name": "random",
    "category": "Entertainment",
    "access": "Member",
    "desc": "Choose a random integer from 1 to a limit.",
    "aliases": []
  },
  {
    "cmd": "/language personal <value>",
    "name": "language personal",
    "category": "Ascension",
    "access": "Member",
    "desc": "Choose en, es, hi or auto. Spanish and Hindi are partial previews.",
    "aliases": []
  },
  {
    "cmd": "/language server <value>",
    "name": "language server",
    "category": "Ascension",
    "access": "Manage Server",
    "desc": "Choose en, es, hi or auto. Spanish and Hindi are partial previews.",
    "aliases": []
  },
  {
    "cmd": "/language view",
    "name": "language view",
    "category": "Ascension",
    "access": "Member",
    "desc": "Choose en, es, hi or auto. Spanish and Hindi are partial previews.",
    "aliases": []
  },
  {
    "cmd": "/clan create <value>",
    "name": "clan create",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan join <value>",
    "name": "clan join",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan leave",
    "name": "clan leave",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan invite <user>",
    "name": "clan invite",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan info",
    "name": "clan info",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan members",
    "name": "clan members",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan leaderboard",
    "name": "clan leaderboard",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan transfer <user>",
    "name": "clan transfer",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan promote <user>",
    "name": "clan promote",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/clan demote <user>",
    "name": "clan demote",
    "category": "Ascension",
    "access": "Member",
    "desc": "Build a cross-server clan.",
    "aliases": []
  },
  {
    "cmd": "/rival request <user>",
    "name": "rival request",
    "category": "Ascension",
    "access": "Member",
    "desc": "Start a friendly rivalry by mutual consent.",
    "aliases": []
  },
  {
    "cmd": "/rival accept <user>",
    "name": "rival accept",
    "category": "Ascension",
    "access": "Member",
    "desc": "Start a friendly rivalry by mutual consent.",
    "aliases": []
  },
  {
    "cmd": "/rival compare <user>",
    "name": "rival compare",
    "category": "Ascension",
    "access": "Member",
    "desc": "Start a friendly rivalry by mutual consent.",
    "aliases": []
  },
  {
    "cmd": "/rival remove <user>",
    "name": "rival remove",
    "category": "Ascension",
    "access": "Member",
    "desc": "Start a friendly rivalry by mutual consent.",
    "aliases": []
  },
  {
    "cmd": "/server profile",
    "name": "server profile",
    "category": "Ascension",
    "access": "Member",
    "desc": "View global server standings or your server profile.",
    "aliases": []
  },
  {
    "cmd": "/server leaderboard [value]",
    "name": "server leaderboard",
    "category": "Ascension",
    "access": "Member",
    "desc": "View global server standings or your server profile.",
    "aliases": [
      "serverlb",
      "serverleaderboard"
    ]
  },
  {
    "cmd": "/server customize <value>",
    "name": "server customize",
    "category": "Ascension",
    "access": "Manage Server",
    "desc": "View global server standings or your server profile.",
    "aliases": []
  },
  {
    "cmd": "/battle register",
    "name": "battle register",
    "category": "Ascension",
    "access": "Manage Server",
    "desc": "Monthly server competitions.",
    "aliases": []
  },
  {
    "cmd": "/battle status",
    "name": "battle status",
    "category": "Ascension",
    "access": "Member",
    "desc": "Monthly server competitions.",
    "aliases": []
  },
  {
    "cmd": "/battle rules",
    "name": "battle rules",
    "category": "Ascension",
    "access": "Member",
    "desc": "Monthly server competitions.",
    "aliases": []
  },
  {
    "cmd": "/battle leaderboard",
    "name": "battle leaderboard",
    "category": "Ascension",
    "access": "Member",
    "desc": "Monthly server competitions.",
    "aliases": []
  },
  {
    "cmd": "/battle rewards [value]",
    "name": "battle rewards",
    "category": "Ascension",
    "access": "Member",
    "desc": "Monthly server competitions.",
    "aliases": []
  },
  {
    "cmd": "/quests daily",
    "name": "quests daily",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests weekly",
    "name": "quests weekly",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests monthly",
    "name": "quests monthly",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests seasonal",
    "name": "quests seasonal",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests claim",
    "name": "quests claim",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests history",
    "name": "quests history",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests community",
    "name": "quests community",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests clan",
    "name": "quests clan",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/quests rewards <value>",
    "name": "quests rewards",
    "category": "Ascension",
    "access": "Member",
    "desc": "Work toward shared monthly goals.",
    "aliases": []
  },
  {
    "cmd": "/raid status",
    "name": "raid status",
    "category": "Ascension",
    "access": "Member",
    "desc": "Face the Ninth Bell together.",
    "aliases": []
  },
  {
    "cmd": "/raid history",
    "name": "raid history",
    "category": "Ascension",
    "access": "Member",
    "desc": "Face the Ninth Bell together.",
    "aliases": []
  },
  {
    "cmd": "/raid leaderboard",
    "name": "raid leaderboard",
    "category": "Ascension",
    "access": "Member",
    "desc": "Face the Ninth Bell together.",
    "aliases": []
  },
  {
    "cmd": "/raid rewards [value]",
    "name": "raid rewards",
    "category": "Ascension",
    "access": "Member",
    "desc": "Face the Ninth Bell together.",
    "aliases": []
  },
  {
    "cmd": "/halloffame history",
    "name": "halloffame history",
    "category": "Ascension",
    "access": "Member",
    "desc": "View verified historical milestones.",
    "aliases": []
  },
  {
    "cmd": "/activity heatmap [value]",
    "name": "activity heatmap",
    "category": "Ascension",
    "access": "Member",
    "desc": "Private activity calendar.",
    "aliases": []
  },
  {
    "cmd": "/rewind monthly [value]",
    "name": "rewind monthly",
    "category": "Ascension",
    "access": "Member",
    "desc": "View personal UTC recaps.",
    "aliases": []
  },
  {
    "cmd": "/rewind yearly [value]",
    "name": "rewind yearly",
    "category": "Ascension",
    "access": "Member",
    "desc": "View personal UTC recaps.",
    "aliases": []
  },
  {
    "cmd": "/craft recipes",
    "name": "craft recipes",
    "category": "Ascension",
    "access": "Member",
    "desc": "Craft a guaranteed Crane Festival Yua.",
    "aliases": []
  },
  {
    "cmd": "/craft preview",
    "name": "craft preview",
    "category": "Ascension",
    "access": "Member",
    "desc": "Craft a guaranteed Crane Festival Yua.",
    "aliases": []
  },
  {
    "cmd": "/craft history",
    "name": "craft history",
    "category": "Ascension",
    "access": "Member",
    "desc": "Craft a guaranteed Crane Festival Yua.",
    "aliases": []
  },
  {
    "cmd": "/wishlist add <value>",
    "name": "wishlist add",
    "category": "Ascension",
    "access": "Member",
    "desc": "Save favourite editions and check availability.",
    "aliases": []
  },
  {
    "cmd": "/wishlist remove <value>",
    "name": "wishlist remove",
    "category": "Ascension",
    "access": "Member",
    "desc": "Save favourite editions and check availability.",
    "aliases": []
  },
  {
    "cmd": "/wishlist favourite <value>",
    "name": "wishlist favourite",
    "category": "Ascension",
    "access": "Member",
    "desc": "Save favourite editions and check availability.",
    "aliases": []
  },
  {
    "cmd": "/wishlist view [value]",
    "name": "wishlist view",
    "category": "Ascension",
    "access": "Member",
    "desc": "Save favourite editions and check availability.",
    "aliases": []
  },
  {
    "cmd": "/lore universe",
    "name": "lore universe",
    "category": "Ascension",
    "access": "Member",
    "desc": "Read the Ninth Bell chronicles.",
    "aliases": []
  },
  {
    "cmd": "/lore character <value>",
    "name": "lore character",
    "category": "Ascension",
    "access": "Member",
    "desc": "Read the Ninth Bell chronicles.",
    "aliases": []
  },
  {
    "cmd": "/lore faction <value>",
    "name": "lore faction",
    "category": "Ascension",
    "access": "Member",
    "desc": "Read the Ninth Bell chronicles.",
    "aliases": []
  },
  {
    "cmd": "/lore chapter",
    "name": "lore chapter",
    "category": "Ascension",
    "access": "Member",
    "desc": "Read the Ninth Bell chronicles.",
    "aliases": []
  },
  {
    "cmd": "/album list",
    "name": "album list",
    "category": "Ascension",
    "access": "Member",
    "desc": "Organize your copies into albums.",
    "aliases": []
  },
  {
    "cmd": "/album create <value>",
    "name": "album create",
    "category": "Ascension",
    "access": "Member",
    "desc": "Organize your copies into albums.",
    "aliases": []
  },
  {
    "cmd": "/album add <value>",
    "name": "album add",
    "category": "Ascension",
    "access": "Member",
    "desc": "Organize your copies into albums.",
    "aliases": []
  },
  {
    "cmd": "/album remove <value>",
    "name": "album remove",
    "category": "Ascension",
    "access": "Member",
    "desc": "Organize your copies into albums.",
    "aliases": []
  },
  {
    "cmd": "/album edit <value>",
    "name": "album edit",
    "category": "Ascension",
    "access": "Member",
    "desc": "Organize your copies into albums.",
    "aliases": []
  },
  {
    "cmd": "/album visibility <value>",
    "name": "album visibility",
    "category": "Ascension",
    "access": "Member",
    "desc": "Organize your copies into albums.",
    "aliases": []
  },
  {
    "cmd": "/album view <value> [user]",
    "name": "album view",
    "category": "Ascension",
    "access": "Member",
    "desc": "Organize your copies into albums.",
    "aliases": []
  },
  {
    "cmd": "/showcase add <value>",
    "name": "showcase add",
    "category": "Ascension",
    "access": "Member",
    "desc": "Arrange a three-card gallery.",
    "aliases": []
  },
  {
    "cmd": "/showcase remove <value>",
    "name": "showcase remove",
    "category": "Ascension",
    "access": "Member",
    "desc": "Arrange a three-card gallery.",
    "aliases": []
  },
  {
    "cmd": "/showcase edit <value>",
    "name": "showcase edit",
    "category": "Ascension",
    "access": "Member",
    "desc": "Arrange a three-card gallery.",
    "aliases": []
  },
  {
    "cmd": "/showcase visibility <value>",
    "name": "showcase visibility",
    "category": "Ascension",
    "access": "Member",
    "desc": "Arrange a three-card gallery.",
    "aliases": []
  },
  {
    "cmd": "/showcase view [user]",
    "name": "showcase view",
    "category": "Ascension",
    "access": "Member",
    "desc": "Arrange a three-card gallery.",
    "aliases": []
  },
  {
    "cmd": "/trade request <user>",
    "name": "trade request",
    "category": "Ascension",
    "access": "Member",
    "desc": "Review one-for-one exchanges. Opt in under /preferences.",
    "aliases": []
  },
  {
    "cmd": "/trade accept <value>",
    "name": "trade accept",
    "category": "Ascension",
    "access": "Member",
    "desc": "Review one-for-one exchanges. Opt in under /preferences.",
    "aliases": []
  },
  {
    "cmd": "/trade offer <value>",
    "name": "trade offer",
    "category": "Ascension",
    "access": "Member",
    "desc": "Review one-for-one exchanges. Opt in under /preferences.",
    "aliases": []
  },
  {
    "cmd": "/trade cancel <value>",
    "name": "trade cancel",
    "category": "Ascension",
    "access": "Member",
    "desc": "Review one-for-one exchanges. Opt in under /preferences.",
    "aliases": []
  },
  {
    "cmd": "/trade view <value>",
    "name": "trade view",
    "category": "Ascension",
    "access": "Member",
    "desc": "Review one-for-one exchanges. Opt in under /preferences.",
    "aliases": []
  },
  {
    "cmd": "/trade history",
    "name": "trade history",
    "category": "Ascension",
    "access": "Member",
    "desc": "Review one-for-one exchanges. Opt in under /preferences.",
    "aliases": []
  },
  {
    "cmd": "/trade report <value>",
    "name": "trade report",
    "category": "Ascension",
    "access": "Member",
    "desc": "Review one-for-one exchanges. Opt in under /preferences.",
    "aliases": []
  },
  {
    "cmd": "/levelroles list",
    "name": "levelroles list",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles add <level> <role>",
    "name": "levelroles add",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles edit <level> <role>",
    "name": "levelroles edit",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles remove <level>",
    "name": "levelroles remove",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles mode <mode>",
    "name": "levelroles mode",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles sync",
    "name": "levelroles sync",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles preview <level>",
    "name": "levelroles preview",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles reset",
    "name": "levelroles reset",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/levelroles settings <retain>",
    "name": "levelroles settings",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Set local level roles, retention and assignment mode.",
    "aliases": []
  },
  {
    "cmd": "/customcommand create <key> <value>",
    "name": "customcommand create",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/customcommand edit <key> <value>",
    "name": "customcommand edit",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/customcommand delete <key>",
    "name": "customcommand delete",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/customcommand list",
    "name": "customcommand list",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/customcommand preview <key> [value]",
    "name": "customcommand preview",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/customcommand enable <key>",
    "name": "customcommand enable",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/customcommand disable <key>",
    "name": "customcommand disable",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/customcommand permissions <key> <seconds> [role] [channel]",
    "name": "customcommand permissions",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Preview server replies or edit text, colours and permissions.",
    "aliases": []
  },
  {
    "cmd": "/aliases add <key> <value>",
    "name": "aliases add",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Manage local shortcuts for public commands.",
    "aliases": []
  },
  {
    "cmd": "/aliases remove <key>",
    "name": "aliases remove",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Manage local shortcuts for public commands.",
    "aliases": []
  },
  {
    "cmd": "/aliases list",
    "name": "aliases list",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Manage local shortcuts for public commands.",
    "aliases": []
  },
  {
    "cmd": "/commandsettings set <key> <seconds> [role] [channel]",
    "name": "commandsettings set",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set local cooldowns and restrictions.",
    "aliases": []
  },
  {
    "cmd": "/commandsettings reset <key>",
    "name": "commandsettings reset",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set local cooldowns and restrictions.",
    "aliases": []
  },
  {
    "cmd": "/commandsettings list",
    "name": "commandsettings list",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set local cooldowns and restrictions.",
    "aliases": []
  },
  {
    "cmd": "/commandsettings enable <key>",
    "name": "commandsettings enable",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set local cooldowns and restrictions.",
    "aliases": []
  },
  {
    "cmd": "/commandsettings disable <key>",
    "name": "commandsettings disable",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set local cooldowns and restrictions.",
    "aliases": []
  },
  {
    "cmd": "/prefix view",
    "name": "prefix view",
    "category": "Getting Started",
    "access": "Member",
    "desc": "View or manage this server’s command prefix.",
    "aliases": []
  },
  {
    "cmd": "/prefix set <prefix>",
    "name": "prefix set",
    "category": "Getting Started",
    "access": "Manage Server",
    "desc": "View or manage this server’s command prefix.",
    "aliases": []
  },
  {
    "cmd": "/prefix reset",
    "name": "prefix reset",
    "category": "Getting Started",
    "access": "Manage Server",
    "desc": "View or manage this server’s command prefix.",
    "aliases": []
  },
  {
    "cmd": "/cards evolve <card>",
    "name": "cards evolve",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards lineage <card>",
    "name": "cards lineage",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards collection [user] [edition]",
    "name": "cards collection",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": [
      "col"
    ]
  },
  {
    "cmd": "/cards index",
    "name": "cards index",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards sets",
    "name": "cards sets",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards inspect <card>",
    "name": "cards inspect",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards showcase <card>",
    "name": "cards showcase",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards banner <card>",
    "name": "cards banner",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards background <card>",
    "name": "cards background",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards clear",
    "name": "cards clear",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards rarest [user]",
    "name": "cards rarest",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards circulation <card>",
    "name": "cards circulation",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards compare <user>",
    "name": "cards compare",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards leaderboard [metric] [scope]",
    "name": "cards leaderboard",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards lock <card>",
    "name": "cards lock",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards unlock <card>",
    "name": "cards unlock",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/cards recycle <card>",
    "name": "cards recycle",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Collect, inspect and equip cards across seven collections.",
    "aliases": []
  },
  {
    "cmd": "/packs inventory",
    "name": "packs inventory",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Check earned packs, exact odds and opening history.",
    "aliases": [
      "pack"
    ]
  },
  {
    "cmd": "/packs info <pack>",
    "name": "packs info",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Check earned packs, exact odds and opening history.",
    "aliases": []
  },
  {
    "cmd": "/packs open <pack> [count]",
    "name": "packs open",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Check earned packs, exact odds and opening history.",
    "aliases": [
      "open"
    ]
  },
  {
    "cmd": "/packs history",
    "name": "packs history",
    "category": "Cards & Packs",
    "access": "Member",
    "desc": "Check earned packs, exact odds and opening history.",
    "aliases": []
  },
  {
    "cmd": "/profile [action] [user]",
    "name": "profile",
    "category": "Getting Started",
    "access": "Member",
    "desc": "View your profile or another member’s card.",
    "aliases": [
      "p"
    ]
  },
  {
    "cmd": "/rank [user] [scope]",
    "name": "rank",
    "category": "Profiles & Rankings",
    "access": "Member",
    "desc": "Check a level, rank tier and position.",
    "aliases": [
      "r"
    ]
  },
  {
    "cmd": "/stats [user] [scope] [category]",
    "name": "stats",
    "category": "Activity & Progression",
    "access": "Member",
    "desc": "See progress by activity.",
    "aliases": []
  },
  {
    "cmd": "/leaderboard [scope] [category] [period]",
    "name": "leaderboard",
    "category": "Profiles & Rankings",
    "access": "Member",
    "desc": "Browse players or use /leaderboard scope:servers for global server ranks.",
    "aliases": [
      "lb",
      "top"
    ]
  },
  {
    "cmd": "/compare <user>",
    "name": "compare",
    "category": "Profiles & Rankings",
    "access": "Member",
    "desc": "Compare lifetime XP with another player.",
    "aliases": []
  },
  {
    "cmd": "/achievements [user]",
    "name": "achievements",
    "category": "Achievements",
    "access": "Member",
    "desc": "Review badges and progress.",
    "aliases": [
      "ach"
    ]
  },
  {
    "cmd": "/balance",
    "name": "balance",
    "category": "Economy & Shop",
    "access": "Member",
    "desc": "See your private Ascend Coins balance.",
    "aliases": [
      "bal"
    ]
  },
  {
    "cmd": "/daily",
    "name": "daily",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Collect your daily allowance.",
    "aliases": []
  },
  {
    "cmd": "/weekly",
    "name": "weekly",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Claim your bonus after a weekly challenge.",
    "aliases": []
  },
  {
    "cmd": "/shop",
    "name": "shop",
    "category": "Cosmetics",
    "access": "Member",
    "desc": "Preview cosmetics before buying.",
    "aliases": []
  },
  {
    "cmd": "/inventory",
    "name": "inventory",
    "category": "Cosmetics",
    "access": "Member",
    "desc": "See the items you own.",
    "aliases": [
      "inv"
    ]
  },
  {
    "cmd": "/buy <item>",
    "name": "buy",
    "category": "Cosmetics",
    "access": "Member",
    "desc": "Purchase a cosmetic with Ascend Coins.",
    "aliases": []
  },
  {
    "cmd": "/equip <item>",
    "name": "equip",
    "category": "Cosmetics",
    "access": "Member",
    "desc": "Wear an item from your collection.",
    "aliases": []
  },
  {
    "cmd": "/unequip <item>",
    "name": "unequip",
    "category": "Cosmetics",
    "access": "Member",
    "desc": "Remove an equipped item.",
    "aliases": []
  },
  {
    "cmd": "/customize",
    "name": "customize",
    "category": "Cosmetics",
    "access": "Member",
    "desc": "Profile Studio · Preview owned gear, effects and cards before saving.",
    "aliases": [
      "studio",
      "custom"
    ]
  },
  {
    "cmd": "/transactions",
    "name": "transactions",
    "category": "Economy & Shop",
    "access": "Member",
    "desc": "Review recent coin activity.",
    "aliases": []
  },
  {
    "cmd": "/season [name]",
    "name": "season",
    "category": "Profiles & Rankings",
    "access": "Member",
    "desc": "View a current or past season.",
    "aliases": []
  },
  {
    "cmd": "/challenges",
    "name": "challenges",
    "category": "Activity & Progression",
    "access": "Member",
    "desc": "Track daily and weekly goals.",
    "aliases": []
  },
  {
    "cmd": "/prestige",
    "name": "prestige",
    "category": "Profiles & Rankings",
    "access": "Member",
    "desc": "Check eligibility and confirm prestige.",
    "aliases": []
  },
  {
    "cmd": "/rewards view",
    "name": "rewards view",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review upcoming and available rewards.",
    "aliases": []
  },
  {
    "cmd": "/rewards claim",
    "name": "rewards claim",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review upcoming and available rewards.",
    "aliases": []
  },
  {
    "cmd": "/rewards history",
    "name": "rewards history",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review upcoming and available rewards.",
    "aliases": []
  },
  {
    "cmd": "/rewards upcoming",
    "name": "rewards upcoming",
    "category": "Rewards & Crates",
    "access": "Member",
    "desc": "Review upcoming and available rewards.",
    "aliases": []
  },
  {
    "cmd": "/setup",
    "name": "setup",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Configure your community.",
    "aliases": []
  },
  {
    "cmd": "/settings",
    "name": "settings",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Change activity rules and features.",
    "aliases": []
  },
  {
    "cmd": "/xp add <user> <amount> [category]",
    "name": "xp add",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Manage local XP.",
    "aliases": []
  },
  {
    "cmd": "/xp remove <user> <amount> [category]",
    "name": "xp remove",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Manage local XP.",
    "aliases": []
  },
  {
    "cmd": "/xp reset <user>",
    "name": "xp reset",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Manage local XP.",
    "aliases": []
  },
  {
    "cmd": "/xp multiplier <value> [role]",
    "name": "xp multiplier",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Manage local XP.",
    "aliases": []
  },
  {
    "cmd": "/ignore channel <channel>",
    "name": "ignore channel",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Toggle a channel or role exclusion.",
    "aliases": []
  },
  {
    "cmd": "/ignore role <role>",
    "name": "ignore role",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Toggle a channel or role exclusion.",
    "aliases": []
  },
  {
    "cmd": "/role-reward add <role> <level>",
    "name": "role-reward add",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Link a role to a level.",
    "aliases": []
  },
  {
    "cmd": "/role-reward remove <role>",
    "name": "role-reward remove",
    "category": "Server Administration",
    "access": "Manage Server + role checks",
    "desc": "Link a role to a level.",
    "aliases": []
  },
  {
    "cmd": "/levelup settings",
    "name": "levelup settings",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set an announcement channel and message.",
    "aliases": []
  },
  {
    "cmd": "/levelup channel <mode> [channel]",
    "name": "levelup channel",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set an announcement channel and message.",
    "aliases": []
  },
  {
    "cmd": "/levelup enable",
    "name": "levelup enable",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set an announcement channel and message.",
    "aliases": []
  },
  {
    "cmd": "/levelup disable",
    "name": "levelup disable",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set an announcement channel and message.",
    "aliases": []
  },
  {
    "cmd": "/levelup message <value>",
    "name": "levelup message",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set an announcement channel and message.",
    "aliases": []
  },
  {
    "cmd": "/levelup preview [value]",
    "name": "levelup preview",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set an announcement channel and message.",
    "aliases": []
  },
  {
    "cmd": "/levelup policy <minimum> <milestones>",
    "name": "levelup policy",
    "category": "Server Administration",
    "access": "Manage Server",
    "desc": "Set an announcement channel and message.",
    "aliases": []
  },
  {
    "cmd": "/info feature",
    "name": "info feature",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info crates",
    "name": "info crates",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info levels",
    "name": "info levels",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info profile",
    "name": "info profile",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info website",
    "name": "info website",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info levelroles",
    "name": "info levelroles",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info effects",
    "name": "info effects",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info customization",
    "name": "info customization",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info customcommands",
    "name": "info customcommands",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info rewards",
    "name": "info rewards",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info mutations",
    "name": "info mutations",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info bot",
    "name": "info bot",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info command <command>",
    "name": "info command",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info user [user]",
    "name": "info user",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info server",
    "name": "info server",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info ranks",
    "name": "info ranks",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info xp",
    "name": "info xp",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info economy",
    "name": "info economy",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info season",
    "name": "info season",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info privacy",
    "name": "info privacy",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info updates",
    "name": "info updates",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info cards",
    "name": "info cards",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info packs",
    "name": "info packs",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info rarity",
    "name": "info rarity",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/info collection",
    "name": "info collection",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Learn about AscendX and its progression rules.",
    "aliases": []
  },
  {
    "cmd": "/preferences",
    "name": "preferences",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Choose what to share and which updates to receive.",
    "aliases": []
  },
  {
    "cmd": "/help [command]",
    "name": "help",
    "category": "Getting Started",
    "access": "Member",
    "desc": "Explore AscendX commands.",
    "aliases": [
      "h"
    ]
  },
  {
    "cmd": "/about",
    "name": "about",
    "category": "Getting Started",
    "access": "Member",
    "desc": "Meet AscendX and its developer.",
    "aliases": []
  },
  {
    "cmd": "/ping",
    "name": "ping",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Check the gateway response time.",
    "aliases": []
  },
  {
    "cmd": "/invite",
    "name": "invite",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Add AscendX to a server.",
    "aliases": []
  },
  {
    "cmd": "/support",
    "name": "support",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Find help for your community.",
    "aliases": []
  },
  {
    "cmd": "/privacy",
    "name": "privacy",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Choose coin visibility and reward notifications.",
    "aliases": []
  },
  {
    "cmd": "/data export",
    "name": "data export",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Export your data or request deletion.",
    "aliases": []
  },
  {
    "cmd": "/data delete",
    "name": "data delete",
    "category": "Utilities & Privacy",
    "access": "Member",
    "desc": "Export your data or request deletion.",
    "aliases": []
  }
];

export const SHOP_COSMETICS = [
  {
    "id": "pulse-banner",
    "price": 2500,
    "slot": "banner"
  },
  {
    "id": "pulse-background",
    "price": 2500,
    "slot": "background"
  },
  {
    "id": "pulse-accent",
    "price": 2500,
    "slot": "accent"
  },
  {
    "id": "pulse-frame",
    "price": 2500,
    "slot": "frame"
  },
  {
    "id": "pulse-title",
    "price": 2500,
    "slot": "title"
  },
  {
    "id": "pulse-badge",
    "price": 2500,
    "slot": "badge"
  },
  {
    "id": "pulse-bar",
    "price": 2500,
    "slot": "bar"
  },
  {
    "id": "pulse-theme",
    "price": 2500,
    "slot": "theme"
  },
  {
    "id": "frost-banner",
    "price": 5000,
    "slot": "banner"
  },
  {
    "id": "frost-background",
    "price": 5000,
    "slot": "background"
  },
  {
    "id": "frost-accent",
    "price": 5000,
    "slot": "accent"
  },
  {
    "id": "frost-frame",
    "price": 5000,
    "slot": "frame"
  },
  {
    "id": "frost-title",
    "price": 5000,
    "slot": "title"
  },
  {
    "id": "frost-badge",
    "price": 5000,
    "slot": "badge"
  },
  {
    "id": "frost-bar",
    "price": 5000,
    "slot": "bar"
  },
  {
    "id": "frost-theme",
    "price": 5000,
    "slot": "theme"
  },
  {
    "id": "nova-banner",
    "price": 8500,
    "slot": "banner"
  },
  {
    "id": "nova-background",
    "price": 8500,
    "slot": "background"
  },
  {
    "id": "nova-accent",
    "price": 8500,
    "slot": "accent"
  },
  {
    "id": "nova-frame",
    "price": 8500,
    "slot": "frame"
  },
  {
    "id": "nova-title",
    "price": 8500,
    "slot": "title"
  },
  {
    "id": "nova-badge",
    "price": 8500,
    "slot": "badge"
  },
  {
    "id": "nova-bar",
    "price": 8500,
    "slot": "bar"
  },
  {
    "id": "nova-theme",
    "price": 8500,
    "slot": "theme"
  },
  {
    "id": "solar-banner",
    "price": 12500,
    "slot": "banner"
  },
  {
    "id": "solar-background",
    "price": 12500,
    "slot": "background"
  },
  {
    "id": "solar-accent",
    "price": 12500,
    "slot": "accent"
  },
  {
    "id": "solar-frame",
    "price": 12500,
    "slot": "frame"
  },
  {
    "id": "solar-title",
    "price": 12500,
    "slot": "title"
  },
  {
    "id": "solar-badge",
    "price": 12500,
    "slot": "badge"
  },
  {
    "id": "solar-bar",
    "price": 12500,
    "slot": "bar"
  },
  {
    "id": "solar-theme",
    "price": 12500,
    "slot": "theme"
  },
  {
    "id": "prism-banner",
    "price": 18000,
    "slot": "banner"
  },
  {
    "id": "prism-background",
    "price": 18000,
    "slot": "background"
  },
  {
    "id": "prism-accent",
    "price": 18000,
    "slot": "accent"
  },
  {
    "id": "prism-frame",
    "price": 18000,
    "slot": "frame"
  },
  {
    "id": "prism-title",
    "price": 18000,
    "slot": "title"
  },
  {
    "id": "prism-badge",
    "price": 18000,
    "slot": "badge"
  },
  {
    "id": "prism-bar",
    "price": 18000,
    "slot": "bar"
  },
  {
    "id": "prism-theme",
    "price": 18000,
    "slot": "theme"
  },
  {
    "id": "eclipse-banner",
    "price": 25000,
    "slot": "banner"
  },
  {
    "id": "eclipse-background",
    "price": 25000,
    "slot": "background"
  },
  {
    "id": "eclipse-accent",
    "price": 25000,
    "slot": "accent"
  },
  {
    "id": "eclipse-frame",
    "price": 25000,
    "slot": "frame"
  },
  {
    "id": "eclipse-title",
    "price": 25000,
    "slot": "title"
  },
  {
    "id": "eclipse-badge",
    "price": 25000,
    "slot": "badge"
  },
  {
    "id": "eclipse-bar",
    "price": 25000,
    "slot": "bar"
  },
  {
    "id": "eclipse-theme",
    "price": 25000,
    "slot": "theme"
  },
  {
    "id": "aether-banner",
    "price": 35000,
    "slot": "banner"
  },
  {
    "id": "aether-background",
    "price": 35000,
    "slot": "background"
  },
  {
    "id": "aether-accent",
    "price": 35000,
    "slot": "accent"
  },
  {
    "id": "aether-frame",
    "price": 35000,
    "slot": "frame"
  },
  {
    "id": "aether-title",
    "price": 35000,
    "slot": "title"
  },
  {
    "id": "aether-badge",
    "price": 35000,
    "slot": "badge"
  },
  {
    "id": "aether-bar",
    "price": 35000,
    "slot": "bar"
  },
  {
    "id": "aether-theme",
    "price": 35000,
    "slot": "theme"
  },
  {
    "id": "soft-sparkles",
    "price": 3500,
    "slot": "effect"
  },
  {
    "id": "sakura-petals",
    "price": 7500,
    "slot": "effect"
  },
  {
    "id": "snowfall",
    "price": 12000,
    "slot": "effect"
  },
  {
    "id": "crimson-embers",
    "price": 18500,
    "slot": "effect"
  },
  {
    "id": "celestial-orbit",
    "price": 27500,
    "slot": "effect"
  },
  {
    "id": "eclipse-halo",
    "price": 40000,
    "slot": "effect"
  }
] as const;

export const CLIENT_FEATURES = [
  {
    index: '01',
    status: 'Development build',
    title: 'Performance',
    summary:
      'A Rust launcher keeps background work light and manages Java. Tune Minecraft configurations with performance presets or start with standard OpenGL.',
    tags: ['Rust', 'Java', 'OpenGL'],
    note: 'Vulkan is experimental. The native HUD needs OpenGL.',
    guideSlug: 'performance',
  },
  {
    index: '02',
    status: 'Development build',
    title: 'Modrinth Marketplace',
    summary:
      'Browse and install mods, shaders, resource packs and modpacks directly from Modrinth with automatic Fabric dependency resolution.',
    tags: ['Modrinth', 'Fabric', 'Auto-Deps'],
    note: 'Compatible version filtering built into every instance.',
    guideSlug: 'modrinth-marketplace',
  },
  {
    index: '03',
    status: 'Development build',
    title: 'Instance Management',
    summary:
      'Separate Vanilla, modded, PvP and creator survival worlds with isolated saves, JVM flags, and quick JSON pack export.',
    tags: ['Isolated Saves', 'Profiles', 'Multi-Version'],
    note: 'Switch between 1.21.x worlds without mod conflicts.',
    guideSlug: 'instances',
  },
  {
    index: '04',
    status: 'In-progress',
    title: 'Creator Mode HUD',
    summary:
      'Keep multi-platform Twitch, YouTube and Kick chat, viewer counters, sub goals and live alerts inside your game screen cleanly.',
    tags: ['Twitch', 'YouTube', 'Kick'],
    note: 'Syncs named HUD presets to your AscendX Cloud Account.',
    guideSlug: 'creator-mode',
  },
  {
    index: '05',
    status: 'Development build',
    title: 'Skin Studio',
    summary:
      'Organize local 64×64 PNG skins and preview Classic and Slim player models on an interactive turntable before launching.',
    tags: ['Classic', 'Slim', '64×64 PNG'],
    note: 'Official skin upload awaits Microsoft API review.',
    guideSlug: 'skin-studio',
  },
  {
    index: '06',
    status: 'Development build',
    title: 'Native HUD Editor',
    summary:
      'Zero-bloat OpenGL overlays for FPS, ping, frame time, CPS, keystrokes, armor durability and potion timers.',
    tags: ['FPS', 'Keystrokes', 'OpenGL'],
    note: 'Toggle and drag modules from one unified editor.',
    guideSlug: 'hud-editor',
  },
];

export interface PlayerGuide {
  slug: string;
  category: 'Getting Started' | 'Gameplay & Performance' | 'Creators & Customization' | 'Accounts & Troubleshooting';
  title: string;
  summary: string;
  readTime: string;
  sections: { heading: string; body: string }[];
}

export const PLAYER_GUIDES: PlayerGuide[] = [
  {
    slug: 'getting-started',
    category: 'Getting Started',
    title: 'Getting Started with AscendX Client',
    summary: 'Install the Rust launcher, verify Temurin Java 21, and launch your first Fabric instance.',
    readTime: '3 min read',
    sections: [
      {
        heading: 'Install & First Launch',
        body: 'Download the Windows 10/11 installer or Linux AppImage from the Downloads page. AscendX Client automatically downloads and configures Eclipse Temurin Java 21 inside an isolated runtime directory so your system Java stays untouched.',
      },
      {
        heading: 'Creating Your First Instance',
        body: 'Open Instances → New Instance, choose Minecraft 1.21.11 with Fabric Loader, and assign a Balanced or Competitive memory profile (4 GB recommended for modded survival).',
      },
    ],
  },
  {
    slug: 'performance',
    category: 'Gameplay & Performance',
    title: 'Performance Presets & OpenGL vs Vulkan',
    summary: 'How AscendX tunes JVM garbage collection and when to stay on OpenGL 4.6.',
    readTime: '4 min read',
    sections: [
      {
        heading: 'JVM Profiles',
        body: 'AscendX ships three pre-tuned G1GC and Generational ZGC profiles: Balanced (daily survival), Competitive (low frame-time variance for PvP), and Creator (headroom reserved for OBS NVENC/AV1 encoding).',
      },
      {
        heading: 'OpenGL Default & Experimental Vulkan',
        body: 'Standard OpenGL 4.6 is recommended for full compatibility with Iris shaders and the Native HUD overlay. Experimental VulkanMod mode is opt-in per instance.',
      },
    ],
  },
  {
    slug: 'modrinth-marketplace',
    category: 'Gameplay & Performance',
    title: 'Modrinth Marketplace & Dependency Solver',
    summary: 'Search mods, shaders, and modpacks without leaving the launcher.',
    readTime: '3 min read',
    sections: [
      {
        heading: 'Automatic Dependencies',
        body: 'When you install Sodium, Iris, or Lithium, AscendX automatically resolves matching Fabric API and library dependencies for your exact Minecraft version.',
      },
      {
        heading: 'Safe Rollbacks',
        body: 'Before updating a modpack, AscendX snapshots your mod manifest so you can revert broken updates in one click.',
      },
    ],
  },
  {
    slug: 'creator-mode',
    category: 'Creators & Customization',
    title: 'Creator Mode Overlays & Cloud HUD Presets',
    summary: 'Combine Twitch, YouTube, and Kick chat plus live alerts inside Minecraft.',
    readTime: '4 min read',
    sections: [
      {
        heading: 'Stream, Focus & Multi-Chat Modes',
        body: 'Bind a hotkey to cycle between Stream (full alerts, goal bar, chat), Focus (minimal timer & viewers during boss fights), and Multi-Chat.',
      },
      {
        heading: 'Cloud Preset Sync',
        body: 'Sign in with your AscendX Cloud Account to save named HUD layouts and accent colors across machines.',
      },
    ],
  },
  {
    slug: 'skin-studio',
    category: 'Creators & Customization',
    title: 'Skin Studio & Local Character Previews',
    summary: 'Manage 64×64 PNG skins and preview Classic vs Slim arms.',
    readTime: '2 min read',
    sections: [
      {
        heading: 'Local Library',
        body: 'Drop any standard 64×64 PNG skin into Skin Studio to preview lighting, capes, and Classic/Slim arm widths before launching.',
      },
    ],
  },
  {
    slug: 'instances',
    category: 'Getting Started',
    title: 'Isolated Instance Management',
    summary: 'Keep PvP, SMP, and Creator worlds cleanly separated.',
    readTime: '3 min read',
    sections: [
      {
        heading: 'Zero Folder Collisions',
        body: 'Every instance maintains its own mods/, config/, resourcepacks/, and shaderpacks/ directory.',
      },
    ],
  },
  {
    slug: 'hud-editor',
    category: 'Creators & Customization',
    title: 'Native HUD Modules & Positioning',
    summary: 'Configure FPS, ping, frame time, CPS, and keystrokes overlays.',
    readTime: '3 min read',
    sections: [
      {
        heading: 'Lightweight Rendering',
        body: 'Built directly on the OpenGL overlay pipeline to keep frame-time impact under 0.2ms.',
      },
    ],
  },
  {
    slug: 'discord-linking',
    category: 'Accounts & Troubleshooting',
    title: 'Linking Discord OAuth2 & AscendX Bot',
    summary: 'Bind your Discord identity to sync your card vault, Profile Studio, and leaderboard.',
    readTime: '3 min read',
    sections: [
      {
        heading: 'One-Click OAuth2 Link',
        body: 'Open AscendX Bot → Bot Host & Discord Link and click Login with Discord. AscendX only requests the read-only identify scope and never reads private messages.',
      },
      {
        heading: 'Hosted Slash Commands',
        body: 'Once linked, use /pull, /crates, /rank, /album, and /daily directly in Discord with instant Ed25519 verified responses.',
      },
    ],
  },
];

export interface RoadmapPhase {
  id: string;
  phase: string;
  title: string;
  status: 'Completed' | 'In Progress' | 'Planned';
  window: string;
  baseVotes: number;
  items: string[];
}

export const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    id: 'phase-1',
    phase: 'Phase 01',
    title: 'Rust Launcher Core & Java Management',
    status: 'Completed',
    window: 'Q3 2026',
    baseVotes: 142,
    items: [
      'Sub-40 MB Rust desktop shell for Windows & Linux',
      'Automated Eclipse Temurin 21 runtime provisioning',
      'Isolated per-instance folders & JSON manifests',
    ],
  },
  {
    id: 'phase-2',
    phase: 'Phase 02',
    title: 'AscendX Bot Cloud Vault & Discord OAuth2',
    status: 'Completed',
    window: 'Q4 2026',
    baseVotes: 198,
    items: [
      'Persistent Firestore inventory for Awakening & Moon Court cards',
      'Hosted HTTP Interactions bot with Ed25519 signature verification',
      'Discord OAuth2 popup login syncing handles to leaderboards',
    ],
  },
  {
    id: 'phase-3',
    phase: 'Phase 03',
    title: 'Creator Mode Live Chat & Cloud HUD Sync',
    status: 'In Progress',
    window: 'Q1 2027',
    baseVotes: 234,
    items: [
      'Unified Twitch, YouTube & Kick in-game chat overlay',
      'Cloud-synced HUD presets across Windows & Linux installs',
      'OBS WebSocket automatic scene switching hooks',
    ],
  },
  {
    id: 'phase-4',
    phase: 'Phase 04',
    title: 'Microsoft Account API Review & Authenticated Play',
    status: 'In Progress',
    window: 'Q1 2027',
    baseVotes: 176,
    items: [
      'Official Minecraft Java Edition entitlement verification',
      'Direct Mojang skin uploads from Skin Studio',
      'OS credential store token renewal & 24h offline cache',
    ],
  },
  {
    id: 'phase-5',
    phase: 'Phase 05',
    title: 'Ninth Bell Seasonal Clan Raids & Card Crafting',
    status: 'Planned',
    window: 'Q2 2027',
    baseVotes: 164,
    items: [
      'Co-op server boss encounters for AscendX Bot clans',
      'Limited-supply card crafting recipes & serial mints',
      'Cross-server verified 1-to-1 card trading',
    ],
  },
  {
    id: 'phase-6',
    phase: 'Phase 06',
    title: 'VulkanMod Native HUD Parity & Modpack Sync',
    status: 'Planned',
    window: 'Q3 2027',
    baseVotes: 129,
    items: [
      'Native HUD overlay support under experimental Vulkan renderer',
      'One-click shareable AscendX Modpack codes for SMP servers',
      'Linux Flatpak & Arch AUR community packages',
    ],
  },
];

export const CHANGELOG_ENTRIES = [
  {
    version: 'v0.9.4-beta',
    date: 'December 14, 2026',
    product: 'Ecosystem & Bot',
    highlights: [
      'Added full-stack Express backend hosting Discord HTTP Interactions (/api/discord/interactions) with native Ed25519 signature verification.',
      'Launched Discord OAuth2 popup login to link Discord identities directly to AscendX Cloud Vaults and public leaderboard entries.',
      'Upgraded UI craft with scroll-linked hero parallax, drifting sakura petals, interactive 3D card tilt + foil sheen, and reduce-motion controls.',
    ],
  },
  {
    version: 'v0.9.0-beta',
    date: 'December 2, 2026',
    product: 'AscendX Web & Cloud',
    highlights: [
      'Launched Firestore cloud persistence for Crate Simulator pulls, daily AC claims, Profile Studio cards, and Creator Mode HUD presets.',
      'Opened public AscendX Clans directory, live Roadmap priority voting, and private Support Ticket tracking.',
    ],
  },
  {
    version: 'v0.8.2-dev',
    date: 'November 18, 2026',
    product: 'AscendX Client',
    highlights: [
      'Integrated Modrinth API dependency solver for Fabric 1.21.11.',
      'Added Creator Mode interactive HUD simulator with Stream, Focus, and Multi-Chat profiles.',
      'Improved Rust launcher startup memory footprint to 38 MB idle.',
    ],
  },
];

export const SEED_LEADERBOARD = [
  {
    uid: 'seed-sora',
    displayName: 'SoraKitsune',
    title: 'Moon Court Warden',
    level: 84,
    xp: 41600,
    cardCount: 42,
    division: 'Master',
    banner: 'Moonrise' as const,
    portraitCardId: 'mizuki',
    featuredCardId: 'isen',
    effect: 'Sakura' as const,
    frame: 'Diamond' as const,
    accentColor: '#ff87b2',
    clanName: 'Sakura Eclipse',
    discordUsername: 'sorakitsune',
    isPublic: true,
  },
  {
    uid: 'seed-kaede',
    displayName: 'KaedeBuilds',
    title: 'Dawn Courier',
    level: 63,
    xp: 31200,
    cardCount: 31,
    division: 'Diamond',
    banner: 'Dawn' as const,
    portraitCardId: 'ren',
    featuredCardId: 'lune',
    effect: 'Orbit' as const,
    frame: 'Circle' as const,
    accentColor: '#b8a4ff',
    clanName: 'Moonlight Forge',
    discordUsername: 'kaedebuilds',
    isPublic: true,
  },
  {
    uid: 'seed-mira',
    displayName: 'MiraLantern',
    title: 'Keeper of Wishes',
    level: 48,
    xp: 23500,
    cardCount: 27,
    division: 'Platinum',
    banner: 'Night' as const,
    portraitCardId: 'koharu',
    featuredCardId: 'amara',
    effect: 'Sakura' as const,
    frame: 'Square' as const,
    accentColor: '#96e5ff',
    clanName: 'Reed Guild',
    discordUsername: 'miralantern',
    isPublic: true,
  },
  {
    uid: 'seed-taku',
    displayName: 'TakuVanguard',
    title: 'Wayfinder',
    level: 29,
    xp: 14100,
    cardCount: 16,
    division: 'Gold',
    banner: 'Moonrise' as const,
    portraitCardId: 'daigo',
    featuredCardId: 'kuro',
    effect: 'None' as const,
    frame: 'Diamond' as const,
    accentColor: '#ffd97d',
    clanName: 'Iron Vow',
    discordUsername: 'takuvanguard',
    isPublic: true,
  },
];

export const SEED_CLANS = [
  {
    id: 'seed-clan-sakura',
    name: 'Sakura Eclipse',
    tag: 'SKRA',
    motto: 'Chasing Moon Court Eclipse finishes and Ninth Bell raid clears every month.',
    leaderId: 'seed-sora',
    leaderName: 'SoraKitsune',
    memberCount: 28,
    totalXp: 342000,
    isPublic: true,
    isSeed: true,
  },
  {
    id: 'seed-clan-forge',
    name: 'Moonlight Forge',
    tag: 'FORGE',
    motto: 'Fabric builders, Minecraft streamers, and AscendX Client beta testers.',
    leaderId: 'seed-kaede',
    leaderName: 'KaedeBuilds',
    memberCount: 19,
    totalXp: 218500,
    isPublic: true,
    isSeed: true,
  },
];
