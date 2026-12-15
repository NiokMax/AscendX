import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Play,
  Power,
  Radio,
  RefreshCw,
  Terminal,
  Unlink,
  UploadCloud,
} from 'lucide-react';
import { useAscendX } from '../context/AscendXContext';
import { DISCORD_INVITE_URL } from '../data/ascendxData';
import { buildApiUrl, getApiBaseUrl } from '../utils/apiBase';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface PreviewEmbed {
  title: string;
  description: string;
  color: number;
  thumbnail?: { url: string };
  image?: { url: string };
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  footer?: { text: string };
}

interface SandboxCommandItem {
  id: string;
  cmd: string;
  label: string;
  sub?: string;
  crate?: string;
  card?: string;
  command?: string;
}

const SANDBOX_COMMANDS: readonly SandboxCommandItem[] = [
  { id: 'help', cmd: 'help', label: '/help' },
  { id: 'help-battle', cmd: 'help', command: 'battle', label: '/help battle' },
  { id: 'hub', cmd: 'hub', label: '/hub' },
  { id: 'pull-mythic', cmd: 'pull', label: '/pull mythic', crate: 'mythic' },
  { id: 'battle-fight', cmd: 'battle', sub: 'fight', label: '/battle fight' },
  { id: 'craft-recipes', cmd: 'craft', sub: 'recipes', label: '/craft recipes' },
  { id: 'raid-attack', cmd: 'raid', sub: 'attack', label: '/raid attack' },
  { id: 'cards-inspect', cmd: 'cards', sub: 'inspect', card: 'Mizuki', label: '/cards inspect Mizuki' },
  { id: 'museum', cmd: 'museum', label: '/museum' },
  { id: 'passport', cmd: 'passport', label: '/passport' },
  { id: 'season', cmd: 'season', label: '/season' },
  { id: 'giveaway-list', cmd: 'giveaway', sub: 'list', label: '/giveaway list' },
];

