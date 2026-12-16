import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, ShieldCheck, User as UserIcon, X } from '../lib/lucideIcons';
import { useAscendX } from '../context/AscendXContext';
import { MEDIA_ASSETS } from '../data/ascendxData';
import { EDITORIAL_EASE } from './MotionPrimitives';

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
  | 'terms'
  | 'admin';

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
  const [scrolled, setScrolled] = useState(false);
  const { user, isOwner, authBusy, account, signInWithGoogle, reduceMotion } = useAscendX();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
        scrolled
          ? 'bg-[#0c0a12]/92 backdrop-blur-md border-white/10'
          : 'bg-[#0c0a12]/65 backdrop-blur-sm border-transparent'
      }`}
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff82b0] rounded-md group"
          aria-label="AscendX Home"
        >
          <img
            src={MEDIA_ASSETS.logo}
            alt=""
            width={26}
            height={26}
            className="w-6.5 h-6.5 object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <span className="font-display text-2xl tracking-tight leading-none">
            ASCEND<span className="text-[#ff82b0]">X</span>
          </span>
        </button>

        {/* Zone 2: 5 clean single-line text links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {PRIMARY_LINKS.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`relative text-sm font-semibold whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[#b8b0c9] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId={reduceMotion ? undefined : 'ax-nav-underline'}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#ff82b0] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (+ owner-only Admin shortcut) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isOwner && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                currentPage === 'admin'
                  ? 'bg-[#ff87b2]/20 border-[#ff87b2] text-white'
                  : 'bg-[#171226] border-[#ff87b2]/35 text-[#ff87b2] hover:border-[#ff87b2] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </button>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => handleNav('account')}
              className="ax-btn-outline px-3.5 py-2 rounded-lg text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-4 h-4 text-[#ff82b0]" />
              <span className="max-w-[110px] truncate">{account.displayName}</span>
              <span className="font-mono-num text-[#ff82b0]">Lv.{account.level}</span>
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
            className="md:hidden p-2 rounded-lg border border-white/15 text-white hover:border-[#ff82b0] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Smooth slide-down mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="md:hidden border-t border-white/10 bg-[#110e1a] px-5 py-4 space-y-1.5"
          >
            {[
              { page: 'home' as PageRoute, label: 'Home' },
              ...PRIMARY_LINKS,
              { page: 'changelog' as PageRoute, label: 'Changelog' },
              { page: 'support' as PageRoute, label: 'Support & Tickets' },
              { page: 'account' as PageRoute, label: user ? 'My Account' : 'Guest Vault' },
              ...(isOwner ? [{ page: 'admin' as PageRoute, label: 'Owner Admin Panel' }] : []),
            ].map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                  currentPage === item.page
                    ? 'bg-[#ff82b0]/14 text-[#ff82b0]'
                    : 'text-[#d4cfe1] hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
