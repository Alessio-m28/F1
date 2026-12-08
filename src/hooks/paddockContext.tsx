import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useGame } from './useGame';
import { usePaddock, type PaddockApi } from './usePaddock';
import { subscribePaddockActivity } from '../services/paddockBus';
import type { PaddockActivityInput } from '../services/paddock';
import type { ActivityEvent } from '../services/gameTypes';

export interface PaddockContextValue extends PaddockApi {
  activate: () => void;
}

const PaddockContext = createContext<PaddockContextValue | null>(null);

function activityFromEvent(event: ActivityEvent): PaddockActivityInput | null {
  if (event.kind === 'pack') {
    return { kind: 'pack', cardId: event.cardId };
  }
  if (event.kind === 'market') {
    if (event.text.startsWith('Achat de ') || event.text.startsWith('Mise en vente de ')) {
      return { kind: 'market', cardId: event.cardId };
    }
    return null;
  }
  if (event.kind === 'auction') {
    if (
      event.text.startsWith('Offre de ') ||
      event.text.startsWith('Achat immédiat') ||
      event.text.startsWith('Enchère remportée') ||
      event.text.startsWith('Votre enchère')
    ) {
      return { kind: 'auction', cardId: event.cardId };
    }
    return null;
  }
  if (event.kind === 'trade') {
    if (event.text.startsWith('Échange conclu avec') || event.text.includes('a accepté votre proposition')) {
      return { kind: 'trade', cardId: event.cardId };
    }
  }
  return null;
}

/**
 * Keeps the room alive while the player browses the rest of the game. The
 * connection starts lazily on the first Paddock visit, then stays mounted so
 * navigating to boosters or the market does not kick guests out.
 */
export function PaddockProvider({ children }: { children: ReactNode }) {
  const { state } = useGame();
  const [enabled, setEnabled] = useState(false);
  const api = usePaddock(enabled);
  const activate = useCallback(() => setEnabled(true), []);

  const seenActivity = useRef<Set<string>>(new Set());
  const seeded = useRef(false);

  useEffect(() => subscribePaddockActivity(api.publishActivity), [api.publishActivity]);

  useEffect(() => {
    if (!seeded.current) {
      for (const event of state.activity) seenActivity.current.add(event.id);
      seeded.current = true;
      return;
    }
    const fresh = state.activity
      .filter((event) => !seenActivity.current.has(event.id) && Date.now() - event.at < 120_000)
      .reverse();
    if (fresh.length === 0) return;
    for (const event of fresh) seenActivity.current.add(event.id);
    if (!enabled) return;
    for (const event of fresh) {
      const activity = activityFromEvent(event);
      if (activity) api.publishActivity(activity);
    }
    if (seenActivity.current.size > 160) {
      seenActivity.current = new Set(state.activity.map((event) => event.id));
    }
  }, [state.activity, enabled, api.publishActivity]);

  const value = useMemo(() => ({ ...api, activate }), [api, activate]);

  return <PaddockContext.Provider value={value}>{children}</PaddockContext.Provider>;
}

export function usePaddockContext(): PaddockContextValue {
  const context = useContext(PaddockContext);
  if (!context) throw new Error('usePaddockContext must be used inside PaddockProvider');
  return context;
}
