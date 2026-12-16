import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onAuthStateChanged,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateDoc,
  where,
  writeBatch,
  type User,
} from '../lib/firebaseClient';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { CURRENT_SEASON_EPOCH, CURRENT_SEASON_NAME } from '../data/seasonConfig';
import {
  CARDS,
  CRATES,
  DIVISIONS,
  FINISHES,
  ROADMAP_PHASES,
  SEED_CLANS,
  SEED_LEADERBOARD,
  type CrateDefinition,
} from '../data/ascendxData';
import {
  calculateLevelAndDivision,
  canClaimDaily,
  isValidHexColor,
  rollCratePull,
  validateBetaSignup,
  validateClanInput,
  validateFeatureRequest,
  validateSupportTicket,
  type CratePullResult,
} from '../utils/gameLogic';
import type { SkinPresetId } from '../components/MinecraftAvatar';
import { buildApiUrl, getApiBaseUrl, getTrustedOAuthOrigins } from '../utils/apiBase';

async function generateClientNonceHash(): Promise<string> {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function sanitizePostMessageDiscordUser(raw: unknown): DiscordUserInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const id = typeof candidate.id === 'string' ? candidate.id.trim().slice(0, 32) : '';
  const username =
    typeof candidate.username === 'string' ? candidate.username.trim().slice(0, 64) : '';
  if (!id || !username) return null;
  const globalName =
    typeof candidate.globalName === 'string' && candidate.globalName.trim()
      ? candidate.globalName.trim().slice(0, 64)
      : username;
  const rawAvatar = typeof candidate.avatarUrl === 'string' ? candidate.avatarUrl.trim() : '';
  const avatarUrl = rawAvatar.startsWith('https://cdn.discordapp.com/')
    ? rawAvatar.slice(0, 256)
    : 'https://cdn.discordapp.com/embed/avatars/0.png';
  return { id, username, globalName, avatarUrl };
}

export interface DiscordUserInfo {
  id: string;
  username: string;
  globalName: string;
  avatarUrl: string;
}

export interface GatewayBotStatus {
  status: 'unconfigured' | 'connecting' | 'online' | 'error';
  botTag: string | null;
  botId: string | null;
  guildCount: number;
  pingMs: number | null;
  prefix?: string;
  messageContentEnabled?: boolean;
  syncedCommandCount?: number;
  lastError: string | null;
  connectedAt: string | null;
}

export interface DiscordStatus {
  loaded: boolean;
  connected: boolean;
  isOwner: boolean;
  ownerLabel: string | null;
  oauthConfigured: boolean;
  botConfigured: boolean;
  commandCount: number;
  interactionsUrl: string;
  redirectUri: string;
  user: DiscordUserInfo | null;
  gateway: GatewayBotStatus;
}

export interface UserAccountState {
  uid: string;
  displayName: string;
  email: string;
  acBalance: number;
  xp: number;
  level: number;
  division: string;
  clanId: string;
  lastDailyClaim: string;
  discordId?: string;
  discordUsername?: string;
  discordAvatar?: string;
  seasonEpoch?: string;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  cardId: string;
  cardName: string;
  rarity: string;
  finish: string;
  edition: string;
  favorite: boolean;
  acquiredVia: string;
}

export interface HudPresetRecord {
  id: string;
  ownerId: string;
  name: string;
  mode: 'stream' | 'focus' | 'multi-chat';
  showChat: boolean;
  showViewers: boolean;
  showTimer: boolean;
  showGoal: boolean;
  showLatestEvent: boolean;
  skinPreset: SkinPresetId;
  accentColor: string;
}

export interface PublicProfileRecord {
  uid: string;
  displayName: string;
  title: string;
  level: number;
  xp: number;
  cardCount: number;
  division: string;
  banner: 'Moonrise' | 'Night' | 'Dawn';
  portraitCardId: string;
  featuredCardId: string;
  effect: 'Sakura' | 'Orbit' | 'None';
  frame: 'Circle' | 'Diamond' | 'Square';
  accentColor: string;
  clanName: string;
  discordUsername?: string;
  isPublic: boolean;
  seasonEpoch?: string;
}

export interface ClanRecord {
  id: string;
  name: string;
  tag: string;
  motto: string;
  leaderId: string;
  leaderName: string;
  memberCount: number;
  totalXp: number;
  isPublic: boolean;
  seasonEpoch?: string;
  isSeed?: boolean;
}

export interface FeatureRequestRecord {
  id: string;
  authorId: string;
  authorName: string;
  product: 'Bot' | 'Client' | 'Ecosystem';
  title: string;
  description: string;
  status: 'open' | 'planned' | 'shipped';
  isPublic: boolean;
}

export interface SupportTicketRecord {
  id: string;
  authorId: string;
  authorName: string;
  category: 'Client Bug' | 'Bot Issue' | 'Account & API' | 'Creator Mode' | 'General';
  platform: 'Windows 10/11' | 'Linux' | 'Discord' | 'Web';
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
}

export interface BetaSignupRecord {
  uid: string;
  displayName: string;
  platform: 'Windows 10/11' | 'Linux AppImage' | 'Linux DEB/RPM' | 'Portable';
  minecraftIgn: string;
  creatorModeInterest: boolean;
  status: 'waitlisted' | 'invited';
}

export interface AscendXContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  isOwner: boolean;
  ownerLabel: string | null;
  getOwnerAuthHeaders: () => Promise<Record<string, string>>;
  discordStatus: DiscordStatus;
  discordBusy: boolean;
  reduceMotion: boolean;
  cursorEnabled: boolean;
  toggleReduceMotion: () => void;
  toggleCursor: () => void;
  connectDiscord: () => Promise<void>;
  disconnectDiscord: () => Promise<void>;
  refreshDiscordStatus: () => Promise<void>;
  refreshLinkedBotPlayer: (overrideDiscordId?: string) => Promise<void>;
  registerBotCommands: () => Promise<boolean>;
  bringBotOnline: () => Promise<boolean>;
  account: UserAccountState;
  inventory: InventoryItem[];
  hudPresets: HudPresetRecord[];
  leaderboard: PublicProfileRecord[];
  myPublicProfile: PublicProfileRecord;
  clans: ClanRecord[];
  roadmapVotes: Record<string, number>;
  myVotedPhases: string[];
  featureRequests: FeatureRequestRecord[];
  tickets: SupportTicketRecord[];
  betaSignup: BetaSignupRecord | null;
  statusToast: string | null;
  clearToast: () => void;
  notify: (message: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  openCrate: (crateId: string) => Promise<CratePullResult | null>;
  claimDailyAc: () => Promise<boolean>;
  toggleCardFavorite: (item: InventoryItem) => Promise<void>;
  saveProfileStudio: (updates: Partial<PublicProfileRecord>) => Promise<boolean>;
  saveHudPreset: (preset: Omit<HudPresetRecord, 'id' | 'ownerId'>) => Promise<boolean>;
  deleteHudPreset: (presetId: string) => Promise<void>;
  createClan: (input: { name: string; tag: string; motto: string }) => Promise<boolean>;
  joinClan: (clan: ClanRecord) => Promise<boolean>;
  toggleRoadmapVote: (phaseId: string) => Promise<void>;
  submitFeatureRequest: (input: {
    product: 'Bot' | 'Client' | 'Ecosystem';
    title: string;
    description: string;
  }) => Promise<boolean>;
  submitSupportTicket: (input: {
    category: SupportTicketRecord['category'];
    platform: SupportTicketRecord['platform'];
    subject: string;
    message: string;
  }) => Promise<boolean>;
  registerBetaAccess: (input: {
    platform: BetaSignupRecord['platform'];
    minecraftIgn: string;
    creatorModeInterest: boolean;
  }) => Promise<boolean>;
}

