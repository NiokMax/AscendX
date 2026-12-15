import crypto from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 5000;

export interface DiscordUserInfo {
  id: string;
  username: string;
  globalName: string;
  avatarUrl: string;
}

interface PendingStateEntry {
  nonceHash: string;
  clientNonceHash?: string;
  returnOrigin: string;
  expiresAt: number;
}

interface SessionEntry {
  accessToken: string;
  user: DiscordUserInfo;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, SessionEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export const DEFAULT_PUBLIC_SITE_URL = 'https://ascendx.mayurbg.in';
export const DEFAULT_BACKEND_URL =
  'https://ascendx-848881120657.asia-southeast1.run.app';
export const DEFAULT_PUBLISHED_ALIAS_URL = 'https://ascendx.ai.studio';

const SHA256_HEX_RE = /^[a-f0-9]{64}$/;

export function getAppUrl(): string {
  const raw =
    process.env['APP_URL']?.trim() ||
    (process.env['K_SERVICE'] || process.env['NODE_ENV'] === 'production'
      ? DEFAULT_BACKEND_URL
      : 'http://localhost:3000');
  return raw.replace(/\/+$/, '');
}

export function getPublicSiteUrl(): string {
  const raw = process.env['PUBLIC_SITE_URL']?.trim() || DEFAULT_PUBLIC_SITE_URL;
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function getPublicSiteOrigin(): string {
  return new URL(getPublicSiteUrl()).origin;
}

export function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>([
    getExpectedOrigin(),
    getPublicSiteOrigin(),
    new URL(DEFAULT_PUBLISHED_ALIAS_URL).origin,
  ]);
  const extra = process.env['EXTRA_ALLOWED_ORIGINS']?.trim();
  if (extra) {
    for (const raw of extra.split(',')) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      try {
        allowed.add(new URL(trimmed).origin);
      } catch {
        // ignore invalid origin entries
      }
    }
  }
  return allowed;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  return Boolean(originHeader && getAllowedOrigins().has(originHeader));
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(opts?: {
  returnOrigin?: string;
  clientNonceHash?: string;
}): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const safeReturnOrigin =
    opts?.returnOrigin && getAllowedOrigins().has(opts.returnOrigin)
      ? opts.returnOrigin
      : getExpectedOrigin();
  const safeClientNonceHash =
    opts?.clientNonceHash && SHA256_HEX_RE.test(opts.clientNonceHash)
      ? opts.clientNonceHash
      : undefined;

  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    clientNonceHash: safeClientNonceHash,
    returnOrigin: safeReturnOrigin,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export interface ConsumedOAuthState {
  valid: boolean;
  returnOrigin: string;
  clientNonceHash?: string;
}

export function consumeOAuthStateDetailed(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): ConsumedOAuthState {
  const fallbackOrigin = getExpectedOrigin();
  if (!incomingState) return { valid: false, returnOrigin: fallbackOrigin };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false, returnOrigin: fallbackOrigin };
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) {
    return { valid: false, returnOrigin: entry.returnOrigin };
  }

  const hasValidCookie = (() => {
    if (!cookieNonce) return false;
    const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
    const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
    return (
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf)
    );
  })();

  // Same-origin flows strictly require the HttpOnly state cookie.
  // Allowlisted cross-origin static site flows (e.g., ascendx.mayurbg.in) may also
  // complete when third-party cookies are blocked, because the opener validates the
  // single-use clientNonceHash sent exclusively to entry.returnOrigin.
  const isCrossOriginWithClientProof =
    entry.returnOrigin !== getExpectedOrigin() &&
    getAllowedOrigins().has(entry.returnOrigin) &&
    Boolean(entry.clientNonceHash);

  const valid = hasValidCookie || isCrossOriginWithClientProof;
  return {
    valid,
    returnOrigin: entry.returnOrigin,
    clientNonceHash: entry.clientNonceHash,
  };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): boolean {
  return consumeOAuthStateDetailed(incomingState, cookieNonce).valid;
}

export function saveSession(
  sessionId: string,
  accessToken: string,
  user: DiscordUserInfo,
): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, {
    accessToken,
    user,
    expiresAt: now + SESSION_TTL_MS,
  });
}

export function getSession(sessionId: string | undefined): SessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
  opts?: {
    targetOrigin?: string;
    nonceHash?: string;
    user?: DiscordUserInfo;
  },
): string {
  const safeTargetOrigin =
    opts?.targetOrigin && getAllowedOrigins().has(opts.targetOrigin)
      ? opts.targetOrigin
      : null;

  // Never include OAuth access tokens or secrets in postMessage payloads — only public profile fields.
  const publicUser = opts?.user
    ? {
        id: String(opts.user.id),
        username: String(opts.user.username),
        globalName: String(opts.user.globalName),
        avatarUrl: String(opts.user.avatarUrl),
      }
    : undefined;

  const payload = success
    ? {
        type: 'OAUTH_AUTH_SUCCESS',
        ...(opts?.nonceHash ? { nonceHash: opts.nonceHash } : {}),
        ...(publicUser ? { user: publicUser } : {}),
      }
    : {
        type: 'OAUTH_AUTH_ERROR',
        error: errorMessage || 'Authentication failed',
        ...(opts?.nonceHash ? { nonceHash: opts.nonceHash } : {}),
      };

  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeOriginJson = safeTargetOrigin
    ? JSON.stringify(safeTargetOrigin).replace(/</g, '\\u003c')
    : 'window.location.origin';
  const fallbackHref = JSON.stringify(
    safeTargetOrigin ? `${safeTargetOrigin}/#account` : '/#bot',
  ).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Discord linked successfully. Closing window...'
    : 'Discord linking could not be completed. You can close this window.';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>AscendX — Discord OAuth</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #100d19;
        color: #f4eef8;
        font-family: system-ui, -apple-system, sans-serif;
        text-align: center;
        padding: 24px;
      }
      p {
        max-width: 360px;
        line-height: 1.5;
        color: #c8bdd6;
      }
    </style>
  </head>
  <body>
    <script>
      (function () {
        var msg = ${safeJson};
        var targetOrigin = ${safeOriginJson};
        if (window.opener) {
          window.opener.postMessage(msg, targetOrigin);
          window.close();
        } else {
          window.location.href = ${fallbackHref};
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
