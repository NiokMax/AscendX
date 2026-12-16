import {
  CARD_SERIES,
  CRATES,
  MILESTONE_PACKS,
} from '../src/data/ascendxData.ts';

// Discord Application Command Option Types:
// 1 = SUB_COMMAND, 3 = STRING, 4 = INTEGER, 6 = USER

export interface DiscordCommandChoice {
  name: string;
  value: string | number;
}

export interface DiscordCommandOptionDef {
  name: string;
  description: string;
  type: number;
  required?: boolean;
  choices?: DiscordCommandChoice[];
  options?: DiscordCommandOptionDef[];
}

export interface DiscordSlashCommandDef {
  name: string;
  description: string;
  options?: DiscordCommandOptionDef[];
}

const CRATE_CHOICES: DiscordCommandChoice[] = CRATES.map((crate) => ({
  name: `${crate.name} (${crate.costAc.toLocaleString()} AC)`,
  value: crate.id,
}));

const PACK_CHOICES: DiscordCommandChoice[] = MILESTONE_PACKS.map((pack) => ({
  name: pack.name,
  value: pack.id,
}));

const SERIES_CHOICES: DiscordCommandChoice[] = CARD_SERIES.map((series) => ({
  name: series,
  value: series,
}));

const COSMETIC_SLOT_CHOICES: DiscordCommandChoice[] = [
  { name: 'Banner', value: 'banner' },
  { name: 'Background', value: 'background' },
  { name: 'Accent', value: 'accent' },
  { name: 'Frame', value: 'frame' },
  { name: 'Title', value: 'title' },
  { name: 'Badge', value: 'badge' },
  { name: 'XP Bar', value: 'bar' },
  { name: 'Theme', value: 'theme' },
  { name: 'Effect', value: 'effect' },
];

