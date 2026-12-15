import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request } from 'express';
import {
  DISCORD_SESSION_HEADER,
  SESSION_COOKIE_NAME,
  getSession,
  verifySignedDiscordSessionToken,
  type DiscordUserInfo,
} from './oauthHelpers.ts';
import { isBotOwner } from './botPermissions.ts';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const DEFAULT_OWNER_EMAILS = ['thekinggodoflord@gmail.com', 'bikashmayur@gmail.com'];

let cachedProjectId: string | null = null;
let certCache: { certs: Record<string, string>; expiresAt: number } | null = null;

function getFirebaseProjectId(): string {
  if (cachedProjectId !== null) return cachedProjectId;
  try {
    const raw = fs.readFileSync(path.resolve('firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: unknown };
    if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
      cachedProjectId = parsed.projectId.trim();
      return cachedProjectId;
    }
  } catch {
    // fallback below
  }
  cachedProjectId = process.env['FIREBASE_PROJECT_ID']?.trim() || '';
  return cachedProjectId;
}

export function getConfiguredOwnerEmails(): string[] {
  const seen = new Set<string>(DEFAULT_OWNER_EMAILS.map((e) => e.toLowerCase()));
  const raw = process.env['OWNER_EMAILS']?.trim() || '';
  if (raw) {
    for (const part of raw.split(/[\s,;]+/)) {
      const clean = part.trim().toLowerCase();
      if (clean && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        seen.add(clean);
      }
    }
  }
  return Array.from(seen);
}

export function isOwnerEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getConfiguredOwnerEmails().includes(normalized);
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const decoded = Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
    return JSON.parse(decoded) as T;
  } catch {
    return null;
  }
}

function decodeBase64UrlBuffer(segment: string): Buffer | null {
  try {
    const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    return Buffer.from(padded + '='.repeat(padLen), 'base64');
  } catch {
    return null;
  }
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }
  const resp = await fetch(GOOGLE_CERTS_URL, {
    signal: AbortSignal.timeout(5_000),
  });
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase public keys (${resp.status})`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cc);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Math.min(86_400, Number(maxAgeMatch[1]))) : 3600;
  certCache = { certs, expiresAt: now + maxAgeSec * 1000 };
  return certs;
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

export async function verifyFirebaseIdToken(
  token: string,
  customCerts?: Record<string, string>,
): Promise<VerifiedFirebaseToken | null> {
  if (!token || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: unknown; kid?: unknown }>(headerB64);
  const payload = decodeBase64UrlJson<Record<string, unknown>>(payloadB64);
  const signature = decodeBase64UrlBuffer(sigB64);
  if (!header || !payload || !signature) return null;

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid.trim()) {
    return null;
  }

  const projectId = getFirebaseProjectId();
  if (!projectId) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const exp = typeof payload['exp'] === 'number' ? payload['exp'] : 0;
  const iat = typeof payload['iat'] === 'number' ? payload['iat'] : 0;
  const authTime = typeof payload['auth_time'] === 'number' ? payload['auth_time'] : 0;
  const aud = typeof payload['aud'] === 'string' ? payload['aud'] : '';
  const iss = typeof payload['iss'] === 'string' ? payload['iss'] : '';
  const sub = typeof payload['sub'] === 'string' ? payload['sub'] : '';

  if (aud !== projectId) return null;
  if (iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (!sub || sub.length > 128) return null;
  if (exp <= nowSec - 30) return null;
  if (iat > nowSec + 300) return null;
  if (authTime > nowSec + 300) return null;

  let certs = customCerts ?? (await fetchGooglePublicCerts(false));
  let pem = certs[header.kid];
  if (!pem && !customCerts) {
    certs = await fetchGooglePublicCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) return null;

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    if (!verifier.verify(pem, signature)) {
      return null;
    }
  } catch {
    return null;
  }

  return {
    uid: sub,
    email: typeof payload['email'] === 'string' ? payload['email'] : '',
    emailVerified: payload['email_verified'] === true,
    name: typeof payload['name'] === 'string' ? payload['name'] : '',
  };
}

export interface OwnerIdentity {
  isOwner: boolean;
  via: 'firebase' | 'discord' | null;
  label: string | null;
  uid: string | null;
}

export function resolveDiscordSessionUser(req: Request): DiscordUserInfo | null {
  const headerToken = req.headers[DISCORD_SESSION_HEADER];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    const fromHeader = verifySignedDiscordSessionToken(headerToken);
    if (fromHeader) return fromHeader;
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer axd.')) {
    const fromBearer = verifySignedDiscordSessionToken(authHeader.slice(7).trim());
    if (fromBearer) return fromBearer;
  }

  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  if (sid) {
    const session = getSession(sid);
    if (session?.user) return session.user;
    const fromCookie = verifySignedDiscordSessionToken(sid);
    if (fromCookie) return fromCookie;
  }

  return null;
}

export async function resolveOwnerIdentity(req: Request): Promise<OwnerIdentity> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ') && !authHeader.startsWith('Bearer axd.')) {
    const rawToken = authHeader.slice(7).trim();
    try {
      const verified = await verifyFirebaseIdToken(rawToken);
      if (verified && verified.emailVerified && isOwnerEmail(verified.email)) {
        return {
          isOwner: true,
          via: 'firebase',
          label: verified.email.toLowerCase(),
          uid: verified.uid,
        };
      }
    } catch {
      // fall through to Discord owner check
    }
  }

  const discordUser = resolveDiscordSessionUser(req);
  if (discordUser && isBotOwner(discordUser.id)) {
    return {
      isOwner: true,
      via: 'discord',
      label: `@${discordUser.username}`,
      uid: discordUser.id,
    };
  }

  return { isOwner: false, via: null, label: null, uid: null };
}
