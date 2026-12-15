# AscendX Definitive Edition v5.0 — Development Progress

Last Updated: 2026-12-15
Target Runtime: Cloud Run (`NODE_ENV=production node server.ts` on `PORT=3000`) + Discord Gateway (`AscendX#5070`) + Firebase Firestore + React/Vite Web Vault

---

## Phase Completion Summary

### Phase 1 — Core Anime Web Platform, Firebase Vault & Discord OAuth2 (`COMPLETE`)
- Full anime-gaming web experience preserving AscendX v5.0 branding, 103 official card artworks, 12 collector foil finishes, 6 crates, 16 milestone packs, 62 shop cosmetics, and 12 ranked divisions (`src/data/ascendxData.ts`).
- Scroll animations, interactive 3D foil card tilt, crate pull simulator, odds calculator, Profile Studio, and Creator HUD Lab.
- Persistent Firebase Firestore user vault & security rules (`firestore.rules`, `firestore.rules.test.ts`).
- Discord OAuth2 account linking with CSRF state binding (`server/oauthHelpers.ts`, `server.ts`).
- Cloud Run production compatibility verified (`node server.ts` direct Node 22 ESM execution with `.ts` imports and immediate port binding).

### Phase 2 — Live Discord Bot Gateway, RPG Core & Interactive `/help` (`COMPLETE`)
- Live Discord Gateway client (`server/discordGateway.ts`) running **`AscendX#5070`** (`1580864417552400437`) alongside Ed25519-verified HTTP Interactions (`server/discordBot.ts`).
- Core RPG economy & collection engine (`server/botStore.ts`, `server/botExtendedHandlers.ts`):
  - Crates & packs (`/pull`, `/crates`, `/packs`), 103-card vault & evolution (`/cards`, `/book`, `/museum`), Foil Forge (`/craft`), custom collector albums (`/album`).
  - 3-Card Battle Arena (`/battle`), Ninth Bell Co-op Raid Boss (`/raid`), Clans (`/clan`), 1-for-1 Card Trading (`/trade`), Interactive Arcade (`/game` with clickable Discord buttons).
  - Community giveaways (`/giveaway`), live polls (`/poll`), reminders (`/remind`), goals (`/goals`), birthdays (`/birthday`), custom commands (`/customcommand`), and 5-tab interactive `/help` menu.
- Persistent bot state store (`data/bot-state.json`) with automatic backfilling of new schema fields.

### Phase 3 — Multi-Owner Authorization, Per-Server Prefix (`ax<`) & Server Administration (`COMPLETE`)
- **Multi-Owner & Guild Admin Permissions (`server/botPermissions.ts`):**
  - Supports multiple configured bot owner Discord Snowflake IDs via `DISCORD_OWNER_IDS` (comma/space-separated in environment Secrets, supporting both owners).
  - Enforces Discord `ADMINISTRATOR` (`0x8`) and `MANAGE_GUILD` (`0x20`) permission bitfields on all server configuration commands.
- **Per-Server Guild Configuration Persistence (`server/botStore.ts`):**
  - Added `guilds: Record<string, BotGuildConfig>` storing per-guild custom prefix (default `ax<`), custom aliases, welcome settings, level roles & stacking mode, XP multiplier, ignored channels, level-up announcement controls, per-command enable/disable toggles & cooldowns, and guild language.
- **Full Server Administration Command Suite (`server/botAdminHandlers.ts`, `server/botCommands.ts`):**
  - `/prefix view|set|reset` (server-isolated custom prefix; default `ax<`)
  - `/aliases add|remove|list` (per-server multi-word command shortcuts for prefix chat)
  - `/welcome set|toggle|preview`
  - `/levelroles add|remove|list|mode`
  - `/commandsettings disable|enable|set|reset|list` (enforced live in `handleDiscordInteraction`)
  - `/ignore channel|role|list` (enforced live in `handleDiscordInteraction`, admin-bypass safe)
  - `/xp add|remove|set|multiplier`
  - `/levelup settings|channel|toggle`
  - `/language view|personal|server`
  - `/setup` & `/settings`
  - `/owner status|grant_ac|grant_pack|guilds` (strictly restricted to configured Bot Owners)