export const ASCENDX_SLASH_COMMANDS: DiscordSlashCommandDef[] = [
  {
    name: 'start',
    description: 'Begin your AscendX RPG journey with 500 AC, Ren, and a Starter Pack',
  },
  {
    name: 'hub',
    description: 'Open your AscendX Player Hub (wallet, division, raid boss, quests & quick actions)',
  },
  {
    name: 'profile',
    description: 'View your AscendX profile card or inspect another player',
    options: [
      {
        name: 'user',
        description: 'Player to inspect',
        type: 6,
        required: false,
      },
    ],
  },
  {
    name: 'pull',
    description: 'Open an AscendX collectible crate immediately and roll for 12 foil finishes',
    options: [
      {
        name: 'crate',
        description: 'Choose which crate tier to open',
        type: 3,
        required: false,
        choices: CRATE_CHOICES,
      },
    ],
  },
  {
    name: 'crates',
    description: 'Shop, buy, open, and check exact drop odds for all 6 AscendX crates',
    options: [
      {
        name: 'shop',
        description: 'Browse all 6 AscendX crates and AC prices',
        type: 1,
      },
      {
        name: 'buy',
        description: 'Purchase crates with Ascend Coins into your inventory',
        type: 1,
        options: [
          { name: 'crate', description: 'Crate to buy', type: 3, required: true, choices: CRATE_CHOICES },
          { name: 'count', description: 'Number of crates (1-10)', type: 4, required: false },
        ],
      },
      {
        name: 'open',
        description: 'Open an owned crate or pay AC to roll right away',
        type: 1,
        options: [
          { name: 'crate', description: 'Crate to open', type: 3, required: true, choices: CRATE_CHOICES },
        ],
      },
      {
        name: 'inventory',
        description: 'Check crates currently stored in your bag',
        type: 1,
      },
      {
        name: 'odds',
        description: 'Inspect exact card & finish drop probabilities for a crate',
        type: 1,
        options: [
          { name: 'crate', description: 'Crate to inspect', type: 3, required: true, choices: CRATE_CHOICES },
        ],
      },
    ],
  },
  {
    name: 'packs',
    description: 'Inspect and open earned milestone & faction packs',
    options: [
      {
        name: 'inventory',
        description: 'View all earned packs waiting to be opened',
        type: 1,
      },
      {
        name: 'open',
        description: 'Open one of your owned milestone packs',
        type: 1,
        options: [
          { name: 'pack', description: 'Milestone pack to open', type: 3, required: true, choices: PACK_CHOICES },
        ],
      },
      {
        name: 'milestones',
        description: 'View the official AscendX level milestone pack schedule',
        type: 1,
      },
      {
        name: 'info',
        description: 'Inspect card pool and odds inside a milestone pack',
        type: 1,
        options: [
          { name: 'pack', description: 'Pack to inspect', type: 3, required: true, choices: PACK_CHOICES },
        ],
      },
    ],
  },
  {
    name: 'cards',
    description: 'Collect, inspect, evolve, lock, showcase, and recycle AscendX cards',
    options: [
      {
        name: 'collection',
        description: 'Browse your collected cards or filter by faction series',
        type: 1,
        options: [
          { name: 'series', description: 'Filter by faction series', type: 3, required: false, choices: SERIES_CHOICES },
          { name: 'user', description: 'Inspect another player', type: 6, required: false },
        ],
      },
      {
        name: 'inspect',
        description: 'View full artwork, lore, tier, and forms for any of the 103 cards',
        type: 1,
        options: [
          { name: 'card', description: 'Card name or ID (e.g. Mizuki, Ren, Io)', type: 3, required: true },
        ],
      },
      {
        name: 'rarest',
        description: 'Display your highest-power and rarest foil cards',
        type: 1,
        options: [
          { name: 'user', description: 'Inspect another player', type: 6, required: false },
        ],
      },
      {
        name: 'sets',
        description: 'Overview of all 7 collections and 12 collector foil finishes',
        type: 1,
      },
      {
        name: 'evolve',
        description: 'Evolve Ren through his canonical forms or ascend duplicate cards',
        type: 1,
        options: [
          { name: 'card', description: 'Card name or UID (e.g. Ren)', type: 3, required: true },
        ],
      },
      {
        name: 'showcase',
        description: 'Pin a card from your vault as your featured profile card',
        type: 1,
        options: [
          { name: 'card', description: 'Owned card name or UID', type: 3, required: true },
        ],
      },
      {
        name: 'lock',
        description: 'Protect a card from accidental recycling',
        type: 1,
        options: [
          { name: 'card', description: 'Owned card name or UID', type: 3, required: true },
        ],
      },
      {
        name: 'unlock',
        description: 'Unlock a protected card for recycling or trading',
        type: 1,
        options: [
          { name: 'card', description: 'Owned card name or UID', type: 3, required: true },
        ],
      },
      {
        name: 'recycle',
        description: 'Recycle an unlocked card into Ascend Coins (AC)',
        type: 1,
        options: [
          { name: 'card', description: 'Owned card name or UID', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'book',
    description: 'Track completion across all 7 faction collections and claim bounties',
    options: [
      {
        name: 'view',
        description: 'View your collection progress across the 7 factions',
        type: 1,
        options: [
          { name: 'collection', description: 'Specific faction series', type: 3, required: false, choices: SERIES_CHOICES },
        ],
      },
      {
        name: 'claim',
        description: 'Claim the AC & XP completion bounty for a completed collection',
        type: 1,
        options: [
          { name: 'collection', description: 'Completed faction series', type: 3, required: true, choices: SERIES_CHOICES },
        ],
      },
    ],
  },
  {
    name: 'daily',
    description: 'Claim your daily 350 AC stipend, streak bonus, and +150 XP',
  },
  {
    name: 'weekly',
    description: 'Claim your weekly 1,500 AC bonus, +500 XP, and an Ascension Pack',
  },
  {
    name: 'monthly',
    description: 'Claim your monthly 5,000 AC bonus, +1,500 XP, and a Moon Court Pack',
  },
  {
    name: 'claim',
    description: 'Collect all eligible daily, weekly, monthly, and quest rewards at once',
  },
  {
    name: 'balance',
    description: 'View your Ascend Coins wallet, lifetime totals, and recent transactions',
  },
  {
    name: 'shop',
    description: 'Browse, buy, and equip 62 official AscendX profile cosmetics',
    options: [
      {
        name: 'browse',
        description: 'Preview cosmetics in the shop by slot',
        type: 1,
        options: [
          { name: 'slot', description: 'Cosmetic slot filter', type: 3, required: false, choices: COSMETIC_SLOT_CHOICES },
        ],
      },
      {
        name: 'buy',
        description: 'Purchase a cosmetic item with Ascend Coins',
        type: 1,
        options: [
          { name: 'item', description: 'Cosmetic ID (e.g. sakura-frame, frost-banner)', type: 3, required: true },
        ],
      },
      {
        name: 'inventory',
        description: 'See cosmetics you own and currently have equipped',
        type: 1,
      },
      {
        name: 'equip',
        description: 'Equip an owned cosmetic on your profile card',
        type: 1,
        options: [
          { name: 'item', description: 'Owned cosmetic ID', type: 3, required: true },
        ],
      },
      {
        name: 'unequip',
        description: 'Remove an equipped cosmetic slot',
        type: 1,
        options: [
          { name: 'slot', description: 'Slot to clear', type: 3, required: true, choices: COSMETIC_SLOT_CHOICES },
        ],
      },
    ],
  },
  {
    name: 'rank',
    description: 'Check your level, seasonal division badge, XP bar, and ladder rank',
    options: [
      {
        name: 'user',
        description: 'Player to check',
        type: 6,
        required: false,
      },
    ],
  },
  {
    name: 'leaderboard',
    description: 'Interactive local & global leaderboards plus auto-updating server & support channels',
    options: [
      {
        name: 'view',
        description: 'Open the interactive visual leaderboard (Local Server or Global)',
        type: 1,
        options: [
          {
            name: 'scope',
            description: 'Local server or Global network rankings',
            type: 3,
            required: false,
            choices: [
              { name: 'Local Server', value: 'local' },
              { name: 'Global Network', value: 'global' },
            ],
          },
          {
            name: 'metric',
            description: 'Ranking category',
            type: 3,
            required: false,
            choices: [
              { name: 'Experience & Levels', value: 'xp' },
              { name: 'Ascend Coins Balance', value: 'coins' },
              { name: 'Codex Cards Collected', value: 'cards' },
              { name: 'Arena Battle ELO', value: 'battle' },
              { name: 'Clans Power', value: 'clans' },
            ],
          },
          { name: 'page', description: 'Leaderboard page number', type: 4, required: false },
        ],
      },
      {
        name: 'local',
        description: 'View this server local leaderboard',
        type: 1,
        options: [
          {
            name: 'metric',
            description: 'Ranking category',
            type: 3,
            required: false,
            choices: [
              { name: 'Experience & Levels', value: 'xp' },
              { name: 'Ascend Coins Balance', value: 'coins' },
              { name: 'Codex Cards Collected', value: 'cards' },
              { name: 'Arena Battle ELO', value: 'battle' },
              { name: 'Clans Power', value: 'clans' },
            ],
          },
          { name: 'page', description: 'Leaderboard page number', type: 4, required: false },
        ],
      },
      {
        name: 'global',
        description: 'View the cross-server AscendX global leaderboard',
        type: 1,
        options: [
          {
            name: 'metric',
            description: 'Ranking category',
            type: 3,
            required: false,
            choices: [
              { name: 'Experience & Levels', value: 'xp' },
              { name: 'Ascend Coins Balance', value: 'coins' },
              { name: 'Codex Cards Collected', value: 'cards' },
              { name: 'Arena Battle ELO', value: 'battle' },
              { name: 'Clans Power', value: 'clans' },
            ],
          },
          { name: 'page', description: 'Leaderboard page number', type: 4, required: false },
        ],
      },
      {
        name: 'set_local_channel',
        description: 'Bind a channel for this server auto-updating Local Leaderboard (Admin)',
        type: 1,
        options: [
          {
            name: 'channel',
            description: 'Target text channel (defaults to current channel)',
            type: 7,
            required: false,
          },
          {
            name: 'metric',
            description: 'Default leaderboard metric for this board',
            type: 3,
            required: false,
            choices: [
              { name: 'Experience & Levels', value: 'xp' },
              { name: 'Ascend Coins Balance', value: 'coins' },
              { name: 'Codex Cards Collected', value: 'cards' },
              { name: 'Arena Battle ELO', value: 'battle' },
              { name: 'Clans Power', value: 'clans' },
            ],
          },
        ],
      },
      {
        name: 'set_global_channel',
        description: 'Bind a Support Server channel for the auto-updating Global Leaderboard',
        type: 1,
        options: [
          {
            name: 'channel',
            description: 'Target text channel in the Support Server (defaults to current)',
            type: 7,
            required: false,
          },
          {
            name: 'metric',
            description: 'Default global leaderboard metric',
            type: 3,
            required: false,
            choices: [
              { name: 'Experience & Levels', value: 'xp' },
              { name: 'Ascend Coins Balance', value: 'coins' },
              { name: 'Codex Cards Collected', value: 'cards' },
              { name: 'Arena Battle ELO', value: 'battle' },
              { name: 'Clans Power', value: 'clans' },
            ],
          },
        ],
      },
      {
        name: 'channels',
        description: 'Show configured Local and Support-Server Global leaderboard channels',
        type: 1,
      },
      {
        name: 'clear_channel',
        description: 'Remove an auto-updating local or global leaderboard channel (Admin)',
        type: 1,
        options: [
          {
            name: 'scope',
            description: 'Which leaderboard channel to unbind',
            type: 3,
            required: true,
            choices: [
              { name: 'Local Server Channel', value: 'local' },
              { name: 'Global Support Server Channel', value: 'global' },
            ],
          },
        ],
      },
      {
        name: 'refresh',
        description: 'Immediately refresh auto-updating leaderboard board(s) (Admin)',
        type: 1,
        options: [
          {
            name: 'scope',
            description: 'Which board(s) to refresh',
            type: 3,
            required: false,
            choices: [
              { name: 'Both Local & Global', value: 'both' },
              { name: 'Local Server Only', value: 'local' },
              { name: 'Global Support Channel Only', value: 'global' },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'compare',
    description: 'Compare your level, XP, cards, and AC head-to-head against another player',
    options: [
      {
        name: 'user',
        description: 'Player to compare against',
        type: 6,
        required: true,
      },
    ],
  },
  {
    name: 'prestige',
    description: 'Check Lv.100 prestige eligibility or rebirth for +15% permanent XP & Prestige Pack',
  },
  {
    name: 'achievements',
    description: 'Inspect unlocked AscendX badges and remaining milestones',
    options: [
      {
        name: 'user',
        description: 'Player to inspect',
        type: 6,
        required: false,
      },
    ],
  },
  {
    name: 'quests',
    description: 'Track daily and weekly RPG quests and claim AC & XP rewards',
    options: [
      {
        name: 'view',
        description: 'View your active daily & weekly quest objectives',
        type: 1,
      },
      {
        name: 'claim',
        description: 'Claim rewards for completed daily & weekly quests',
        type: 1,
      },
    ],
  },
  {
    name: 'clan',
    description: 'Create, join, inspect, and rank AscendX Clans',
    options: [
      {
        name: 'create',
        description: 'Found a new AscendX Clan (costs 12,000 AC)',
        type: 1,
        options: [
          { name: 'name', description: 'Clan name (3-32 chars)', type: 3, required: true },
          { name: 'tag', description: 'Short clan tag (2-6 letters)', type: 3, required: true },
          { name: 'motto', description: 'Clan motto', type: 3, required: false },
        ],
      },
      {
        name: 'join',
        description: 'Join an existing AscendX Clan by tag',
        type: 1,
        options: [
          { name: 'tag', description: 'Clan tag (e.g. MOON, DAWN)', type: 3, required: true },
        ],
      },
      {
        name: 'leave',
        description: 'Leave your current clan',
        type: 1,
      },
      {
        name: 'info',
        description: 'View your clan or look up a clan by tag',
        type: 1,
        options: [
          { name: 'tag', description: 'Optional clan tag', type: 3, required: false },
        ],
      },
      {
        name: 'leaderboard',
        description: 'Rank the strongest AscendX Clans by combined XP & Raid damage',
        type: 1,
      },
    ],
  },
  {
    name: 'raid',
    description: 'Battle the Ninth Bell monthly Raid Boss together for Moon Packs & AC',
    options: [
      {
        name: 'status',
        description: 'Inspect the active Ninth Bell Raid Boss HP and tier',
        type: 1,
      },
      {
        name: 'attack',
        description: 'Strike the Raid Boss with your strongest card to earn AC & XP',
        type: 1,
      },
      {
        name: 'leaderboard',
        description: 'See top damage dealers against the active Raid Boss',
        type: 1,
      },
    ],
  },
  {
    name: 'trade',
    description: 'Propose, accept, inspect, or cancel 1-for-1 card trades',
    options: [
      {
        name: 'offer',
        description: 'Offer one of your unlocked cards to another player',
        type: 1,
        options: [
          { name: 'user', description: 'Recipient Discord user', type: 6, required: true },
          { name: 'card', description: 'Your owned card name or UID', type: 3, required: true },
          { name: 'wanted', description: 'Card name you want in return', type: 3, required: true },
        ],
      },
      {
        name: 'list',
        description: 'View open incoming and outgoing card trades',
        type: 1,
      },
      {
        name: 'accept',
        description: 'Accept an incoming trade by its Trade ID',
        type: 1,
        options: [
          { name: 'trade_id', description: 'Trade ID (e.g. TR-A1B2)', type: 3, required: true },
        ],
      },
      {
        name: 'cancel',
        description: 'Cancel one of your open trades',
        type: 1,
        options: [
          { name: 'trade_id', description: 'Trade ID to cancel', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'game',
    description: 'Play AscendX Arcade minigames to earn Ascend Coins & XP',
    options: [
      {
        name: 'trivia',
        description: 'Answer an interactive AscendX lore & anime trivia question',
        type: 1,
      },
      {
        name: 'rps',
        description: 'Play interactive Rock Paper Scissors against AscendX Bot',
        type: 1,
      },
      {
        name: 'guess',
        description: 'Guess a lucky number from 1 to 10 to win 600 AC',
        type: 1,
        options: [
          { name: 'number', description: 'Your guess (1-10)', type: 4, required: true },
        ],
      },
      {
        name: 'fortune',
        description: 'Draw a daily Moon Court fortune slip',
        type: 1,
      },
      {
        name: '8ball',
        description: 'Ask the Astral Oracle a yes-or-no question',
        type: 1,
        options: [
          { name: 'question', description: 'Question for the oracle', type: 3, required: true },
        ],
      },
      {
        name: 'roll',
        description: 'Roll a polyhedral die (default d20)',
        type: 1,
        options: [
          { name: 'sides', description: 'Number of sides (2-1000)', type: 4, required: false },
        ],
      },
      {
        name: 'coinflip',
        description: 'Flip a Moon Court silver coin (Heads or Tails)',
        type: 1,
      },
      {
        name: 'choose',
        description: 'Let AscendX pick between comma-separated options',
        type: 1,
        options: [
          { name: 'options', description: 'Comma-separated choices (e.g. Mizuki, Yua, Akiro)', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'social',
    description: 'Reputation, friends, card wishlist, and compatibility match',
    options: [
      {
        name: 'rep',
        description: 'Give daily +1 Reputation and +75 AC to another player',
        type: 1,
        options: [
          { name: 'user', description: 'Player to commend', type: 6, required: true },
        ],
      },
      {
        name: 'wishlist_add',
        description: 'Add a chase card to your personal wishlist',
        type: 1,
        options: [
          { name: 'card', description: 'Card name to track', type: 3, required: true },
        ],
      },
      {
        name: 'wishlist_view',
        description: 'View your tracked chase cards',
        type: 1,
      },
      {
        name: 'friend_add',
        description: 'Add a player to your AscendX friends roster',
        type: 1,
        options: [
          { name: 'user', description: 'Player to add', type: 6, required: true },
        ],
      },
      {
        name: 'friends',
        description: 'View your AscendX friends list',
        type: 1,
      },
      {
        name: 'match',
        description: 'Check Astral affinity compatibility with another player',
        type: 1,
        options: [
          { name: 'user', description: 'Player to check compatibility with', type: 6, required: true },
        ],
      },
    ],
  },
  {
    name: 'react',
    description: 'Send expressive AscendX anime RP reactions to friends',
    options: [
      {
        name: 'action',
        description: 'Reaction type',
        type: 3,
        required: true,
        choices: [
          { name: 'Hug', value: 'hug' },
          { name: 'Pat', value: 'pat' },
          { name: 'High Five', value: 'highfive' },
          { name: 'Wave', value: 'wave' },
          { name: 'Poke', value: 'poke' },
          { name: 'Cheer', value: 'cheer' },
          { name: 'Dance', value: 'dance' },
          { name: 'Blush', value: 'blush' },
        ],
      },
      {
        name: 'user',
        description: 'Optional target user',
        type: 6,
        required: false,
      },
    ],
  },
  {
    name: 'lore',
    description: 'Explore the AscendX universe, 7 factions, and 103 character stories',
    options: [
      {
        name: 'universe',
        description: 'Read the AscendX world chronicle & Ninth Bell lore',
        type: 1,
      },
      {
        name: 'faction',
        description: 'Inspect one of the 7 AscendX factions and its roster',
        type: 1,
        options: [
          { name: 'name', description: 'Faction name', type: 3, required: true, choices: SERIES_CHOICES },
        ],
      },
      {
        name: 'character',
        description: 'Read a character profile, lore excerpt, and artwork',
        type: 1,
        options: [
          { name: 'name', description: 'Character name (e.g. Ren, Mizuki, Cael)', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'poll',
    description: 'Create a live clickable button poll in Discord',
    options: [
      { name: 'question', description: 'Poll question', type: 3, required: true },
      { name: 'option1', description: 'First option', type: 3, required: true },
      { name: 'option2', description: 'Second option', type: 3, required: true },
      { name: 'option3', description: 'Optional third option', type: 3, required: false },
      { name: 'option4', description: 'Optional fourth option', type: 3, required: false },
    ],
  },
  {
    name: 'battle',
    description: 'Fight in the AscendX 3-Card Battle Arena against NPCs or players for ELO & AC',
    options: [
      {
        name: 'fight',
        description: 'Enter a 3-round battle with your top 3 cards',
        type: 1,
        options: [
          { name: 'user', description: 'Optional player opponent (defaults to NPC Ascendant)', type: 6, required: false },
        ],
      },
      {
        name: 'status',
        description: 'View your Arena ELO rating, W/L record, and active 3-card squad',
        type: 1,
      },
      {
        name: 'leaderboard',
        description: 'See top AscendX Battle Arena duelists by ELO rating',
        type: 1,
      },
      {
        name: 'rewards',
        description: 'View Arena victory rewards and faction synergy rules',
        type: 1,
      },
    ],
  },
  {
    name: 'craft',
    description: 'Forge collector foil upgrades and Moon Court / Elite Packs',
    options: [
      {
        name: 'recipes',
        description: 'View all foil infusion and pack crafting recipes',
        type: 1,
      },
      {
        name: 'forge',
        description: 'Craft a foil upgrade on an unlocked card or forge a pack',
        type: 1,
        options: [
          {
            name: 'recipe',
            description: 'Crafting recipe to forge',
            type: 3,
            required: true,
            choices: [
              { name: 'Shiny Foil Infusion (3,000 AC)', value: 'shiny-upgrade' },
              { name: 'Holographic Foil Infusion (7,500 AC)', value: 'holo-upgrade' },
              { name: 'Sakura Bloom Mutation (10,000 AC)', value: 'sakura-upgrade' },
              { name: 'Eclipse Foil Ascension (25,000 AC)', value: 'eclipse-upgrade' },
              { name: 'Forge Elite Pack (9,000 AC)', value: 'elite-pack' },
              { name: 'Forge Moon Court Pack (14,000 AC)', value: 'moon-pack' },
            ],
          },
          {
            name: 'card',
            description: 'Unlocked card name or UID (required for foil upgrades)',
            type: 3,
            required: false,
          },
        ],
      },
    ],
  },
  {
    name: 'album',
    description: 'Create and manage custom themed collector card albums',
    options: [
      {
        name: 'create',
        description: 'Create a new named collector album',
        type: 1,
        options: [
          { name: 'name', description: 'Album title (2-32 chars)', type: 3, required: true },
        ],
      },
      {
        name: 'add',
        description: 'Add an owned card to one of your custom albums',
        type: 1,
        options: [
          { name: 'album', description: 'Album title', type: 3, required: true },
          { name: 'card', description: 'Owned card name or UID', type: 3, required: true },
        ],
      },
      {
        name: 'remove',
        description: 'Remove a card from a custom album',
        type: 1,
        options: [
          { name: 'album', description: 'Album title', type: 3, required: true },
          { name: 'card', description: 'Card name or UID', type: 3, required: true },
        ],
      },
      {
        name: 'view',
        description: 'Display a custom collector album and its total card power',
        type: 1,
        options: [
          { name: 'album', description: 'Album title', type: 3, required: true },
        ],
      },
      {
        name: 'list',
        description: 'List all of your custom collector albums',
        type: 1,
      },
    ],
  },
  {
    name: 'giveaway',
    description: 'Host interactive clickable-button giveaways in Discord',
    options: [
      {
        name: 'start',
        description: 'Launch a new giveaway with an Enter Giveaway button',
        type: 1,
        options: [
          { name: 'prize', description: 'Prize description (e.g. 5,000 AC or Nitro)', type: 3, required: true },
          { name: 'minutes', description: 'Duration in minutes (1-10080)', type: 4, required: true },
          { name: 'winners', description: 'Number of winners (1-5)', type: 4, required: false },
        ],
      },
      {
        name: 'list',
        description: 'View active and recent giveaways',
        type: 1,
      },
      {
        name: 'end',
        description: 'Draw verified random winners and close a giveaway',
        type: 1,
        options: [
          { name: 'id', description: 'Giveaway ID (e.g. GW-A1B2)', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'goals',
    description: 'Set personal RPG progression goals and earn +200 AC on completion',
    options: [
      {
        name: 'add',
        description: 'Create a tracked personal progression goal',
        type: 1,
        options: [
          {
            name: 'metric',
            description: 'Stat to track',
            type: 3,
            required: true,
            choices: [
              { name: 'Level', value: 'level' },
              { name: 'Ascend Coins Balance', value: 'coins' },
              { name: 'Total Cards Collected', value: 'cards' },
              { name: 'Daily Streak Days', value: 'streak' },
              { name: 'Arena Battle Wins', value: 'battles' },
            ],
          },
          { name: 'target', description: 'Target number to reach', type: 4, required: true },
        ],
      },
      {
        name: 'view',
        description: 'Check live progress bars on your personal goals',
        type: 1,
      },
      {
        name: 'remove',
        description: 'Delete a personal goal by ID',
        type: 1,
        options: [
          { name: 'id', description: 'Goal ID', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'remind',
    description: 'Create and manage personal Discord countdown reminders',
    options: [
      {
        name: 'create',
        description: 'Schedule a reminder with a live Discord relative timer',
        type: 1,
        options: [
          { name: 'minutes', description: 'Minutes from now (1-10080)', type: 4, required: true },
          { name: 'note', description: 'What to remind you about', type: 3, required: true },
        ],
      },
      {
        name: 'list',
        description: 'View your active personal reminders',
        type: 1,
      },
      {
        name: 'cancel',
        description: 'Cancel a reminder by ID',
        type: 1,
        options: [
          { name: 'id', description: 'Reminder ID', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'birthday',
    description: 'Save your birthday on your AscendX passport and view upcoming birthdays',
    options: [
      {
        name: 'set',
        description: 'Set your birthday (MM-DD, e.g. 04-18)',
        type: 1,
        options: [
          { name: 'date', description: 'Month and day (MM-DD)', type: 3, required: true },
        ],
      },
      {
        name: 'view',
        description: 'View your saved birthday and community birthdays',
        type: 1,
      },
      {
        name: 'remove',
        description: 'Clear your saved birthday',
        type: 1,
      },
    ],
  },
  {
    name: 'customcommand',
    description: 'Create, list, run, and delete custom server text commands',
    options: [
      {
        name: 'create',
        description: 'Create or update a custom command',
        type: 1,
        options: [
          { name: 'key', description: 'Short command keyword (e.g. rules)', type: 3, required: true },
          { name: 'reply', description: 'Response text to display', type: 3, required: true },
        ],
      },
      {
        name: 'run',
        description: 'Trigger a saved custom command',
        type: 1,
        options: [
          { name: 'key', description: 'Custom command keyword', type: 3, required: true },
        ],
      },
      {
        name: 'list',
        description: 'List all saved custom commands',
        type: 1,
      },
      {
        name: 'delete',
        description: 'Delete a custom command by keyword',
        type: 1,
        options: [
          { name: 'key', description: 'Custom command keyword', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'server',
    description: 'View server community profile, welcome settings, and level-role rewards',
    options: [
      {
        name: 'profile',
        description: 'View AscendX community stats, welcome banner, and level roles',
        type: 1,
      },
      {
        name: 'welcome',
        description: 'Customize the server welcome message ({user} inserts member name)',
        type: 1,
        options: [
          { name: 'message', description: 'New welcome message text', type: 3, required: true },
        ],
      },
      {
        name: 'levelrole',
        description: 'Assign a display role milestone to a specific level',
        type: 1,
        options: [
          { name: 'level', description: 'Level threshold (1-500)', type: 4, required: true },
          { name: 'role', description: 'Role title for that level', type: 3, required: true },
        ],
      },
    ],
  },
  {
    name: 'stats',
    description: 'Inspect detailed RPG, battle, crafting, and economy statistics',
    options: [
      { name: 'user', description: 'Optional player to inspect', type: 6, required: false },
    ],
  },
  {
    name: 'season',
    description: 'View current Season 1 — The Awakening milestones and global totals',
  },
  {
    name: 'passport',
    description: 'Display your official AscendX Wayfinder Passport & collector summary',
    options: [
      { name: 'user', description: 'Optional player to inspect', type: 6, required: false },
    ],
  },
  {
    name: 'museum',
    description: 'Visit the Global AscendX Museum showcasing the rarest cards ever pulled',
  },
  {
    name: 'invite',
    description: 'Get the official AscendX Bot invite link to add it to any Discord server',
  },
  {
    name: 'support',
    description: 'Access the AscendX Support Portal, Guides, and Web Dashboard',
  },
  {
    name: 'link',
    description: 'Link your Discord identity to your AscendX Web Vault via OAuth2',
  },
  {
    name: 'help',
    description: 'Interactive AscendX Bot v5.0 Help Menu with category buttons & command lookup',
    options: [
      {
        name: 'topic',
        description: 'Jump straight to a help category',
        type: 3,
        required: false,
        choices: [
          { name: 'Cards, Crates, Packs & Craft', value: 'cards' },
          { name: 'Economy, Shop, Goals & Profile', value: 'economy' },
          { name: 'Battles, Raids, Clans & Trading', value: 'ascension' },
          { name: 'Arcade, Social & Lore', value: 'social' },
          { name: 'Giveaways, Polls, Server & Utility', value: 'community' },
        ],
      },
      {
        name: 'command',
        description: 'Inspect exact syntax & subcommands for a specific command (e.g. pull, battle)',
        type: 3,
        required: false,
      },
    ],
  },
  {
    name: 'about',
    description: 'Meet AscendX Bot v5.0 — The Definitive Edition & Ecosystem',
  },
  {
    name: 'ping',
    description: 'Check AscendX Bot Gateway status, command sync, and server info',
  },
  // === Phase 3: Server-Specific Prefix, Guild Administration & Owner Controls ===
  {
    name: 'prefix',
    description: 'View, customize, or reset this server command prefix (default: ax<)',
    options: [
      { name: 'view', description: 'Show the active command prefix for this server', type: 1 },
      {
        name: 'set',
        description: 'Set a custom command prefix for this server (Admin)',
        type: 1,
        options: [{ name: 'prefix', description: 'New prefix (1-10 chars, no spaces)', type: 3, required: true }],
      },
      { name: 'reset', description: 'Reset this server prefix back to ax< (Admin)', type: 1 },
    ],
  },
  {
    name: 'welcome',
    description: 'Configure per-server AscendX welcome messages and channel',
    options: [
      {
        name: 'channel',
        description: 'Set the server welcome channel ID or mention',
        type: 1,
        options: [{ name: 'channel', description: 'Channel mention or ID', type: 3, required: true }],
      },
      { name: 'preview', description: 'Preview the active server welcome banner', type: 1 },
      {
        name: 'message',
        description: 'Customize welcome message ({user} inserts member name)',
        type: 1,
        options: [{ name: 'value', description: 'Welcome banner text', type: 3, required: true }],
      },
      { name: 'enable', description: 'Enable welcome messages for this server', type: 1 },
      { name: 'disable', description: 'Disable welcome messages for this server', type: 1 },
    ],
  },
  {
    name: 'levelroles',
    description: 'Manage server level-role rewards, stacking mode, and previews',
    options: [
      { name: 'list', description: 'List all configured level roles for this server', type: 1 },
      {
        name: 'add',
        description: 'Add a role reward at a specific level',
        type: 1,
        options: [
          { name: 'level', description: 'Level threshold (1-500)', type: 4, required: true },
          { name: 'role', description: 'Role name or mention', type: 3, required: true },
        ],
      },
      {
        name: 'edit',
        description: 'Update an existing level-role milestone',
        type: 1,
        options: [
          { name: 'level', description: 'Level threshold (1-500)', type: 4, required: true },
          { name: 'role', description: 'Updated role name', type: 3, required: true },
        ],
      },
      {
        name: 'remove',
        description: 'Remove a level-role milestone',
        type: 1,
        options: [{ name: 'level', description: 'Level threshold to remove', type: 4, required: true }],
      },
      {
        name: 'mode',
        description: 'Choose whether level roles stack or replace previous tiers',
        type: 1,
        options: [
          {
            name: 'mode',
            description: 'Role stacking behavior',
            type: 3,
            required: true,
            choices: [
              { name: 'Stack Roles', value: 'stack' },
              { name: 'Replace Previous Role', value: 'replace' },
            ],
          },
        ],
      },
      { name: 'sync', description: 'Sync configured level roles across tracked players', type: 1 },
      {
        name: 'preview',
        description: 'Preview which roles unlock at a given level',
        type: 1,
        options: [{ name: 'level', description: 'Level to preview', type: 4, required: true }],
      },
      { name: 'reset', description: 'Clear all level roles for this server', type: 1 },
      {
        name: 'settings',
        description: 'Choose whether players retain level roles after Prestige',
        type: 1,
        options: [
          {
            name: 'retain',
            description: 'Keep roles on Prestige',
            type: 3,
            required: true,
            choices: [
              { name: 'Retain Roles', value: 'true' },
              { name: 'Reset Roles', value: 'false' },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'aliases',
    description: 'Create and manage custom server command aliases for prefix commands',
    options: [
      {
        name: 'add',
        description: 'Bind a short alias to any AscendX command',
        type: 1,
        options: [
          { name: 'key', description: 'Short alias keyword', type: 3, required: true },
          { name: 'value', description: 'Target command (e.g. pull mythic)', type: 3, required: true },
        ],
      },
      {
        name: 'remove',
        description: 'Remove a server command alias',
        type: 1,
        options: [{ name: 'key', description: 'Alias keyword to remove', type: 3, required: true }],
      },
      { name: 'list', description: 'List all custom server command aliases', type: 1 },
    ],
  },
  {
    name: 'commandsettings',
    description: 'Configure per-command cooldowns, channel restrictions, and toggles',
    options: [
      {
        name: 'set',
        description: 'Set custom cooldown or restriction on a command',
        type: 1,
        options: [
          { name: 'key', description: 'Command name (e.g. pull, battle)', type: 3, required: true },
          { name: 'seconds', description: 'Cooldown seconds (0-3600)', type: 4, required: true },
          { name: 'role', description: 'Optional required role', type: 3, required: false },
          { name: 'channel', description: 'Optional restricted channel', type: 3, required: false },
        ],
      },
      {
        name: 'reset',
        description: 'Reset custom rules for a command',
        type: 1,
        options: [{ name: 'key', description: 'Command name', type: 3, required: true }],
      },
      { name: 'list', description: 'List active server command settings', type: 1 },
      {
        name: 'enable',
        description: 'Enable a previously disabled command in this server',
        type: 1,
        options: [{ name: 'key', description: 'Command name', type: 3, required: true }],
      },
      {
        name: 'disable',
        description: 'Disable a command in this server',
        type: 1,
        options: [{ name: 'key', description: 'Command name', type: 3, required: true }],
      },
    ],
  },
  {
    name: 'setup',
    description: 'Open the AscendX Server Setup Wizard and configuration checklist',
  },
  {
    name: 'settings',
    description: 'Inspect all active AscendX configuration settings for this server',
  },
  {
    name: 'xp',
    description: 'View your live XP progress, chat XP rates, or administer server XP',
    options: [
      {
        name: 'view',
        description: 'View live XP progress, level, and server chat XP rate',
        type: 1,
        options: [
          { name: 'user', description: 'Optional user to inspect', type: 6, required: false },
        ],
      },
      {
        name: 'add',
        description: 'Grant XP to a player (Admin)',
        type: 1,
        options: [
          { name: 'amount', description: 'XP amount to add', type: 4, required: true },
          { name: 'user', description: 'Target user (defaults to yourself)', type: 6, required: false },
        ],
      },
      {
        name: 'set',
        description: 'Set a player exact XP total (Admin)',
        type: 1,
        options: [
          { name: 'amount', description: 'Exact XP total to set', type: 4, required: true },
          { name: 'user', description: 'Target user (defaults to yourself)', type: 6, required: false },
        ],
      },
      {
        name: 'remove',
        description: 'Subtract XP from a player (Admin)',
        type: 1,
        options: [
          { name: 'amount', description: 'XP amount to remove', type: 4, required: true },
          { name: 'user', description: 'Target user (defaults to yourself)', type: 6, required: false },
        ],
      },
      {
        name: 'reset',
        description: 'Reset a player XP to 0 (Admin)',
        type: 1,
        options: [
          { name: 'user', description: 'Target user (defaults to yourself)', type: 6, required: false },
        ],
      },
      {
        name: 'multiplier',
        description: 'Set server or role XP multiplier (0.25x - 5.0x)',
        type: 1,
        options: [
          { name: 'value', description: 'Multiplier (e.g. 2 for 2x XP)', type: 3, required: true },
          { name: 'role', description: 'Optional role name', type: 3, required: false },
        ],
      },
    ],
  },
  {
    name: 'ignore',
    description: 'Toggle ignored channels or roles for AscendX commands & XP',
    options: [
      {
        name: 'channel',
        description: 'Toggle ignoring a channel ID or mention',
        type: 1,
        options: [{ name: 'channel', description: 'Channel mention or ID', type: 3, required: true }],
      },
      {
        name: 'role',
        description: 'Toggle ignoring a role for XP gain',
        type: 1,
        options: [{ name: 'role', description: 'Role name or ID', type: 3, required: true }],
      },
      { name: 'list', description: 'List ignored channels and roles', type: 1 },
    ],
  },
  {
    name: 'levelup',
    description: 'Configure server level-up announcement channel, message, and policy',
    options: [
      { name: 'settings', description: 'View current level-up announcement settings', type: 1 },
      {
        name: 'channel',
        description: 'Set a dedicated level-up channel, Current Channel, or DM delivery',
        type: 1,
        options: [
          {
            name: 'channel',
            description: 'Pick the channel where level-up profile cards will be posted',
            type: 7,
            required: false,
          },
          {
            name: 'mode',
            description: 'Delivery mode (auto-selects Custom when a channel is picked)',
            type: 3,
            required: false,
            choices: [
              { name: 'Current Channel', value: 'current' },
              { name: 'Custom Channel', value: 'custom' },
              { name: 'Direct Message', value: 'dm' },
            ],
          },
        ],
      },
      { name: 'enable', description: 'Enable level-up announcements', type: 1 },
      { name: 'disable', description: 'Disable level-up announcements', type: 1 },
      {
        name: 'message',
        description: 'Set custom level-up message ({user}, {level}, {division})',
        type: 1,
        options: [{ name: 'value', description: 'Level-up message template', type: 3, required: true }],
      },
      {
        name: 'preview',
        description: 'Preview a level-up announcement message',
        type: 1,
        options: [{ name: 'value', description: 'Optional custom template to test', type: 3, required: false }],
      },
      {
        name: 'policy',
        description: 'Set minimum announced level and milestone-only toggle',
        type: 1,
        options: [
          { name: 'minimum', description: 'Minimum level to announce (1-500)', type: 4, required: true },
          {
            name: 'milestones',
            description: 'Only announce milestone levels?',
            type: 3,
            required: true,
            choices: [
              { name: 'Every Level', value: 'false' },
              { name: 'Milestones Only', value: 'true' },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'language',
    description: 'Configure your personal or server default AscendX language',
    options: [
      {
        name: 'personal',
        description: 'Set your personal language preference',
        type: 1,
        options: [
          {
            name: 'value',
            description: 'Language code',
            type: 3,
            required: true,
            choices: [
              { name: 'English', value: 'en' },
              { name: 'Japanese', value: 'ja' },
              { name: 'Spanish', value: 'es' },
              { name: 'French', value: 'fr' },
              { name: 'German', value: 'de' },
              { name: 'Portuguese', value: 'pt' },
              { name: 'Korean', value: 'ko' },
            ],
          },
        ],
      },
      {
        name: 'server',
        description: 'Set this server default language (Admin)',
        type: 1,
        options: [
          {
            name: 'value',
            description: 'Language code',
            type: 3,
            required: true,
            choices: [
              { name: 'English', value: 'en' },
              { name: 'Japanese', value: 'ja' },
              { name: 'Spanish', value: 'es' },
              { name: 'French', value: 'fr' },
              { name: 'German', value: 'de' },
              { name: 'Portuguese', value: 'pt' },
              { name: 'Korean', value: 'ko' },
            ],
          },
        ],
      },
      { name: 'view', description: 'View active personal and server language settings', type: 1 },
    ],
  },
  {
    name: 'owner',
    description: 'AscendX Bot Owner control panel & live administration (Owners Only)',
    options: [
      { name: 'status', description: 'Inspect bot health, owner count, and global store metrics', type: 1 },
      {
        name: 'grant_ac',
        description: 'Grant Ascend Coins to a player (Owners Only)',
        type: 1,
        options: [
          { name: 'user', description: 'Target user', type: 6, required: true },
          { name: 'amount', description: 'AC amount to grant', type: 4, required: true },
        ],
      },
      {
        name: 'grant_pack',
        description: 'Grant a milestone pack to a player (Owners Only)',
        type: 1,
        options: [
          { name: 'user', description: 'Target user', type: 6, required: true },
          { name: 'pack', description: 'Pack to grant', type: 3, required: true, choices: PACK_CHOICES },
        ],
      },
      { name: 'guilds', description: 'Inspect persisted per-guild configurations', type: 1 },
      {
        name: 'reset_season',
        description: 'Reset all players, clans, and raids and start a fresh season (Owners Only)',
        type: 1,
        options: [
          {
            name: 'confirm',
            description: 'Type RESET to confirm wiping all player progress',
            type: 3,
            required: true,
          },
          {
            name: 'season_number',
            description: 'Season number to start (default: 1)',
            type: 4,
            required: false,
          },
          {
            name: 'season_name',
            description: 'Optional custom season title (e.g. Season 1 — The Awakening)',
            type: 3,
            required: false,
          },
        ],
      },
    ],
  },
  // === Phase 4: Ascension, Social, Economy & Utilities/Privacy ===
  {
    name: 'rival',
    description: 'Challenge rivals, accept rivalries, and compare Ascension stats',
    options: [
      {
        name: 'request',
        description: 'Send a rivalry challenge to another player',
        type: 1,
        options: [{ name: 'user', description: 'Player to challenge', type: 6, required: true }],
      },
      {
        name: 'accept',
        description: 'Accept an incoming rivalry challenge',
        type: 1,
        options: [{ name: 'user', description: 'Challenger to accept', type: 6, required: true }],
      },
      {
        name: 'compare',
        description: 'Compare XP, ELO, cards, and AC head-to-head with a rival',
        type: 1,
        options: [{ name: 'user', description: 'Rival to compare', type: 6, required: true }],
      },
      {
        name: 'remove',
        description: 'End a rivalry with another player',
        type: 1,
        options: [{ name: 'user', description: 'Rival to remove', type: 6, required: true }],
      },
      { name: 'list', description: 'View active rivals and pending challenges', type: 1 },
    ],
  },
  {
    name: 'halloffame',
    description: 'View the all-time AscendX Hall of Fame legends',
    options: [{ name: 'history', description: 'Inspect Season 1 Hall of Fame record holders', type: 1 }],
  },
  {
    name: 'activity',
    description: 'View your 7-day AscendX activity heatmap and streaks',
    options: [
      {
        name: 'heatmap',
        description: 'Render a 7-day activity heatmap',
        type: 1,
        options: [{ name: 'user', description: 'Optional player to inspect', type: 6, required: false }],
      },
    ],
  },
  {
    name: 'rewind',
    description: 'Generate your monthly or yearly AscendX RPG recap card',
    options: [
      { name: 'monthly', description: 'View your monthly AscendX Rewind', type: 1 },
      { name: 'yearly', description: 'View your yearly AscendX Rewind', type: 1 },
    ],
  },
  {
    name: 'wishlist',
    description: 'Manage your chase card wishlist and top favourite target',
    options: [
      {
        name: 'add',
        description: 'Add a chase card to your wishlist',
        type: 1,
        options: [{ name: 'card', description: 'Card name or ID', type: 3, required: true }],
      },
      {
        name: 'remove',
        description: 'Remove a card from your wishlist',
        type: 1,
        options: [{ name: 'card', description: 'Card name or ID', type: 3, required: true }],
      },
      {
        name: 'favourite',
        description: 'Pin your #1 favourite chase card',
        type: 1,
        options: [{ name: 'card', description: 'Card name or ID', type: 3, required: true }],
      },
      {
        name: 'view',
        description: 'View your or another player chase wishlist',
        type: 1,
        options: [{ name: 'user', description: 'Optional player', type: 6, required: false }],
      },
    ],
  },
  {
    name: 'showcase',
    description: 'Curate up to 6 featured cards in your personal gallery',
    options: [
      {
        name: 'add',
        description: 'Add an owned card to your showcase',
        type: 1,
        options: [{ name: 'card', description: 'Owned card name or UID', type: 3, required: true }],
      },
      {
        name: 'remove',
        description: 'Remove a card from your showcase',
        type: 1,
        options: [{ name: 'card', description: 'Card name or UID', type: 3, required: true }],
      },
      {
        name: 'edit',
        description: 'Update your showcase tagline caption',
        type: 1,
        options: [{ name: 'note', description: 'Tagline text (max 120 chars)', type: 3, required: true }],
      },
      {
        name: 'visibility',
        description: 'Set your showcase to Public or Private',
        type: 1,
        options: [
          {
            name: 'mode',
            description: 'Visibility setting',
            type: 3,
            required: true,
            choices: [
              { name: 'Public', value: 'public' },
              { name: 'Private', value: 'private' },
            ],
          },
        ],
      },
      {
        name: 'view',
        description: 'Display your or another player card showcase',
        type: 1,
        options: [{ name: 'user', description: 'Optional player', type: 6, required: false }],
      },
    ],
  },
  {
    name: 'friend',
    description: 'Send friend requests, manage friends, and compare your circle leaderboard',
    options: [
      {
        name: 'request',
        description: 'Send a friend request to another player',
        type: 1,
        options: [{ name: 'user', description: 'Player to add', type: 6, required: true }],
      },
      {
        name: 'accept',
        description: 'Accept an incoming friend request',
        type: 1,
        options: [{ name: 'user', description: 'Player to accept', type: 6, required: true }],
      },
      {
        name: 'remove',
        description: 'Remove a player from your friends list',
        type: 1,
        options: [{ name: 'user', description: 'Friend to remove', type: 6, required: true }],
      },
      { name: 'list', description: 'View your AscendX friends and pending requests', type: 1 },
      { name: 'leaderboard', description: 'Rank your friends circle by Ascension XP', type: 1 },
    ],
  },
  {
    name: 'rep',
    description: 'Give daily +1 Reputation & +75 AC or check Reputation profiles',
    options: [
      {
        name: 'give',
        description: 'Give daily +1 Reputation and +75 AC to another player',
        type: 1,
        options: [{ name: 'user', description: 'Player to commend', type: 6, required: true }],
      },
      {
        name: 'profile',
        description: 'Check your or another player Reputation total',
        type: 1,
        options: [{ name: 'user', description: 'Optional player', type: 6, required: false }],
      },
    ],
  },
  {
    name: 'economy',
    description: 'Inspect AscendX economy metrics and transaction history',
    options: [
      { name: 'stats', description: 'View global & personal Ascend Coins statistics', type: 1 },
      { name: 'history', description: 'View your recent Ascend Coins ledger', type: 1 },
    ],
  },
  {
    name: 'rewards',
    description: 'View, claim, and track daily/weekly/monthly & global level-up rewards',
    options: [
      { name: 'view', description: 'Check ready stipends and bonuses', type: 1 },
      { name: 'claim', description: 'Claim all ready stipend & global level rewards', type: 1 },
      { name: 'levels', description: 'View global level-up banners, backgrounds, frames & effects', type: 1 },
      { name: 'history', description: 'View claimed milestone pack & cosmetic history', type: 1 },
      { name: 'upcoming', description: 'Preview upcoming level milestone packs & cosmetics', type: 1 },
    ],
  },
  {
    name: 'progress',
    description: 'View visual XP, Codex, and Achievement progress bars',
    options: [{ name: 'user', description: 'Optional player to inspect', type: 6, required: false }],
  },
  {
    name: 'challenges',
    description: 'Check active daily & weekly AscendX progression challenges',
  },
  {
    name: 'transactions',
    description: 'Inspect your recent Ascend Coins transaction ledger',
  },
  {
    name: 'info',
    description: 'AscendX Encyclopedia: inspect crates, cards, foils, ranks, privacy & commands',
    options: [
      {
        name: 'topic',
        description: 'Encyclopedia topic',
        type: 3,
        required: false,
        choices: [
          { name: 'Bot Overview', value: 'bot' },
          { name: 'Crates & Prices', value: 'crates' },
          { name: 'Milestone Packs', value: 'packs' },
          { name: '103 Card Codex', value: 'cards' },
          { name: '12 Foil Mutations', value: 'mutations' },
          { name: '10 Rarity Tiers', value: 'rarity' },
          { name: '12 Ranked Divisions', value: 'ranks' },
          { name: 'Levels & Prestige', value: 'levels' },
          { name: 'XP & Multipliers', value: 'xp' },
          { name: 'AC Economy', value: 'economy' },
          { name: '62 Cosmetics', value: 'customization' },
          { name: 'Visual Effects', value: 'effects' },
          { name: 'Level Roles', value: 'levelroles' },
          { name: 'Custom Commands', value: 'customcommands' },
          { name: 'Rewards & Stipends', value: 'rewards' },
          { name: 'Season 1 — The Awakening', value: 'season' },
          { name: '7 Faction Collections', value: 'collection' },
          { name: 'Profiles & Showcases', value: 'profile' },
          { name: 'Website & Client', value: 'website' },
          { name: 'Privacy & Data', value: 'privacy' },
          { name: 'Latest Updates', value: 'updates' },
          { name: 'Features', value: 'feature' },
          { name: 'Server Summary', value: 'server' },
          { name: 'User Info', value: 'user' },
        ],
      },
      { name: 'command', description: 'Inspect exact syntax for a specific command', type: 3, required: false },
      { name: 'user', description: 'Optional player (when topic is user)', type: 6, required: false },
    ],
  },
  {
    name: 'preferences',
    description: 'Manage personal AscendX alerts and notification preferences',
    options: [
      { name: 'view', description: 'View your active preferences', type: 1 },
      {
        name: 'set',
        description: 'Toggle DM alerts and level-up pings',
        type: 1,
        options: [
          {
            name: 'dm_alerts',
            description: 'Direct message notifications',
            type: 3,
            required: false,
            choices: [
              { name: 'On', value: 'on' },
              { name: 'Off', value: 'off' },
            ],
          },
          {
            name: 'levelup_pings',
            description: 'Level-up pings',
            type: 3,
            required: false,
            choices: [
              { name: 'On', value: 'on' },
              { name: 'Off', value: 'off' },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'privacy',
    description: 'Control your AscendX profile and showcase visibility',
    options: [
      { name: 'view', description: 'View your current privacy settings', type: 1 },
      {
        name: 'visibility',
        description: 'Set profile & showcase to Public or Private',
        type: 1,
        options: [
          {
            name: 'mode',
            description: 'Visibility mode',
            type: 3,
            required: true,
            choices: [
              { name: 'Public', value: 'public' },
              { name: 'Private', value: 'private' },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'data',
    description: 'Export or permanently erase your personal AscendX Bot RPG data',
    options: [
      { name: 'export', description: 'Export a summary of your stored AscendX data', type: 1 },
      {
        name: 'delete',
        description: 'Permanently delete your stored AscendX bot RPG record',
        type: 1,
        options: [{ name: 'confirm', description: 'Type DELETE to confirm permanent erasure', type: 3, required: true }],
      },
    ],
  },
  {
    name: 'collect',
    description: 'Collect a wild AscendX card that spawned from server chat activity',
  },
  {
    name: 'cardspawn',
    description: 'Configure wild chat card spawns in this server (Admin)',
    options: [
      { name: 'status', description: 'View wild card spawn status, activity progress & rarity odds', type: 1 },
      { name: 'enable', description: 'Enable wild chat card spawns in this server', type: 1 },
      { name: 'disable', description: 'Disable wild chat card spawns in this server', type: 1 },
      {
        name: 'channel',
        description: 'Bind a dedicated wild card spawn channel (omit to spawn in active chat)',
        type: 1,
        options: [
          {
            name: 'channel',
            description: 'Target text channel (leave blank to reset to active chat channel)',
            type: 7,
            required: false,
          },
        ],
      },
      {
        name: 'rate',
        description: 'Configure chat message count range & cooldown between wild card spawns',
        type: 1,
        options: [
          { name: 'min_messages', description: 'Minimum qualifying chat messages (15-200)', type: 4, required: true },
          { name: 'max_messages', description: 'Maximum qualifying chat messages (20-300)', type: 4, required: false },
          { name: 'cooldown_minutes', description: 'Minimum minutes between spawns (2-60)', type: 4, required: false },
        ],
      },
    ],
  },
];
