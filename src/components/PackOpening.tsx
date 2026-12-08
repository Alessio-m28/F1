import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronRight, Layers, Package, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { PACKS, type PackId } from '../data/packs';
import { EDITIONS, RARITIES, rarityAtLeast } from '../data/rarities';
import type { CardDef } from '../data/types';
import { useGame } from '../hooks/useGame';
import { gameStore } from '../services/game';
import { buildMarketContext, priceOf } from '../services/economy';
import { formatCredits, hashString, seededRandom } from '../utils/format';
import { CardVisual } from './CardVisual';
import { PackArt } from './PackArt';
import { Button, useToast, cx } from './ui';
import { AnimatedNumber } from './motion';

type Phase = 'pack' | 'charging' | 'burst' | 'reveal' | 'summary';

const isBigPull = (card?: CardDef) => Boolean(card && rarityAtLeast(card.rarity, 'legendary'));

const RARITY_HEADLINE: Record<string, string> = {
  common: 'Nouvelle carte',
  uncommon: 'Tirage uncommon',
  rare: 'Tirage rare',
  epic: 'Tirage épique',
  legendary: 'LÉGENDAIRE',
  mythic: 'MYTHIQUE',
  iconic: 'ICONIQUE',
};

/** Longer, more insistent haptic patterns for the rarer pulls. */
const RARITY_HAPTICS: Record<string, number | number[]> = {
  common: 10,
  uncommon: 12,
  rare: [10, 30, 18],
  epic: [12, 35, 20, 35, 26],
  legendary: [16, 45, 22, 45, 30],
  mythic: [20, 55, 24, 55, 24, 55, 40],
  iconic: [24, 60, 28, 60, 28, 60, 60],
};

const PACK_SPARKS = [
  { left: '4%', top: '22%', size: 3, delay: 0 },
  { left: '90%', top: '14%', size: 2, delay: 0.6 },
  { left: '82%', top: '46%', size: 3, delay: 1.4 },
  { left: '12%', top: '52%', size: 2, delay: 2.1 },
  { left: '22%', top: '8%', size: 2, delay: 1.1 },
  { left: '70%', top: '6%', size: 3, delay: 2.6 },
  { left: '94%', top: '34%', size: 2, delay: 0.3 },
  { left: '2%', top: '38%', size: 3, delay: 1.9 },
];

/**
 * Booster opening ceremony.
 *
 * Sequence: sealed pack → charging (vibration + converging light) → burst (the
 * wrapper tears apart) → card-by-card reveal with a rarity-specific effect →
 * summary. Legendary and above pulls open with their stat sheet first, then the
 * artwork. Effects are layered SVG/CSS/framer-motion compositions instead of a
 * single rotation.
 */
