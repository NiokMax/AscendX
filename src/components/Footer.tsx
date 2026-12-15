import type { PageRoute } from './Navbar';
import { DISCORD_INVITE_URL, MEDIA_ASSETS } from '../data/ascendxData';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const go = (page: PageRoute) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-24 border-t border-white/10 bg-[#09070e]">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div className="space-y-3 md:col-span-1">
          <div className="inline-flex items-center gap-2.5 text-white">
            <img
              src={MEDIA_ASSETS.logo}
              alt=""
              width={24}
              height={24}
              loading="lazy"
              className="w-6 h-6 object-contain"
            />
            <span className="font-display text-2xl tracking-tight">
              ASCEND<span className="text-[#ff82b0]">X</span>
            </span>
          </div>
          <p className="text-xs text-[#9a90b0] leading-relaxed">
            Rise Above. An independent ecosystem of Discord RPG tooling, Minecraft Java Edition
            client utilities, and cloud-linked player profiles.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#ff87b2]">
            Products
          </p>
          <ul className="space-y-1.5 text-[#cfc8de]">
            <li>
              <button type="button" onClick={() => go('bot')} className="hover:text-white cursor-pointer">
                AscendX Bot &amp; Vault
              </button>
            </li>
            <li>
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white inline-flex items-center gap-1"
              >
                Invite AscendX Bot ↗
              </a>
            </li>
            <li>
              <button type="button" onClick={() => go('client')} className="hover:text-white cursor-pointer">
                AscendX Client
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go('downloads')} className="hover:text-white cursor-pointer">
                Downloads &amp; Early Access
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#b8a4ff]">
            Community
          </p>
          <ul className="space-y-1.5 text-[#cfc8de]">
            <li>
              <button type="button" onClick={() => go('roadmap')} className="hover:text-white cursor-pointer">
                Roadmap &amp; Voting
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go('changelog')} className="hover:text-white cursor-pointer">
                Release Changelog
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go('docs')} className="hover:text-white cursor-pointer">
                Player Guides
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go('support')} className="hover:text-white cursor-pointer">
                Support Portal
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#cfc8de]">
            Account &amp; Legal
          </p>
          <ul className="space-y-1.5 text-[#cfc8de]">
            <li>
              <button type="button" onClick={() => go('account')} className="hover:text-white cursor-pointer">
                Cloud Account Hub
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go('accounts-info')} className="hover:text-white cursor-pointer">
                Microsoft Account Support
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go('privacy')} className="hover:text-white cursor-pointer">
                Privacy Policy
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go('terms')} className="hover:text-white cursor-pointer">
                Terms of Service
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/8">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8f84a8]">
          <span>© 2026 AscendX Ecosystem. Independent project — not affiliated with Mojang or Discord.</span>
          <span className="font-mono-num">Rise Above</span>
        </div>
      </div>
    </footer>
  );
}
