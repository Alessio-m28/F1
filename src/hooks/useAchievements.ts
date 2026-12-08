import { useEffect, useRef } from 'react';
import { useToast } from '../components/ui';
import { ACHIEVEMENT_BY_ID, type AchievementDef } from '../services/achievements';
import { gameStore } from '../services/game';
import { useGame } from './useGame';

/**
 * Announces achievements unlocked since the last render. The first snapshot is
 * a silent baseline: loading an old save with progress must not fire a burst of
 * toasts. A slow interval also re-checks the clock-based targets (account age).
 */
export function useAchievementWatch(): void {
  const { state } = useGame();
  const { push } = useToast();
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    const ids = new Set(state.achievements.map((entry) => entry.id));
    if (!seen.current) {
      seen.current = ids;
      return;
    }
    const fresh = state.achievements.filter((entry) => !seen.current!.has(entry.id));
    if (fresh.length === 0) return;
    for (const entry of fresh) seen.current.add(entry.id);
    const defs = fresh
      .map((entry) => ACHIEVEMENT_BY_ID.get(entry.id))
      .filter((def): def is AchievementDef => Boolean(def));
    if (defs.length === 0) return;
    push({
      tone: 'success',
      title: defs.length > 1 ? `${defs.length} succès débloqués` : 'Succès débloqué',
      description: `${defs
        .slice(0, 2)
        .map((def) => def.title)
        .join(' · ')}${defs.length > 2 ? ` · +${defs.length - 2}` : ''} — prime à récupérer dans Succès.`,
    });
  }, [state.achievements, push]);

  useEffect(() => {
    gameStore.syncAchievements();
    const id = window.setInterval(() => gameStore.syncAchievements(), 60_000);
    return () => window.clearInterval(id);
  }, []);
}
