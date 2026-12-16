import { useEffect, useState } from 'react';
import {
  BookOpen,
  LifeBuoy,
  Link2,
  LogOut,
  MousePointerClick,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from '../lib/lucideIcons';
import { PLAYER_GUIDES } from '../data/ascendxData';
import type { PageRoute } from '../components/Navbar';
import { useAscendX, type SupportTicketRecord } from '../context/AscendXContext';

export function DocsPage({
  initialSlug = 'getting-started',
  onNavigate,
}: {
  initialSlug?: string;
  onNavigate: (page: PageRoute) => void;
}) {
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSelectedSlug(initialSlug);
  }, [initialSlug]);

  const filtered = PLAYER_GUIDES.filter(
    (g) =>
      !search.trim() ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.summary.toLowerCase().includes(search.toLowerCase()) ||
      g.category.toLowerCase().includes(search.toLowerCase()),
  );

  const activeGuide =
    PLAYER_GUIDES.find((g) => g.slug === selectedSlug) ?? filtered[0] ?? PLAYER_GUIDES[0];

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="ax-kicker">Player Guides &amp; Documentation</p>
          <h1 className="font-display text-5xl sm:text-6xl text-white leading-[0.92]">
            ASCENDX <span className="text-[#ff87b2]">DOCS</span>
          </h1>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#a99ec0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guides..."
            className="w-full rounded-lg bg-[#171226] border border-white/15 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside className="lg:col-span-4 space-y-2">
          {filtered.map((guide) => {
            const active = guide.slug === activeGuide.slug;
            return (
              <button
                key={guide.slug}
                type="button"
                onClick={() => setSelectedSlug(guide.slug)}
                className={`w-full text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ff87b2]/12 border-[#ff87b2]/55 text-white'
                    : 'bg-[#171226]/75 border-white/10 text-[#cfc8de] hover:border-white/25'
                }`}
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#b8a4ff]">
                  {guide.category} · {guide.readTime}
                </p>
                <p className="font-bold text-sm mt-1">{guide.title}</p>
              </button>
            );
          })}
        </aside>

        <article className="lg:col-span-8 ax-surface rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-white/10 pb-5">
            <p className="text-xs font-mono-num text-[#ff87b2]">
              {activeGuide.category} · {activeGuide.readTime}
            </p>
            <h2 className="font-display text-4xl text-white leading-[0.94] flex items-center gap-2.5">
              <BookOpen className="w-7 h-7 text-[#ff87b2] shrink-0" />
              {activeGuide.title}
            </h2>
            <p className="text-sm text-[#d4cfe1]">{activeGuide.summary}</p>
          </div>

          <div className="space-y-5">
            {activeGuide.sections.map((sec) => (
              <section key={sec.heading} className="space-y-1.5">
                <h3 className="font-display text-2xl text-white">{sec.heading}</h3>
                <p className="text-sm text-[#d4cfe1] leading-relaxed">{sec.body}</p>
              </section>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-[#a99ec0]">
            <span>Still stuck on an issue?</span>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="font-bold text-[#ff87b2] hover:text-white cursor-pointer"
            >
              Open a Support Ticket →
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}

export function SupportPage() {
  const { user, tickets, submitSupportTicket, signInWithGoogle } = useAscendX();

  const [category, setCategory] = useState<SupportTicketRecord['category']>('Bot Issue');
  const [platform, setPlatform] = useState<SupportTicketRecord['platform']>('Discord');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="ax-kicker">Private Support Portal</p>
        <h1 className="font-display text-5xl sm:text-6xl text-white leading-[0.92]">
          SUPPORT &amp; <span className="text-[#ff87b2]">TICKETS</span>
        </h1>
        <p className="text-sm sm:text-base text-[#cfc8de]">
          Submit bug reports, Discord OAuth linking questions, or Creator Mode issues. Tickets are
          private to your account and synced via Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          className="lg:col-span-6 ax-surface rounded-2xl p-6 sm:p-7 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await submitSupportTicket({ category, platform, subject, message });
            if (ok) {
              setSubject('');
              setMessage('');
            }
          }}
        >
          <h2 className="font-display text-3xl text-white flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-[#ff87b2]" />
            Open New Ticket
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportTicketRecord['category'])}
              className="rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
            >
              <option value="Bot Issue">Bot Issue</option>
              <option value="Client Bug">Client Bug</option>
              <option value="Account & API">Account &amp; API</option>
              <option value="Creator Mode">Creator Mode</option>
              <option value="General">General</option>
            </select>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as SupportTicketRecord['platform'])}
              className="rounded-lg bg-[#130e20] border border-white/15 px-3 py-2.5 text-sm text-white"
            >
              <option value="Discord">Discord</option>
              <option value="Windows 10/11">Windows 10/11</option>
              <option value="Linux">Linux</option>
              <option value="Web">Web</option>
            </select>
          </div>

          <input
            type="text"
            placeholder="Subject summary..."
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
            required
          />
          <textarea
            rows={4}
            placeholder="Steps to reproduce or question details..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
            required
          />

          {user ? (
            <button
              type="submit"
              className="ax-btn-primary px-6 py-3 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Submit Private Ticket
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="ax-btn-outline px-6 py-3 rounded-xl text-sm cursor-pointer"
            >
              Sign In with Google to Submit
            </button>
          )}
        </form>

        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-3xl text-white">
            Your Tickets ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <div className="ax-surface rounded-2xl p-6 text-sm text-[#a99ec0]">
              {user
                ? 'You have no open support tickets right now.'
                : 'Sign in with Google to view and track your private support tickets.'}
            </div>
          ) : (
            tickets.map((t) => (
              <article key={t.id} className="ax-surface rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono-num">
                  <span className="text-[#ff87b2]">
                    {t.category} · {t.platform}
                  </span>
                  <span className="uppercase text-[#80dfbd]">{t.status}</span>
                </div>
                <h3 className="font-bold text-white">{t.subject}</h3>
                <p className="text-xs text-[#cfc8de] leading-relaxed">{t.message}</p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AccountPage({
  onNavigate,
  onOpenBotTab,
}: {
  onNavigate: (page: PageRoute) => void;
  onOpenBotTab: (tab: string) => void;
}) {
  const {
    user,
    account,
    inventory,
    hudPresets,
    betaSignup,
    discordStatus,
    connectDiscord,
    disconnectDiscord,
    reduceMotion,
    cursorEnabled,
    toggleReduceMotion,
    toggleCursor,
    signInWithGoogle,
    signOutUser,
  } = useAscendX();

  return (
    <div className="max-w-[1100px] mx-auto px-5 sm:px-8 pt-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="ax-kicker">AscendX Cloud Identity</p>
          <h1 className="font-display text-5xl text-white leading-none flex items-center gap-3">
            <UserIcon className="w-8 h-8 text-[#ff87b2]" />
            {account.displayName}
          </h1>
          <p className="text-xs font-mono-num text-[#a99ec0]">
            {user ? account.email : 'Guest Browser Session — Sign in to persist across devices'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="ax-btn-outline px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="ax-btn-primary px-5 py-2.5 rounded-xl text-xs cursor-pointer"
            >
              Sign In with Google
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ax-surface rounded-2xl p-5">
          <p className="text-[11px] uppercase tracking-wider text-[#a99ec0]">AC Balance</p>
          <p className="font-mono-num text-2xl font-bold text-[#ffd97d] mt-1">
            {account.acBalance.toLocaleString()}
          </p>
        </div>
        <div className="ax-surface rounded-2xl p-5">
          <p className="text-[11px] uppercase tracking-wider text-[#a99ec0]">Division</p>
          <p className="font-display text-2xl text-white mt-1">
            Lv.{account.level} {account.division}
          </p>
        </div>
        <div className="ax-surface rounded-2xl p-5">
          <p className="text-[11px] uppercase tracking-wider text-[#a99ec0]">Vault Cards</p>
          <p className="font-mono-num text-2xl font-bold text-[#ff87b2] mt-1">
            {inventory.length}
          </p>
        </div>
        <div className="ax-surface rounded-2xl p-5">
          <p className="text-[11px] uppercase tracking-wider text-[#a99ec0]">HUD Presets</p>
          <p className="font-mono-num text-2xl font-bold text-[#b8a4ff] mt-1">
            {hudPresets.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ax-surface rounded-2xl p-6 space-y-4">
          <p className="ax-kicker">Discord Bot Link</p>
          <h2 className="font-display text-3xl text-white">Discord Identity</h2>
          {discordStatus.connected && discordStatus.user ? (
            <div className="space-y-3">
              <p className="text-sm text-[#e6dff2]">
                Linked to{' '}
                <span className="font-mono-num text-[#ff87b2]">
                  @{discordStatus.user.username}
                </span>{' '}
                (ID {discordStatus.user.id}).
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenBotTab('connect')}
                  className="ax-btn-violet px-4 py-2 rounded-lg text-xs cursor-pointer"
                >
                  Open Discord Link &amp; Sandbox
                </button>
                <button
                  type="button"
                  onClick={() => void disconnectDiscord()}
                  className="ax-btn-outline px-4 py-2 rounded-lg text-xs cursor-pointer"
                >
                  Unlink Discord
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-[#cfc8de]">
                Connect Discord to bind your bot slash commands with your AscendX Web Vault.
              </p>
              <button
                type="button"
                onClick={() => void connectDiscord()}
                className="ax-btn-primary px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                Login with Discord
              </button>
            </div>
          )}
        </div>

        <div className="ax-surface rounded-2xl p-6 space-y-4">
          <p className="ax-kicker-violet">Interface &amp; Beta Status</p>
          <h2 className="font-display text-3xl text-white">Visual Motion &amp; Client Access</h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={toggleReduceMotion}
              className="ax-btn-outline px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#ff87b2]" />
              Animations: {reduceMotion ? 'Reduced' : 'Full'}
            </button>
            <button
              type="button"
              onClick={toggleCursor}
              className="ax-btn-outline px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <MousePointerClick className="w-3.5 h-3.5 text-[#b8a4ff]" />
              Cursor Ring: {cursorEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
          <p className="text-xs text-[#cfc8de]">
            Client Beta Status:{' '}
            <strong className="text-white">
              {betaSignup ? `${betaSignup.status.toUpperCase()} (${betaSignup.platform})` : 'Not registered yet'}
            </strong>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('downloads')}
            className="text-xs font-bold text-[#ff87b2] hover:text-white cursor-pointer"
          >
            Manage Early Access Registration →
          </button>
        </div>
      </div>
    </div>
  );
}

export function AccountsInfoPage({ onNavigate }: { onNavigate: (page: PageRoute) => void }) {
  return (
    <div className="max-w-[860px] mx-auto px-5 sm:px-8 pt-14 space-y-6">
      <p className="ax-kicker-violet flex items-center gap-2">
        <ShieldCheck className="w-4 h-4" />
        Microsoft &amp; Mojang Compliance
      </p>
      <h1 className="font-display text-5xl text-white leading-[0.94]">
        MICROSOFT ACCOUNT SUPPORT
      </h1>
      <div className="ax-surface rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-[#d4cfe1] leading-relaxed">
        <p>
          AscendX Client uses official Microsoft OAuth2 device-code authentication to verify
          Minecraft: Java Edition ownership. Tokens are stored exclusively inside your operating
          system’s native credential vault (Windows Credential Manager or Linux Secret Service).
        </p>
        <p>
          Official Mojang skin uploads and authenticated multiplayer launches are gated behind
          Microsoft’s Minecraft API review. Until approval completes, local Skin Studio previews
          and Creator Mode HUD configuration remain freely available.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('downloads')}
          className="ax-btn-violet px-5 py-2.5 rounded-lg text-xs cursor-pointer"
        >
          Back to Downloads
        </button>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-[860px] mx-auto px-5 sm:px-8 pt-14 space-y-6">
      <p className="ax-kicker">Legal &amp; Data Protection</p>
      <h1 className="font-display text-5xl text-white leading-[0.94]">PRIVACY POLICY</h1>
      <div className="ax-surface rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-[#d4cfe1] leading-relaxed">
        <p>
          AscendX collects only the minimum data needed to persist your card vault, Creator Mode
          HUD presets, roadmap votes, and private support tickets in Firebase Firestore.
        </p>
        <p>
          When you link Discord via OAuth2, AscendX requests only the read-only{' '}
          <code className="font-mono-num text-[#ff87b2]">identify</code> scope (Discord user ID,
          username, and avatar URL). We never read your servers, messages, or friend lists.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-[860px] mx-auto px-5 sm:px-8 pt-14 space-y-6">
      <p className="ax-kicker">Ecosystem Guidelines</p>
      <h1 className="font-display text-5xl text-white leading-[0.94]">TERMS OF SERVICE</h1>
      <div className="ax-surface rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-[#d4cfe1] leading-relaxed">
        <p>
          AscendX is an independent community project and is not affiliated with, endorsed by, or
          associated with Mojang Studios, Microsoft Corporation, or Discord Inc.
        </p>
        <p>
          Virtual AscendX Coins (AC), collectible cards, and clan rankings hold no monetary value
          and may not be sold or traded for real-world currency.
        </p>
      </div>
    </div>
  );
}
