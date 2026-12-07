import { Link } from 'react-router-dom';
import { Clock, Package, Zap } from 'lucide-react';
import { useEffect } from 'react';
import { PACK_TIMER } from '../data/packs';
import { useGame, useNow } from '../hooks/useGame';
import { gameStore } from '../services/game';
import { msUntilNextPack, packProgress } from '../services/packs';
import { formatDuration } from '../utils/format';
import { ProgressBar, cx } from './ui';

/**
 * Free-open timer. Everything shown here is derived from the saved timestamp,
 * so it keeps running when the tab (or the whole computer) is closed.
 */
export function PackTimerCard({ className }: { className?: string }) {
  const { state } = useGame();
  const now = useNow(1000);
  const ms = msUntilNextPack(state.packs);
  const progress = packProgress(state.packs);
  const available = state.packs.available;
  const full = available >= PACK_TIMER.maxAvailable;

  // `now` intentionally drives the re-render; the values come from helpers.
  void now;

  // Refresh the stored pool the moment the countdown unlocks.
  useEffect(() => {
    if (ms === 0) gameStore.tick();
  }, [ms]);

  return (
    <div className={cx('glass relative overflow-hidden rounded-xl p-4 sm:p-5', className)}>
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-racing/15 blur-3xl" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Boosters gratuits</p>
          <div className="mt-2 flex items-end gap-1.5">
            <span className="num text-[34px] font-bold leading-none text-white">{available}</span>
            <span className="num mb-0.5 text-sm text-[#6f7887]">/ {PACK_TIMER.maxAvailable}</span>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-muted">
            <Clock className="h-3.5 w-3.5" />
            {full ? (
              <span>Réserve pleine — ouvrez pour relancer le compteur</span>
            ) : (
              <span>
                Prochaine ouverture dans <span className="num text-white">{ms === null ? '00:00' : formatDuration(ms)}</span>
              </span>
            )}
          </p>
        </div>

        <div className="relative h-[74px] w-[74px] shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="#e10600"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={`${2 * Math.PI * 42 * (1 - (full ? 1 : progress))}`}
              style={{ transition: 'stroke-dashoffset 400ms linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Package className={cx('h-4 w-4', full ? 'text-[#ffcc4d]' : 'text-white/70')} />
            <span className="num mt-0.5 text-[9px] text-white/60">{full ? 'PLEIN' : `${Math.round(progress * 100)}%`}</span>
          </div>
        </div>
      </div>

      <div className="relative mt-4">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-[#6f7887]">
          <span>Progression</span>
          <span>1 booster / 5 min</span>
        </div>
        <ProgressBar value={full ? 1 : progress} tone={full ? 'gold' : 'red'} />
      </div>

      <div className="relative mt-4 flex items-center gap-2">
        <Link
          to="/packs"
          className="focus-ring inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-racing text-[12px] font-medium text-white transition hover:bg-[#ff1a10]"
        >
          <Zap className="h-3.5 w-3.5" /> Ouvrir un booster
        </Link>
        <Link
          to="/settings"
          className="focus-ring inline-flex h-9 items-center justify-center rounded-lg border border-white/10 px-3 text-[11px] text-muted transition hover:text-white"
        >
          Règles
        </Link>
      </div>
    </div>
  );
}
