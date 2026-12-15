import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AscendXProvider, useAscendX } from './context/AscendXContext';
import { Navbar, type PageRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import {
  AmbientCursor,
  EDITORIAL_EASE,
  ScrollProgressBar,
} from './components/MotionPrimitives';
import { HomePage } from './pages/HomePage';
import { BotPage } from './pages/BotPage';
import { ClientPage } from './pages/ClientPage';
import {
  ChangelogPage,
  DownloadsPage,
  RoadmapPage,
} from './pages/DownloadsRoadmapPages';
import {
  AccountPage,
  AccountsInfoPage,
  DocsPage,
  PrivacyPage,
  SupportPage,
  TermsPage,
} from './pages/DocsSupportPages';

function AscendXShell() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [activeDocSlug, setActiveDocSlug] = useState<string>('getting-started');
  const [botInitialTab, setBotInitialTab] = useState<string>('overview');

  const { statusToast, clearToast, reduceMotion, cursorEnabled } = useAscendX();

  const navigate = (page: PageRoute) => {
    setCurrentPage(page);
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

  return (
    <div className="min-h-screen flex flex-col bg-[#100d19] text-[#faf7ff] ax-grain">
      <ScrollProgressBar disabled={reduceMotion} />
      <AmbientCursor enabled={cursorEnabled && !reduceMotion} />

      <Navbar currentPage={currentPage} onNavigate={navigate} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
          >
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
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />

      <AnimatePresence>
        {statusToast && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-[#1c162c]/95 backdrop-blur-md border border-[#ff87b2]/45 px-4 py-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.65)] flex items-start gap-3"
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