export function PackOpening({ packId, onClose }: { packId: PackId; onClose: () => void }) {
  const pack = PACKS[packId];
  const price = pack.price;
  const { state } = useGame();
  const { push } = useToast();
  const canAfford = price <= 0 || state.credits >= price;
  const canOpen = price > 0 ? canAfford : state.packs.available > 0;
  const openLabel = canOpen
    ? price > 0
      ? `Acheter et ouvrir · ${formatCredits(price)}`
      : 'Ouvrir maintenant'
    : price > 0
      ? 'Crédits insuffisants'
      : 'Timer en cours';
  const [phase, setPhase] = useState<Phase>('pack');
  const [cards, setCards] = useState<CardDef[]>([]);
  const [index, setIndex] = useState(0);
  const [statsOpen, setStatsOpen] = useState(false);
  const timers = useRef<number[]>([]);
  const openingRef = useRef(false);
  const reduce = useReducedMotion();
  const [compact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches,
  );

  const vibrate = (pattern: number | number[]) => {
    if (!reduce && 'vibrate' in navigator) navigator.vibrate(pattern);
  };

  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const totalValue = useMemo(() => cards.reduce((sum, card) => sum + priceOf(card, ctx), 0), [cards, ctx]);
  const active = cards[index];
  const rarity = active ? RARITIES[active.rarity] : RARITIES.common;
  const bestCard = cards.reduce<CardDef | undefined>(
    (best, card) => (!best || RARITIES[card.rarity].order > RARITIES[best.rarity].order ? card : best),
    undefined,
  );
  const lightColor = bestCard ? RARITIES[bestCard.rarity].color : pack.accent;

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (phase !== 'reveal' || !active) return;
    vibrate(RARITY_HAPTICS[active.rarity] ?? 12);
    // The reveal changes with each card, so the pulse fires card by card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);

  useEffect(() => {
    if (phase !== 'reveal' || !active) return;
    if (!rarityAtLeast(active.rarity, 'legendary')) {
      setStatsOpen(false);
      return;
    }
    setStatsOpen(true);
    const statCount = Math.min(Object.keys(active.meta).length, 4);
    const hold = 1500 + statCount * STATS_STEP_MS + RARITIES[active.rarity].order * 140;
    const timer = window.setTimeout(() => setStatsOpen(false), hold);
    return () => window.clearTimeout(timer);
  }, [phase, index, active?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.key === 'ArrowRight' || e.key === ' ') && phase === 'reveal') {
        e.preventDefault();
        if (statsOpen) setStatsOpen(false);
        else advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const start = () => {
    if (phase !== 'pack' || openingRef.current) return;
    if (!canOpen) {
      push({
        tone: 'error',
        title: price > 0 ? 'Crédits insuffisants' : 'Aucune ouverture disponible',
        description:
          price > 0
            ? `Il faut ${formatCredits(price)} pour ouvrir ce booster.`
            : 'La prochaine ouverture gratuite arrive dans quelques minutes.',
      });
      return;
    }
    openingRef.current = true;
    const result = gameStore.openPack(packId);
    if (!result.ok || !result.data) {
      openingRef.current = false;
      push({ tone: 'error', title: 'Ouverture impossible', description: result.error });
      return;
    }
    setCards(result.data);
    setIndex(0);
    setStatsOpen(isBigPull(result.data[0]));
    setPhase('charging');
    vibrate([22, 40, 30, 40, 60]);
    clearTimers();
    timers.current.push(window.setTimeout(() => setPhase('burst'), 1700));
    timers.current.push(window.setTimeout(() => setPhase('reveal'), 2750));
  };

  const advance = () => {
    if (index + 1 >= cards.length) {
      setStatsOpen(false);
      setPhase('summary');
    } else {
      setStatsOpen(isBigPull(cards[index + 1]));
      setIndex(index + 1);
    }
  };

  const skipToSummary = () => {
    setStatsOpen(false);
    setPhase('summary');
  };

  return createPortal(
    <motion.div
      className={cx(
        'fixed inset-0 z-[90] overflow-hidden bg-[#04050a]/97',
        phase === 'burst' &&
          !reduce &&
          (bestCard && rarityAtLeast(bestCard.rarity, 'legendary') ? 'animate-screen-shake-hard' : 'animate-screen-shake'),
      )}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
    >
      <AnimatePresence>
        {phase === 'burst' && !reduce && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[25]"
            style={{ background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${lightColor} 42%, ${lightColor} 100%)` }}
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      {phase === 'burst' && !reduce && (
        <motion.div
          className="pointer-events-none fixed inset-0 z-[26] bg-white"
          initial={{ opacity: 0.92 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
        />
      )}
      {phase === 'burst' && !reduce && (
        <div className="pointer-events-none fixed inset-0 z-[23] flex items-center justify-center overflow-hidden">
          {Array.from({ length: compact ? 8 : 12 }).map((_, i) => {
            const count = compact ? 8 : 12;
            return (
              <motion.span
                key={`ray-${i}`}
                className="absolute h-[2px] w-[46vw] origin-left rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${lightColor}, transparent)`,
                  rotate: i * (360 / count),
                }}
                initial={{ scaleX: 0, opacity: 0.9 }}
                animate={{ scaleX: 1, opacity: 0 }}
                transition={{ duration: 0.55, delay: i * 0.015, ease: 'easeOut' }}
              />
            );
          })}
        </div>
      )}
      {(phase === 'charging' || phase === 'burst') && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/[0.06]">
          <motion.div
            className="h-full origin-left"
            style={{ background: `linear-gradient(90deg, ${pack.accent}, #ffffff)` }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: phase === 'charging' ? 1.7 : 0.2, ease: [0.4, 0, 0.2, 1] }}
          />
        </div>
      )}

      {/* ambient light */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle, ${
            phase === 'reveal' ? rarity.color : lightColor
          }2e 0%, ${phase === 'reveal' ? rarity.color : lightColor}12 40%, transparent 68%)`,
        }}
      />
      <button
        onClick={onClose}
        className="focus-ring absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black/40 text-white/70 transition hover:text-white sm:right-4 sm:top-4"
        aria-label="Fermer"
      >
        <X className="h-4 w-4" />
      </button>

      {phase !== 'summary' && (
        <div className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-20 flex justify-center px-14 sm:top-5">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: pack.accent }} />
            {pack.name}
            {phase === 'reveal' && (
              <span className="ml-1 text-white/35">
                · {index + 1}/{cards.length}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="relative z-10 flex h-full flex-col items-center justify-center overflow-y-auto px-3 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-20 sm:px-4 sm:py-16">
        <AnimatePresence mode="wait">
          {phase === 'pack' && (
            <motion.div
              key="pack"
              className="relative flex w-full max-w-[290px] flex-col items-center"
              initial={{ opacity: 0, y: 30, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 240, damping: 24 }}
            >
              {!reduce && (
                <>
                  <div className="pointer-events-none absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2">
                    <div
                      className="pack-aura h-[400px] w-[400px] rounded-full opacity-70"
                      style={{
                        background: `conic-gradient(from 0deg, transparent 0deg, ${pack.accent}66 45deg, transparent 100deg, transparent 180deg, ${pack.accent}55 225deg, transparent 280deg)`,
                      }}
                    />
                  </div>
                  {PACK_SPARKS.map((spark, i) => (
                    <motion.span
                      key={`pack-spark-${i}`}
                      className="pointer-events-none absolute rounded-full"
                      style={{
                        left: spark.left,
                        top: spark.top,
                        width: spark.size,
                        height: spark.size,
                        background: i % 2 ? pack.accent : '#ffffff',
                        boxShadow: `0 0 8px ${pack.accent}`,
                      }}
                      animate={{ opacity: [0, 0.9, 0], y: [0, -26, -42] }}
                      transition={{ duration: 3.4, delay: spark.delay, repeat: Infinity, repeatDelay: 0.8, ease: 'easeOut' }}
                    />
                  ))}
                </>
              )}
              <motion.button
                onClick={start}
                className="focus-ring relative w-full"
                whileHover={{ y: -6, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                animate={{ y: [0, -8, 0] }}
                transition={{ y: { duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
                aria-label={`Ouvrir un ${pack.name}`}
              >
                <PackArt pack={pack} size="lg" glowing />
                <span className="absolute inset-0 rounded-xl ring-1 ring-white/10" />
              </motion.button>

              <p className="mt-7 text-center text-[12px] text-white/60">
                {canOpen
                  ? "Touchez le booster pour l'ouvrir"
                  : price > 0
                    ? 'Crédits insuffisants pour ce booster'
                    : 'La prochaine ouverture gratuite arrive bientôt'}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={start}
                  disabled={!canOpen}
                  className={canOpen ? 'animate-pulse-ring' : undefined}
                >
                  <Package className="h-4 w-4" /> {openLabel}
                </Button>
              </div>
              <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                {price > 0
                  ? `${formatCredits(price)} · solde ${formatCredits(state.credits)}`
                  : `${state.packs.available} ouverture${state.packs.available !== 1 ? 's' : ''} disponible${state.packs.available !== 1 ? 's' : ''}`}
              </p>
            </motion.div>
          )}

          {(phase === 'charging' || phase === 'burst') && (
            <motion.div
              key="charging"
              className="relative flex h-[420px] w-full max-w-[320px] items-center justify-center"
              exit={{ opacity: 0 }}
            >
              {/* converging particles */}
              <div className="pointer-events-none absolute inset-0">
                {Array.from({ length: compact ? 10 : 14 }).map((_, i) => {
                  const count = compact ? 10 : 14;
                  const angle = (i / count) * Math.PI * 2;
                  const distance = 150 + (i % 4) * 26;
                  return (
                    <motion.span
                      key={i}
                      className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full"
                      style={{ background: i % 3 === 0 ? '#ffffff' : lightColor }}
                      initial={{ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, opacity: 0 }}
                      animate={{ x: 0, y: 0, opacity: [0, 0.9, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.06, ease: 'easeIn' }}
                    />
                  );
                })}
              </div>

              {/* anticipation: the best pull's colour leaks out before the tear */}
              <motion.div
                className="pointer-events-none absolute bottom-[-40px] h-[520px] w-[210px]"
                style={{
                  background: `linear-gradient(to top, ${lightColor}00 0%, ${lightColor}66 55%, ${lightColor}00 100%)`,
                  filter: 'blur(22px)',
                }}
                initial={{ opacity: 0, scaleY: 0.25 }}
                animate={{ opacity: [0, 0.5, 0.95], scaleY: [0.25, 0.65, 1] }}
                transition={{ duration: 1.7, times: [0, 0.55, 1], ease: 'easeIn' }}
              />
              <motion.div
                className="pointer-events-none absolute h-[260px] w-[260px] rounded-full"
                style={{ background: `radial-gradient(circle, ${lightColor}55, transparent 68%)` }}
                initial={{ opacity: 0.1, scale: 0.6 }}
                animate={{ opacity: [0.15, 0.55, 0.9], scale: [0.7, 1.05, 1.35] }}
                transition={{ duration: 1.7, ease: 'easeIn' }}
              />
              <div className="pointer-events-none absolute inset-0">
                {Array.from({ length: compact ? 8 : 10 }).map((_, i) => {
                  const count = compact ? 8 : 10;
                  const angle = (i / count) * Math.PI * 2;
                  return (
                    <motion.span
                      key={`streak-${i}`}
                      className="absolute left-1/2 top-1/2 h-[2px] origin-left rounded-full"
                      style={{
                        background: `linear-gradient(90deg, ${lightColor}, transparent)`,
                        width: 46 + (i % 5) * 18,
                      }}
                      initial={{ rotate: (angle * 180) / Math.PI, x: 58, opacity: 0 }}
                      animate={{
                        rotate: (angle * 180) / Math.PI,
                        x: [58, 150, 58],
                        opacity: [0, 0.55, 0],
                      }}
                      transition={{ duration: 1.3, delay: i * 0.05, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  );
                })}
              </div>

              <motion.div
                className="relative w-[240px]"
                animate={
                  phase === 'charging'
                    ? { x: [0, -3, 4, -2, 3, -1, 2, 0], y: [0, 2, -3, 2, -2, 1, -1, 0], rotate: [0, -0.7, 0.8, -0.6, 0.7, -0.4, 0.3, 0] }
                    : { scale: 1.25, opacity: 0 }
                }
                transition={
                  phase === 'charging'
                    ? { duration: 0.55, repeat: Infinity, ease: 'linear' }
                    : { duration: 0.45, ease: 'easeOut' }
                }
              >
                <PackArt pack={pack} size="lg" glowing glowColor={lightColor} />
                <div className="pointer-events-none absolute inset-0 rounded-xl bg-white" style={{ mixBlendMode: 'overlay', opacity: phase === 'charging' ? 0.18 : 0.9 }} />
              </motion.div>

              {phase === 'burst' && (
                <>
                  <motion.div
                    className="pointer-events-none absolute h-40 w-40 rounded-full"
                    style={{ background: `radial-gradient(circle, #ffffff 0%, ${lightColor} 45%, transparent 70%)` }}
                    initial={{ scale: 0.2, opacity: 1 }}
                    animate={{ scale: 7, opacity: 0 }}
                    transition={{ duration: 1.15, ease: 'easeOut' }}
                  />
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="pointer-events-none absolute rounded-full border"
                      style={{ borderColor: lightColor, width: 220, height: 220 }}
                      initial={{ scale: 0.2, opacity: 0.8 }}
                      animate={{ scale: 3.2, opacity: 0 }}
                      transition={{ duration: 1.5, delay: i * 0.12, ease: 'easeOut' }}
                    />
                  ))}
                  {/* torn wrapper shards */}
                  {Array.from({ length: compact ? 7 : 10 }).map((_, i) => {
                    const count = compact ? 7 : 10;
                    const angle = (i / count) * Math.PI * 2 + 0.2;
                    const distance = 150 + (i % 5) * 42;
                    return (
                      <motion.span
                        key={`shard-${i}`}
                        className="pointer-events-none absolute left-1/2 top-1/2"
                        style={{
                          width: 10 + (i % 3) * 4,
                          height: 3 + (i % 4) * 2,
                          background: i % 4 === 0 ? '#ffffff' : pack.accent,
                          borderRadius: 1,
                        }}
                        initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                        animate={{
                          x: Math.cos(angle) * distance,
                          y: Math.sin(angle) * distance,
                          opacity: 0,
                          rotate: 220 + i * 30,
                        }}
                        transition={{ duration: 0.9 + (i % 3) * 0.15, ease: 'easeOut' }}
                      />
                    );
                  })}
                  {/* the wrapper tears in two */}
                  <motion.div
                    className="pointer-events-none absolute top-1/2 w-[240px] overflow-hidden"
                    style={{ clipPath: 'inset(0 0 50% 0)', translateY: '-50%' }}
                    initial={{ y: 0, rotate: 0, opacity: 1 }}
                    animate={{ y: -300, rotate: -16, opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                  >
                    <PackArt pack={pack} size="lg" />
                  </motion.div>
                  <motion.div
                    className="pointer-events-none absolute top-1/2 w-[240px] overflow-hidden"
                    style={{ clipPath: 'inset(50% 0 0 0)', translateY: '-50%' }}
                    initial={{ y: 0, rotate: 0, opacity: 1 }}
                    animate={{ y: 300, rotate: 15, opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                  >
                    <PackArt pack={pack} size="lg" />
                  </motion.div>
                </>
              )}
            </motion.div>
          )}

          {phase === 'reveal' && active && (
            <motion.div key={`reveal-${index}`} className="relative flex w-full max-w-[330px] flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <RevealBackdrop rarity={active.rarity} seed={active.id} />
              {rarityAtLeast(active.rarity, 'legendary') && (
                <motion.div
                  className="pointer-events-none fixed inset-0 z-[11]"
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${RARITIES[active.rarity].color}88, transparent 70%)`,
                  }}
                  initial={{ opacity: 0.55 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              )}
              {!reduce && rarityAtLeast(active.rarity, 'mythic') && (
                <div className="pointer-events-none fixed inset-0 z-[12] overflow-hidden">
                  {Array.from({ length: compact ? 10 : 16 }).map((_, i) => {
                    const colors = ['#ffd166', '#ff6b6b', '#6bb8ff', '#6bffb8', '#c86bff', '#ffffff'];
                    return (
                      <motion.span
                        key={`confetti-${i}`}
                        className="absolute"
                        style={{
                          left: `${(i * 37) % 100}%`,
                          top: '-6%',
                          width: 6 + (i % 3) * 3,
                          height: 10 + (i % 4) * 4,
                          borderRadius: 2,
                          background: colors[i % colors.length],
                        }}
                        initial={{ y: 0, rotate: 0, opacity: 0 }}
                        animate={{ y: '112vh', rotate: 380 + i * 40, opacity: [0, 1, 1, 0] }}
                        transition={{ duration: 2.8 + (i % 5) * 0.25, delay: (i % 9) * 0.09, ease: 'linear' }}
                      />
                    );
                  })}
                </div>
              )}

              <AnimatePresence mode="wait">
                {statsOpen ? (
                  <LegendaryStatsPanel
                    key={active.id}
                    card={active}
                    onReveal={() => setStatsOpen(false)}
                  />
                ) : (
                  <motion.div
                    key="card"
                    className="flex w-full flex-col items-center"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <motion.div
                      className="relative w-[228px] sm:w-[252px]"
                      initial={{ opacity: 0, scale: 0.68, rotateY: 80, rotateZ: -4, y: 30 }}
                      animate={{ opacity: 1, scale: 1, rotateY: 0, rotateZ: 0, y: 0 }}
                      transition={{ type: 'spring', stiffness: 180, damping: 17, mass: 0.85 }}
                      style={{ transformPerspective: 1200 }}
                    >
                      <motion.div
                        className="pointer-events-none absolute -inset-3 rounded-2xl"
                        style={{ boxShadow: `0 0 70px 6px ${RARITIES[active.rarity].color}55` }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0, 0.95, 0.4] }}
                        transition={{ duration: 1.5, delay: 0.1, ease: 'easeOut' }}
                      />
                      <motion.span
                        className="display pointer-events-none absolute left-1/2 top-1/2 select-none whitespace-nowrap text-[44px] uppercase leading-none tracking-[0.04em]"
                        style={{
                          color: RARITIES[active.rarity].color,
                          textShadow: `0 0 40px ${RARITIES[active.rarity].color}66`,
                          transform: 'translate(-50%, -50%) rotate(-8deg)',
                        }}
                        initial={{ opacity: 0, scale: 1.5 }}
                        animate={{ opacity: 0.1, scale: 1 }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                      >
                        {RARITIES[active.rarity].label}
                      </motion.span>

                      <CardVisual card={active} size="md" price={priceOf(active, ctx)} tilt />

                      {!reduce && (
                        <motion.div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
                          <motion.span
                            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                            initial={{ x: '-160%' }}
                            animate={{ x: '360%' }}
                            transition={{ duration: 0.9, delay: 0.45, ease: 'easeInOut' }}
                          />
                        </motion.div>
                      )}

                      {!reduce && rarityAtLeast(active.rarity, 'epic') && (
                        <div className="pointer-events-none absolute inset-0">
                          {Array.from({ length: compact ? 8 : 10 }).map((_, i) => (
                            <motion.span
                              key={`spark-${i}`}
                              className="absolute h-1 w-1 rounded-full"
                              style={{
                                left: `${6 + ((i * 41) % 88)}%`,
                                top: `${10 + ((i * 29) % 80)}%`,
                                background: i % 3 === 0 ? '#ffffff' : RARITIES[active.rarity].color,
                                boxShadow: `0 0 8px ${RARITIES[active.rarity].color}`,
                              }}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: [0, 1, 0], y: -18 - (i % 4) * 14 }}
                              transition={{
                                duration: 1.4 + (i % 3) * 0.35,
                                delay: 0.35 + (i % 6) * 0.12,
                                repeat: Infinity,
                                repeatDelay: 0.5,
                                ease: 'easeOut',
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </motion.div>

                    <motion.div
                      className="mt-5 text-center"
                      initial={{ opacity: 0, y: 18, scale: 1.12 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: 0.32, type: 'spring', stiffness: 240, damping: 22 }}
                    >
                      <p
                        className="font-mono text-[9.5px] uppercase tracking-[0.32em]"
                        style={{ color: RARITIES[active.rarity].color }}
                      >
                        {RARITY_HEADLINE[active.rarity]}
                      </p>
                      <h2 className="display mt-1 text-[22px] uppercase leading-tight text-white">{active.name}</h2>
                      <p className="mt-1 text-[11px] text-white/55">
                        {EDITIONS[active.edition].label} · {active.subtitle}
                      </p>
                      <motion.div
                        className="mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1"
                        style={{
                          borderColor: `${RARITIES[active.rarity].color}45`,
                          background: `${RARITIES[active.rarity].color}12`,
                        }}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                      >
                        <span style={{ color: RARITIES[active.rarity].color }}>
                          <AnimatedNumber
                            value={priceOf(active, ctx)}
                            format={(next) => formatCredits(next)}
                            className="num text-[11px] font-semibold"
                          />
                        </span>
                        <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-white/40">
                          valeur estimée
                        </span>
                      </motion.div>
                    </motion.div>

                    <div className="mt-5 flex w-full max-w-[340px] items-center justify-center gap-2">
                      <Button variant="secondary" size="md" onClick={skipToSummary} className="flex-1">
                        Résumé
                      </Button>
                      <Button variant="primary" size="md" onClick={advance} className="flex-1">
                        {index + 1 >= cards.length ? 'Terminer' : 'Carte suivante'}
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-4 flex items-center gap-1.5">
                      {cards.map((card, i) => (
                        <span
                          key={`${card.id}-${i}`}
                          className={cx('h-1 rounded-full transition-all', i === index ? 'w-5 bg-white' : i < index ? 'w-1.5 bg-white/50' : 'w-1.5 bg-white/15')}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {phase === 'summary' && (
            <motion.div key="summary" className="w-full max-w-3xl" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="mb-4 flex flex-col items-center text-center">
                <span className="eyebrow">Booster ouvert</span>
                <h2 className="display mt-1 text-[26px] uppercase text-white">{pack.name}</h2>
                <p className="mt-1 text-[12px] text-muted">
                  {cards.length} cartes ajoutées à votre collection · valeur estimée{' '}
                  <AnimatedNumber value={totalValue} format={(next) => formatCredits(next)} className="num text-white" />
                </p>
              </div>

              {bestCard && (
                <motion.div
                  className="mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border px-3 py-1.5"
                  style={{
                    borderColor: `${RARITIES[bestCard.rarity].color}50`,
                    background: `${RARITIES[bestCard.rarity].color}10`,
                  }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Sparkles className="h-3.5 w-3.5" style={{ color: RARITIES[bestCard.rarity].color }} />
                  <span
                    className="font-mono text-[8.5px] uppercase tracking-[0.2em]"
                    style={{ color: RARITIES[bestCard.rarity].color }}
                  >
                    Meilleur tirage
                  </span>
                  <span className="max-w-[170px] truncate text-[11px] text-white">{bestCard.name}</span>
                </motion.div>
              )}

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
                {cards.map((card, i) => (
                  <motion.div
                    key={`${card.id}-sum-${i}`}
                    initial={{ opacity: 0, y: 20, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: i * 0.07, type: 'spring', stiffness: 260, damping: 24 }}
                  >
                    <CardVisual card={card} size="sm" />
                  </motion.div>
                ))}
              </div>

              <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  variant="primary"
                  onClick={() => {
                    openingRef.current = false;
                    setCards([]);
                    setIndex(0);
                    setPhase('pack');
                  }}
                  disabled={!canOpen}
                  className="w-full sm:w-auto"
                >
                  <Package className="h-4 w-4" />
                  {price > 0 ? (
                    canOpen ? `Un autre ${pack.name.replace(/^Booster\s+/i, '')} · ${formatCredits(price)}` : 'Crédits insuffisants'
                  ) : (
                    <>
                      Ouvrir un autre booster
                      {state.packs.available > 0 && <span className="num text-white/70">({state.packs.available})</span>}
                    </>
                  )}
                </Button>
                <Link to="/collection" onClick={onClose} className="w-full sm:w-auto">
                  <Button variant="secondary" className="w-full sm:w-auto">
                    <Layers className="h-4 w-4" /> Voir ma collection
                  </Button>
                </Link>
                <Button variant="ghost" onClick={onClose} className="w-full sm:w-auto">
                  Fermer <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
              {!canOpen && (
                <p className="mt-4 text-center text-[11px] text-white/40">
                  {price > 0
                    ? `Il manque ${formatCredits(Math.max(0, price - state.credits))} pour un autre ${pack.name.replace(/^Booster\s+/i, '')}.`
                    : "Plus d'ouverture disponible. Le compteur continue : 1 booster toutes les 5 minutes (max 20)."}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>,
    document.body,
  );
}

/**
 * Legendary-and-above pre-reveal: the card's headline stats land first, then
 * the artwork flips in. This gives the big pulls a dedicated “fiche” moment.
 */
const STATS_STEP_MS = 460;

function LegendaryStatsPanel({ card, onReveal }: { card: CardDef; onReveal: () => void }) {
  const rarity = RARITIES[card.rarity];
  const edition = EDITIONS[card.edition];
  const stats = Object.entries(card.meta).slice(0, 4);
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(reduce ? stats.length : 1);
  const complete = visible >= stats.length;
  const subtitle = card.subtitle.toLowerCase().includes(edition.label.toLowerCase())
    ? card.subtitle
    : `${edition.label} · ${card.subtitle}`;

  useEffect(() => {
    if (reduce) {
      setVisible(stats.length);
      return;
    }
    if (visible >= stats.length) return;
    const timer = window.setTimeout(
      () => setVisible((current) => Math.min(stats.length, current + 1)),
      STATS_STEP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [visible, stats.length, reduce]);

  return (
    <motion.div
      className="relative w-full overflow-hidden rounded-2xl border p-5 text-center"
      style={{
        borderColor: `color-mix(in srgb, ${rarity.color} 42%, transparent)`,
        background: `radial-gradient(circle at 50% 0%, ${rarity.color}20, transparent 58%), rgba(7,9,14,0.94)`,
        boxShadow: `0 24px 70px -30px ${rarity.color}80, inset 0 0 0 1px rgba(255,255,255,0.03)`,
      }}
      initial={{ opacity: 0, scale: 0.92, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      role="status"
      aria-label={`Statistiques de ${card.name}`}
    >
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${rarity.color}, transparent)` }} />

      <motion.div
        className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border"
        style={{ borderColor: `color-mix(in srgb, ${rarity.color} 45%, transparent)`, background: `${rarity.color}14` }}
        animate={{ rotate: [0, 8, -8, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Sparkles className="h-4 w-4" style={{ color: rarity.color }} />
      </motion.div>

      <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.32em]" style={{ color: rarity.color }}>
        Fiche {rarity.label}
      </p>
      <h2 className="display mt-1 text-[24px] uppercase leading-[1.05] text-white">{card.name}</h2>
      <p className="mt-1 text-[10.5px] text-white/50">{subtitle}</p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {stats.map(([label, value], i) => {
          const shown = i < visible;
          const numeric = /^\d[\d\s]*$/.test(value) && !/saison|année/i.test(label);
          return (
            <motion.div
              key={label}
              className="rounded-lg border border-white/[0.07] bg-white/[0.035] px-3 py-2.5 text-left"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={shown ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 14, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            >
              <span className="block truncate font-mono text-[7.5px] uppercase tracking-[0.14em] text-white/35">{label}</span>
              <span className="num mt-0.5 block truncate text-[19px] font-semibold leading-tight text-white">
                {shown ? (
                  numeric ? (
                    <AnimatedNumber
                      value={Number(value.replace(/\s/g, ''))}
                      format={(next) => Math.round(next).toLocaleString('fr-FR')}
                    />
                  ) : (
                    value
                  )
                ) : (
                  <span className="opacity-0">{value}</span>
                )}
              </span>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-4 text-left">
        <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.16em] text-white/40">
          <span>{complete ? 'Fiche complète' : 'Les statistiques arrivent'}</span>
          <span>
            {Math.min(visible, stats.length)} / {stats.length} stats
          </span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full origin-left rounded-full"
            style={{ background: `linear-gradient(90deg, ${rarity.color}, #fff)` }}
            initial={false}
            animate={{ scaleX: visible / stats.length }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
        </div>
      </div>

      <motion.div animate={{ opacity: complete ? 1 : 0.45 }} transition={{ duration: 0.4 }}>
        <Button variant="primary" size="md" onClick={onReveal} className="mt-4 w-full">
          Voir la carte <ChevronRight className="h-4 w-4" />
        </Button>
      </motion.div>
    </motion.div>
  );
}

/** Rarity-specific reveal backdrop: rays, shockwaves, sparkles and flash. */
function RevealBackdrop({ rarity, seed }: { rarity: string; seed: string }) {
  const config = RARITIES[rarity as keyof typeof RARITIES];
  const order = config.order;
  const particles = useMemo(() => {
    const rng = seededRandom(hashString(seed));
    return Array.from({ length: 12 + order * 3 }).map(() => ({
      angle: rng() * Math.PI * 2,
      distance: 100 + rng() * 260,
      size: 1 + rng() * 3,
      delay: rng() * 0.9,
      duration: 1.5 + rng() * 1.8,
    }));
  }, [seed, order]);

  const intense = config.order >= 4;
  const iconic = rarity === 'iconic';
  const mythic = rarity === 'mythic';

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <motion.div
        className="absolute h-[320px] w-[320px] rounded-full"
        style={{ background: `radial-gradient(circle, ${config.color}55 0%, transparent 65%)` }}
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: 2.6 + order * 0.18, opacity: 0 }}
        transition={{ duration: 1.35 + order * 0.12, ease: 'easeOut' }}
      />
      <motion.div
        className="absolute h-[360px] w-[360px] rounded-full"
        style={{ background: `radial-gradient(circle, ${config.color}40 0%, transparent 62%)` }}
        initial={{ opacity: 0.2 }}
        animate={{ opacity: [0.25, 0.55, 0.25], scale: [0.94, 1.06, 0.94] }}
        transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      {order >= 2 &&
        [0, 1, 2].map((ring) => (
          <motion.div
            key={`ring-${ring}`}
            className="absolute rounded-full border"
            style={{ width: 220, height: 220, borderColor: config.color }}
            initial={{ scale: 0.25, opacity: 0.5 }}
            animate={{ scale: 3.4, opacity: 0 }}
            transition={{
              duration: 2.2 + ring * 0.2,
              delay: 0.15 + ring * 0.35,
              repeat: Infinity,
              repeatDelay: 0.9,
              ease: 'easeOut',
            }}
          />
        ))}
      {(intense || iconic) && (
        <div
          className="reveal-rays absolute h-[560px] w-[560px] opacity-25"
          style={{
            background: iconic
              ? 'conic-gradient(from 0deg, #ff6b6b, #ffd166, #6bffb8, #6bb8ff, #c86bff, #ff6b6b)'
              : `conic-gradient(from 0deg, ${config.color}, transparent 22%, ${config.color}, transparent 55%, ${config.color}, transparent 78%)`,
            maskImage: 'radial-gradient(circle, transparent 25%, black 40%, black 60%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(circle, transparent 25%, black 40%, black 60%, transparent 72%)',
            animationDuration: iconic ? '18s' : '32s',
          }}
        />
      )}
      {particles.map((p, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            background: i % 4 === 0 ? '#ffffff' : config.color,
            boxShadow: `0 0 6px ${config.color}`,
          }}
          initial={{ x: 0, y: 0, opacity: 0 }}
          animate={{
            x: Math.cos(p.angle) * p.distance,
            y: Math.sin(p.angle) * p.distance,
            opacity: [0, 0.95, 0],
          }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, repeatDelay: 0.9, ease: 'easeOut' }}
        />
      ))}
      {iconic && (
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0.05) 52%, transparent 62%)',
          }}
          animate={{ x: ['-60%', '60%'] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      {mythic && (
        <motion.div
          className="absolute inset-0 bg-white"
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.85 }}
        />
      )}
      {intense && (
        <motion.div
          className="absolute flex items-center gap-1"
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.55, type: 'spring' }}
          style={{ top: '16%' }}
        >
          <Sparkles className="h-3 w-3" style={{ color: config.color }} />
          <span className="font-mono text-[9px] uppercase tracking-[0.3em]" style={{ color: config.color }}>
            {iconic ? 'Holographique' : config.label}
          </span>
        </motion.div>
      )}
    </div>
  );
}
