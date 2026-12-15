import { useState } from 'react';
import { motion } from 'motion/react';
import { Menu, User as UserIcon, X } from 'lucide-react';
import { useAscendX } from '../context/AscendXContext';
import { MEDIA_ASSETS } from '../data/ascendxData';

export type PageRoute =
  | 'home'
  | 'bot'
  | 'client'
  | 'downloads'
  | 'roadmap'
  | 'changelog'
  | 'docs'
  | 'support'
  | 'account'
  | 'accounts-info'
  | 'privacy'
  | 'terms';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

const PRIMARY_LINKS: { page: PageRoute; label: string }[] = [
  { page: 'bot', label: 'AscendX Bot' },
  { page: 'client', label: 'AscendX Client' },
  { page: 'downloads', label: 'Downloads' },
  { page: 'roadmap', label: 'Roadmap' },
  { page: 'docs', label: 'Docs' },
];

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, authBusy, account, signInWithGoogle, reduceMotion } = useAscendX();

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#100d19]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff87b2] rounded-md group"
          aria-label="AscendX Home"
        >
          <img
            src={MEDIA_ASSETS.logo}
            alt=""
            width={28}
            height={28}
            className="w-7 h-7 object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-display text-2xl tracking-tight leading-none">
            ASCEND<span className="text-[#ff87b2]">X</span>
          </span>
        </button>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {PRIMARY_LINKS.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`relative text-sm font-semibold whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer ${
                  active ? 'text-[#ff87b2]' : 'text-[#d4cfe1] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId={reduceMotion ? undefined : 'ax-nav-underline'}
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#ff87b2] rounded-full shadow-[0_0_8px_rgba(255,135,178,0.65)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleNav('account')}
              className="ax-btn-outline px-4 py-2 rounded-lg text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-4 h-4 text-[#ff87b2]" />
              <span className="max-w-[120px] truncate">{account.displayName}</span>
              <span className="font-mono-num text-[#ff87b2]">Lv.{account.level}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="ax-btn-primary px-4 py-2 rounded-lg text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {authBusy ? 'Connecting...' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg border border-white/15 text-white hover:border-[#ff87b2] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#141020] px-5 py-4 space-y-2">
          {[
            { page: 'home' as PageRoute, label: 'Home' },
            ...PRIMARY_LINKS,
            { page: 'changelog' as PageRoute, label: 'Changelog' },
            { page: 'support' as PageRoute, label: 'Support & Tickets' },
            { page: 'account' as PageRoute, label: user ? 'My Account' : 'Guest Vault' },
          ].map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => handleNav(item.page)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                currentPage === item.page
                  ? 'bg-[#ff87b2]/15 text-[#ff87b2]'
                  : 'text-[#d4cfe1] hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