- **Prefix Engine Upgrade (`server/botPrefixParser.ts`, `server/discordGateway.ts`):**
  - Per-guild prefix matching (default `ax<`, fallback `@AscendX` mention), per-guild custom alias expansion, 50+ built-in chat shortcuts (`ax<p`, `ax<b`, `ax<hug`, `ax<wl`, `ax<hof`, `ax<sc`, etc.), and guild/channel/member permission forwarding on both slash commands and prefix messages.

### Phase 4 — Ascension, Social, Economy, Encyclopedia & Privacy Suite (`COMPLETE`)
- **Implemented in `server/botAscensionHandlers.ts` & registered in `server/botCommands.ts` (76 top-level slash command groups total, within Discord's 100-command limit):**
  - `/rival request|accept|list|compare|remove`
  - `/halloffame history|season`
  - `/activity heatmap|streak` (with automatic daily activity recording per interaction)
  - `/rewind monthly|yearly`
  - `/wishlist add|remove|view|favourite`
  - `/showcase view|set|remove|note|privacy`
  - `/friend request|accept|list|leaderboard|remove`
  - `/rep give|profile`
  - `/economy stats|history`, `/transactions`, `/rewards view|claim`, `/progress`, `/challenges`
  - `/info [topic]` (24 encyclopedia topics + command guide lookup)
  - `/preferences view|set`, `/privacy view|visibility`, `/data export|delete` (requires explicit `confirm:DELETE`)

---

## Architecture & Module Inventory
- `server.ts` — Express + Vite dev/prod server, Cloud Run port binding, Discord OAuth2 & Bot HTTP/Gateway routes
- `server/botCommands.ts` — 76 Discord Application Command definitions (strictly schema-validated)
- `server/botPermissions.ts` — Multi-owner ID parser (`DISCORD_OWNER_IDS`) & Discord guild permission bitfield checks
- `server/botStore.ts` — Persistent player, guild, raid, clan, trade, giveaway, poll & cooldown state
- `server/botPrefixParser.ts` — Server-specific `ax<` prefix & alias parser with quoted args, fuzzy choices & mention resolution
- `server/botAdminHandlers.ts` — Phase 3 Server Administration & Owner command handlers
- `server/botAscensionHandlers.ts` — Phase 4 Ascension, Social, Economy, Encyclopedia & Privacy command handlers
- `server/botExtendedHandlers.ts` — Interactive 5-tab `/help`, Battle Arena, Crafting, Albums, Giveaways, Goals, Reminders, Birthdays, Custom Commands
- `server/discordBot.ts` — Core interaction router, Ed25519 verification, guild policy enforcement, core RPG commands
- `server/discordGateway.ts` — Live `discord.js` Gateway bot (`MessageContent` intent enabled, auto-syncs all 76 commands)
- `server/discordBot.test.ts` — Unit tests covering Ed25519 verification, RPG loop, interactive `/help`, `ax<` prefix, Phase 3 Admin/Owner/Prefix/Cooldowns, Phase 4 Social/Rivals/Privacy/Data, and strict Discord command schema compliance

---

## Known Blockers & External Dependencies (Honest Status)
1. **Bot Owner Discord IDs (`DISCORD_OWNER_IDS`) Not Configured in Secrets:**
   - The workspace did not contain the two numeric Discord owner user IDs. Multi-owner authorization is fully implemented and unit-tested, and `DISCORD_OWNER_IDS` is documented in `.env.example`, but `/owner` commands will remain locked until both numeric Discord user IDs are added to `DISCORD_OWNER_IDS` (comma-separated, e.g. `123456789012345678,987654321098765432`) in AI Studio Settings → Secrets.
2. **Independent GitHub Pages Website (`ascendx.mayurbg.in`) Outside Workspace:**
   - This AI Studio container only houses the AscendX full-stack web app and Discord bot repository. It has no git credentials or filesystem access to push updates to an external GitHub Pages repository; any static mirror updates on GitHub Pages must be synced from that separate repository.
3. **Live Discord Server Slash Command Rollout:**
   - Global slash commands sync automatically on bot startup (`client.application.commands.set(...)`). Discord propagates global command list updates across clients within seconds to a few minutes.
