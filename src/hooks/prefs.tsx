import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_PREFS, loadPrefs, savePrefs, type Prefs } from '../services/storage';

interface PrefsApi {
  prefs: Prefs;
  setPrefs: (patch: Partial<Prefs>) => void;
  resetPrefs: () => void;
}

const PrefsCtx = createContext<PrefsApi>({
  prefs: DEFAULT_PREFS,
  setPrefs: () => undefined,
  resetPrefs: () => undefined,
});

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setState] = useState<Prefs>(() => {
    try {
      return loadPrefs();
    } catch {
      return DEFAULT_PREFS;
    }
  });

  const setPrefs = useCallback((patch: Partial<Prefs>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      try {
        savePrefs(next);
      } catch {
        /* storage may be unavailable; preferences stay in memory */
      }
      return next;
    });
  }, []);

  const resetPrefs = useCallback(() => {
    setState(DEFAULT_PREFS);
    try {
      savePrefs(DEFAULT_PREFS);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('reduce-motion', prefs.reduceMotion);
    root.style.setProperty('--holo-opacity', String(prefs.reduceMotion ? 0.12 : 0.34 * prefs.holoIntensity));
  }, [prefs.reduceMotion, prefs.holoIntensity]);

  const value = useMemo(() => ({ prefs, setPrefs, resetPrefs }), [prefs, setPrefs, resetPrefs]);
  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

export function usePrefs(): PrefsApi {
  return useContext(PrefsCtx);
}