const DEFAULT_ACCOUNT: UserAccountState = {
  uid: 'guest',
  displayName: 'Guest Wayfinder',
  email: 'guest@ascendx.local',
  acBalance: 500,
  xp: 0,
  level: 1,
  division: 'Rookie',
  clanId: '',
  lastDailyClaim: '',
};

const DEFAULT_PROFILE: PublicProfileRecord = {
  uid: 'guest',
  displayName: 'Guest Wayfinder',
  title: 'Wayfinder',
  level: 1,
  xp: 0,
  cardCount: 1,
  division: 'Rookie',
  banner: 'Moonrise',
  portraitCardId: 'mizuki',
  featuredCardId: 'ren',
  effect: 'Sakura',
  frame: 'Circle',
  accentColor: '#ff87b2',
  clanName: '',
  isPublic: true,
};

const DEFAULT_INVENTORY: InventoryItem[] = [
  {
    id: 'guest-starter-ren',
    ownerId: 'guest',
    cardId: 'ren',
    cardName: 'Ren',
    rarity: 'Common',
    finish: 'Standard',
    edition: 'Awakening',
    favorite: true,
    acquiredVia: 'Starter Pack',
  },
];

const DEFAULT_GATEWAY_STATUS: GatewayBotStatus = {
  status: 'unconfigured',
  botTag: null,
  botId: null,
  guildCount: 0,
  pingMs: null,
  prefix: 'ax<',
  messageContentEnabled: false,
  syncedCommandCount: 0,
  lastError: null,
  connectedAt: null,
};

const DEFAULT_DISCORD_STATUS: DiscordStatus = {
  loaded: false,
  connected: false,
  isOwner: false,
  ownerLabel: null,
  oauthConfigured: false,
  botConfigured: false,
  commandCount: 8,
  interactionsUrl: '',
  redirectUri: '',
  user: null,
  gateway: DEFAULT_GATEWAY_STATUS,
};

const AscendXContext = createContext<AscendXContextValue | null>(null);

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

const DISCORD_SESSION_STORAGE_KEY = 'ascendx_discord_session_v1';
const VALID_DIVISION_SET = new Set<string>(DIVISIONS.map((d) => d.name));

interface LinkedBotPlayerPayload {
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
  cards: Array<{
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
  }>;
  seasonEpoch: string;
  syncedAt: string;
}

function readStoredDiscordSession(): string | null {
  try {
    const raw = window.localStorage.getItem(DISCORD_SESSION_STORAGE_KEY);
    if (raw && raw.startsWith('axd.') && raw.length <= 2048) return raw;
    return null;
  } catch {
    return null;
  }
}

