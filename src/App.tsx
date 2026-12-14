import { lazy, Suspense, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { GameMark } from './components/GameMark';
import { ToastProvider } from './components/ui';
import { PrefsProvider, usePrefs } from './hooks/prefs';
import { PaddockProvider } from './hooks/paddockContext';
import { useGame, usePersistOnHide } from './hooks/useGame';
import { gameStore } from './services/game';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';

const loadPacks = () => import('./pages/PacksPage');
const loadCollection = () => import('./pages/CollectionPage');
const loadCard = () => import('./pages/CardPage');
const loadFriends = () => import('./pages/FriendsPage');
const loadTrading = () => import('./pages/TradingPage');

const PacksPage = lazy(loadPacks);
const CollectionPage = lazy(loadCollection);
const CatalogPage = lazy(() => import('./pages/CatalogPage'));
const MarketPage = lazy(() => import('./pages/MarketPage'));
const AuctionsPage = lazy(() => import('./pages/AuctionsPage'));
const TradingPage = lazy(() => import('./pages/TradingPage'));
const FriendsPage = lazy(() => import('./pages/FriendsPage'));
const PaddockPage = lazy(() => import('./pages/PaddockPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const MissionsPage = lazy(() => import('./pages/MissionsPage'));
const AdventPage = lazy(() => import('./pages/AdventPage'));
const HallPage = lazy(() => import('./pages/HallPage'));
const WeekendPage = lazy(() => import('./pages/WeekendPage'));
const MemePage = lazy(() => import('./pages/MemePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const CardPage = lazy(() => import('./pages/CardPage'));
const CreditsPage = lazy(() => import('./pages/CreditsPage'));
const ChangelogPage = lazy(() => import('./pages/ChangelogPage'));

function MotionRoot({ children }: { children: React.ReactNode }) {
  const { prefs } = usePrefs();
  return <MotionConfig reducedMotion={prefs.reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

/**
 * Route skeleton: the shape of a card grid fading in behind the loader, so a
 * lazy chunk never shows a blank page. The sweep is indeterminate on purpose
 * (no fake percentage).
 */
function PageFallback() {
  return (
    <div className="min-h-[45vh]" role="status" aria-live="polite" aria-label="Chargement de la page">
      <div className="mb-4 flex items-center gap-3">
        <div className="skel h-3 w-24 rounded" />
        <div className="loader-track h-[2px] flex-1 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="skel aspect-[3/4.15] rounded-[11px]"
            style={{ animationDelay: `${i * 60}ms`, opacity: 1 - i * 0.055 }}
          />
        ))}
      </div>
      <p className="mt-4 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-[#5f6774]">Chargement…</p>
    </div>
  );
}

/** Five start lights: the boot sequence of a race, used as a real loader. */
function StartLights() {
  return (
    <div className="flex items-center gap-2" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="h-3 w-3 rounded-full border border-white/10 bg-white/[0.06]"
          style={{
            animation: 'start-light 1.6s cubic-bezier(0.16,1,0.3,1) infinite',
            animationDelay: `${i * 0.16}s`,
          }}
        />
      ))}
    </div>
  );
}

function PageBoundary({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>;
}

function Boot() {
  const { ready, error } = useGame();
  usePersistOnHide();

  useEffect(() => {
    void gameStore.init();
    const syncWorld = () => {
      if (document.visibilityState === 'visible') gameStore.tick();
    };
    const interval = window.setInterval(syncWorld, 15_000);
    document.addEventListener('visibilitychange', syncWorld);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', syncWorld);
    };
  }, []);

  // Warm the two primary destinations once the home view has settled, so tab
  // changes and the booster CTA open instantly without delaying first paint.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPacks().catch(() => undefined);
      void loadCollection().catch(() => undefined);
      void loadCard().catch(() => undefined);
      // Friends and trades are reached from a cold menu tap on a phone; warm
      // them so the page is painted before the finger lifts.
      void loadFriends().catch(() => undefined);
      void loadTrading().catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) {
    return (
      <div className="app-bg flex min-h-dvh flex-col items-center justify-center gap-5">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-2xl bg-racing/20" />
          <div className="brand-badge relative flex h-16 w-16 items-center justify-center rounded-2xl">
            <GameMark className="relative h-10 w-10" />
          </div>
        </div>
        <div className="flex w-[190px] flex-col items-center text-center">
          <StartLights />
          <p className="brand-word display mt-4 text-[15px] uppercase">F1 Legends</p>
          <span className="brand-rule mt-1 block h-[2px] w-full rounded-full" />
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Chargement de la collection…</p>
          <div className="loader-track mt-4 h-[2px] w-full rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <>
      {error && (
        <div className="fixed inset-x-0 top-0 z-[100] bg-[#3a0f10] px-4 py-2 text-center text-[12px] text-[#ffb4ad]">
          {error}
        </div>
      )}
      <PaddockProvider>
        <Layout />
      </PaddockProvider>
    </>
  );
}

export default function App() {
  return (
    <PrefsProvider>
      <MotionRoot>
        <ToastProvider>
        <HashRouter>
          <ScrollToTop />
          <Routes>
            <Route element={<Boot />}>
              <Route index element={<HomePage />} />
              <Route path="packs" element={<PageBoundary><PacksPage /></PageBoundary>} />
              <Route path="collection" element={<PageBoundary><CollectionPage /></PageBoundary>} />
              <Route path="catalog" element={<PageBoundary><CatalogPage /></PageBoundary>} />
              <Route path="market" element={<PageBoundary><MarketPage /></PageBoundary>} />
              <Route path="auctions" element={<PageBoundary><AuctionsPage /></PageBoundary>} />
              <Route path="trading" element={<PageBoundary><TradingPage /></PageBoundary>} />
              <Route path="friends" element={<PageBoundary><FriendsPage /></PageBoundary>} />
              <Route path="paddock" element={<PageBoundary><PaddockPage /></PageBoundary>} />
              <Route path="stats" element={<PageBoundary><StatsPage /></PageBoundary>} />
              <Route path="achievements" element={<PageBoundary><AchievementsPage /></PageBoundary>} />
              <Route path="missions" element={<PageBoundary><MissionsPage /></PageBoundary>} />
              <Route path="weekend" element={<PageBoundary><WeekendPage /></PageBoundary>} />
              <Route path="advent" element={<PageBoundary><AdventPage /></PageBoundary>} />
              <Route path="hall" element={<PageBoundary><HallPage /></PageBoundary>} />
              <Route path="memes" element={<PageBoundary><MemePage /></PageBoundary>} />
              <Route path="changelog" element={<PageBoundary><ChangelogPage /></PageBoundary>} />
              <Route path="settings" element={<PageBoundary><SettingsPage /></PageBoundary>} />
              <Route path="credits" element={<PageBoundary><CreditsPage /></PageBoundary>} />
              <Route path="card/:cardId" element={<PageBoundary><CardPage /></PageBoundary>} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          </HashRouter>
        </ToastProvider>
      </MotionRoot>
    </PrefsProvider>
  );
}
