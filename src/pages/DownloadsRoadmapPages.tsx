import { useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  Download,
  GitBranch,
  HardDrive,
  Laptop,
  Send,
  Sparkles,
  Terminal,
} from '../lib/lucideIcons';
import { CHANGELOG_ENTRIES, ROADMAP_PHASES } from '../data/ascendxData';
import type { PageRoute } from '../components/Navbar';
import { useAscendX, type BetaSignupRecord } from '../context/AscendXContext';
import { ScrollReveal } from '../components/MotionPrimitives';
import {
  resolvePublishedWindowsSetupExeUrl,
  triggerClientInstallerDownload,
  triggerLinuxInstallerDownload,
} from '../utils/clientInstallerDownload';

export function DownloadsPage({ onNavigate }: { onNavigate: (page: PageRoute) => void }) {
  const { user, betaSignup, registerBetaAccess, signInWithGoogle, reduceMotion } = useAscendX();

  const [platform, setPlatform] = useState<BetaSignupRecord['platform']>(
    betaSignup?.platform ?? 'Windows 10/11',
  );
  const [minecraftIgn, setMinecraftIgn] = useState(betaSignup?.minecraftIgn ?? '');
  const [creatorInterest, setCreatorInterest] = useState(
    betaSignup?.creatorModeInterest ?? true,
  );
  const [exeStatus, setExeStatus] = useState<string | null>(null);
  const [checkingExe, setCheckingExe] = useState(false);

  const handleCheckExeDownload = async () => {
    setCheckingExe(true);
    setExeStatus(null);
    const exeUrl = await resolvePublishedWindowsSetupExeUrl();
    setCheckingExe(false);
    if (exeUrl) {
      const a = document.createElement('a');
      a.href = exeUrl;
      a.download = 'AscendX-Client-Setup-Windows-x64.exe';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setExeStatus('Downloading AscendX-Client-Setup-Windows-x64.exe from GitHub Releases.');
    } else {
      setExeStatus(
        'No standalone .exe is published on GitHub Releases yet — use "Download Installer (.zip)" right next to this button, extract it, and double-click Setup AscendX.bat.',
      );
    }
  };

  const releases = [
    {
      title: 'Windows 10 / 11',
      format: 'Non-Blocking 3-Step Setup · Windows x64',
      size: '48 KB Zip',
      icon: Laptop,
      notes: 'Clean Windows package with Setup AscendX.bat only. Features native desktop UI, real Mojang/Steve/Alex 3D skins, Discord Rich Presence, live Modrinth downloads, and Minecraft 1.7.10 – 26.4.',
      externalHref: undefined as string | undefined,
      onClick: triggerClientInstallerDownload,
      cta: 'Download Windows Installer (.zip)',
    },
    {
      title: 'Linux Desktop',
      format: 'install-linux.sh · x64 .tar.gz',
      size: 'Linux Build',
      icon: Terminal,
      notes: 'Installs ~/.local/bin/ascendx-client and desktop menu entry on Arch, Fedora, and Ubuntu.',
      externalHref: undefined as string | undefined,
      onClick: triggerLinuxInstallerDownload,
      cta: 'Download Linux Archive (.tar.gz)',
    },
    {
      title: 'Pre-Built GitHub Release',
      format: 'Signed .exe & Portable .zip CI',
      size: '38 MB',
      icon: HardDrive,
      notes: 'Trigger or download compiled x64 Windows Setup.exe and Linux binaries directly from GitHub Actions.',
      externalHref: 'https://github.com/NiokMax/AscendX/actions/workflows/release-client.yml',
      onClick: undefined as (() => void) | undefined,
      cta: 'Open Pre-built .exe Workflow ↗',
    },
  ];

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="ax-kicker-violet">AscendX Client Builds</p>
        <h1 className="font-display text-5xl sm:text-6xl text-white leading-[0.92]">
          LAUNCHER <span className="text-[#b8a4ff]">INSTALLER &amp; BUILDS</span>
        </h1>
        <p className="text-sm sm:text-base text-[#cfc8de] leading-relaxed">
          Download the standalone native Windows Minecraft launcher installer for Minecraft versions
          up to 26.4 with real Mojang/Steve/Alex 3D skins, Discord Rich Presence, live Modrinth
          explorer, Fabric + Vulkan 1.3, and Creator Mode.
        </p>
      </div>

      <div className="ax-surface rounded-2xl p-6 sm:p-7 space-y-4 border-[#b8a4ff]/35">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="ax-kicker-violet">Desktop Software &amp; One-Click Installer</p>
            <h2 className="font-display text-3xl sm:text-4xl text-white leading-none">
              AscendX Client Windows Installer
            </h2>
            <p className="text-xs sm:text-sm text-[#cfc8de] max-w-2xl leading-relaxed">
              Extract <span className="font-mono-num text-white">AscendX-Client-Installer.zip</span>{' '}
              and double-click{' '}
              <span className="font-mono-num text-[#ff87b2]">Setup AscendX.bat</span> (contains only
              clean setup files, zero source clutter). A smooth 3-step Setup Wizard lets you choose
              your install folder, installs Java cleanly without freezing, and launches the native
              desktop AscendX Client.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={triggerClientInstallerDownload}
              className="ax-btn-primary px-5 py-3 rounded-xl text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Download Installer (.zip)
            </button>
            <button
              type="button"
              disabled={checkingExe}
              onClick={() => void handleCheckExeDownload()}
              className="ax-btn-violet px-4 py-3 rounded-xl text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {checkingExe ? 'Checking Release...' : 'Download Setup (.exe)'}
            </button>
            <a
              href="https://github.com/NiokMax/AscendX/actions/workflows/release-client.yml"
              target="_blank"
              rel="noopener noreferrer"
              className="ax-btn-outline px-4 py-3 rounded-xl text-xs inline-flex items-center gap-2 whitespace-nowrap"
            >
              Pre-built .exe (GitHub Actions)
            </a>
          </div>
        </div>
        {exeStatus && (
          <p className="rounded-xl bg-[#130e20] border border-[#b8a4ff]/35 p-3 text-xs text-[#e6dff2] leading-relaxed">
            {exeStatus}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {releases.map((rel, idx) => {
          const Icon = rel.icon;
          return (
            <ScrollReveal key={rel.title} delay={idx * 0.06} disabled={reduceMotion}>
              <article className="ax-surface rounded-2xl p-6 h-full flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Icon className="w-6 h-6 text-[#b8a4ff]" />
                    <span className="font-mono-num text-xs text-[#80dfbd]">{rel.size}</span>
                  </div>
                  <h2 className="font-display text-3xl text-white">{rel.title}</h2>
                  <p className="font-mono-num text-xs text-[#ff87b2]">{rel.format}</p>
                  <p className="text-xs sm:text-sm text-[#cfc8de] leading-relaxed">{rel.notes}</p>
                </div>
                {rel.externalHref ? (
                  <a
                    href={rel.externalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono-num text-xs text-[#b8a4ff] hover:text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {rel.cta}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={rel.onClick}
                    className="inline-flex items-center gap-1.5 font-mono-num text-xs text-[#b8a4ff] hover:text-white transition-colors cursor-pointer text-left"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {rel.cta}
                  </button>
                )}
              </article>
            </ScrollReveal>
          );
        })}
      </div>

      <div className="ax-surface rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-3">
          <p className="ax-kicker">Cloud Waitlist Registration</p>
          <h2 className="font-display text-4xl text-white leading-none">
            Reserve Early Access
          </h2>
          <p className="text-sm text-[#cfc8de] leading-relaxed">
            Your registration is stored in Firestore under your account so we know which OS build
            and Creator Mode modules to unlock first.
          </p>
          {betaSignup && (
            <div className="rounded-xl bg-[#130e20] border border-[#80dfbd]/40 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#80dfbd] shrink-0 mt-0.5" />
              <div className="text-xs text-[#e6dff2] space-y-1">
                <p className="font-bold text-white">
                  Registered ({betaSignup.status.toUpperCase()})
                </p>
                <p>
                  Target: <span className="text-[#ff87b2]">{betaSignup.platform}</span>
                  {betaSignup.minecraftIgn ? ` · IGN: ${betaSignup.minecraftIgn}` : ''}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('accounts-info')}
            className="text-xs font-bold text-[#b8a4ff] hover:text-white cursor-pointer"
          >
            Read about Microsoft Account authentication status →
          </button>
        </div>

        <form
          className="lg:col-span-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            await registerBetaAccess({
              platform,
              minecraftIgn,
              creatorModeInterest: creatorInterest,
            });
          }}
        >
          <label className="block space-y-1.5 text-xs">
            <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
              Target Platform
            </span>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as BetaSignupRecord['platform'])}
              className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="Windows 10/11">Windows 10/11</option>
              <option value="Linux AppImage">Linux AppImage</option>
              <option value="Linux DEB/RPM">Linux DEB/RPM</option>
              <option value="Portable">Portable</option>
            </select>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
              Minecraft Java Username (Optional)
            </span>
            <input
              type="text"
              maxLength={32}
              value={minecraftIgn}
              onChange={(e) => setMinecraftIgn(e.target.value)}
              placeholder="e.g. SoraKitsune"
              className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs text-[#d4cfe1] cursor-pointer">
            <input
              type="checkbox"
              checked={creatorInterest}
              onChange={(e) => setCreatorInterest(e.target.checked)}
              className="accent-[#ff87b2]"
            />
            I stream or record Minecraft and want Creator Mode HUD beta access
          </label>

          {user ? (
            <button
              type="submit"
              className="ax-btn-primary px-6 py-3 rounded-xl text-sm cursor-pointer"
            >
              {betaSignup ? 'Update Beta Registration' : 'Join Early Access Waitlist'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="ax-btn-outline px-6 py-3 rounded-xl text-sm cursor-pointer"
            >
              Sign In with Google to Register
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

export function RoadmapPage() {
  const {
    user,
    roadmapVotes,
    myVotedPhases,
    toggleRoadmapVote,
    featureRequests,
    submitFeatureRequest,
    signInWithGoogle,
    reduceMotion,
  } = useAscendX();

  const [product, setProduct] = useState<'Bot' | 'Client' | 'Ecosystem'>('Bot');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 space-y-14">
      <div className="max-w-2xl space-y-3">
        <p className="ax-kicker">Public Development Plan</p>
        <h1 className="font-display text-5xl sm:text-6xl text-white leading-[0.92]">
          ROADMAP &amp; <span className="text-[#ff87b2]">PRIORITY VOTING</span>
        </h1>
        <p className="text-sm sm:text-base text-[#cfc8de] leading-relaxed">
          Upvote upcoming AscendX Client and Bot milestones directly in Firestore or pitch a new
          feature to the community board below.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {ROADMAP_PHASES.map((phase, idx) => {
          const voted = myVotedPhases.includes(phase.id);
          const totalVotes = roadmapVotes[phase.id] ?? phase.baseVotes;
          return (
            <ScrollReveal key={phase.id} delay={idx * 0.05} disabled={reduceMotion}>
              <article className="ax-surface rounded-2xl p-6 h-full flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span className="text-[#ff87b2] font-bold">{phase.phase}</span>
                    <span
                      className={
                        phase.status === 'Completed'
                          ? 'text-[#80dfbd]'
                          : phase.status === 'In Progress'
                            ? 'text-[#ffd97d]'
                            : 'text-[#b8a4ff]'
                      }
                    >
                      {phase.status} · {phase.window}
                    </span>
                  </div>
                  <h2 className="font-display text-3xl text-white leading-[0.96]">
                    {phase.title}
                  </h2>
                  <ul className="space-y-1.5 text-xs text-[#cfc8de] list-disc pl-4">
                    {phase.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleRoadmapVote(phase.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    voted
                      ? 'bg-[#ff87b2]/18 border-[#ff87b2] text-[#ff87b2]'
                      : 'bg-[#130e20] border-white/12 text-white hover:border-[#ff87b2]/60'
                  }`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  {voted ? 'Upvoted' : 'Upvote Priority'} ·{' '}
                  <span className="font-mono-num">{totalVotes}</span>
                </button>
              </article>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Community Feature Request Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 ax-surface rounded-2xl p-6 space-y-4">
          <p className="ax-kicker-violet flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Community Pitch
          </p>
          <h2 className="font-display text-3xl text-white">Suggest A Feature</h2>
          <form
            className="space-y-3.5"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await submitFeatureRequest({ product, title, description });
              if (ok) {
                setTitle('');
                setDescription('');
              }
            }}
          >
            <select
              value={product}
              onChange={(e) => setProduct(e.target.value as 'Bot' | 'Client' | 'Ecosystem')}
              className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="Bot">AscendX Bot</option>
              <option value="Client">AscendX Client</option>
              <option value="Ecosystem">Shared Ecosystem</option>
            </select>
            <input
              type="text"
              placeholder="Short feature title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
              required
            />
            <textarea
              rows={3}
              placeholder="Describe how it helps players or creators..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg bg-[#130e20] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#8f84a8]"
              required
            />
            {user ? (
              <button
                type="submit"
                className="ax-btn-primary w-full py-3 rounded-xl text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Publish Request
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="ax-btn-outline w-full py-3 rounded-xl text-xs cursor-pointer"
              >
                Sign In to Submit Request
              </button>
            )}
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-display text-3xl text-white">
            Live Community Requests ({featureRequests.length})
          </h3>
          {featureRequests.length === 0 ? (
            <div className="ax-surface rounded-2xl p-6 text-sm text-[#a99ec0]">
              No community requests posted yet — be the first to pitch a Discord bot command or
              Client module!
            </div>
          ) : (
            featureRequests.map((req) => (
              <article key={req.id} className="ax-surface rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num text-[#ff87b2] font-bold">{req.product}</span>
                  <span className="font-mono-num uppercase text-[#80dfbd]">{req.status}</span>
                </div>
                <h4 className="font-bold text-base text-white">{req.title}</h4>
                <p className="text-xs sm:text-sm text-[#cfc8de] leading-relaxed">
                  {req.description}
                </p>
                <p className="text-[11px] text-[#8f84a8]">Submitted by {req.authorName}</p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ChangelogPage() {
  return (
    <div className="max-w-[960px] mx-auto px-5 sm:px-8 pt-14 space-y-10">
      <div className="space-y-3">
        <p className="ax-kicker">Release History</p>
        <h1 className="font-display text-5xl sm:text-6xl text-white leading-[0.92]">
          ASCENDX <span className="text-[#ff87b2]">CHANGELOG</span>
        </h1>
      </div>

      <div className="space-y-6">
        {CHANGELOG_ENTRIES.map((entry) => (
          <article key={entry.version} className="ax-surface rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <GitBranch className="w-5 h-5 text-[#ff87b2]" />
                <h2 className="font-display text-3xl text-white">{entry.version}</h2>
                <span className="font-mono-num text-xs text-[#b8a4ff]">{entry.product}</span>
              </div>
              <span className="font-mono-num text-xs text-[#a99ec0]">{entry.date}</span>
            </div>
            <ul className="space-y-2 text-sm text-[#d4cfe1] list-disc pl-5 leading-relaxed">
              {entry.highlights.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
