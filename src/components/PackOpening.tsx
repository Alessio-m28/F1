import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useAnimationControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  ChevronRight,
  ChevronsRight,
  Layers,
  Package,
  RotateCw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { PACKS, type PackConfig, type PackId } from '../data/packs';
import { EDITIONS, RARITIES, RARITY_ORDER, rarityAtLeast } from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import { useGame } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { gameStore } from '../services/game';
import { buildMarketContext, priceOf } from '../services/economy';
import { formatCredits, hashString, seededRandom } from '../utils/format';
import {
  ensureBoosterAudio,
  isBoosterSoundOn,
  playDeal,
  playFlip,
  playPop,
  playRaritySignature,
  playReveal,
  playRip,
  playTearStart,
  setBoosterSoundOn,
} from '../utils/audio';
import { CardVisual } from './CardVisual';
import { PackArt } from './PackArt';
import { Button, useToast, cx } from './ui';
import { AnimatedNumber } from './motion';

type Phase = 'pack' | 'deal' | 'reveal' | 'summary';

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

/** How many cards are physically dealt out of the pack, and the deal rhythm. */
const DEAL_MAX = 5;
const DEAL_CADENCE = 135;
const DEAL_FLIGHT = 0.5;

/**
 * Four flip choreographies, picked deterministically so pulls never look
 * identical. Every one of them starts as a real half-turn of the card that
 * was just face down, so the reveal reads as turning an object over rather
 * than a new element fading in.
 */
const REVEAL_ENTRANCES = [
  { initial: { opacity: 0, scale: 0.62, rotateY: 96, rotateZ: -5, y: 26 }, animate: { opacity: 1, scale: 1, rotateY: 0, rotateZ: 0, y: 0 } },
  { initial: { opacity: 0, scale: 0.68, rotateY: -102, rotateZ: 4, x: 22 }, animate: { opacity: 1, scale: 1, rotateY: 0, rotateZ: 0, x: 0 } },
  { initial: { opacity: 0, scale: 0.72, rotateX: -78, y: 44 }, animate: { opacity: 1, scale: 1, rotateX: 0, y: 0 } },
  { initial: { opacity: 0, scale: 1.22, rotateY: 74, rotateZ: -8, filter: 'blur(7px)' }, animate: { opacity: 1, scale: 1, rotateY: 0, rotateZ: 0, filter: 'blur(0px)' } },
] as const;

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
 * The pack is torn by hand: the printed strip at the top is dragged sideways
 * until the wrapper gives way. The cards are then dealt out of that opening in
 * a fast, even rhythm, one flick per card, landing face down on the table the
 * way a croupier works a deck. Each card starts face-down; one tap turns it
 * over and a second tap moves on. The paper sounds are synthesised in
 * utils/audio.ts.
 */
