import { Suspense, lazy, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from './lib/lucideIcons';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AscendXProvider, useAscendX } from './context/AscendXContext';
import { Navbar, type PageRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import {
  AmbientCursor,
  EDITORIAL_EASE,
  ScrollProgressBar,
  WebsitePreloader,
} from './components/MotionPrimitives';
import { HomePage } from './pages/HomePage';

// Route-level code splitting so non-home pages load on demand for faster initial paint
const BotPage = lazy(() =>
  import('./pages/BotPage').then((m) => ({ default: m.BotPage })),
);
const ClientPage = lazy(() =>
  import('./pages/ClientPage').then((m) => ({ default: m.ClientPage })),
);
const DownloadsPage = lazy(() =>
  import('./pages/DownloadsRoadmapPages').then((m) => ({ default: m.DownloadsPage })),
);
const RoadmapPage = lazy(() =>
  import('./pages/DownloadsRoadmapPages').then((m) => ({ default: m.RoadmapPage })),
);
const ChangelogPage = lazy(() =>
  import('./pages/DownloadsRoadmapPages').then((m) => ({ default: m.ChangelogPage })),
);
const DocsPage = lazy(() =>
  import('./pages/DocsSupportPages').then((m) => ({ default: m.DocsPage })),
);
const SupportPage = lazy(() =>
  import('./pages/DocsSupportPages').then((m) => ({ default: m.SupportPage })),
);
const AccountPage = lazy(() =>
  import('./pages/DocsSupportPages').then((m) => ({ default: m.AccountPage })),
);
const AccountsInfoPage = lazy(() =>
  import('./pages/DocsSupportPages').then((m) => ({ default: m.AccountsInfoPage })),
);
const PrivacyPage = lazy(() =>
  import('./pages/DocsSupportPages').then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = lazy(() =>
  import('./pages/DocsSupportPages').then((m) => ({ default: m.TermsPage })),
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })),
);

const ROUTE_ORDER: PageRoute[] = [
  'home',
  'bot',
  'client',
  'downloads',
  'roadmap',
  'changelog',
  'docs',
  'support',
  'account',
  'accounts-info',
  'privacy',
  'terms',
  'admin',
];

function RouteLoadingFallback() {
  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-24 space-y-6 animate-pulse">
      <div className="h-3 w-32 bg-white/10 rounded" />
      <div className="h-12 w-72 bg-white/10 rounded" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
        <div className="h-44 rounded-xl bg-white/[0.04] border border-white/8" />
        <div className="h-44 rounded-xl bg-white/[0.04] border border-white/8" />
        <div className="h-44 rounded-xl bg-white/[0.04] border border-white/8" />
      </div>
    </div>
  );
}

function resolveInitialPage(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const seg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase() as PageRoute;
  return ROUTE_ORDER.includes(seg) ? seg : 'home';
}

function AscendXShell() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(resolveInitialPage);
  const [activeDocSlug, setActiveDocSlug] = useState<string>('getting-started');
  const [botInitialTab, setBotInitialTab] = useState<string>('overview');
  const slideDirectionRef = useRef<number>(1);

  const { statusToast, clearToast, reduceMotion, cursorEnabled } = useAscendX();

  const navigate = (page: PageRoute) => {
    const prevIdx = ROUTE_ORDER.indexOf(currentPage);
    const nextIdx = ROUTE_ORDER.indexOf(page);
    slideDirectionRef.current = nextIdx >= prevIdx ? 1 : -1;
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      const targetPath = page === 'home' ? '/' : `/${page}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const openGuide = (slug: string) => {
    setActiveDocSlug(slug);
    navigate('docs');
  };

  const openBotSection = (tab: string) => {
    setBotInitialTab(tab);
    navigate('bot');
  };

  const slideDir = slideDirectionRef.current;

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0a12] text-[#f7f4fc] ax-grain">
      <WebsitePreloader disabled={reduceMotion} />
      <ScrollProgressBar disabled={reduceMotion} />
      <AmbientCursor enabled={cursorEnabled && !reduceMotion} />

      <Navbar currentPage={currentPage} onNavigate={navigate} />

      <main className="flex-1 overflow-x-clip">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={reduceMotion ? false : { opacity: 0, x: slideDir * 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: slideDir * -20 }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
          >
            <Suspense fallback={<RouteLoadingFallback />}>
              {currentPage === 'home' && (
                <HomePage
                  onNavigate={navigate}
                  onOpenBotTab={openBotSection}
                />
              )}
              {currentPage === 'bot' && (
                <BotPage
                  initialTab={botInitialTab}
                  onNavigate={navigate}
                />
              )}
              {currentPage === 'client' && (
                <ClientPage
                  onNavigate={navigate}
                  onOpenGuide={openGuide}
                />
              )}
              {currentPage === 'downloads' && <DownloadsPage onNavigate={navigate} />}
              {currentPage === 'roadmap' && <RoadmapPage />}
              {currentPage === 'changelog' && <ChangelogPage />}
              {currentPage === 'docs' && (
                <DocsPage
                  initialSlug={activeDocSlug}
                  onNavigate={navigate}
                />
              )}
              {currentPage === 'support' && <SupportPage />}
              {currentPage === 'account' && (
                <AccountPage
                  onNavigate={navigate}
                  onOpenBotTab={openBotSection}
                />
              )}
              {currentPage === 'accounts-info' && <AccountsInfoPage onNavigate={navigate} />}
              {currentPage === 'privacy' && <PrivacyPage />}
              {currentPage === 'terms' && <TermsPage />}
              {currentPage === 'admin' && (
                <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-12">
                  <AdminPanel />
                </div>
              )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />

      <AnimatePresence>
        {statusToast && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 24, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: 24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-[#161224]/95 backdrop-blur-md border border-[#ff82b0]/40 px-4 py-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.65)] flex items-start gap-3"
          >
            <p className="text-xs sm:text-sm text-white leading-relaxed flex-1">{statusToast}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={clearToast}
              className="text-[#a99ec0] hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AscendXProvider>
        <AscendXShell />
      </AscendXProvider>
    </ErrorBoundary>
  );
}
