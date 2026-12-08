import { useEffect, useState, useSyncExternalStore } from 'react';
import { gameStore, type StoreSnapshot } from '../services/game';

/** Subscribe to the game store. */
export function useGame(): StoreSnapshot {
  return useSyncExternalStore(gameStore.subscribe, gameStore.getSnapshot, gameStore.getSnapshot);
}

/** A clock that re-renders on an interval (used for countdowns). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Persist/debounce helper: run a callback when the page is hidden. */
export function usePersistOnHide(): void {
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== 'hidden') return;
      gameStore.flushSync();
      void gameStore.flush();
    };
    const onPageHide = () => {
      gameStore.flushSync();
      void gameStore.flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);
}
