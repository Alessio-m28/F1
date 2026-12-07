import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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
  const done = useRef(false);
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden' && !done.current) {
        done.current = true;
        void gameStore.flush();
        done.current = false;
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', () => void gameStore.flush());
    return () => {
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
}
