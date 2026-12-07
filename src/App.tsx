import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/ui';
import { PrefsProvider, usePrefs } from './hooks/prefs';
import { useGame, usePersistOnHide } from './hooks/useGame';
import { gameStore } from './services/game';
import HomePage from './pages/HomePage';
import PacksPage from './pages/PacksPage';
import CollectionPage from './pages/CollectionPage';
import MarketPage from './pages/MarketPage';
import AuctionsPage from './pages/AuctionsPage';
import TradingPage from './pages/TradingPage';
import StatsPage from './pages/StatsPage';
import HallPage from './pages/HallPage';
import MemePage from './pages/MemePage';
import SettingsPage from './pages/SettingsPage';
import CardPage from './pages/CardPage';
import CreditsPage from './pages/CreditsPage';
import NotFoundPage from './pages/NotFoundPage';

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

function Boot() {
  const { ready, error } = useGame();
  usePersistOnHide();

  useEffect(() => {
    void gameStore.init();
    const interval = window.setInterval(() => gameStore.tick(), 15_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') gameStore.tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!ready) {
    return (
      <div className="app-bg flex min-h-dvh flex-col items-center justify-center gap-5">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-2xl bg-racing/20" />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff1a10] to-[#8f0400] shadow-[0_16px_40px_-12px_rgba(225,6,0,0.9)]">
            <svg viewBox="0 0 24 24" className="h-7 w-7 text-white" fill="currentColor" aria-hidden>
              <path d="M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z" />
            </svg>
          </div>
        </div>
        <div className="text-center">
          <p className="display text-sm uppercase tracking-[0.22em] text-white">F1 Legends</p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Chargement de la collection…</p>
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
      <Layout />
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
              <Route path="packs" element={<PacksPage />} />
              <Route path="collection" element={<CollectionPage />} />
              <Route path="market" element={<MarketPage />} />
              <Route path="auctions" element={<AuctionsPage />} />
              <Route path="trading" element={<TradingPage />} />
              <Route path="stats" element={<StatsPage />} />
              <Route path="hall" element={<HallPage />} />
              <Route path="memes" element={<MemePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="credits" element={<CreditsPage />} />
              <Route path="card/:cardId" element={<CardPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          </HashRouter>
        </ToastProvider>
      </MotionRoot>
    </PrefsProvider>
  );
}
