// Owner & Guild Administration authorization helpers for AscendX Bot v5.0

const DISCORD_SNOWFLAKE_RE = /^\d{15,22}$/;
const PERM_ADMINISTRATOR = 0x8n;
const PERM_MANAGE_GUILD = 0x20n;

export const DEFAULT_OWNER_DISCORD_IDS = ['767746921565519893'] as const;

/**
 * Returns the list of configured Bot Owner Discord Snowflake IDs, combining
 * the built-in primary owner ID and any additional IDs from `DISCORD_OWNER_IDS`.
 */
export function getConfiguredOwnerIds(): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const id of DEFAULT_OWNER_DISCORD_IDS) {
    if (DISCORD_SNOWFLAKE_RE.test(id) && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  const raw = process.env['DISCORD_OWNER_IDS']?.trim() || '';
  if (raw) {
    for (const part of raw.split(/[\s,;]+/)) {
      const clean = part.trim();
      if (DISCORD_SNOWFLAKE_RE.test(clean) && !seen.has(clean)) {
        seen.add(clean);
        ids.push(clean);
      }
    }
  }
  return ids;
}

export function isBotOwner(userId: string | undefined | null): boolean {
  if (!userId) return false;
  const clean = String(userId).trim();
  if (!clean) return false;
  return getConfiguredOwnerIds().includes(clean);
}

/**
 * Checks whether a Discord permissions bitfield (string or bigint) grants
 * Administrator (0x8) or Manage Server (0x20).
 */
export function hasGuildAdminPermission(
  permissionsBitfield: string | bigint | number | undefined | null,
): boolean {
  if (permissionsBitfield === undefined || permissionsBitfield === null) return false;
  try {
    const bits =
      typeof permissionsBitfield === 'bigint'
        ? permissionsBitfield
        : BigInt(String(permissionsBitfield).trim());
    return (
      (bits & PERM_ADMINISTRATOR) === PERM_ADMINISTRATOR ||
      (bits & PERM_MANAGE_GUILD) === PERM_MANAGE_GUILD
    );
  } catch {
    return false;
  }
}

/**
 * Authorizes server-administration actions (prefix changes, welcome/levelup setup,
 * level roles, XP adjustments, command settings, aliases).
 *
 * Allowed if:
 *  - User is one of the configured Bot Owners (`DISCORD_OWNER_IDS`), OR
 *  - User holds Discord `Administrator` / `Manage Server` permission in that guild.
 */
export function canManageGuild(
  userId: string | undefined | null,
  permissionsBitfield: string | bigint | number | undefined | null,
): boolean {
  if (isBotOwner(userId)) return true;
  return hasGuildAdminPermission(permissionsBitfield);
}
