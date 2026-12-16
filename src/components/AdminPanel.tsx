import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coins,
  Copy,
  Power,
  Radio,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Swords,
  UploadCloud,
  Users,
} from '../lib/lucideIcons';
import { useAscendX, type GatewayBotStatus } from '../context/AscendXContext';
import { buildApiUrl } from '../utils/apiBase';

interface AdminOverviewResponse {
  owner: {
    label: string | null;
    via: 'firebase' | 'discord' | null;
  };
  endpoints: {
    interactionsUrl: string;
    redirectUri: string;
    publicSiteUrl: string;
  };
  config: {
    oauthConfigured: boolean;
    botConfigured: boolean;
    canRegisterCommands: boolean;
    configuredDiscordOwners: number;
    configuredOwnerEmails: number;
    commandCount: number;
  };
  gateway: GatewayBotStatus;
  season: {
    number: number;
    name: string;
    epoch: string;
    startedAt: string;
  };
  raid: {
    tier: number;
    bossName: string;
    bossTitle: string;
    currentHp: number;
    maxHp: number;
    defeatedCount: number;
  };
  totals: {
    players: number;
    clans: number;
    guilds: number;
    trades: number;
    giveaways: number;
  };
  guilds: Array<{
    id: string;
    name: string;
    prefix: string;
    xpMultiplier: number;
    memberCount: number;
    playerCount: number;
    levelupEnabled: boolean;
  }>;
  players: Array<{
    id: string;
    username: string;
    displayName: string;
    level: number;
    division: string;
    xp: number;
    acBalance: number;
    cardCount: number;
  }>;
}