export function PackOpening({
  packId,
  initialCount = 1,
  onClose,
}: {
  packId: PackId;
  initialCount?: number;
  onClose: () => void;
}) {
  const pack = PACKS[packId];
  const price = pack.price;
  const { state } = useGame();
  const { push } = useToast();
  const [batchSize, setBatchSize] = useState(() => Math.max(1, Math.floor(initialCount)));
  const [packsOpened, setPacksOpened] = useState(0);
  const totalPrice = price * batchSize;
  const canAfford = price <= 0 || state.credits >= totalPrice;
  const canOpen = price > 0 ? canAfford : state.packs.available >= batchSize;
  const canOpenSingle = price > 0 ? state.credits >= price : state.packs.available > 0;
  const unavailableDescription =
    price > 0
      ? `Il faut ${formatCredits(totalPrice)} pour ouvrir ${batchSize > 1 ? `ce lot de ${batchSize} boosters` : 'ce booster'}.`
      : state.packs.available <= 0
        ? 'La prochaine ouverture gratuite arrive dans quelques minutes.'
        : `Il ne reste que ${state.packs.available} ouverture${state.packs.available !== 1 ? 's' : ''} pour ce lot de ${batchSize}.`;
  const [phase, setPhase] = useState<Phase>('pack');
  const [cards, setCards] = useState<CardDef[]>([]);
  const [index, setIndex] = useState(0);
  const [statsOpen, setStatsOpen] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isBoosterSoundOn());
  const timers = useRef<number[]>([]);
  const openingRef = useRef(false);
  const tearProgress = useMotionValue(0);
  const stripX = useTransform(tearProgress, (value) => `${Math.min(108, Math.max(0, value) * 108)}%`);
  const stripRotate = useTransform(tearProgress, [0, 1], [0, -7]);
  const stripOpacity = useTransform(tearProgress, [0, 0.55, 0.9, 1], [1, 1, 0.45, 0]);
  const lightLeak = useTransform(tearProgress, [0, 0.25, 0.85, 1], [0, 0.55, 1, 0.75]);
  const tearRef = useRef(0);
  const tearTickedRef = useRef(false);
  const tearDragRef = useRef<{ startX: number; width: number; moved: boolean } | null>(null);
  const tearTriggeredRef = useRef(false);
  const screenShake = useAnimationControls();
  const reduce = useReducedMotion();
  const { prefs } = usePrefs();
  const still = Boolean(reduce || prefs.reduceMotion);
  const particlesOff = still || prefs.reduceParticles;
  const flashOff = still || prefs.reduceFlash;
  const cameraOff = still || prefs.reduceCamera;
  const [compact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches,
  );

  const vibrate = (pattern: number | number[]) => {
    if (!still && 'vibrate' in navigator) navigator.vibrate(pattern);
  };

  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const totalValue = useMemo(() => cards.reduce((sum, card) => sum + priceOf(card, ctx), 0), [cards, ctx]);
  const active = cards[index];
  const rarity = active ? RARITIES[active.rarity] : RARITIES.common;
  const bestCard = cards.reduce<CardDef | undefined>(
    (best, card) => (!best || RARITIES[card.rarity].order > RARITIES[best.rarity].order ? card : best),
    undefined,
  );
  const ambientColor = phase === 'reveal' && flipped ? rarity.color : pack.accent;
  const rarityCounts = useMemo(() => {
    const counts = new Map<RarityKey, number>();
    for (const card of cards) counts.set(card.rarity, (counts.get(card.rarity) ?? 0) + 1);
    return counts;
  }, [cards]);
  const jumpTiers = useMemo(
    () => [...RARITY_ORDER].reverse().filter((tier) => (rarityCounts.get(tier) ?? 0) > 0),
    [rarityCounts],
  );
  const firstEpicPlus = cards.findIndex((card) => RARITIES[card.rarity].order >= RARITIES.epic.order);
  const epicPlusCount = useMemo(
    () => cards.filter((card) => RARITIES[card.rarity].order >= RARITIES.epic.order).length,
    [cards],
  );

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
      tearTriggeredRef.current = false;
      setTearing(false);
      animate(tearProgress, 0, { duration: 0.2 });
      tearRef.current = 0;
      push({
        tone: 'error',
        title: price > 0 ? 'Crédits insuffisants' : 'Aucune ouverture disponible',
        description: unavailableDescription,
      });
      return;
    }
    openingRef.current = true;
    const result = gameStore.openPacks(packId, batchSize);
    if (!result.ok || !result.data || result.data.cards.length === 0) {
      openingRef.current = false;
      tearTriggeredRef.current = false;
      setTearing(false);
      animate(tearProgress, 0, { duration: 0.2 });
      tearRef.current = 0;
      push({ tone: 'error', title: 'Ouverture impossible', description: result.error });
      return;
    }
    const drawn = [...result.data.cards].sort((a, b) => {
      const byRarity = RARITIES[a.rarity].order - RARITIES[b.rarity].order;
      if (byRarity !== 0) return byRarity;
      return a.baseValue - b.baseValue || a.name.localeCompare(b.name, 'fr');
    });
    setCards(drawn);
    setPacksOpened(result.data.packsOpened);
    setBatchSize(result.data.packsOpened);
    setIndex(0);
    setFlipped(false);
    setStatsOpen(false);
    setPhase('deal');
    clearTimers();
    vibrate([22, 40, 30, 40, 60]);
    const dealt = Math.min(drawn.length, DEAL_MAX);
    // Leave the finished fan face down on screen long enough to read before
    // the first card is brought forward.
    const duration = still ? 240 : (dealt - 1) * DEAL_CADENCE + DEAL_FLIGHT * 1000 + 780;
    timers.current.push(window.setTimeout(() => setPhase('reveal'), duration));
  };

  const tearToOpen = () => {
    if (phase !== 'pack' || tearTriggeredRef.current) return;
    if (!canOpen) {
      push({
        tone: 'error',
        title: price > 0 ? 'Crédits insuffisants' : 'Aucune ouverture disponible',
        description: unavailableDescription,
      });
      return;
    }
    tearTriggeredRef.current = true;
    ensureBoosterAudio();
    playRip();
    setTearing(true);
    vibrate([14, 26, 34]);
    animate(tearProgress, 1, {
      duration: still ? 0.05 : 0.3,
      ease: [0.22, 1, 0.36, 1],
    });
    timers.current.push(
      window.setTimeout(
        () => {
          tearRef.current = 1;
          playPop();
          start();
        },
        still ? 70 : 330,
      ),
    );
  };

  const resetTear = () => {
    tearDragRef.current = null;
    setTearing(false);
    if (tearTriggeredRef.current) return;
    tearTickedRef.current = false;
    tearRef.current = 0;
    animate(tearProgress, 0, { type: 'spring', stiffness: 340, damping: 32 });
  };

  const onTearDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canOpen) {
      push({
        tone: 'error',
        title: price > 0 ? 'Crédits insuffisants' : 'Aucune ouverture disponible',
        description: unavailableDescription,
      });
      return;
    }
    ensureBoosterAudio();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture is a nicety */
    }
    const rect = e.currentTarget.getBoundingClientRect();
    tearDragRef.current = { startX: e.clientX, width: Math.max(80, rect.width * 0.72), moved: false };
    playTearStart();
    setTearing(true);
  };

  const onTearMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = tearDragRef.current;
    if (!drag) return;
    const progress = Math.min(1, Math.max(0, (e.clientX - drag.startX) / drag.width));
    if (Math.abs(e.clientX - drag.startX) > 6) drag.moved = true;
    tearRef.current = progress;
    tearProgress.set(progress);
    if (progress > 0.35) playTearStart();
    if (progress >= 0.45 && !tearTickedRef.current) {
      tearTickedRef.current = true;
      vibrate(12);
    }
    if (progress < 0.4) tearTickedRef.current = false;
  };

  const onTearUp = () => {
    const drag = tearDragRef.current;
    if (!drag) return;
    tearDragRef.current = null;
    setTearing(false);
    // A deliberate drag opens the pack; a simple tap does too, because on a
    // phone most people tap the strip and used to get no feedback at all.
    if (tearRef.current >= 0.45 || !drag.moved) {
      tearToOpen();
      return;
    }
    tearTickedRef.current = false;
    tearRef.current = 0;
    animate(tearProgress, 0, { type: 'spring', stiffness: 340, damping: 32 });
  };

  const revealCard = () => {
    if (!active || flipped) return;
    setFlipped(true);
    playFlip();
    vibrate(RARITY_HAPTICS[active.rarity] ?? 12);
    const order = RARITIES[active.rarity].order;
    timers.current.push(window.setTimeout(() => playReveal(order), isBigPull(active) ? 420 : 120));
    timers.current.push(window.setTimeout(() => playRaritySignature(order), isBigPull(active) ? 520 : 400));
    // Legendary and above land with a short camera hit, timed on the moment
    // the card face arrives rather than on the tap.
    if (isBigPull(active) && !still) {
      timers.current.push(
        window.setTimeout(() => {
          void screenShake.start({
            x: [0, -10, 9, -7, 4, -2, 0],
            y: [0, 5, -4, 3, -2, 1, 0],
            transition: { duration: 0.52, ease: [0.36, 0.07, 0.19, 0.97] },
          });
        }, 190),
      );
    }
  };

  /** Skips the rest of the turn-overs and jumps straight to the full summary. */
  const revealAll = () => {
    if (phase !== 'reveal' || cards.length === 0) return;
    ensureBoosterAudio();
    playPop();
    vibrate([10, 24, 12]);
    clearTimers();
    setStatsOpen(false);
    setFlipped(false);
    setPhase('summary');
  };

  const advance = () => {
    if (!flipped) {
      revealCard();
      return;
    }
    if (index + 1 >= cards.length) {
      setStatsOpen(false);
      setPhase('summary');
    } else {
      setStatsOpen(false);
      setFlipped(false);
      setIndex(index + 1);
    }
  };

  const jumpToIndex = (target: number) => {
    if (target < 0 || target === index) return;
    setStatsOpen(false);
    setFlipped(false);
    setIndex(target);
  };

  const jumpToRarity = (target: RarityKey) => {
    jumpToIndex(cards.findIndex((card) => card.rarity === target));
  };

  const jumpToEpic = () => jumpToIndex(firstEpicPlus);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setBoosterSoundOn(next);
    if (next) {
      ensureBoosterAudio();
      playFlip();
    }
  };

  return createPortal(
    <motion.div
      data-phase={phase}
      className="fixed inset-0 z-[90] overflow-hidden bg-[#04050a]/97"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
    >
      {/* ambient light */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle, ${ambientColor}2e 0%, ${ambientColor}12 40%, transparent 68%)`,
        }}
      />
      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex items-center gap-2 sm:right-4 sm:top-4">
        <button
          onClick={toggleSound}
          className="focus-ring flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black/40 text-white/60 transition hover:text-white"
          aria-label={soundOn ? 'Couper les sons du booster' : 'Activer les sons du booster'}
          aria-pressed={soundOn}
          title={soundOn ? 'Sons du booster : activés' : 'Sons du booster : coupés'}
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <button
          onClick={onClose}
          className="focus-ring flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black/40 text-white/70 transition hover:text-white"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {phase !== 'summary' && (
        <div className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-20 flex justify-center px-14 sm:top-5">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: pack.accent }} />
            {pack.name}
            {batchSize > 1 && <span className="text-white/45">× {batchSize}</span>}
            {phase === 'reveal' && (
              <span className="ml-1 text-white/35">
                · {index + 1}/{cards.length}
              </span>
            )}
          </div>
        </div>
      )}

      <motion.div
        className="relative z-10 flex h-full flex-col items-center justify-start overflow-y-auto overflow-x-hidden px-3 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-20 sm:justify-center sm:px-4 sm:py-16"
        animate={screenShake}
        initial={false}
      >
        {/* One phase at a time: leaving the previous one mounted in flow pushed
            the reveal card (and its action) a full screen below the header. */}
        <AnimatePresence mode="popLayout">
          {phase === 'pack' && (
            <motion.div
              key="pack"
              className="relative flex w-full max-w-[290px] flex-col items-center"
              initial={still ? { opacity: 0 } : { opacity: 0, y: 58, scale: 0.86, rotateZ: -3.5 }}
              animate={still ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, rotateZ: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 190, damping: 18, mass: 0.95 }}
            >
              {!still && (
                <>
                  {/* arrival: shockwave + light column, then the pack settles */}
                  <motion.span
                    className="pointer-events-none absolute left-1/2 top-[40%] h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full border"
                    style={{ borderColor: `${pack.accent}aa` }}
                    initial={{ opacity: 0.9, scale: 0.24 }}
                    animate={{ opacity: 0, scale: 1.85 }}
                    transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <motion.span
                    className="pointer-events-none absolute left-1/2 top-[40%] h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50"
                    initial={{ opacity: 0.7, scale: 0.18 }}
                    animate={{ opacity: 0, scale: 1.4 }}
                    transition={{ duration: 0.8, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <motion.span
                    className="pointer-events-none absolute inset-y-[-18%] left-1/2 w-[46%] -translate-x-1/2"
                    style={{ background: `linear-gradient(180deg, transparent, ${pack.accent}22 30%, ${pack.accent}33 52%, transparent)` }}
                    initial={{ opacity: 0, scaleX: 0.2 }}
                    animate={{ opacity: [0, 0.85, 0], scaleX: 1 }}
                    transition={{ duration: 1.15, ease: 'easeOut' }}
                  />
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
              <motion.div
                className="relative w-full"
                whileHover={{ y: -4, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                animate={{ y: tearing ? 0 : [0, -7, 0] }}
                transition={{ y: tearing ? { duration: 0.2 } : { duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
              >
                <div className="relative overflow-hidden rounded-[11px]">
                  <PackArt pack={pack} size="lg" glowing interactive live />
                  <div
                    className="absolute inset-x-[1.5%] top-[1.2%] z-50 h-[10.8%] touch-none select-none"
                    onPointerDown={onTearDown}
                    onPointerMove={onTearMove}
                    onPointerUp={onTearUp}
                    onPointerCancel={resetTear}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        tearToOpen();
                      }
                    }}
                    role="button"
                    tabIndex={canOpen ? 0 : -1}
                    aria-label={
                      batchSize > 1
                        ? `Glisser la bande supérieure vers la droite pour ouvrir ${batchSize} boosters`
                        : 'Glisser la bande supérieure vers la droite pour ouvrir le booster'
                    }
                    aria-disabled={!canOpen}
                  >
                    {/* the slit inside the pack, uncovered as the strip slides off */}
                    <div className="absolute inset-x-[3%] bottom-[18%] top-[18%] overflow-hidden rounded-[2px] bg-[#05060a] shadow-[inset_0_4px_10px_rgba(0,0,0,0.95),inset_0_-4px_10px_rgba(0,0,0,0.9)]">
                      <div
                        className="absolute inset-0 opacity-40"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(90deg, rgba(255,255,255,0.1) 0 1px, transparent 1px 5px)',
                        }}
                      />
                      <motion.div
                        className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
                        style={{
                          background: `linear-gradient(90deg, transparent, ${pack.accent}, #ffffff, ${pack.accent}, transparent)`,
                          opacity: lightLeak,
                          filter: 'blur(0.4px)',
                        }}
                      />
                      <div className="absolute inset-x-0 top-1/2 h-px bg-white/25" />
                    </div>

                    {/* the printed strip: it lifts, then slides right out of the pack */}
                    <motion.div
                      className="absolute inset-x-[3%] bottom-[10%] top-[10%] origin-left will-change-transform"
                      style={{ x: stripX, rotate: stripRotate, opacity: stripOpacity }}
                    >
                      <div
                        className="absolute inset-0 overflow-hidden rounded-[2px]"
                        style={{
                          background: 'linear-gradient(180deg, #f8f2e4 0%, #eee6d4 52%, #dbcfb8 100%)',
                          boxShadow:
                            '0 3px 8px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(0,0,0,0.18)',
                          clipPath:
                            'polygon(0 4%, 2% 12%, 0 22%, 2% 32%, 0 44%, 2% 56%, 0 66%, 2% 78%, 0 88%, 0 100%, 100% 100%, 100% 0)',
                        }}
                      >
                        <div className="absolute inset-x-0 top-0 h-px" style={{ background: `${pack.accent}cc` }} />
                        <div className="absolute inset-x-0 bottom-0 border-t border-dashed border-black/25" />
                        <div className="flex h-full items-center justify-between pl-6 pr-2">
                          <span className="font-mono text-[6.5px] uppercase tracking-[0.3em] text-black/45">Tirer</span>
                          <span className="flex items-center gap-[3px]" aria-hidden>
                            {[0, 1, 2, 3, 4, 5].map((i) => (
                              <span
                                key={i}
                                className="block h-[6px] w-[2px] rounded-[1px]"
                                style={{ background: 'rgba(23,20,15,0.3)' }}
                              />
                            ))}
                          </span>
                        </div>
                      </div>
                      <div
                        className="pointer-events-none absolute inset-0 opacity-[0.14]"
                        style={{ backgroundImage: 'repeating-linear-gradient(96deg, #7a6a4d 0 1px, transparent 1px 4px)' }}
                      />
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/25 to-transparent" />
                    </motion.div>

                    {/* fingertip grip */}
                    <motion.span
                      className="pointer-events-none absolute left-[6%] top-1/2 -ml-3 -mt-3 flex h-6 w-6 items-center justify-center rounded-full border border-white/70 bg-black/45 text-white/80 shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
                      animate={
                        tearing || !canOpen
                          ? { opacity: 0, scale: 0.6 }
                          : { opacity: [0.55, 1, 0.55], scale: [0.94, 1.06, 0.94] }
                      }
                      transition={
                        tearing || !canOpen
                          ? { duration: 0.2 }
                          : { duration: 1.9, repeat: Infinity, ease: 'easeInOut' }
                      }
                    >
                      <ChevronsRight className="h-3.5 w-3.5" />
                    </motion.span>
                  </div>
                </div>
                <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-white/10" />
              </motion.div>

              <p className="mt-7 text-center text-[12px] text-white/60">
                {canOpen
                  ? batchSize > 1
                    ? `Glisse la bande du haut — ou touche — pour ouvrir ${batchSize} boosters d'un coup`
                    : 'Glisse la bande supérieure, ou touche pour ouvrir'
                  : price > 0
                    ? 'Crédits insuffisants pour ce lot'
                    : batchSize > 1 && state.packs.available > 0
                      ? `Il ne reste que ${state.packs.available} ouverture${state.packs.available !== 1 ? 's' : ''} pour ce lot`
                      : 'La prochaine ouverture gratuite arrive bientôt'}
              </p>
              {canOpen && (
                <button
                  type="button"
                  onClick={tearToOpen}
                  className="focus-ring mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-white/55 transition hover:border-white/25 hover:text-white"
                >
                  <motion.span
                    animate={still ? undefined : { x: [0, 8, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <ArrowRight className="h-4 w-4" style={{ color: pack.accent }} />
                  </motion.span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em]">Touche ou glisse la bande</span>
                </button>
              )}
              <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">
                {price > 0
                  ? batchSize > 1
                    ? `${formatCredits(price)} / booster · total ${formatCredits(totalPrice)} · solde ${formatCredits(state.credits)}`
                    : `${formatCredits(price)} · solde ${formatCredits(state.credits)}`
                  : batchSize > 1
                    ? `Lot de ${batchSize} boosters · ${state.packs.available} ouverture${state.packs.available !== 1 ? 's' : ''} disponible${state.packs.available !== 1 ? 's' : ''}`
                    : `${state.packs.available} ouverture${state.packs.available !== 1 ? 's' : ''} disponible${state.packs.available !== 1 ? 's' : ''}`}
              </p>
            </motion.div>
          )}

          {phase === 'deal' && <DealStage pack={pack} cards={cards} still={still} />}

          {phase === 'reveal' && active && (
            <motion.div key="reveal" className="relative flex w-full max-w-[330px] flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="relative z-10 mb-3 flex w-full items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <span className="shrink-0 pr-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-white/30">Passer à</span>
                {firstEpicPlus >= 0 && (
                  <button
                    type="button"
                    onClick={jumpToEpic}
                    className="focus-ring inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] transition hover:border-white/30"
                    style={{
                      borderColor: `${RARITIES.epic.color}55`,
                      background: `${RARITIES.epic.color}18`,
                      color: RARITIES.epic.color,
                    }}
                    title="Passer directement aux cartes Épiques ou plus rares"
                    aria-label={`Passer à la première carte épique ou plus rare (${epicPlusCount})`}
                  >
                    Épique+ <span className="num text-white/45">{epicPlusCount}</span>
                  </button>
                )}
                {jumpTiers.map((tier) => {
                  const count = rarityCounts.get(tier) ?? 0;
                  const selected = active.rarity === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => jumpToRarity(tier)}
                      className={cx(
                        'focus-ring inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] transition',
                        selected
                          ? 'border-white/35 bg-white/10 text-white'
                          : 'border-white/10 bg-black/30 text-white/50 hover:border-white/25 hover:text-white/80',
                      )}
                      title={`Passer à la première carte ${RARITIES[tier].label}`}
                      aria-label={`Passer à la première carte ${RARITIES[tier].label} (${count})`}
                    >
                      {RARITIES[tier].label}
                      <span className="num text-white/35">{count}</span>
                    </button>
                  );
                })}
              </div>
              {flipped && <RevealBackdrop rarity={active.rarity} seed={active.id} particlesOff={particlesOff} flashOff={flashOff} still={still} />}
              {flipped && rarityAtLeast(active.rarity, 'legendary') && (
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
              {flipped && isBigPull(active) && !still && (
                <BigPullCelebration
                  card={active}
                  particlesOff={particlesOff}
                  flashOff={flashOff}
                />
              )}
              {flipped && isBigPull(active) && !still && (
                <>
                  <motion.div
                    className="pointer-events-none fixed inset-x-0 top-0 z-[13] h-[5.5vh] bg-black"
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    exit={{ scaleY: 0 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: 'top' }}
                    aria-hidden
                  />
                  <motion.div
                    className="pointer-events-none fixed inset-x-0 bottom-0 z-[13] h-[5.5vh] bg-black"
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    exit={{ scaleY: 0 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: 'bottom' }}
                    aria-hidden
                  />
                  <motion.div
                    className="pointer-events-none fixed inset-x-0 top-[calc(5.5vh+0.5rem)] z-[14] flex items-center justify-center gap-2"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.1 }}
                    aria-hidden
                  >
                    <span className="h-px w-8 bg-gradient-to-r from-transparent to-white/40" />
                    <span className="font-mono text-[8px] uppercase tracking-[0.38em] text-white/55">
                      {RARITIES[active.rarity].label} · signature
                    </span>
                    <span className="h-px w-8 bg-gradient-to-l from-transparent to-white/40" />
                  </motion.div>
                </>
              )}
              {flipped && !particlesOff && rarityAtLeast(active.rarity, 'mythic') && (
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

              {/* The revealed card is a strip of cards: moving on swipes the
                  current one off to the left while the next arrives from the right. */}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={`stage-${index}`}
                  className="flex w-full flex-col items-center"
                  initial={{ opacity: 0, y: -132, scale: 0.92, rotate: 1.5 }}
                  animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, x: -190, rotate: -8, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }}
                  transition={{ type: 'spring', stiffness: 210, damping: 25, mass: 0.9 }}
                >
                  <AnimatePresence mode="wait">
                    {!flipped ? (
                      <CardBackStage
                        key="back"
                        index={index}
                        total={cards.length}
                        accent={pack.accent}
                        onReveal={revealCard}
                        onRevealAll={revealAll}
                      />
                    ) : statsOpen ? (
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
                        {/* light and shockwave released by the turn-over */}
                        {!flashOff && (
                          <motion.span
                            className="pointer-events-none absolute left-1/2 top-[38%] -z-10 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                            style={{ background: `radial-gradient(circle, ${rarity.color}77, transparent 64%)` }}
                            initial={{ opacity: 0.9, scale: 0.5 }}
                            animate={{ opacity: 0, scale: 1.75 }}
                            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                            aria-hidden
                          />
                        )}
                        {!still && (
                          <motion.span
                            className="pointer-events-none absolute left-1/2 top-[38%] -z-10 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full border"
                            style={{ borderColor: `${rarity.color}bb` }}
                            initial={{ opacity: 0.85, scale: 0.35 }}
                            animate={{ opacity: 0, scale: 1.55 }}
                            transition={{ duration: 0.8, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                            aria-hidden
                          />
                        )}
                        <motion.div
                          className="focus-ring relative w-[228px] cursor-pointer sm:w-[252px]"
                          initial={cameraOff ? { opacity: 0 } : REVEAL_ENTRANCES[hashString(active.id) % REVEAL_ENTRANCES.length].initial}
                          animate={cameraOff ? { opacity: 1 } : REVEAL_ENTRANCES[hashString(active.id) % REVEAL_ENTRANCES.length].animate}
                          transition={{ type: 'spring', stiffness: 170, damping: 16, mass: 0.9 }}
                          style={{ transformPerspective: 1200, transformStyle: 'preserve-3d' }}
                          onClick={advance}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              advance();
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          aria-label={index + 1 >= cards.length ? 'Terminer et voir le résumé' : 'Passer à la carte suivante'}
                          title={index + 1 >= cards.length ? 'Toucher pour terminer' : 'Toucher pour passer à la suivante'}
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

                          {!still && (
                            <motion.div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
                              <motion.span
                                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                                initial={{ x: '-160%' }}
                                animate={{ x: '360%' }}
                                transition={{ duration: 0.9, delay: 0.45, ease: 'easeInOut' }}
                              />
                            </motion.div>
                          )}

                          {!still && rarityAtLeast(active.rarity, 'epic') && (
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

                        <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">
                          {index + 1 >= cards.length ? 'Touche la carte pour terminer' : 'Touche la carte pour passer à la suivante'}
                        </p>

                        <motion.div
                          className="mt-4 text-center"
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
                          {rarityAtLeast(active.rarity, 'legendary') && (
                            <button
                              type="button"
                              onClick={() => setStatsOpen(true)}
                              className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition hover:bg-white/[0.08]"
                              style={{
                                borderColor: `${RARITIES[active.rarity].color}55`,
                                background: `${RARITIES[active.rarity].color}14`,
                                color: RARITIES[active.rarity].color,
                              }}
                              aria-label={`Afficher la fiche ${RARITIES[active.rarity].label} de ${active.name}`}
                              title="Voir la fiche du pilote"
                            >
                              <Sparkles className="h-4 w-4" />
                            </button>
                          )}
                          <Button variant="secondary" size="md" onClick={revealAll} className="flex-1">
                            <Sparkles className="h-3.5 w-3.5" /> Tout révéler
                          </Button>
                          <Button variant="primary" size="md" onClick={advance} className="flex-1">
                            {index + 1 >= cards.length
                              ? 'Terminer'
                              : rarityAtLeast(active.rarity, 'legendary')
                                ? 'Suivante'
                                : 'Carte suivante'}
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                        <RevealProgress index={index} total={cards.length} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}

          {phase === 'summary' && (
            <motion.div
              key="summary"
              className="w-full max-w-3xl"
              initial={{ opacity: 0, y: 22, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="mb-4 flex flex-col items-center text-center">
                <span className="eyebrow">{packsOpened > 1 ? 'Boosters ouverts' : 'Booster ouvert'}</span>
                <h2 className="display mt-1 text-[26px] uppercase text-white">
                  {pack.name}
                  {packsOpened > 1 && <span className="text-white/50"> × {packsOpened}</span>}
                </h2>
                <p className="mt-1 text-[12px] text-muted">
                  {cards.length} cartes ajoutées à votre collection
                  {packsOpened > 1 && ` · ${packsOpened} boosters`} · valeur estimée{' '}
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

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
                {cards.map((card, i) => (
                  <motion.div
                    key={`${card.id}-sum-${i}`}
                    initial={{ opacity: 0, y: 20, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: Math.min(i * 0.04, 1.2), type: 'spring', stiffness: 260, damping: 24 }}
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
                    tearTriggeredRef.current = false;
                    tearProgress.set(0);
                    tearRef.current = 0;
                    clearTimers();
                    setTearing(false);
                    setFlipped(false);
                    setStatsOpen(false);
                    setCards([]);
                    setIndex(0);
                    setPacksOpened(0);
                    setBatchSize(1);
                    setPhase('pack');
                  }}
                  disabled={!canOpenSingle}
                  className="w-full sm:w-auto"
                >
                  <Package className="h-4 w-4" />
                  {price > 0 ? (
                    canOpenSingle ? `Un autre ${pack.name.replace(/^Booster\s+/i, '')} · ${formatCredits(price)}` : 'Crédits insuffisants'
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
              {!canOpenSingle && (
                <p className="mt-4 text-center text-[11px] text-white/40">
                  {price > 0
                    ? `Il manque ${formatCredits(Math.max(0, price - state.credits))} pour un autre ${pack.name.replace(/^Booster\s+/i, '')}.`
                    : "Plus d'ouverture disponible. Le compteur continue : 1 booster toutes les 5 minutes (max 20)."}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

/**
 * Face-down card stage. The card starts hidden, with the rest of the pack
 * stacked behind it; the player turns it over themselves.
 */
function CardBackStage({
  index,
  total,
  accent,
  onReveal,
  onRevealAll,
}: {
  index: number;
  total: number;
  accent: string;
  onReveal: () => void;
  onRevealAll: () => void;
}) {
  const reduce = useReducedMotion();
  const remaining = Math.min(4, Math.max(0, total - index - 1));
  return (
    <motion.div
      key="back-stage"
      className="flex w-full flex-col items-center"
      style={{ transformPerspective: 1200 }}
      initial={{ opacity: 0, y: 34, rotate: -4, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      // The back turns a full half-turn and hands over to the face.
      exit={{ opacity: 0, rotateY: 96, scale: 0.9, transition: { duration: 0.19, ease: [0.4, 0, 1, 1] } }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
    >
      <div className="relative w-[228px] sm:w-[252px]">
        {Array.from({ length: remaining }).map((_, i) => {
          const offset = remaining - i;
          return (
            <div
              key={offset}
              className="absolute inset-x-0 top-0 aspect-[300/415] rounded-[14px] border border-white/[0.06] bg-[#080a0f]"
              style={{
                transform: `translateY(${offset * 7}px) scale(${1 - offset * 0.018})`,
                opacity: 0.55 - offset * 0.12,
                boxShadow: '0 18px 40px -24px rgba(0,0,0,0.9)',
              }}
            />
          );
        })}
        <motion.button
          type="button"
          onClick={onReveal}
          className="focus-ring group relative block w-full rounded-[14px]"
          whileHover={reduce ? undefined : { y: -5, rotateZ: -0.4 }}
          whileTap={{ scale: 0.98 }}
          aria-label="Retourner la carte"
        >
          <CardBack accent={accent} />
          <span className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-white/10" />
        </motion.button>
      </div>

      <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.24em] text-white/40">
        Carte {index + 1} / {total}
      </p>
      <p className="mt-1.5 text-[12px] text-white/65">Touche la carte pour la retourner</p>
      <Button variant="primary" size="md" onClick={onReveal} className="mt-4 w-full max-w-[300px]">
        <RotateCw className="h-4 w-4" /> Retourner la carte
      </Button>
      <button
        type="button"
        onClick={onRevealAll}
        className="focus-ring mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#ffdc8a]/85 transition hover:bg-[#ffcc4d]/10 hover:text-[#ffdc8a] active:scale-[0.97]"
        title="Révéler les cartes restantes et aller au résumé"
      >
        <Sparkles className="h-3 w-3" /> Tout révéler
        <ChevronsRight className="h-3 w-3" />
      </button>
      <RevealProgress index={index} total={total} />
    </motion.div>
  );
}

/** Dots for a normal pull; a compact bar once a bulk opening has many cards. */
function RevealProgress({ index, total }: { index: number; total: number }) {
  if (total > 15) {
    return (
      <div className="mt-4 flex w-full max-w-[220px] items-center gap-2">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-white/60 transition-all duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
        <span className="num shrink-0 font-mono text-[8px] text-white/35">
          {index + 1}/{total}
        </span>
      </div>
    );
  }
  return (
    <div className="mt-4 flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cx(
            'h-1 rounded-full transition-all',
            i === index ? 'w-5 bg-white' : i < index ? 'w-1.5 bg-white/50' : 'w-1.5 bg-white/15',
          )}
        />
      ))}
    </div>
  );
}

function CardBack({ accent }: { accent: string }) {
  return (
    <div
      className="relative aspect-[300/415] w-full overflow-hidden rounded-[14px] border border-white/10 bg-[#07090e]"
      style={{
        boxShadow: `0 26px 70px -30px ${accent}66, inset 0 2px 0 rgba(255,255,255,0.06)`,
      }}
    >
      <div className="carbon absolute inset-0 opacity-60" />
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(120% 78% at 50% 0%, ${accent}2e, transparent 64%)` }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <div className="absolute inset-2.5 rounded-[9px] border border-white/[0.08]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 10px)' }}
      />
      <div className="absolute -left-1/4 top-[44%] h-12 w-[150%] -rotate-[22deg] bg-racing/15" />

      <div className="relative flex h-full flex-col items-center justify-between px-5 py-6 text-center">
        <p className="font-mono text-[8px] uppercase tracking-[0.34em] text-white/35">F1 Legends · Collector</p>
        <div className="flex flex-col items-center">
          <div
            className="relative flex h-[74px] w-[74px] items-center justify-center rounded-full border border-white/15"
            style={{
              background: `radial-gradient(circle at 35% 30%, ${accent}33, rgba(255,255,255,0.02))`,
              boxShadow: `0 0 30px -10px ${accent}`,
            }}
          >
            <svg viewBox="0 0 24 24" fill="#fff" className="h-9 w-9 opacity-90" aria-hidden>
              <path d="M2.2 16.1c.2-.7.9-1.2 1.7-1.2h2.4c.6 0 1.2.2 1.7.5l2.3 1.5c.4.3.9.4 1.4.4h4.6c1.8 0 3.4.9 4.4 2.3l.6.9h-4.3c-1.1 0-2.2-.4-3-1.2l-1.3-1.3c-.5-.5-1.1-.8-1.8-.8H9.2c-.9 0-1.7-.4-2.3-1L4.6 15H3.4l-1.2 1.1zM13.4 8.5l2.2 2.9h6.1l-1.5-2.9h-6.8z" />
            </svg>
            <span className="absolute inset-1 rounded-full border border-white/10" />
          </div>
          <p className="display mt-4 text-[21px] uppercase leading-none text-white">Legends</p>
          <p className="mt-1 font-mono text-[7.5px] uppercase tracking-[0.28em] text-white/40">Édition scellée</p>
        </div>
        <div className="w-full">
          <div className="mx-auto h-[3px] w-12 rounded-full" style={{ background: accent }} />
          <p className="mt-2 font-mono text-[7px] uppercase tracking-[0.24em] text-white/30">Série collector</p>
        </div>
      </div>

      <div className="pack-holo pointer-events-none absolute inset-0 opacity-25" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
      <div className="pointer-events-none absolute inset-0 rounded-[14px] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" />
    </div>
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
function RevealBackdrop({
  rarity,
  seed,
  particlesOff = false,
  flashOff = false,
  still = false,
}: {
  rarity: string;
  seed: string;
  particlesOff?: boolean;
  flashOff?: boolean;
  still?: boolean;
}) {
  const config = RARITIES[rarity as keyof typeof RARITIES];
  const order = config.order;
  const particles = useMemo(() => {
    if (particlesOff) return [];
    const rng = seededRandom(hashString(seed));
    return Array.from({ length: 12 + order * 3 }).map(() => ({
      angle: rng() * Math.PI * 2,
      distance: 100 + rng() * 260,
      size: 1 + rng() * 3,
      delay: rng() * 0.9,
      duration: 1.5 + rng() * 1.8,
    }));
  }, [seed, order, particlesOff]);

  const intense = config.order >= 4;
  const iconic = rarity === 'iconic';
  const mythic = rarity === 'mythic';

  if (still) {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div
          className="absolute h-[360px] w-[360px] rounded-full opacity-45"
          style={{ background: `radial-gradient(circle, ${config.color}44 0%, transparent 64%)` }}
        />
        <div className="absolute flex items-center gap-1" style={{ top: '16%' }}>
          <Sparkles className="h-3 w-3" style={{ color: config.color }} />
          <span className="font-mono text-[9px] uppercase tracking-[0.3em]" style={{ color: config.color }}>
            {config.label}
          </span>
        </div>
      </div>
    );
  }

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
      {mythic && !flashOff && (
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

/**
 * Dealer stage: the torn pack is flicked open and the cards are dealt out of
 * it in one fast, even rhythm, landing face down in a fan on the table.
 */
function DealStage({ pack, cards, still }: { pack: PackConfig; cards: CardDef[]; still: boolean }) {
  const dealt = useMemo(() => cards.slice(0, DEAL_MAX), [cards]);
  const count = dealt.length;
  const step = count > 1 ? Math.min(56, 208 / (count - 1)) : 0;
  const center = (count - 1) / 2;
  const [landed, setLanded] = useState(still ? count : 0);

  useEffect(() => {
    if (still) {
      setLanded(count);
      return;
    }
    const ids = dealt.map((_, i) =>
      window.setTimeout(() => {
        setLanded(i + 1);
        playDeal(i);
      }, 90 + i * DEAL_CADENCE),
    );
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [dealt, still]);

  return (
    <motion.div
      key="deal"
      className="absolute inset-x-0 top-20 mx-auto h-[440px] w-full max-w-[340px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      {/* light escaping the opened wrapper */}
      {!still && (
        <motion.div
          className="pointer-events-none absolute bottom-[15%] left-1/2 h-[260px] w-[300px] -translate-x-1/2 rounded-full"
          style={{ background: `radial-gradient(circle, ${pack.accent}3d, transparent 70%)` }}
          animate={{ opacity: [0.5, 0.9, 0.55] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* the pack waits at the bottom and hands its cards upwards */}
      <div className="absolute bottom-9 left-1/2 w-[150px] -translate-x-1/2">
        <motion.div
          initial={still ? undefined : { opacity: 0, y: 26, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 190, damping: 24 }}
        >
          <motion.div
            animate={still ? undefined : { rotate: [-1.6, 1.6, -1.6], y: [0, -3, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <PackArt pack={pack} size="lg" glowing glowColor={pack.accent} live />
            {/* torn mouth the cards come out of */}
            <div className="pointer-events-none absolute inset-x-[3%] top-[2.5%] h-[8%] overflow-hidden rounded-[2px] bg-[#05060a] shadow-[inset_0_3px_8px_rgba(0,0,0,0.95)]">
              <motion.div
                className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
                style={{
                  background: `linear-gradient(90deg, transparent, ${pack.accent}, #ffffff, ${pack.accent}, transparent)`,
                }}
                animate={still ? { opacity: 0.6 } : { opacity: [0.45, 1, 0.5] }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* the fan, face down, dealt upwards out of the pack */}
      <div className="absolute inset-x-0 top-0 h-[133px]">
        {dealt.map((card, i) => {
          const offsetX = (i - center) * step;
          const rotation = (i - center) * 4.2;
          const tilt = i % 2 === 1 ? 9 : -9;
          const delay = still ? 0 : 0.09 + i * (DEAL_CADENCE / 1000);
          return (
            <div
              key={`dealt-${card.id}-${i}`}
              className="absolute bottom-0 left-1/2"
              style={{
                marginLeft: -48 + offsetX,
                zIndex: i + 1,
                transform: `rotate(${rotation}deg) translateY(${Math.abs(i - center) * 4}px)`,
              }}
            >
              <motion.div
                className="relative h-[133px] w-[96px]"
                initial={
                  still ? { opacity: 0 } : { x: -offsetX * 0.35, y: 176, rotate: tilt, scale: 0.56, opacity: 0 }
                }
                animate={
                  still
                    ? { opacity: 1 }
                    : {
                        x: [-offsetX * 0.35, 0, 0],
                        y: [176, -14, 0],
                        rotate: [tilt, -tilt * 0.3, 0],
                        scale: [0.56, 1.07, 1],
                        opacity: [0, 1, 1],
                      }
                }
                transition={
                  still
                    ? { duration: 0.2 }
                    : { duration: DEAL_FLIGHT, delay, times: [0, 0.62, 1], ease: [0.2, 0.86, 0.26, 1] }
                }
              >
                <DealtCard accent={pack.accent} />
                {!still && (
                  <motion.span
                    className="pointer-events-none absolute -inset-1 rounded-[9px]"
                    style={{ boxShadow: `0 0 22px 2px ${pack.accent}66` }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0.85, 0] }}
                    transition={{ duration: 0.32, delay: delay + DEAL_FLIGHT * 0.74, ease: 'easeOut' }}
                  />
                )}
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* deal counter */}
      <div className="absolute inset-x-0 bottom-0.5 flex flex-col items-center gap-1">
        <div className="flex items-center gap-1">
          {dealt.map((card, i) => (
            <span
              key={`tick-${card.id}-${i}`}
              className={cx(
                'h-1 rounded-full transition-all duration-150',
                i < landed ? 'w-4 bg-white/80' : 'w-1.5 bg-white/15',
              )}
            />
          ))}
        </div>
        <p className="font-mono text-[8.5px] uppercase tracking-[0.28em] text-white/35">
          Distribution {landed}/{count}
        </p>
      </div>
    </motion.div>
  );
}

/** Face of a card that just landed on the table, before it is turned over. */
function DealtCard({ accent }: { accent: string }) {
  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-[7px] border border-white/15 bg-[#07090e]"
      style={{ boxShadow: `0 18px 26px -14px #000, 0 0 24px -14px ${accent}` }}
    >
      <div className="carbon absolute inset-0 opacity-60" />
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(120% 80% at 50% 0%, ${accent}33, transparent 62%)` }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <div className="absolute inset-[5px] rounded-[4px] border border-white/10" />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="display text-[18px] uppercase leading-none text-white/80">F1</span>
      </div>
      <span className="absolute inset-x-0 bottom-[5px] text-center font-mono text-[4.5px] uppercase tracking-[0.22em] text-white/30">
        Legends
      </span>
    </div>
  );
}

/**
 * The dopamine hit for legendary, mythic and iconic pulls: white flash,
 * coloured shockwave, particle burst from the card and a headline that slams
 * in before clearing itself. Purely decorative — tapping the card always wins.
 */
function BigPullCelebration({
  card,
  particlesOff,
  flashOff,
}: {
  card: CardDef;
  particlesOff: boolean;
  flashOff: boolean;
}) {
  const rarity = RARITIES[card.rarity];
  const palette = useMemo(() => {
    const rng = seededRandom(hashString(`${card.id}-burst`));
    return Array.from({ length: 30 }).map(() => {
      const angle = rng() * Math.PI * 2;
      const distance = 110 + rng() * 240;
      return {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance * 0.72,
        size: 2 + rng() * 4,
        delay: 0.05 + rng() * 0.18,
        duration: 0.85 + rng() * 0.7,
        white: rng() > 0.55,
      };
    });
  }, [card.id]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[14] overflow-hidden" aria-hidden>
      {!flashOff && (
        <motion.div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 42%, #ffffff 0%, ${rarity.color}66 26%, transparent 62%)`,
          }}
          initial={{ opacity: 0.82 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      )}

      <div className="absolute left-1/2 top-[32%] -translate-x-1/2">
        <motion.span
          className="block h-[220px] w-[220px] rounded-full border-2"
          style={{ borderColor: `${rarity.color}cc`, boxShadow: `inset 0 0 40px ${rarity.color}88` }}
          initial={{ opacity: 0.9, scale: 0.15 }}
          animate={{ opacity: 0, scale: 2.4 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      {/* a second and third ring carry the hit further out without covering the card */}
      <div className="absolute left-1/2 top-[32%] -translate-x-1/2">
        <motion.span
          className="block h-[260px] w-[260px] rounded-full border"
          style={{ borderColor: `${rarity.color}66` }}
          initial={{ opacity: 0.7, scale: 0.2 }}
          animate={{ opacity: 0, scale: 3.1 }}
          transition={{ duration: 1.05, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.span
          className="absolute inset-0 block h-[260px] w-[260px] rounded-full border-2 border-white/60"
          initial={{ opacity: 0.6, scale: 0.1 }}
          animate={{ opacity: 0, scale: 2.1 }}
          transition={{ duration: 0.8, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      {!particlesOff && (
        <div className="absolute left-1/2 top-[42%]">
          {palette.map((particle, i) => (
            <motion.span
              key={i}
              className="absolute block rounded-full"
              style={{
                width: particle.size,
                height: particle.size,
                background: particle.white ? '#ffffff' : rarity.color,
                boxShadow: `0 0 ${particle.size * 2}px ${particle.white ? '#ffffff' : rarity.color}`,
              }}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
              animate={{ opacity: 0, x: particle.x, y: particle.y, scale: 1.2 }}
              transition={{ duration: particle.duration, delay: particle.delay, ease: 'easeOut' }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