export function DiscordBotHub() {
  const {
    user,
    account,
    discordStatus,
    discordBusy,
    connectDiscord,
    disconnectDiscord,
    refreshDiscordStatus,
    registerBotCommands,
    bringBotOnline,
    signInWithGoogle,
    reduceMotion,
  } = useAscendX();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);
  const [startingBot, setStartingBot] = useState(false);
  const [activeCmd, setActiveCmd] = useState<string>('pull');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewEmbed, setPreviewEmbed] = useState<PreviewEmbed | null>(null);

  const originFallback =
    getApiBaseUrl() || (typeof window !== 'undefined' ? window.location.origin : '');
  const interactionsUrl =
    discordStatus.interactionsUrl || `${originFallback}/api/discord/interactions`;
  const redirectUri = discordStatus.redirectUri || `${originFallback}/auth/callback`;

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedField(key);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  const handleRegister = async () => {
    setRegistering(true);
    await registerBotCommands();
    setRegistering(false);
  };

  const handleBringOnline = async () => {
    setStartingBot(true);
    await bringBotOnline();
    setStartingBot(false);
  };

  const runSandboxCommand = async (item: SandboxCommandItem) => {
    setActiveCmd(item.label);
    setPreviewLoading(true);
    try {
      const qs = new URLSearchParams({ cmd: item.cmd });
      if (item.sub) qs.set('sub', item.sub);
      if (item.crate) qs.set('crate', item.crate);
      if (item.card) qs.set('card', item.card);
      if (item.command) qs.set('command', item.command);
      const res = await fetch(buildApiUrl(`/api/bot/preview?${qs.toString()}`), {
        credentials: 'include',
      });
      if (res.ok) {
        const data = (await res.json()) as {
          data?: { embeds?: PreviewEmbed[] };
        };
        const embed = data.data?.embeds?.[0] ?? null;
        setPreviewEmbed(embed);
      }
    } catch {
      // ignore transient errors
    } finally {
      setPreviewLoading(false);
    }
  };

  const linkedUser = discordStatus.user;
  const savedDiscordHandle = linkedUser?.username || account.discordUsername || '';
  const gw = discordStatus.gateway;
  const isOnline = gw.status === 'online';
  const isConnecting = gw.status === 'connecting' || startingBot;

  return (
    <div className="space-y-8">
      <section className="ax-surface rounded-2xl p-6 sm:p-7 border border-white/12">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <p className="ax-kicker">Discord Gateway Runner</p>
              <span
                className={`inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                  isOnline
                    ? 'bg-[#80dfbd]/12 border-[#80dfbd]/40 text-[#80dfbd]'
                    : isConnecting
                      ? 'bg-[#ffd97d]/12 border-[#ffd97d]/40 text-[#ffd97d]'
                      : gw.status === 'error'
                        ? 'bg-[#ff6b8b]/12 border-[#ff6b8b]/40 text-[#ff8aa5]'
                        : 'bg-white/5 border-white/15 text-[#c7bddb]'
                }`}
              >
                <Radio className={`w-3 h-3 ${isOnline ? 'animate-pulse' : ''}`} />
                {isOnline
                  ? 'Bot Online'
                  : isConnecting
                    ? 'Connecting...'
                    : gw.status === 'error'
                      ? 'Connection Error'
                      : 'Waiting for Bot Token'}
              </span>
            </div>

            <div>
              <h2 className="font-display text-3xl sm:text-4xl text-white leading-[0.94]">
                {isOnline
                  ? `${gw.botTag || 'AscendX Bot'} is Live`
                  : 'Bring AscendX Bot Online'}
              </h2>
              {isOnline ? (
                <div className="mt-2 space-y-1.5 text-sm text-[#cfc8de] leading-relaxed">
                  <p>
                    Connected to the Discord Gateway with active{' '}
                    <span className="text-white font-semibold">
                      Playing AscendX v5.0 · /help | ax&lt;help
                    </span>{' '}
                    presence across{' '}
                    <span className="font-mono-num text-[#80dfbd]">{gw.guildCount}</span> server
                    {gw.guildCount === 1 ? '' : 's'}
                    {gw.pingMs !== null ? (
                      <>
                        {' '}
                        · <span className="font-mono-num text-[#ff87b2]">{gw.pingMs} ms</span> ping
                      </>
                    ) : null}
                    . All {discordStatus.commandCount} slash commands &amp;{' '}
                    <code className="font-mono-num text-[#ffd97d]">{gw.prefix || 'ax<'}</code> prefix
                    commands are ready.
                  </p>
                  {gw.messageContentEnabled === false && (
                    <p className="text-xs text-[#ffd97d]">
                      Enable <strong>Message Content Intent</strong> in Discord Developer Portal → Bot
                      → Privileged Gateway Intents, then click <strong>Reconnect Bot</strong> to
                      activate <code className="font-mono-num">ax&lt;</code> prefix commands in
                      server channels (slash commands &amp; @mentions work immediately).
                    </p>
                  )}
                </div>
              ) : gw.status === 'error' ? (
                <p className="mt-2 text-sm text-[#ff9bb2] leading-relaxed">
                  {gw.lastError || 'Discord rejected the bot login. Check your DISCORD_BOT_TOKEN in Settings → Secrets.'}
                </p>
              ) : (
                <p className="mt-2 text-sm text-[#cfc8de] leading-relaxed">
                  This server runs a live <code className="font-mono-num text-[#ff87b2]">discord.js</code>{' '}
                  Gateway bot so AscendX shows a green <strong className="text-white">Online</strong>{' '}
                  dot in Discord and answers slash commands automatically. Add your bot token from{' '}
                  <strong className="text-white">Discord Developer Portal → Bot → Token</strong> as{' '}
                  <code className="font-mono-num text-[#ffd97d]">DISCORD_BOT_TOKEN</code> in{' '}
                  <strong className="text-white">AI Studio Settings → Secrets</strong>, then click{' '}
                  <strong className="text-white">Bring Bot Online</strong>.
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
              {isConnecting
                ? 'Connecting...'
                : isOnline
                  ? 'Reconnect Bot'
                  : 'Bring Bot Online'}
            </button>
            <button
              type="button"
              onClick={() => void refreshDiscordStatus()}
              aria-label="Refresh Discord bot status"
              className="ax-btn-outline px-3.5 py-3 rounded-lg text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ax-btn-violet px-4 py-3 rounded-lg text-sm inline-flex items-center gap-1.5"
            >
              Invite Bot
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <article className="ax-surface rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="ax-kicker">Discord OAuth2 Link</p>
            <div>
              <h2 className="font-display text-3xl sm:text-4xl text-white leading-[0.94]">
                Link Website &amp; Bot
              </h2>
              <p className="mt-2.5 text-sm text-[#cfc8de] leading-relaxed">
                Sign in with Discord to bind your Discord ID to your AscendX Web Vault, Profile
                Studio card, and leaderboard profile. Uses{' '}
                <code className="font-mono-num text-[#ff87b2]">identify</code> scope only.
              </p>
            </div>

            {discordStatus.connected && linkedUser ? (
              <div className="rounded-xl bg-[#130e20] border border-[#ff87b2]/35 p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={linkedUser.avatarUrl}
                    alt={linkedUser.globalName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full border border-[#ff87b2]/60 object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{linkedUser.globalName}</p>
                    <p className="font-mono-num text-xs text-[#ff87b2] truncate">
                      @{linkedUser.username} · ID {linkedUser.id}
                    </p>
                    <p className="text-xs text-[#80dfbd] mt-0.5">
                      {user
                        ? 'Synced with your AscendX Cloud Account'
                        : 'Session active — sign in with Google to persist in vault'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={discordBusy}
                  onClick={() => void disconnectDiscord()}
                  className="ax-btn-outline px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  Unlink
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-[#130e20] border border-white/10 p-4 space-y-2.5">
                {savedDiscordHandle ? (
                  <p className="text-xs text-[#d4cfe1]">
                    Previously linked handle on cloud profile:{' '}
                    <span className="font-mono-num text-[#ff87b2]">@{savedDiscordHandle}</span>
                  </p>
                ) : (
                  <p className="text-xs text-[#b8adc9]">
                    No Discord account linked in this browser session yet.
                  </p>
                )}
                {discordStatus.loaded && !discordStatus.oauthConfigured && (
                  <p className="text-xs text-[#ffd97d] leading-relaxed">
                    Add <code className="font-mono-num">DISCORD_CLIENT_ID</code> and{' '}
                    <code className="font-mono-num">DISCORD_CLIENT_SECRET</code> in Settings →
                    Secrets to activate live Discord OAuth2 sign-in.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!discordStatus.connected && (
              <button
                type="button"
                disabled={discordBusy}
                onClick={() => void connectDiscord()}
                className="ax-btn-primary px-5 py-3 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Link2 className="w-4 h-4" />
                {discordBusy ? 'Opening Discord...' : 'Login with Discord'}
              </button>
            )}
            {!user && (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="ax-btn-outline px-4 py-3 rounded-lg text-sm cursor-pointer"
              >
                Sign In to Cloud Vault
              </button>
            )}
          </div>
        </article>

        <article className="ax-surface rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="ax-kicker">Hosted Bot Endpoint</p>
            <div>
              <h2 className="font-display text-3xl sm:text-4xl text-white leading-[0.94]">
                HTTP Interactions Host
              </h2>
              <p className="mt-2.5 text-sm text-[#cfc8de] leading-relaxed">
                This server natively verifies Discord’s Ed25519 signatures and answers all{' '}
                {discordStatus.commandCount} AscendX slash commands on demand — ideal for Cloud
                Run’s scale-to-zero architecture without a sleeping gateway socket.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#a99ec0] mb-1">
                  <span>Interactions Endpoint URL</span>
                  <span className={discordStatus.botConfigured ? 'text-[#80dfbd]' : 'text-[#ffd97d]'}>
                    {discordStatus.botConfigured ? 'Ed25519 Key Active' : 'Set DISCORD_PUBLIC_KEY'}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-[#130e20] border border-white/12 rounded-lg px-3 py-2">
                  <code className="font-mono-num text-xs text-[#e6dff2] truncate flex-1">
                    {interactionsUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText('interactions', interactionsUrl)}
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
                  <span className={discordStatus.oauthConfigured ? 'text-[#80dfbd]' : 'text-[#ffd97d]'}>
                    {discordStatus.oauthConfigured ? 'OAuth Ready' : 'Set Client ID & Secret'}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-[#130e20] border border-white/12 rounded-lg px-3 py-2">
                  <code className="font-mono-num text-xs text-[#e6dff2] truncate flex-1">
                    {redirectUri}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText('redirect', redirectUri)}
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
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              disabled={registering || !discordStatus.connected}
              onClick={() => void handleRegister()}
              className="ax-btn-violet px-4 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
            >
              {registering ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              {registering
                ? 'Registering...'
                : discordStatus.connected
                  ? `Sync ${discordStatus.commandCount} Slash Commands`
                  : 'Link Discord to Sync Commands'}
            </button>
            <span className="text-xs text-[#a99ec0]">
              Uses <code className="font-mono-num text-[#d4cfe1]">DISCORD_BOT_TOKEN</code>
            </span>
          </div>
        </article>
      </div>

      <div className="ax-surface rounded-2xl p-6 sm:p-7 space-y-5">
        <div>
          <p className="ax-kicker">Live Backend Sandbox</p>
          <h3 className="mt-2 font-display text-3xl text-white flex items-center gap-2.5">
            <Terminal className="w-6 h-6 text-[#ff87b2]" />
            Test Hosted Slash Commands
          </h3>
          <p className="mt-1.5 text-sm text-[#cfc8de]">
            Fire any slash command below to run the exact Express handler that responds to Discord.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SANDBOX_COMMANDS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => void runSandboxCommand(item)}
              className={`px-3.5 py-2 rounded-lg font-mono-num text-xs font-bold border transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                activeCmd === item.label && previewEmbed
                  ? 'bg-[#ff87b2]/15 border-[#ff87b2] text-[#ff87b2]'
                  : 'bg-[#130e20] border-white/12 text-[#d4cfe1] hover:border-[#ff87b2]/60 hover:text-white'
              }`}
            >
              <Play className="w-3 h-3" />
              {item.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {previewEmbed ? (
            <motion.div
              key={`${activeCmd}-${previewEmbed.title}`}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              className="rounded-xl bg-[#181524] border border-white/12 p-5"
              style={{
                borderLeftWidth: 4,
                borderLeftColor: `#${previewEmbed.color.toString(16).padStart(6, '0')}`,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg text-white">ASCENDX BOT v5.0</span>
                  <span className="font-mono-num text-[10px] uppercase tracking-wider bg-[#5865F2] text-white px-1.5 py-0.5 rounded font-bold">
                    APP
                  </span>
                </div>
                <span className="font-mono-num text-xs text-[#a99ec0]">
                  {activeCmd} · HTTP 200
                </span>
              </div>
              <div className="mt-3 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h4 className="text-base font-bold text-white">{previewEmbed.title}</h4>
                  <p className="mt-1.5 text-sm text-[#d4cfe1] whitespace-pre-line leading-relaxed">
                    {previewEmbed.description.replace(/\*\*/g, '').replace(/\*/g, '')}
                  </p>
                </div>
                {previewEmbed.image?.url && (
                  <img
                    src={previewEmbed.image.url.replace(/^https?:\/\/[^/]+/, '')}
                    alt={previewEmbed.title}
                    className="w-28 h-40 object-cover rounded-lg border border-white/15 shrink-0"
                  />
                )}
              </div>

              {previewEmbed.fields && previewEmbed.fields.length > 0 && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {previewEmbed.fields.map((field) => (
                    <div
                      key={field.name}
                      className="rounded-lg bg-black/25 border border-white/8 px-3 py-2.5"
                    >
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#b8adc9]">
                        {field.name}
                      </div>
                      <div className="text-xs text-white mt-1 whitespace-pre-line leading-relaxed">
                        {field.value.replace(/\*\*/g, '').replace(/\*/g, '')}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {previewEmbed.footer?.text && (
                <p className="mt-4 pt-3 border-t border-white/8 text-xs text-[#9d92b5]">
                  {previewEmbed.footer.text}
                </p>
              )}
            </motion.div>
          ) : (
            <div className="rounded-xl bg-[#130e20]/70 border border-dashed border-white/15 px-5 py-6 text-sm text-[#a99ec0]">
              {previewLoading
                ? 'Running hosted interaction handler...'
                : 'Select any slash command above (e.g. /pull mythic or /crates) to test the live Express Discord bot response.'}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