export function AdminPanel() {
  const {
    isOwner,
    ownerLabel,
    getOwnerAuthHeaders,
    bringBotOnline,
    registerBotCommands,
    refreshDiscordStatus,
    refreshLinkedBotPlayer,
    connectDiscord,
    discordBusy,
    notify,
  } = useAscendX();

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [startingBot, setStartingBot] = useState(false);
  const [registering, setRegistering] = useState(false);

  // Season Reset state
  const [resetSeasonNumber, setResetSeasonNumber] = useState<number>(1);
  const [resetSeasonName, setResetSeasonName] = useState<string>('Season 1 — The Awakening');
  const [resetConfirmText, setResetConfirmText] = useState<string>('');
  const [resetBusy, setResetBusy] = useState(false);

  // Grant AC state
  const [grantUserId, setGrantUserId] = useState<string>('');
  const [grantAmount, setGrantAmount] = useState<string>('5000');
  const [grantBusy, setGrantBusy] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = await getOwnerAuthHeaders();
      const res = await fetch(buildApiUrl('/api/admin/overview'), {
        credentials: 'include',
        headers,
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `Owner verification failed (${res.status})`);
      }
      const data = (await res.json()) as AdminOverviewResponse;
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [getOwnerAuthHeaders]);

  useEffect(() => {
    if (isOwner) {
      void loadOverview();
    } else {
      setLoading(false);
    }
  }, [isOwner, loadOverview]);

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedField(key);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  const handleBringOnline = async () => {
    setStartingBot(true);
    await bringBotOnline();
    setStartingBot(false);
    window.setTimeout(() => void loadOverview(), 1200);
  };

  const handleRegisterCommands = async () => {
    setRegistering(true);
    await registerBotCommands();
    setRegistering(false);
    void loadOverview();
  };

  const handleSeasonReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') {
      notify('Type RESET in the confirmation box to wipe progress and start the season.');
      return;
    }
    setResetBusy(true);
    try {
      const headers = await getOwnerAuthHeaders();
      const res = await fetch(buildApiUrl('/api/admin/reset-season'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          confirm: resetConfirmText.trim(),
          seasonNumber: resetSeasonNumber,
          seasonName: resetSeasonName.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        clearedPlayers?: number;
        clearedClans?: number;
        season?: { name: string };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        notify(data.error || 'Season reset failed.');
        return;
      }
      setResetConfirmText('');
      notify(
        `Reset complete: cleared ${data.clearedPlayers ?? 0} players & ${data.clearedClans ?? 0} clans for ${data.season?.name ?? 'new season'}.`,
      );
      await Promise.all([loadOverview(), refreshLinkedBotPlayer()]);
    } catch {
      notify('Network error while triggering season reset.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleGrantAc = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = grantUserId.trim();
    const amount = Math.round(Number(grantAmount));
    if (!/^\d{15,22}$/.test(cleanId)) {
      notify('Enter a valid Discord User ID (15–22 digits) or select a player.');
      return;
    }
    if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) {
      notify('Amount must be between 1 and 1,000,000 AC.');
      return;
    }
    setGrantBusy(true);
    try {
      const headers = await getOwnerAuthHeaders();
      const res = await fetch(buildApiUrl('/api/admin/grant-ac'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({ userId: cleanId, amount }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        player?: { displayName: string; acBalance: number };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        notify(data.error || 'Could not grant Ascend Coins.');
        return;
      }
      notify(
        `Granted +${amount.toLocaleString()} AC to ${data.player?.displayName ?? cleanId} (balance: ${data.player?.acBalance.toLocaleString() ?? ''} AC).`,
      );
      await Promise.all([loadOverview(), refreshLinkedBotPlayer()]);
    } catch {
      notify('Network error while granting Ascend Coins.');
    } finally {
      setGrantBusy(false);
    }
  };

  if (!isOwner) {
    return (
      <div className="ax-surface rounded-2xl p-8 border border-[#ff6b8b]/30 text-center space-y-4 max-w-xl mx-auto">
        <ShieldCheck className="w-8 h-8 text-[#ff87b2] mx-auto" />
        <h2 className="font-display text-3xl text-white">Owner Access Required</h2>
        <p className="text-sm text-[#b8b0c9]">
          Sign in with your verified AscendX owner account or owner Discord account to view bot
          hosting controls, confidential endpoints, and season administration tools.
        </p>
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            disabled={discordBusy}
            onClick={() => void connectDiscord()}
            className="ax-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {discordBusy ? 'Connecting Discord...' : 'Sign in with Discord'}
          </button>
        </div>
      </div>
    );
  }

  const gw = overview?.gateway;
  const isOnline = gw?.status === 'online';
  const isConnecting = gw?.status === 'connecting' || startingBot;

  return (
    <div className="space-y-8">
      {/* Verified Owner Banner + Gateway Controls */}
      <section className="ax-surface rounded-2xl p-6 sm:p-7 border border-[#ff87b2]/30">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#ff87b2]/15 border border-[#ff87b2]/40 text-[#ff87b2]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Owner Verified · {overview?.owner.label || ownerLabel}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                  isOnline
                    ? 'bg-[#80dfbd]/12 border-[#80dfbd]/40 text-[#80dfbd]'
                    : isConnecting
                      ? 'bg-[#ffd97d]/12 border-[#ffd97d]/40 text-[#ffd97d]'
                      : 'bg-[#ff6b8b]/12 border-[#ff6b8b]/40 text-[#ff8aa5]'
                }`}
              >
                <Radio className={`w-3 h-3 ${isOnline ? 'animate-pulse' : ''}`} />
                {isOnline ? 'Gateway Online' : isConnecting ? 'Connecting...' : gw?.status || 'Loading'}
              </span>
            </div>

            <div>
              <h2 className="font-display text-3xl sm:text-4xl text-white leading-[0.94]">
                Owner Control Panel
              </h2>
              {isOnline && gw ? (
                <p className="mt-2 text-sm text-[#cfc8de] leading-relaxed">
                  Running <strong className="text-white">{gw.botTag || 'AscendX Bot'}</strong>{' '}
                  across <span className="font-mono-num text-[#80dfbd]">{gw.guildCount}</span>{' '}
                  server{gw.guildCount === 1 ? '' : 's'}
                  {gw.pingMs !== null ? (
                    <>
                      {' '}
                      · <span className="font-mono-num text-[#ff87b2]">{gw.pingMs} ms</span> ping
                    </>
                  ) : null}
                  {' · '}Active season:{' '}
                  <strong className="text-white">{overview?.season.name}</strong>.
                </p>
              ) : gw?.lastError ? (
                <p className="mt-2 text-sm text-[#ff9bb2] leading-relaxed">{gw.lastError}</p>
              ) : (
                <p className="mt-2 text-sm text-[#cfc8de] leading-relaxed">
                  Private host administration, confidential Discord endpoints, season resets, and
                  live guild diagnostics. Hidden from all non-owner visitors.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={isConnecting}
              onClick={() => void handleBringOnline()}
              className="ax-btn-primary px-5 py-3 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isConnecting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Power className="w-4 h-4" />
              )}
              {isConnecting ? 'Connecting...' : isOnline ? 'Reconnect Bot' : 'Bring Bot Online'}
            </button>
            <button
              type="button"
              disabled={registering}
              onClick={() => void handleRegisterCommands()}
              className="ax-btn-violet px-4 py-3 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-4 h-4" />
              {registering
                ? 'Syncing...'
                : `Sync ${overview?.config.commandCount ?? 76} Slash Commands`}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                void refreshDiscordStatus();
                void refreshLinkedBotPlayer();
                void loadOverview();
              }}
              className="ax-btn-outline px-3.5 py-3 rounded-lg text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl bg-[#ff6b8b]/10 border border-[#ff6b8b]/35 p-4 text-sm text-[#ff9bb2]">
          {error}
        </div>
      )}

      {/* Quick Telemetry Strip */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="ax-surface rounded-xl p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#9a90b0]">Active Season</p>
            <p className="font-display text-2xl text-white">Season {overview.season.number}</p>
            <p className="font-mono-num text-[11px] text-[#ff87b2] truncate">
              Started {overview.season.startedAt.slice(0, 10)}
            </p>
          </div>
          <div className="ax-surface rounded-xl p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#9a90b0]">Tracked Players</p>
            <p className="font-display text-2xl text-white font-mono-num">
              {overview.totals.players}
            </p>
            <p className="font-mono-num text-[11px] text-[#b8a4ff]">
              {overview.totals.clans} clans · {overview.totals.guilds} servers
            </p>
          </div>
          <div className="ax-surface rounded-xl p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#9a90b0]">Active Raid Boss</p>
            <p className="font-display text-2xl text-white">
              T{overview.raid.tier} {overview.raid.bossName}
            </p>
            <p className="font-mono-num text-[11px] text-[#80dfbd]">
              {overview.raid.currentHp.toLocaleString()} / {overview.raid.maxHp.toLocaleString()} HP
            </p>
          </div>
          <div className="ax-surface rounded-xl p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#9a90b0]">Owner Auth</p>
            <p className="font-display text-2xl text-white">Locked</p>
            <p className="font-mono-num text-[11px] text-[#ffd97d]">
              {overview.config.configuredOwnerEmails} web · {overview.config.configuredDiscordOwners}{' '}
              Discord IDs
            </p>
          </div>
        </div>
      )}

      {/* Confidential Host Endpoints + Season Reset */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <article className="ax-surface rounded-2xl p-6 space-y-5">
          <div>
            <p className="ax-kicker">Confidential · Owner Only</p>
            <h3 className="mt-1 font-display text-3xl text-white">Hosted Bot Endpoints</h3>
            <p className="mt-1.5 text-xs text-[#b8b0c9] leading-relaxed">
              Backend URLs for Discord Developer Portal configuration. These are stripped from all
              public API responses and hidden from regular visitors.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#a99ec0] mb-1">
                <span>Interactions Endpoint URL</span>
                <span
                  className={
                    overview?.config.botConfigured ? 'text-[#80dfbd]' : 'text-[#ffd97d]'
                  }
                >
                  {overview?.config.botConfigured ? 'Ed25519 Key Active' : 'Set DISCORD_PUBLIC_KEY'}
                </span>
              </div>
              <div className="flex items-center gap-2 bg-[#130e20] border border-white/12 rounded-lg px-3 py-2">
                <code className="font-mono-num text-xs text-[#e6dff2] truncate flex-1">
                  {overview?.endpoints.interactionsUrl || 'Loading...'}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    overview && copyText('interactions', overview.endpoints.interactionsUrl)
                  }
                  aria-label="Copy Interactions Endpoint URL"
                  className="p-1.5 rounded text-[#cfc8de] hover:text-white cursor-pointer shrink-0"
                >
                  {copiedField === 'interactions' ? (
                    <Check className="w-3.5 h-3.5 text-[#80dfbd]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#a99ec0] mb-1">
                <span>OAuth2 Redirect URI</span>
                <span
                  className={
                    overview?.config.oauthConfigured ? 'text-[#80dfbd]' : 'text-[#ffd97d]'
                  }
                >
                  {overview?.config.oauthConfigured ? 'OAuth Ready' : 'Set Client ID & Secret'}
                </span>
              </div>
              <div className="flex items-center gap-2 bg-[#130e20] border border-white/12 rounded-lg px-3 py-2">
                <code className="font-mono-num text-xs text-[#e6dff2] truncate flex-1">
                  {overview?.endpoints.redirectUri || 'Loading...'}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    overview && copyText('redirect', overview.endpoints.redirectUri)
                  }
                  aria-label="Copy OAuth2 Redirect URI"
                  className="p-1.5 rounded text-[#cfc8de] hover:text-white cursor-pointer shrink-0"
                >
                  {copiedField === 'redirect' ? (
                    <Check className="w-3.5 h-3.5 text-[#80dfbd]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {overview?.gateway.messageContentEnabled === false && (
              <p className="text-xs text-[#ffd97d] bg-[#ffd97d]/10 border border-[#ffd97d]/25 rounded-lg p-3">
                Message Content Intent is off in Discord Developer Portal → Bot → Privileged
                Gateway Intents. Enable it and click Reconnect Bot for{' '}
                <code className="font-mono-num">ax&lt;</code> prefix commands.
              </p>
            )}
          </div>
        </article>

        {/* Season & Global Progress Reset */}
        <article className="ax-surface rounded-2xl p-6 space-y-4 border border-[#ff6b8b]/25">
          <div>
            <p className="ax-kicker">Season Administration</p>
            <h3 className="mt-1 font-display text-3xl text-white flex items-center gap-2">
              <RotateCcw className="w-6 h-6 text-[#ff87b2]" />
              Reset Progress &amp; Start Season
            </h3>
            <p className="mt-1.5 text-xs text-[#b8b0c9] leading-relaxed">
              Clears all Discord player XP, balances, cards, clans, and raids while preserving
              server prefixes, welcome messages, level roles, and leaderboard channels.
            </p>
          </div>

          <form onSubmit={(e) => void handleSeasonReset(e)} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#a99ec0]">
                  Season #
                </span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={resetSeasonNumber}
                  onChange={(e) => setResetSeasonNumber(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2 text-sm text-white font-mono-num"
                />
              </label>
              <label className="sm:col-span-2 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#a99ec0]">
                  Season Title
                </span>
                <input
                  type="text"
                  maxLength={64}
                  value={resetSeasonName}
                  onChange={(e) => setResetSeasonName(e.target.value)}
                  placeholder="Season 1 — The Awakening"
                  className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff8aa5] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Type RESET to confirm
              </span>
              <input
                type="text"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="RESET"
                className="w-full rounded-lg bg-[#130e20] border border-[#ff6b8b]/40 px-3 py-2 text-sm text-white font-mono-num"
              />
            </label>

            <button
              type="submit"
              disabled={resetBusy || resetConfirmText.trim().toUpperCase() !== 'RESET'}
              className="w-full py-2.5 rounded-lg bg-[#ff6b8b] hover:bg-[#ff5278] text-[#140914] font-bold text-sm transition-colors cursor-pointer disabled:opacity-40"
            >
              {resetBusy ? 'Resetting Season...' : `Wipe Bot Progress & Start Season ${resetSeasonNumber}`}
            </button>
          </form>
        </article>
      </div>

      {/* Economy Grant + Connected Servers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <article className="lg:col-span-5 ax-surface rounded-2xl p-6 space-y-4">
          <div>
            <p className="ax-kicker-violet">Economy Tool</p>
            <h3 className="mt-1 font-display text-3xl text-white flex items-center gap-2">
              <Coins className="w-6 h-6 text-[#ffd97d]" />
              Grant Ascend Coins
            </h3>
          </div>

          <form onSubmit={(e) => void handleGrantAc(e)} className="space-y-3">
            {overview && overview.players.length > 0 && (
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#a99ec0]">
                  Quick Pick Tracked Player
                </span>
                <select
                  value={grantUserId}
                  onChange={(e) => setGrantUserId(e.target.value)}
                  className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2 text-sm text-white"
                >
                  <option value="">Select a player or enter ID below...</option>
                  {overview.players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName} (@{p.username}) · Lv.{p.level} · {p.acBalance.toLocaleString()} AC
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#a99ec0]">
                Discord User ID
              </span>
              <input
                type="text"
                value={grantUserId}
                onChange={(e) => setGrantUserId(e.target.value)}
                placeholder="e.g. 767746921565519893"
                className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2 text-sm text-white font-mono-num"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#a99ec0]">
                Amount (AC)
              </span>
              <input
                type="number"
                min={1}
                max={1000000}
                value={grantAmount}
                onChange={(e) => setGrantAmount(e.target.value)}
                className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3 py-2 text-sm text-white font-mono-num"
              />
            </label>

            <button
              type="submit"
              disabled={grantBusy}
              className="ax-btn-primary w-full py-2.5 rounded-lg text-sm cursor-pointer disabled:opacity-50"
            >
              {grantBusy ? 'Granting...' : 'Grant Ascend Coins'}
            </button>
          </form>
        </article>

        <article className="lg:col-span-7 ax-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="ax-kicker">Discord Network</p>
              <h3 className="mt-1 font-display text-3xl text-white flex items-center gap-2">
                <Server className="w-6 h-6 text-[#b8a4ff]" />
                Connected Servers
              </h3>
            </div>
            <span className="font-mono-num text-xs text-[#9a90b0] inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              {overview?.guilds.length ?? 0} server{(overview?.guilds.length ?? 0) === 1 ? '' : 's'}
            </span>
          </div>

          <div className="rounded-xl border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#100d18] border-b border-white/10 text-[11px] font-semibold text-[#9a90b0]">
                  <tr>
                    <th className="py-3 px-4">Server</th>
                    <th className="py-3 px-3">Prefix</th>
                    <th className="py-3 px-3">XP Rate</th>
                    <th className="py-3 px-4 text-right">Members / Tracked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {!overview || overview.guilds.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 px-4 text-center text-[#9a90b0]">
                        No servers connected yet.
                      </td>
                    </tr>
                  ) : (
                    overview.guilds.map((g) => (
                      <tr key={g.id} className="hover:bg-white/[0.025]">
                        <td className="py-3 px-4">
                          <p className="font-bold text-white">{g.name}</p>
                          <p className="font-mono-num text-[10px] text-[#8d82a3]">{g.id}</p>
                        </td>
                        <td className="py-3 px-3 font-mono-num text-[#ffd97d]">{g.prefix}</td>
                        <td className="py-3 px-3 font-mono-num text-[#80dfbd]">
                          {g.xpMultiplier}×
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#d4cfe1]">
                          {g.memberCount > 0 ? `${g.memberCount.toLocaleString()} · ` : ''}
                          {g.playerCount} active
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {overview && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9a90b0] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-[#ff87b2]" />
                Raid Boss: T{overview.raid.tier} {overview.raid.bossName} ({overview.raid.defeatedCount} clears)
              </span>
              <span className="font-mono-num">
                Public Site: {overview.endpoints.publicSiteUrl}
              </span>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
