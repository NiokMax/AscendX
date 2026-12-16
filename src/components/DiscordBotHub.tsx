import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ExternalLink,
  Link2,
  Play,
  Radio,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Unlink,
} from '../lib/lucideIcons';
import { useAscendX } from '../context/AscendXContext';
import { DISCORD_INVITE_URL } from '../data/ascendxData';
import { CURRENT_SEASON_NAME } from '../data/seasonConfig';
import { buildApiUrl } from '../utils/apiBase';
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

interface DiscordBotHubProps {
  onOpenAdmin?: () => void;
}

export function DiscordBotHub({ onOpenAdmin }: DiscordBotHubProps) {
  const {
    user,
    account,
    isOwner,
    discordStatus,
    discordBusy,
    connectDiscord,
    disconnectDiscord,
    refreshDiscordStatus,
    refreshLinkedBotPlayer,
    getOwnerAuthHeaders,
    signInWithGoogle,
    reduceMotion,
  } = useAscendX();

  const [activeCmd, setActiveCmd] = useState<string>('pull');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewEmbed, setPreviewEmbed] = useState<PreviewEmbed | null>(null);

  const runSandboxCommand = async (item: SandboxCommandItem) => {
    setActiveCmd(item.label);
    setPreviewLoading(true);
    try {
      const qs = new URLSearchParams({ cmd: item.cmd });
      if (item.sub) qs.set('sub', item.sub);
      if (item.crate) qs.set('crate', item.crate);
      if (item.card) qs.set('card', item.card);
      if (item.command) qs.set('command', item.command);
      const headers = await getOwnerAuthHeaders();
      const res = await fetch(buildApiUrl(`/api/bot/preview?${qs.toString()}`), {
        credentials: 'include',
        headers,
      });
      if (res.ok) {
        const data = (await res.json()) as {
          data?: { embeds?: PreviewEmbed[] };
        };
        const embed = data.data?.embeds?.[0] ?? null;
        setPreviewEmbed(embed);
        void refreshLinkedBotPlayer();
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

  return (
    <div className="space-y-8">
      {/* Public Bot Status & Invite Banner (no confidential host controls or secret hints) */}
      <section className="ax-surface rounded-2xl p-6 sm:p-7 border border-white/12">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <p className="ax-kicker">{CURRENT_SEASON_NAME}</p>
              <span
                className={`inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                  isOnline
                    ? 'bg-[#80dfbd]/12 border-[#80dfbd]/40 text-[#80dfbd]'
                    : 'bg-white/5 border-white/15 text-[#c7bddb]'
                }`}
              >
                <Radio className={`w-3 h-3 ${isOnline ? 'animate-pulse' : ''}`} />
                {isOnline ? 'Bot Online' : 'Standby'}
              </span>
            </div>

            <div>
              <h2 className="font-display text-3xl sm:text-4xl text-white leading-[0.94]">
                {isOnline ? `${gw.botTag || 'AscendX Bot'} is Live` : 'AscendX Discord Bot'}
              </h2>
              <p className="mt-2 text-sm text-[#cfc8de] leading-relaxed">
                {isOnline ? (
                  <>
                    Active across{' '}
                    <span className="font-mono-num text-[#80dfbd]">{gw.guildCount}</span> Discord
                    server{gw.guildCount === 1 ? '' : 's'} with all{' '}
                    <span className="font-mono-num text-white">{discordStatus.commandCount}</span>{' '}
                    slash commands and{' '}
                    <code className="font-mono-num text-[#ffd97d]">{gw.prefix || 'ax<'}</code>{' '}
                    prefix commands ready.
                  </>
                ) : (
                  <>
                    Add AscendX to your Discord server to collect all 103 anime cards, battle in
                    the 3-Card Arena, and climb the live Season 1 rankings.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ax-btn-primary px-5 py-3 rounded-lg text-sm inline-flex items-center gap-2"
            >
              Invite Bot to Server
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => void refreshDiscordStatus()}
              aria-label="Refresh Discord bot status"
              className="ax-btn-outline px-3.5 py-3 rounded-lg text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            {isOwner && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="ax-btn-violet px-4 py-3 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Owner Admin Panel
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Public Discord Account Linking Card */}
      <article className="ax-surface rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-4 flex-1 max-w-2xl">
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
            <div className="rounded-xl bg-[#130e20] border border-white/10 p-4 space-y-2">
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
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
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

      {/* Public Command Preview Sandbox */}
      <section className="ax-surface rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="ax-kicker">Interactive Command Preview</p>
            <h2 className="mt-1.5 font-display text-3xl sm:text-4xl text-white flex items-center gap-2.5">
              <Terminal className="w-7 h-7 text-[#ff87b2]" />
              Try AscendX Slash Commands
            </h2>
            <p className="mt-1.5 text-sm text-[#cfc8de]">
              Preview live Discord bot embeds right here in your browser before running them in
              your server.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SANDBOX_COMMANDS.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={previewLoading}
                onClick={() => void runSandboxCommand(item)}
                className={`px-3 py-1.5 rounded-lg font-mono-num text-xs font-bold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  activeCmd === item.label && previewEmbed
                    ? 'bg-[#ff87b2]/20 border-[#ff87b2] text-white'
                    : 'bg-[#130e20] border-white/12 text-[#d4cfe1] hover:border-[#ff87b2]/60'
                }`}
              >
                <Play className="w-3 h-3 text-[#ff87b2]" />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {previewEmbed ? (
            <motion.div
              key={`${activeCmd}-${previewEmbed.title}`}
              initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
              className="rounded-xl bg-[#1e1f22] border border-white/10 p-5"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#ff87b2]/20 border border-[#ff87b2]/60 flex items-center justify-center font-display text-lg text-[#ff87b2] shrink-0">
                  AX
                </div>
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-white">ASCENDX BOT</span>
                    <span className="font-mono-num text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#5865f2] text-white">
                      APP
                    </span>
                    <span className="font-mono-num text-xs text-[#949ba4]">{activeCmd}</span>
                  </div>

                  <div
                    className="rounded-lg bg-[#2b2d31] p-4 border-l-4 space-y-3"
                    style={{
                      borderLeftColor: `#${(previewEmbed.color ?? 0xff87b2)
                        .toString(16)
                        .padStart(6, '0')}`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <p className="font-bold text-white text-sm">{previewEmbed.title}</p>
                        <p className="text-xs text-[#dbdee1] whitespace-pre-line leading-relaxed">
                          {previewEmbed.description}
                        </p>
                      </div>
                      {previewEmbed.thumbnail?.url && (
                        <img
                          src={previewEmbed.thumbnail.url}
                          alt=""
                          className="w-14 h-14 rounded-lg object-cover shrink-0 bg-[#1e1f22]"
                        />
                      )}
                    </div>

                    {previewEmbed.fields && previewEmbed.fields.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        {previewEmbed.fields.map((f) => (
                          <div key={f.name} className="min-w-0">
                            <p className="text-[11px] font-bold text-[#b5bac1]">{f.name}</p>
                            <p className="text-xs text-white whitespace-pre-line">{f.value}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {previewEmbed.image?.url && (
                      <img
                        src={previewEmbed.image.url}
                        alt={previewEmbed.title}
                        className="max-h-60 rounded-lg border border-white/10 object-contain"
                      />
                    )}

                    {previewEmbed.footer?.text && (
                      <p className="text-[11px] text-[#949ba4] pt-1 border-t border-white/5">
                        {previewEmbed.footer.text}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="rounded-xl bg-[#130e20] border border-white/10 p-6 text-center text-xs text-[#a99ec0]">
              Click any slash command button above to preview a live AscendX Discord embed.
            </div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