function writeStoredDiscordSession(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(DISCORD_SESSION_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(DISCORD_SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function readBoolPref(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

export function AscendXProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [discordStatus, setDiscordStatus] = useState<DiscordStatus>(DEFAULT_DISCORD_STATUS);
  const [discordBusy, setDiscordBusy] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pendingNonceHashRef = useRef<string | null>(null);
  const crossOriginLinkedUserRef = useRef<DiscordUserInfo | null>(null);
  const lastSyncedDiscordRef = useRef<string>('');

  const [reduceMotion, setReduceMotion] = useState<boolean>(() =>
    readBoolPref('ascendx_reduce_motion', false),
  );
  const [cursorEnabled, setCursorEnabled] = useState<boolean>(() =>
    readBoolPref('ascendx_cursor_ring', true),
  );

  const [account, setAccount] = useState<UserAccountState>(DEFAULT_ACCOUNT);
  const [inventory, setInventory] = useState<InventoryItem[]>(DEFAULT_INVENTORY);
  const [hudPresets, setHudPresets] = useState<HudPresetRecord[]>([]);
  const [liveProfiles, setLiveProfiles] = useState<PublicProfileRecord[]>([]);
  const [myPublicProfile, setMyPublicProfile] = useState<PublicProfileRecord>(DEFAULT_PROFILE);
  const [liveClans, setLiveClans] = useState<ClanRecord[]>([]);
  const [liveVotes, setLiveVotes] = useState<Array<{ phaseId: string; userId: string }>>([]);
  const [featureRequests, setFeatureRequests] = useState<FeatureRequestRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [betaSignup, setBetaSignup] = useState<BetaSignupRecord | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setStatusToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusToast(null);
    }, 4200);
  }, []);

  const clearToast = useCallback(() => {
    setStatusToast(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
  }, []);

  const toggleReduceMotion = useCallback(() => {
    setReduceMotion((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('ascendx_reduce_motion', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const toggleCursor = useCallback(() => {
    setCursorEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('ascendx_cursor_ring', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const discordSessionTokenRef = useRef<string | null>(readStoredDiscordSession());
  const [linkedBotPlayer, setLinkedBotPlayer] = useState<LinkedBotPlayerPayload | null>(null);
  const lastMirroredBotKeyRef = useRef<string>('');

  const getOwnerAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    const current = auth.currentUser;
    if (current) {
      try {
        const idToken = await current.getIdToken();
        if (idToken) headers['Authorization'] = `Bearer ${idToken}`;
      } catch {
        // ignore Firebase token errors and fall back to Discord session header if present
      }
    }
    if (discordSessionTokenRef.current) {
      headers['X-AscendX-Discord-Session'] = discordSessionTokenRef.current;
    }
    return headers;
  }, []);

  const applyBotPlayerSync = useCallback(
    (nextPlayer: LinkedBotPlayerPayload | null) => {
      setLinkedBotPlayer(nextPlayer);
      if (!nextPlayer || !user || !user.emailVerified || account.uid !== user.uid) return;

      const clampedBalance = Math.min(10_000_000, Math.max(0, Math.floor(nextPlayer.acBalance)));
      const clampedXp = Math.min(100_000_000, Math.max(0, Math.floor(nextPlayer.xp)));
      const clampedLevel = Math.min(999, Math.max(1, Math.floor(nextPlayer.level)));
      const validDivision = VALID_DIVISION_SET.has(nextPlayer.division)
        ? nextPlayer.division
        : 'Rookie';
      const clampedCardCount = Math.min(10_000, Math.max(0, Math.floor(nextPlayer.cardCount)));
      const nextDaily = (nextPlayer.lastDailyDate || account.lastDailyClaim || '').slice(0, 16);

      const snapshotKey = `${user.uid}:${nextPlayer.id}:${clampedBalance}:${clampedXp}:${clampedLevel}:${validDivision}:${clampedCardCount}:${nextDaily}`;
      if (lastMirroredBotKeyRef.current === snapshotKey) return;

      const userNeedsUpdate =
        account.acBalance !== clampedBalance ||
        account.xp !== clampedXp ||
        account.level !== clampedLevel ||
        account.division !== validDivision ||
        (Boolean(nextPlayer.lastDailyDate) && account.lastDailyClaim !== nextDaily);

      const profileNeedsUpdate =
        myPublicProfile.xp !== clampedXp ||
        myPublicProfile.level !== clampedLevel ||
        myPublicProfile.division !== validDivision ||
        myPublicProfile.cardCount !== clampedCardCount;

      lastMirroredBotKeyRef.current = snapshotKey;

      if (userNeedsUpdate) {
        void updateDoc(doc(db, 'users', user.uid), {
          acBalance: clampedBalance,
          xp: clampedXp,
          level: clampedLevel,
          division: validDivision,
          lastDailyClaim: nextDaily,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      if (profileNeedsUpdate) {
        void updateDoc(doc(db, 'publicProfiles', user.uid), {
          xp: clampedXp,
          level: clampedLevel,
          division: validDivision,
          cardCount: clampedCardCount,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [
      account.acBalance,
      account.division,
      account.lastDailyClaim,
      account.level,
      account.uid,
      account.xp,
      myPublicProfile.cardCount,
      myPublicProfile.division,
      myPublicProfile.level,
      myPublicProfile.xp,
      user,
    ],
  );

  const refreshLinkedBotPlayer = useCallback(
    async (overrideDiscordId?: string) => {
      const targetDiscordId = (
        overrideDiscordId ||
        discordStatus.user?.id ||
        account.discordId ||
        ''
      ).trim();
      if (!/^\d{15,22}$/.test(targetDiscordId)) {
        setLinkedBotPlayer(null);
        return;
      }

      try {
        const headers = await getOwnerAuthHeaders();
        const res = await fetch(
          buildApiUrl(`/api/bot/me?discordId=${encodeURIComponent(targetDiscordId)}`),
          {
            credentials: 'include',
            headers,
          },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          connected?: boolean;
          player?: LinkedBotPlayerPayload | null;
        };
        if (data.connected) {
          applyBotPlayerSync(data.player ?? null);
        }
      } catch {
        // ignore transient network errors during background sync
      }
    },
    [account.discordId, applyBotPlayerSync, discordStatus.user?.id, getOwnerAuthHeaders],
  );

  const refreshDiscordStatus = useCallback(async () => {
    try {
      const headers = await getOwnerAuthHeaders();
      const res = await fetch(buildApiUrl('/api/auth/status'), {
        credentials: 'include',
        headers,
      });
      if (!res.ok) return;
      const data = (await res.json()) as Partial<Omit<DiscordStatus, 'loaded'>>;
      setDiscordStatus((prev) => {
        const linkedFallback = crossOriginLinkedUserRef.current;
        const resolvedUser = data.user ?? (data.connected ? prev.user : linkedFallback);
        const resolvedConnected = Boolean(data.connected || resolvedUser);
        return {
          ...prev,
          ...data,
          isOwner: Boolean(data.isOwner),
          ownerLabel: data.isOwner ? (data.ownerLabel ?? null) : null,
          connected: resolvedConnected,
          user: resolvedUser ?? null,
          gateway: data.gateway ?? prev.gateway ?? DEFAULT_GATEWAY_STATUS,
          loaded: true,
        };
      });
    } catch {
      setDiscordStatus((prev) => ({ ...prev, loaded: true }));
    }
  }, [getOwnerAuthHeaders]);

  useEffect(() => {
    void refreshDiscordStatus();
  }, [refreshDiscordStatus, user]);

  useEffect(() => {
    const trustedOrigins = getTrustedOAuthOrigins();
    const onMessage = (event: MessageEvent) => {
      if (!trustedOrigins.has(event.origin)) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      if (!event.data || typeof event.data.type !== 'string') return;

      const expectedNonceHash = pendingNonceHashRef.current;
      if (expectedNonceHash) {
        const incomingNonceHash =
          typeof event.data.nonceHash === 'string' ? event.data.nonceHash : '';
        if (incomingNonceHash !== expectedNonceHash) return;
        pendingNonceHashRef.current = null;
      }

      if (event.data.type === 'OAUTH_AUTH_SUCCESS') {
        const incomingSessionToken =
          typeof event.data.sessionToken === 'string' &&
          event.data.sessionToken.startsWith('axd.') &&
          event.data.sessionToken.length <= 2048
            ? event.data.sessionToken
            : null;
        if (incomingSessionToken) {
          discordSessionTokenRef.current = incomingSessionToken;
          writeStoredDiscordSession(incomingSessionToken);
        }
        const linkedUser = sanitizePostMessageDiscordUser(event.data.user);
        if (linkedUser) {
          crossOriginLinkedUserRef.current = linkedUser;
          setDiscordStatus((prev) => ({
            ...prev,
            connected: true,
            user: linkedUser,
            loaded: true,
          }));
          void refreshLinkedBotPlayer(linkedUser.id);
        }
        setDiscordBusy(false);
        popupRef.current = null;
        notify('Discord account linked to AscendX.');
        void refreshDiscordStatus();
      } else if (event.data.type === 'OAUTH_AUTH_ERROR') {
        setDiscordBusy(false);
        popupRef.current = null;
        notify(event.data.error || 'Discord sign-in did not complete.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [notify, refreshDiscordStatus]);

  const connectDiscord = useCallback(async () => {
    setDiscordBusy(true);
    try {
      const needsClientProof =
        Boolean(getApiBaseUrl()) ||
        (typeof window !== 'undefined' &&
          window.location.hostname.toLowerCase() === 'ascendx.ai.studio');
      let authUrlEndpoint = buildApiUrl('/api/auth/url');
      if (needsClientProof) {
        const nonceHash = await generateClientNonceHash();
        pendingNonceHashRef.current = nonceHash;
        authUrlEndpoint = `${authUrlEndpoint}?client_nonce_hash=${encodeURIComponent(nonceHash)}`;
      } else {
        pendingNonceHashRef.current = null;
      }

      const res = await fetch(authUrlEndpoint, { credentials: 'include' });
      let data: { url?: string; error?: string } = {};
      try {
        data = (await res.json()) as { url?: string; error?: string };
      } catch {
        // Non-JSON response (e.g. Cloud Run 404/502 before publish)
      }
      if (!res.ok || !data.url) {
        pendingNonceHashRef.current = null;
        notify(
          data.error ||
            (res.status === 404
              ? 'Discord linking service is currently unavailable. Please try again shortly.'
              : 'Discord linking is currently unavailable. Please try again later.'),
        );
        setDiscordBusy(false);
        return;
      }

      const width = 520;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      const popup = window.open(
        data.url,
        'ascendx_discord_oauth',
        `width=${width},height=${height},left=${Math.max(0, left)},top=${Math.max(0, top)},resizable=yes,scrollbars=yes`,
      );
      if (!popup) {
        pendingNonceHashRef.current = null;
        notify('Popup blocked by browser. Allow popups for this site to connect Discord.');
        setDiscordBusy(false);
        return;
      }

      popupRef.current = popup;
      const poll = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(poll);
          popupRef.current = null;
          setDiscordBusy(false);
          void refreshDiscordStatus();
        }
      }, 600);
    } catch {
      pendingNonceHashRef.current = null;
      notify(
        'Could not reach the Discord OAuth backend. Publish the AscendX backend and verify Discord Redirect URI, then try again.',
      );
      setDiscordBusy(false);
    }
  }, [notify, refreshDiscordStatus]);

  const disconnectDiscord = useCallback(async () => {
    setDiscordBusy(true);
    try {
      discordSessionTokenRef.current = null;
      writeStoredDiscordSession(null);
      crossOriginLinkedUserRef.current = null;
      pendingNonceHashRef.current = null;
      setLinkedBotPlayer(null);
      lastMirroredBotKeyRef.current = '';
      await fetch(buildApiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' });
      lastSyncedDiscordRef.current = '';
      if (user) {
        await updateDoc(doc(db, 'users', user.uid), {
          discordId: '',
          discordUsername: '',
          discordAvatar: '',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        await updateDoc(doc(db, 'publicProfiles', user.uid), {
          discordUsername: '',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      setDiscordStatus((prev) => ({ ...prev, connected: false, user: null }));
      await refreshDiscordStatus();
      notify('Discord account unlinked.');
    } catch {
      notify('Could not unlink Discord session.');
    } finally {
      setDiscordBusy(false);
    }
  }, [notify, refreshDiscordStatus, user]);

  const registerBotCommands = useCallback(async (): Promise<boolean> => {
    try {
      const headers = await getOwnerAuthHeaders();
      const res = await fetch(buildApiUrl('/api/discord/register-commands'), {
        method: 'POST',
        credentials: 'include',
        headers,
      });
      const data = (await res.json()) as { registeredCount?: number; error?: string };
      if (!res.ok) {
        notify(data.error || 'Could not register slash commands.');
        return false;
      }
      notify(`Registered ${data.registeredCount ?? 8} AscendX slash commands with Discord.`);
      return true;
    } catch {
      notify('Network error while registering Discord commands.');
      return false;
    }
  }, [getOwnerAuthHeaders, notify]);

  const bringBotOnline = useCallback(async (): Promise<boolean> => {
    try {
      const headers = await getOwnerAuthHeaders();
      const res = await fetch(buildApiUrl('/api/discord/bot/start'), {
        method: 'POST',
        credentials: 'include',
        headers,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        gateway?: GatewayBotStatus;
        error?: string;
      };
      if (data.gateway) {
        setDiscordStatus((prev) => ({ ...prev, gateway: data.gateway!, loaded: true }));
      }
      if (!res.ok || !data.ok) {
        notify(data.error || 'Owner authorization required to control the bot gateway.');
        return false;
      }
      const tag = data.gateway?.botTag ? ` as ${data.gateway.botTag}` : '';
      notify(`AscendX Discord Bot is connecting / online${tag}.`);
      window.setTimeout(() => {
        void refreshDiscordStatus();
      }, 1500);
      return true;
    } catch {
      notify('Could not reach the bot host endpoint.');
      return false;
    }
  }, [getOwnerAuthHeaders, notify, refreshDiscordStatus]);

  const ensureUserDocuments = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const displayName = (firebaseUser.displayName || 'AscendX Player').slice(0, 60);
    const email = (firebaseUser.email || `${uid}@ascendx.user`).slice(0, 120);

    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    const profileRef = doc(db, 'publicProfiles', uid);
    const profileSnap = await getDoc(profileRef);

    let needsSeasonReset = false;

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName,
        email,
        acBalance: 500,
        xp: 0,
        level: 1,
        division: 'Rookie',
        clanId: '',
        lastDailyClaim: '',
        seasonEpoch: CURRENT_SEASON_EPOCH,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'users', uid, 'inventory'), {
        ownerId: uid,
        cardId: 'ren',
        cardName: 'Ren',
        rarity: 'Common',
        finish: 'Standard',
        edition: 'Awakening',
        favorite: true,
        acquiredVia: 'Starter Pack',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (userSnap.data()?.seasonEpoch !== CURRENT_SEASON_EPOCH) {
      needsSeasonReset = true;
      const oldInvSnap = await getDocs(
        query(collection(db, 'users', uid, 'inventory'), where('ownerId', '==', uid), limit(200)),
      );
      const batch = writeBatch(db);
      for (const invDoc of oldInvSnap.docs) {
        batch.delete(invDoc.ref);
      }
      const starterRef = doc(collection(db, 'users', uid, 'inventory'));
      batch.set(starterRef, {
        ownerId: uid,
        cardId: 'ren',
        cardName: 'Ren',
        rarity: 'Common',
        finish: 'Standard',
        edition: 'Awakening',
        favorite: true,
        acquiredVia: 'Starter Pack',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(userRef, {
        acBalance: 500,
        xp: 0,
        level: 1,
        division: 'Rookie',
        clanId: '',
        lastDailyClaim: '',
        seasonEpoch: CURRENT_SEASON_EPOCH,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    }

    if (!profileSnap.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName,
        title: 'Wayfinder',
        level: 1,
        xp: 0,
        cardCount: 1,
        division: 'Rookie',
        banner: 'Moonrise',
        portraitCardId: 'mizuki',
        featuredCardId: 'ren',
        effect: 'Sakura',
        frame: 'Circle',
        accentColor: '#ff87b2',
        clanName: '',
        isPublic: true,
        seasonEpoch: CURRENT_SEASON_EPOCH,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (needsSeasonReset || profileSnap.data()?.seasonEpoch !== CURRENT_SEASON_EPOCH) {
      await updateDoc(profileRef, {
        level: 1,
        xp: 0,
        cardCount: 1,
        division: 'Rookie',
        clanName: '',
        featuredCardId: 'ren',
        seasonEpoch: CURRENT_SEASON_EPOCH,
        updatedAt: serverTimestamp(),
      });
    }

    if (needsSeasonReset) {
      notify(`${CURRENT_SEASON_NAME} has begun! Your cloud progress has been reset for the new season.`);
    }
  }, [notify]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        const fallbackName = (firebaseUser.displayName || 'AscendX Player').slice(0, 60);
        const fallbackEmail = (firebaseUser.email || '').slice(0, 120);
        setAccount((prev) =>
          prev.uid === firebaseUser.uid
            ? prev
            : {
                ...DEFAULT_ACCOUNT,
                uid: firebaseUser.uid,
                displayName: fallbackName,
                email: fallbackEmail,
              },
        );
        setMyPublicProfile((prev) =>
          prev.uid === firebaseUser.uid
            ? prev
            : {
                ...DEFAULT_PROFILE,
                uid: firebaseUser.uid,
                displayName: fallbackName,
              },
        );
        try {
          await ensureUserDocuments(firebaseUser);
        } catch (err) {
          console.error('Failed to bootstrap AscendX cloud documents:', err);
        }
      } else {
        setAccount(DEFAULT_ACCOUNT);
        setInventory(DEFAULT_INVENTORY);
        setHudPresets([]);
        setMyPublicProfile(DEFAULT_PROFILE);
        setTickets([]);
        setBetaSignup(null);
      }
    });
    return () => unsub();
  }, [ensureUserDocuments]);

  // Mirror Firestore-saved Discord identity on static hosts when third-party cookies are unavailable
  useEffect(() => {
    if (!user || account.uid !== user.uid) return;
    if (discordStatus.connected && discordStatus.user) return;
    if (!account.discordId || !account.discordUsername) return;
    const savedUser: DiscordUserInfo = {
      id: account.discordId,
      username: account.discordUsername,
      globalName: account.discordUsername,
      avatarUrl: account.discordAvatar?.startsWith('https://cdn.discordapp.com/')
        ? account.discordAvatar
        : 'https://cdn.discordapp.com/embed/avatars/0.png',
    };
    crossOriginLinkedUserRef.current = savedUser;
    setDiscordStatus((prev) =>
      prev.connected && prev.user ? prev : { ...prev, connected: true, user: savedUser },
    );
  }, [
    account.discordAvatar,
    account.discordId,
    account.discordUsername,
    account.uid,
    discordStatus.connected,
    discordStatus.user,
    user,
  ]);

  // Auto-sync active Discord OAuth2 identity into Firestore account + public profile
  useEffect(() => {
    if (!user || !discordStatus.connected || !discordStatus.user) return;
    const dUser = discordStatus.user;
    const syncKey = `${user.uid}:${dUser.id}:${dUser.username}`;
    if (lastSyncedDiscordRef.current === syncKey) return;
    if (account.uid !== user.uid) return;
    if (account.discordId === dUser.id && account.discordUsername === dUser.username) {
      lastSyncedDiscordRef.current = syncKey;
      return;
    }

    lastSyncedDiscordRef.current = syncKey;
    const safeAvatar = dUser.avatarUrl.startsWith('https://cdn.discordapp.com/')
      ? dUser.avatarUrl.slice(0, 256)
      : '';

    void updateDoc(doc(db, 'users', user.uid), {
      discordId: dUser.id.slice(0, 32),
      discordUsername: dUser.username.slice(0, 60),
      discordAvatar: safeAvatar,
      updatedAt: serverTimestamp(),
    }).catch((err) => console.warn('Discord account sync skipped:', err));

    void updateDoc(doc(db, 'publicProfiles', user.uid), {
      discordUsername: dUser.username.slice(0, 60),
      updatedAt: serverTimestamp(),
    }).catch((err) => console.warn('Discord profile sync skipped:', err));
  }, [account.discordId, account.discordUsername, account.uid, discordStatus, user]);

  // Keep linked Discord bot AC balance, XP, level, division, and cards synced automatically
  const activeLinkedDiscordId = discordStatus.user?.id || account.discordId || '';
  useEffect(() => {
    if (!/^\d{15,22}$/.test(activeLinkedDiscordId)) {
      setLinkedBotPlayer(null);
      return;
    }
    void refreshLinkedBotPlayer(activeLinkedDiscordId);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshLinkedBotPlayer(activeLinkedDiscordId);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshLinkedBotPlayer(activeLinkedDiscordId);
      }
    }, 20_000);

    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.clearInterval(interval);
    };
  }, [activeLinkedDiscordId, refreshLinkedBotPlayer]);

  // Public real-time listeners (Leaderboard, Clans, Roadmap Votes, Feature Requests)
  useEffect(() => {
    const qProfiles = query(
      collection(db, 'publicProfiles'),
      where('isPublic', '==', true),
      limit(100),
    );
    const unsubProfiles = onSnapshot(
      qProfiles,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as PublicProfileRecord)
          .filter((p) => p.seasonEpoch === CURRENT_SEASON_EPOCH);
        setLiveProfiles(items);
      },
      (err) => console.warn('Leaderboard listener:', err.message),
    );

    const qClans = query(collection(db, 'clans'), where('isPublic', '==', true), limit(100));
    const unsubClans = onSnapshot(
      qClans,
      (snap) => {
        const items = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClanRecord, 'id'>),
          }))
          .filter((c) => c.seasonEpoch === CURRENT_SEASON_EPOCH);
        setLiveClans(items);
      },
      (err) => console.warn('Clans listener:', err.message),
    );

    const qVotes = query(
      collection(db, 'roadmapVotes'),
      where('isPublic', '==', true),
      limit(500),
    );
    const unsubVotes = onSnapshot(
      qVotes,
      (snap) => {
        setLiveVotes(
          snap.docs.map((d) => ({
            phaseId: String(d.data().phaseId || ''),
            userId: String(d.data().userId || ''),
          })),
        );
      },
      (err) => console.warn('Votes listener:', err.message),
    );

    const qReqs = query(
      collection(db, 'featureRequests'),
      where('isPublic', '==', true),
      limit(40),
    );
    const unsubReqs = onSnapshot(
      qReqs,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FeatureRequestRecord, 'id'>),
        }));
        setFeatureRequests(items);
      },
      (err) => console.warn('Feature requests listener:', err.message),
    );

    return () => {
      unsubProfiles();
      unsubClans();
      unsubVotes();
      unsubReqs();
    };
  }, []);

  // Private user-scoped real-time listeners
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserAccountState;
          setAccount({
            uid: data.uid,
            displayName: data.displayName,
            email: data.email,
            acBalance: data.acBalance,
            xp: data.xp,
            level: data.level,
            division: data.division,
            clanId: data.clanId || '',
            lastDailyClaim: data.lastDailyClaim || '',
            discordId: data.discordId,
            discordUsername: data.discordUsername,
            discordAvatar: data.discordAvatar,
          });
        }
      },
      (err) => console.warn('User doc listener:', err.message),
    );

    const unsubProfile = onSnapshot(
      doc(db, 'publicProfiles', uid),
      (snap) => {
        if (snap.exists()) {
          setMyPublicProfile(snap.data() as PublicProfileRecord);
        }
      },
      (err) => console.warn('My profile listener:', err.message),
    );

    const qInv = query(
      collection(db, 'users', uid, 'inventory'),
      where('ownerId', '==', uid),
      limit(120),
    );
    const unsubInv = onSnapshot(
      qInv,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InventoryItem, 'id'>),
        }));
        setInventory(items);
      },
      (err) => console.warn('Inventory listener:', err.message),
    );

    const qHud = query(
      collection(db, 'users', uid, 'hudPresets'),
      where('ownerId', '==', uid),
      limit(30),
    );
    const unsubHud = onSnapshot(
      qHud,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<HudPresetRecord, 'id'>),
        }));
        setHudPresets(items);
      },
      (err) => console.warn('HUD preset listener:', err.message),
    );

    const qTickets = query(
      collection(db, 'supportTickets'),
      where('authorId', '==', uid),
      limit(30),
    );
    const unsubTickets = onSnapshot(
      qTickets,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupportTicketRecord, 'id'>),
        }));
        setTickets(items);
      },
      (err) => console.warn('Tickets listener:', err.message),
    );

    const unsubBeta = onSnapshot(
      doc(db, 'betaSignups', uid),
      (snap) => {
        if (snap.exists()) {
          setBetaSignup(snap.data() as BetaSignupRecord);
        } else {
          setBetaSignup(null);
        }
      },
      (err) => console.warn('Beta signup listener:', err.message),
    );

    return () => {
      unsubUser();
      unsubProfile();
      unsubInv();
      unsubHud();
      unsubTickets();
      unsubBeta();
    };
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in to your AscendX Cloud Account.');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const msg = err instanceof Error ? err.message : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || msg.includes('popup-closed-by-user')) {
        return;
      }
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          notify('Sign-in popup was blocked. Allow popups for this site and try again.');
          return;
        }
      }
      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        notify(
          `Domain "${host}" is not authorized in Firebase yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
        );
        return;
      }
      console.error('Google Sign-In error:', code || msg);
      notify('Could not complete sign-in. Check popup permissions and try again.');
    } finally {
      setAuthBusy(false);
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    notify('Signed out of AscendX Cloud Account.');
  }, [notify]);

  const openCrate = useCallback(
    async (crateId: string): Promise<CratePullResult | null> => {
      const crate: CrateDefinition | undefined = CRATES.find((c) => c.id === crateId);
      if (!crate) return null;

      if (/^\d{15,22}$/.test(activeLinkedDiscordId)) {
        try {
          const headers = await getOwnerAuthHeaders();
          const res = await fetch(buildApiUrl('/api/bot/me/crate'), {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              ...headers,
            },
            body: JSON.stringify({ crateId, discordId: activeLinkedDiscordId }),
          });
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            error?: string;
            pull?: {
              cardId: string;
              finishName: string;
              rarityName: string;
              rarityColor: string;
              xpGained: number;
            };
            player?: LinkedBotPlayerPayload;
          };
          if (data.player) {
            applyBotPlayerSync(data.player);
          }
          if (!res.ok || !data.ok || !data.pull) {
            notify(data.error || 'Could not open crate with your Discord Bot balance.');
            return null;
          }
          const pulledCard = CARDS.find((c) => c.id === data.pull!.cardId) ?? CARDS[0];
          const pulledFinish = FINISHES.find((f) => f.name === data.pull!.finishName) ?? FINISHES[0];
          const pullResult: CratePullResult = {
            card: pulledCard,
            finish: pulledFinish,
            rarityName: data.pull.rarityName,
            rarityColor: data.pull.rarityColor,
            xpGained: data.pull.xpGained,
          };
          notify(
            `Pulled ${pulledCard.name} (${pulledFinish.name}) +${data.pull.xpGained} XP — synced to Discord & Web Vault!`,
          );
          return pullResult;
        } catch {
          notify('Network error while opening crate on Discord Bot backend.');
          return null;
        }
      }

      if (account.acBalance < crate.costAc) {
        notify(`Not enough AC — need ${crate.costAc.toLocaleString()} AC. Claim daily AC or choose a lighter crate.`);
        return null;
      }

      const result = rollCratePull(crate);
      const nextBalance = account.acBalance - crate.costAc;
      const nextXp = account.xp + result.xpGained;
      const prog = calculateLevelAndDivision(nextXp);

      if (!user) {
        setAccount((prev) => ({
          ...prev,
          acBalance: nextBalance,
          xp: nextXp,
          level: prog.level,
          division: prog.division,
        }));
        setInventory((prev) => [
          {
            id: `guest-${Date.now()}`,
            ownerId: 'guest',
            cardId: result.card.id,
            cardName: result.card.name,
            rarity: result.rarityName,
            finish: result.finish.name,
            edition: result.card.edition,
            favorite: false,
            acquiredVia: crate.name,
          },
          ...prev,
        ]);
        setMyPublicProfile((prev) => ({
          ...prev,
          xp: nextXp,
          level: prog.level,
          division: prog.division,
          cardCount: prev.cardCount + 1,
        }));
        notify(`Pulled ${result.card.name} (${result.finish.name})! Sign in to save to cloud.`);
        return result;
      }

      try {
        await addDoc(collection(db, 'users', user.uid, 'inventory'), {
          ownerId: user.uid,
          cardId: result.card.id,
          cardName: result.card.name,
          rarity: result.rarityName,
          finish: result.finish.name,
          edition: result.card.edition,
          favorite: false,
          acquiredVia: crate.name,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await updateDoc(doc(db, 'users', user.uid), {
          acBalance: nextBalance,
          xp: nextXp,
          level: prog.level,
          division: prog.division,
          updatedAt: serverTimestamp(),
        });

        await updateDoc(doc(db, 'publicProfiles', user.uid), {
          xp: nextXp,
          level: prog.level,
          division: prog.division,
          cardCount: inventory.length + 1,
          updatedAt: serverTimestamp(),
        });

        notify(`Saved ${result.card.name} (${result.finish.name}) +${result.xpGained} XP to Cloud Vault.`);
        return result;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/inventory`);
      }
    },
    [
      account.acBalance,
      account.xp,
      activeLinkedDiscordId,
      applyBotPlayerSync,
      getOwnerAuthHeaders,
      inventory.length,
      notify,
      user,
    ],
  );

  const claimDailyAc = useCallback(async (): Promise<boolean> => {
    if (/^\d{15,22}$/.test(activeLinkedDiscordId)) {
      try {
        const headers = await getOwnerAuthHeaders();
        const res = await fetch(buildApiUrl('/api/bot/me/daily'), {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: JSON.stringify({ discordId: activeLinkedDiscordId }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          error?: string;
          player?: LinkedBotPlayerPayload;
        };
        if (data.player) {
          applyBotPlayerSync(data.player);
        }
        if (!res.ok || !data.ok) {
          notify(data.message || data.error || 'Daily stipend already claimed today.');
          return false;
        }
        notify(data.message || 'Daily stipend claimed & synced with Discord!');
        return true;
      } catch {
        notify('Network error while claiming daily stipend.');
        return false;
      }
    }

    const today = todayIsoDate();
    if (!canClaimDaily(account.lastDailyClaim, today)) {
      notify('You already claimed today’s 350 AC stipend. Come back tomorrow!');
      return false;
    }

    const reward = 350;
    const nextBalance = account.acBalance + reward;

    if (!user) {
      setAccount((prev) => ({
        ...prev,
        acBalance: nextBalance,
        lastDailyClaim: today,
      }));
      notify(`Claimed +${reward.toLocaleString()} AC (guest session).`);
      return true;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        acBalance: nextBalance,
        lastDailyClaim: today,
        updatedAt: serverTimestamp(),
      });
      notify(`Claimed +${reward.toLocaleString()} AC to your Cloud Account!`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  }, [
    account.acBalance,
    account.lastDailyClaim,
    activeLinkedDiscordId,
    applyBotPlayerSync,
    getOwnerAuthHeaders,
    notify,
    user,
  ]);

  const toggleCardFavorite = useCallback(
    async (item: InventoryItem) => {
      if (item.id.startsWith('bot-') && /^\d{15,22}$/.test(activeLinkedDiscordId)) {
        try {
          const headers = await getOwnerAuthHeaders();
          const res = await fetch(buildApiUrl('/api/bot/me/card-favorite'), {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              ...headers,
            },
            body: JSON.stringify({ uid: item.id, discordId: activeLinkedDiscordId }),
          });
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            player?: LinkedBotPlayerPayload;
          };
          if (res.ok && data.player) {
            applyBotPlayerSync(data.player);
          }
        } catch {
          // ignore transient favorite toggle error
        }
        return;
      }

      if (!user) {
        setInventory((prev) =>
          prev.map((c) => (c.id === item.id ? { ...c, favorite: !c.favorite } : c)),
        );
        return;
      }
      try {
        await updateDoc(doc(db, 'users', user.uid, 'inventory', item.id), {
          favorite: !item.favorite,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/inventory/${item.id}`);
      }
    },
    [activeLinkedDiscordId, applyBotPlayerSync, getOwnerAuthHeaders, user],
  );

  const saveProfileStudio = useCallback(
    async (updates: Partial<PublicProfileRecord>): Promise<boolean> => {
      const accent = updates.accentColor ?? myPublicProfile.accentColor;
      if (!isValidHexColor(accent)) {
        notify('Please pick a valid 6-digit hex accent color.');
        return false;
      }
      const nextDisplayName = (updates.displayName ?? myPublicProfile.displayName).trim().slice(0, 60);
      const nextTitle = (updates.title ?? myPublicProfile.title).trim().slice(0, 48);
      if (!nextDisplayName || !nextTitle) {
        notify('Display name and title cannot be empty.');
        return false;
      }

      if (!user) {
        setMyPublicProfile((prev) => ({
          ...prev,
          ...updates,
          displayName: nextDisplayName,
          title: nextTitle,
          accentColor: accent,
        }));
        notify('Profile Studio preview updated. Sign in to publish to the Global Leaderboard.');
        return true;
      }

      try {
        await updateDoc(doc(db, 'publicProfiles', user.uid), {
          displayName: nextDisplayName,
          title: nextTitle,
          banner: updates.banner ?? myPublicProfile.banner,
          portraitCardId: updates.portraitCardId ?? myPublicProfile.portraitCardId,
          featuredCardId: updates.featuredCardId ?? myPublicProfile.featuredCardId,
          effect: updates.effect ?? myPublicProfile.effect,
          frame: updates.frame ?? myPublicProfile.frame,
          accentColor: accent,
          isPublic: updates.isPublic ?? myPublicProfile.isPublic,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: nextDisplayName,
          updatedAt: serverTimestamp(),
        });
        notify('Profile Studio card saved to AscendX Cloud.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
      }
    },
    [myPublicProfile, notify, user],
  );

  const saveHudPreset = useCallback(
    async (preset: Omit<HudPresetRecord, 'id' | 'ownerId'>): Promise<boolean> => {
      const name = preset.name.trim().slice(0, 60);
      if (!name) {
        notify('Give your HUD preset a name before saving.');
        return false;
      }
      if (!isValidHexColor(preset.accentColor)) {
        notify('Invalid HUD accent color.');
        return false;
      }
      if (!user) {
        setHudPresets((prev) => [
          { id: `guest-hud-${Date.now()}`, ownerId: 'guest', ...preset, name },
          ...prev,
        ]);
        notify(`Saved "${name}" locally. Sign in to sync across devices.`);
        return true;
      }
      try {
        await addDoc(collection(db, 'users', user.uid, 'hudPresets'), {
          ownerId: user.uid,
          name,
          mode: preset.mode,
          showChat: preset.showChat,
          showViewers: preset.showViewers,
          showTimer: preset.showTimer,
          showGoal: preset.showGoal,
          showLatestEvent: preset.showLatestEvent,
          skinPreset: preset.skinPreset,
          accentColor: preset.accentColor,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify(`Saved Creator Mode preset "${name}" to Cloud.`);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/hudPresets`);
      }
    },
    [notify, user],
  );

  const deleteHudPreset = useCallback(
    async (presetId: string) => {
      if (!user) {
        setHudPresets((prev) => prev.filter((p) => p.id !== presetId));
        return;
      }
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'hudPresets', presetId));
        notify('Removed HUD preset.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/hudPresets/${presetId}`);
      }
    },
    [notify, user],
  );

  const createClan = useCallback(
    async (input: { name: string; tag: string; motto: string }): Promise<boolean> => {
      const error = validateClanInput(input);
      if (error) {
        notify(error);
        return false;
      }
      if (!user) {
        notify('Sign in with Google to create a live AscendX Clan.');
        return false;
      }
      const clanRef = doc(collection(db, 'clans'));
      const memberRef = doc(db, 'clans', clanRef.id, 'members', user.uid);
      const batch = writeBatch(db);
      const cleanName = input.name.trim();
      const cleanTag = input.tag.trim().toUpperCase();
      const cleanMotto = input.motto.trim();

      batch.set(clanRef, {
        name: cleanName,
        tag: cleanTag,
        motto: cleanMotto,
        leaderId: user.uid,
        leaderName: account.displayName,
        memberCount: 1,
        totalXp: account.xp,
        isPublic: true,
        seasonEpoch: CURRENT_SEASON_EPOCH,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(memberRef, {
        userId: user.uid,
        displayName: account.displayName,
        role: 'leader',
        joinedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', user.uid), {
        clanId: clanRef.id,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'publicProfiles', user.uid), {
        clanName: cleanName.slice(0, 48),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        notify(`Founded clan [${cleanTag}] ${cleanName}!`);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `clans/${clanRef.id}`);
      }
    },
    [account.displayName, account.xp, notify, user],
  );

  const joinClan = useCallback(
    async (clan: ClanRecord): Promise<boolean> => {
      if (clan.isSeed) {
        notify('Featured demo clans are showcase-only — create a new clan or join a live player clan!');
        return false;
      }
      if (!user) {
        notify('Sign in with Google to join a clan.');
        return false;
      }
      if (account.clanId === clan.id) {
        notify(`You are already a member of ${clan.name}.`);
        return false;
      }

      const batch = writeBatch(db);
      batch.set(doc(db, 'clans', clan.id, 'members', user.uid), {
        userId: user.uid,
        displayName: account.displayName,
        role: 'member',
        joinedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'clans', clan.id), {
        memberCount: clan.memberCount + 1,
        totalXp: clan.totalXp + account.xp,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', user.uid), {
        clanId: clan.id,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'publicProfiles', user.uid), {
        clanName: clan.name.slice(0, 48),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        notify(`Joined [${clan.tag}] ${clan.name}!`);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `clans/${clan.id}`);
      }
    },
    [account.clanId, account.displayName, account.xp, notify, user],
  );

  const toggleRoadmapVote = useCallback(
    async (phaseId: string) => {
      if (!user) {
        notify('Sign in with Google to vote on AscendX roadmap milestones.');
        return;
      }
      const voteId = `${phaseId}_${user.uid}`;
      const voteRef = doc(db, 'roadmapVotes', voteId);
      const alreadyVoted = liveVotes.some((v) => v.phaseId === phaseId && v.userId === user.uid);
      try {
        if (alreadyVoted) {
          await deleteDoc(voteRef);
          notify('Removed roadmap priority vote.');
        } else {
          await setDoc(voteRef, {
            phaseId,
            userId: user.uid,
            isPublic: true,
            createdAt: serverTimestamp(),
          });
          notify('Voted! Roadmap priority recorded in Firestore.');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `roadmapVotes/${voteId}`);
      }
    },
    [liveVotes, notify, user],
  );

  const submitFeatureRequest = useCallback(
    async (input: {
      product: 'Bot' | 'Client' | 'Ecosystem';
      title: string;
      description: string;
    }): Promise<boolean> => {
      const errMsg = validateFeatureRequest(input);
      if (errMsg) {
        notify(errMsg);
        return false;
      }
      if (!user) {
        notify('Sign in with Google to post a community feature request.');
        return false;
      }
      try {
        await addDoc(collection(db, 'featureRequests'), {
          authorId: user.uid,
          authorName: account.displayName,
          product: input.product,
          title: input.title.trim(),
          description: input.description.trim(),
          status: 'open',
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify('Feature request published to the AscendX community board.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'featureRequests');
      }
    },
    [account.displayName, notify, user],
  );

  const submitSupportTicket = useCallback(
    async (input: {
      category: SupportTicketRecord['category'];
      platform: SupportTicketRecord['platform'];
      subject: string;
      message: string;
    }): Promise<boolean> => {
      const errMsg = validateSupportTicket(input);
      if (errMsg) {
        notify(errMsg);
        return false;
      }
      if (!user) {
        notify('Sign in with Google to submit and track private support tickets.');
        return false;
      }
      try {
        await addDoc(collection(db, 'supportTickets'), {
          authorId: user.uid,
          authorName: account.displayName,
          category: input.category,
          platform: input.platform,
          subject: input.subject.trim(),
          message: input.message.trim(),
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify('Support ticket opened! Track status directly below.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'supportTickets');
      }
    },
    [account.displayName, notify, user],
  );

  const registerBetaAccess = useCallback(
    async (input: {
      platform: BetaSignupRecord['platform'];
      minecraftIgn: string;
      creatorModeInterest: boolean;
    }): Promise<boolean> => {
      const errMsg = validateBetaSignup(input);
      if (errMsg) {
        notify(errMsg);
        return false;
      }
      if (!user) {
        notify('Sign in with Google to reserve your AscendX Client Early Access slot.');
        return false;
      }
      try {
        const ref = doc(db, 'betaSignups', user.uid);
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          await updateDoc(ref, {
            displayName: account.displayName,
            platform: input.platform,
            minecraftIgn: input.minecraftIgn.trim(),
            creatorModeInterest: input.creatorModeInterest,
            updatedAt: serverTimestamp(),
          });
          notify('Updated your AscendX Client Early Access registration.');
        } else {
          await setDoc(ref, {
            uid: user.uid,
            displayName: account.displayName,
            platform: input.platform,
            minecraftIgn: input.minecraftIgn.trim(),
            creatorModeInterest: input.creatorModeInterest,
            status: 'waitlisted',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          notify('Early Access beta slot reserved in AscendX Cloud!');
        }
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `betaSignups/${user.uid}`);
      }
    },
    [account.displayName, notify, user],
  );

  // Merge live Firestore profiles with seed showcase profiles
  const leaderboard: PublicProfileRecord[] = [
    ...liveProfiles,
    ...SEED_LEADERBOARD.filter((s) => !liveProfiles.some((p) => p.uid === s.uid)),
  ].sort((a, b) => b.xp - a.xp);

  const clans: ClanRecord[] = [
    ...liveClans,
    ...SEED_CLANS.filter((s) => !liveClans.some((c) => c.tag === s.tag)),
  ].sort((a, b) => b.totalXp - a.totalXp);

  const roadmapVotes: Record<string, number> = {};
  for (const phase of ROADMAP_PHASES) {
    const liveCount = liveVotes.filter((v) => v.phaseId === phase.id).length;
    roadmapVotes[phase.id] = phase.baseVotes + liveCount;
  }
  const myVotedPhases = user
    ? liveVotes.filter((v) => v.userId === user.uid).map((v) => v.phaseId)
    : [];

  // Keep CARDS imported reference active for type safety
  void CARDS;

  const isSyncedBotActive =
    Boolean(linkedBotPlayer) &&
    Boolean(activeLinkedDiscordId) &&
    linkedBotPlayer?.id === activeLinkedDiscordId;

  const effectiveAccount: UserAccountState = isSyncedBotActive
    ? {
        ...account,
        acBalance: linkedBotPlayer!.acBalance,
        xp: linkedBotPlayer!.xp,
        level: linkedBotPlayer!.level,
        division: VALID_DIVISION_SET.has(linkedBotPlayer!.division)
          ? linkedBotPlayer!.division
          : account.division,
        lastDailyClaim: linkedBotPlayer!.lastDailyDate || account.lastDailyClaim,
      }
    : account;

  const effectiveInventory: InventoryItem[] =
    isSyncedBotActive && linkedBotPlayer!.cards.length > 0
      ? linkedBotPlayer!.cards.map((c) => ({
          id: c.id,
          ownerId: effectiveAccount.uid,
          cardId: c.cardId,
          cardName: c.cardName,
          rarity: c.rarity,
          finish: c.finish,
          edition: c.edition,
          favorite: c.favorite,
          acquiredVia: c.acquiredVia,
        }))
      : inventory;

  const effectivePublicProfile: PublicProfileRecord = isSyncedBotActive
    ? {
        ...myPublicProfile,
        xp: linkedBotPlayer!.xp,
        level: linkedBotPlayer!.level,
        division: VALID_DIVISION_SET.has(linkedBotPlayer!.division)
          ? linkedBotPlayer!.division
          : myPublicProfile.division,
        cardCount: linkedBotPlayer!.cardCount,
      }
    : myPublicProfile;

  return (
    <AscendXContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        isOwner: discordStatus.isOwner,
        ownerLabel: discordStatus.ownerLabel,
        getOwnerAuthHeaders,
        discordStatus,
        discordBusy,
        reduceMotion,
        cursorEnabled,
        toggleReduceMotion,
        toggleCursor,
        connectDiscord,
        disconnectDiscord,
        refreshDiscordStatus,
        refreshLinkedBotPlayer,
        registerBotCommands,
        bringBotOnline,
        account: effectiveAccount,
        inventory: effectiveInventory,
        hudPresets,
        leaderboard,
        myPublicProfile: effectivePublicProfile,
        clans,
        roadmapVotes,
        myVotedPhases,
        featureRequests,
        tickets,
        betaSignup,
        statusToast,
        clearToast,
        notify,
        signInWithGoogle,
        signOutUser,
        openCrate,
        claimDailyAc,
        toggleCardFavorite,
        saveProfileStudio,
        saveHudPreset,
        deleteHudPreset,
        createClan,
        joinClan,
        toggleRoadmapVote,
        submitFeatureRequest,
        submitSupportTicket,
        registerBetaAccess,
      }}
    >
      {children}
    </AscendXContext.Provider>
  );
}

export function useAscendX(): AscendXContextValue {
  const ctx = useContext(AscendXContext);
  if (!ctx) {
    throw new Error('useAscendX must be used inside AscendXProvider');
  }
  return ctx;
}
