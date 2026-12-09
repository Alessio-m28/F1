import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useAnimationControls,
  useMotionValue,
  useReducedMotion,
  useSpring,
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
import {
  EDITIONS,
  RARITIES,
  RARITY_ORDER,
  byRarityAsc,
  byRarityDesc,
  rarityAtLeast,
} from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import { useGame } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { gameStore } from '../services/game';
import { buildMarketContext, priceOf } from '../services/economy';
import { formatCredits, hashString, seededRandom } from '../utils/format';
import {
  ensureBoosterAudio,
  getBoosterVolume,
  isBoosterSoundOn,
  playCharge,
  playDeal,
  playFlip,
  playPop,
  playRaritySignature,
  playReveal,
  playRip,
  playSealSnap,
  playTearStart,
  playTearTick,
  setBoosterSoundOn,
  setBoosterVolume,
} from '../utils/audio';
import { CardArt, preloadCardArt } from './CardArt';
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
const DEAL_CADENCE = 95;
const DEAL_FLIGHT = 0.36;

/** Drag fraction that snaps the seal and lets the wrapper open on its own. */
const SEAL_THRESHOLD = 0.52;

/** The printed strip is drawn as a ribbon so that it can bend. */
const STRIP_W = 300;
const STRIP_H = 44;
/** X positions of the three grip bars printed on the red tab. */
const TAB_BARS = [13, 19, 25];

/** Centreline of the strip at x. The free (left) end sags as the pull grows. */
function stripCurve(x: number, pull: number): number {
  const t = Math.min(1, Math.max(0, x / STRIP_W));
  const sag = 52 * Math.min(1, Math.max(0, pull));
  return STRIP_H / 2 + sag * Math.pow(1 - t, 1.5);
}

/** Slope of the strip at x, in degrees. */
function stripTilt(x: number, pull: number): number {
  const h = 6;
  const left = Math.max(0, x - h);
  const right = Math.min(STRIP_W, x + h);
  return (Math.atan2(stripCurve(right, pull) - stripCurve(left, pull), right - left) * 180) / Math.PI;
}

/** One printed edge of the strip, as a polyline that follows the bend. */
function stripEdge(pull: number, offset: number): string {
  const steps = 24;
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const x = (STRIP_W * i) / steps;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(stripCurve(x, pull) + offset).toFixed(2)}`;
  }
  return d;
}

/** A slice of the strip, from x0 to x1 (the red pull tab). */
function stripSegment(pull: number, x0: number, x1: number): string {
  const steps = 8;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = stripCurve(x, pull);
    top.push(`${x.toFixed(1)} ${(y - STRIP_H / 2).toFixed(2)}`);
    bottom.push(`${x.toFixed(1)} ${(y + STRIP_H / 2).toFixed(2)}`);
  }
  return `M${top.join('L')}L${bottom.reverse().join('L')}Z`;
}

/** The whole strip, with its torn free end, as a closed path. */
function stripBand(pull: number): string {
  const half = STRIP_H / 2;
  const steps = 24;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = (STRIP_W * i) / steps;
    const y = stripCurve(x, pull);
    top.push(`${x.toFixed(1)} ${(y - half).toFixed(2)}`);
    bottom.push(`${x.toFixed(1)} ${(y + half).toFixed(2)}`);
  }
  const cy = stripCurve(0, pull);
  const teeth: string[] = [];
  for (let i = 0; i <= 6; i += 1) {
    const y = cy + half - (STRIP_H * i) / 6;
    teeth.push(`${i % 2 === 0 ? 0 : 5} ${y.toFixed(2)}`);
  }
  return `M${top.join('L')}L${bottom.reverse().join('L')}L${teeth.join('L')}Z`;
}

/** Places a printed mark on the bent strip at x. */
function stripTransform(x: number, pull: number): string {
  const dy = stripCurve(x, pull) - STRIP_H / 2;
  return `translate(0 ${dy.toFixed(2)}) rotate(${stripTilt(x, pull).toFixed(2)} ${x} ${STRIP_H / 2})`;
}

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
  const metalStops =
    pack.id === 'ultra' ? ['#3d3018', '#1e170a', '#4d3b15'] : ['#f4f7fb', '#cfd6e0', '#8d95a2'];
  const stripUid = useId().replace(/:/g, '');
  const stripInk = pack.id === 'ultra' ? 'rgba(255,241,198,0.82)' : 'rgba(23,20,15,0.45)';
  const stripDot = pack.id === 'ultra' ? 'rgba(255,241,198,0.5)' : 'rgba(23,20,15,0.3)';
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
  // Only one face is visible at a time. This stops the two printed sides from
  // fighting for the same pixels at the middle of the turn.
  const [faceUp, setFaceUp] = useState(false);
  // The card face appears first; its glow, particles and shine mount one beat
  // later so the flip itself never shares a frame with a layer explosion.
  const [revealFx, setRevealFx] = useState(false);

  useEffect(() => {
    if (!flipped) {
      setRevealFx(false);
      setFaceUp(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setRevealFx(true), 220);
    return () => window.clearTimeout(timer);
  }, [flipped, index]);
  const [charging, setCharging] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [sealBroken, setSealBroken] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isBoosterSoundOn());
  const [soundPanel, setSoundPanel] = useState(false);
  const [volumePct, setVolumePct] = useState(() => Math.round(getBoosterVolume() * 100));
  const timers = useRef<number[]>([]);
  const openingRef = useRef(false);
  const tearProgress = useMotionValue(0);
  // The strip stays on the pack while it bends, then shoots out when the seal
  // snaps: the slide is slow at first and accelerates after the half-pull.
  const stripX = useTransform(tearProgress, (value) => `${Math.min(112, Math.max(0, value) ** 1.9 * 112)}%`);
  // Only a light tilt: the bend itself must stay readable, so a strong rotation
  // would straighten the curve again.
  const stripRotate = useTransform(tearProgress, [0, 1], [0, -2]);
  const stripOpacity = useTransform(tearProgress, [0, 0.55, 0.9, 1], [1, 1, 0.45, 0]);
  const lightLeak = useTransform(tearProgress, [0, 0.25, 0.85, 1], [0, 0.55, 1, 0.75]);
  // The pack reacts to the pull: it tips, lifts and squashes while the strip
  // runs out, and the gap inside it grows.
  const packTilt = useTransform(
    tearProgress,
    (p) => -2.6 * p + Math.sin(p * Math.PI * 3) * Math.min(1.8, p * 3.5),
  );
  const packLift = useTransform(tearProgress, [0, 1], [0, -14]);
  const packSquash = useTransform(tearProgress, [0, 0.6, 1], [1, 1.03, 0.985]);
  const stripLift = useTransform(tearProgress, [0, 1], [0, -3]);
  const slitGrow = useTransform(tearProgress, [0, 1], [0.7, 1.15]);
  const gripRing = useTransform(tearProgress, [0, 1], [1, 0]);
  const gaugeWidth = useTransform(tearProgress, [0, 1], ['0%', '100%']);
  const hintFade = useTransform(tearProgress, [0, 0.08], [1, 0]);
  // The printed words ride on the bent strip: they drop and tilt with it.
  const stripTextY = useTransform(tearProgress, (p) => stripCurve(STRIP_W * 0.19, p) - STRIP_H / 2);
  const stripTextTilt = useTransform(tearProgress, (p) => stripTilt(STRIP_W * 0.19, p));
  const stripArrowY = useTransform(tearProgress, (p) => stripCurve(STRIP_W * 0.94, p) - STRIP_H / 2);
  const stripArrowTilt = useTransform(tearProgress, (p) => stripTilt(STRIP_W * 0.94, p));
  // Pull-driven light and material: a reflection crosses the foil, the top band
  // creases and the wrapper leans back while the strip is dragged.
  const specularX = useTransform(tearProgress, [0, 1], ['-70%', '250%']);
  const specularOpacity = useTransform(tearProgress, [0, 0.2, 0.65, 1], [0, 0.55, 0.32, 0]);
  const lipOpacity = useTransform(tearProgress, [0, 0.14, 1], [0, 0.55, 1]);
  const creaseOpacity = useTransform(tearProgress, [0, 0.2, 1], [0, 0.25, 0.7]);
  const creaseSpread = useTransform(tearProgress, [0, 1], [0.25, 1]);
  const shadowScale = useTransform(tearProgress, [0, 1], [1, 0.82]);
  const shadowX = useTransform(tearProgress, [0, 1], [0, 12]);
  const shadowOpacity = useTransform(tearProgress, [0, 1], [0.5, 0.3]);
  // Pointer depth: the light in the room and the revealed card follow the cursor.
  const sceneLightX = useSpring(0, { stiffness: 90, damping: 22 });
  const sceneLightY = useSpring(0, { stiffness: 90, damping: 22 });
  const cardTiltX = useSpring(0, { stiffness: 210, damping: 24 });
  const cardTiltY = useSpring(0, { stiffness: 210, damping: 24 });
  const cardGlareX = useSpring(0, { stiffness: 150, damping: 26 });
  const cardGlareY = useSpring(0, { stiffness: 150, damping: 26 });
  const actionLockRef = useRef(0);
  const stripBandRef = useRef<SVGPathElement>(null);
  const stripClipRef = useRef<SVGPathElement>(null);
  const stripShadowRef = useRef<SVGPathElement>(null);
  const stripTopRef = useRef<SVGPathElement>(null);
  const stripBottomRef = useRef<SVGPathElement>(null);
  const stripCenterRef = useRef<SVGPathElement>(null);
  const stripTabRef = useRef<SVGPathElement>(null);
  const stripShadeRef = useRef<SVGRectElement>(null);
  const stripBarsRef = useRef<(SVGGElement | null)[]>([]);
  const stripDiamondsRef = useRef<(SVGGElement | null)[]>([]);
  const stripCurlRef = useRef<SVGPathElement>(null);
  const stripCurlEdgeRef = useRef<SVGPathElement>(null);
  const tearRef = useRef(0);
  const tearTickedRef = useRef(false);
  const lastTickRef = useRef(0);
  const tearDragRef = useRef<{ startX: number; width: number; moved: boolean } | null>(null);
  const tearTriggeredRef = useRef(false);
  const screenShake = useAnimationControls();
  const packShake = useAnimationControls();
  const reduce = useReducedMotion();
  const { prefs } = usePrefs();
  const still = Boolean(reduce || prefs.reduceMotion);
  const particlesOff = still || prefs.reduceParticles;
  const flashOff = still || prefs.reduceFlash;
  const [compact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches,
  );

  const vibrate = (pattern: number | number[]) => {
    if (!still && 'vibrate' in navigator) navigator.vibrate(pattern);
  };

  /** Blocks the second event of a double tap from firing the same action twice. */
  const allowAction = (windowMs = 120) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - actionLockRef.current < windowMs) return false;
    actionLockRef.current = now;
    return true;
  };

  const onSceneMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType === 'touch') return;
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    sceneLightX.set(x * 30);
    sceneLightY.set(y * 22);
  };

  const resetScene = () => {
    sceneLightX.set(0);
    sceneLightY.set(0);
  };

  /** Desktop only: the face-up card leans toward the cursor and its light follows. */
  const tiltCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!flipped || still || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    cardTiltY.set(x * 12);
    cardTiltX.set(-y * 9);
    cardGlareX.set(x * 70);
    cardGlareY.set(y * 55);
  };

  const untiltCard = () => {
    cardTiltX.set(0);
    cardTiltY.set(0);
    cardGlareX.set(0);
    cardGlareY.set(0);
  };

  useEffect(() => {
    if (!flipped) untiltCard();
    // The springs are stable for the life of the ceremony.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped]);

  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const totalValue = useMemo(() => cards.reduce((sum, card) => sum + priceOf(card, ctx), 0), [cards, ctx]);
  const active = cards[index];
  const rarity = active ? RARITIES[active.rarity] : RARITIES.common;
  const activeOrder = active ? RARITIES[active.rarity].order : 0;
  /** Colour leaking from under the face-down card: rarity from Rare upwards. */
  const chargeGlow = activeOrder >= 2 ? rarity.color : pack.accent;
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

  // Redraw the ribbon on every change of the pull. Direct attribute writes keep
  // the bend smooth without a React render, and one requestAnimationFrame caps
  // the work at one redraw per image, even when the finger sends events faster.
  useEffect(() => {
    let frame = 0;
    let latest = tearProgress.get();
    const draw = (pull: number) => {
      const p = Math.min(1, Math.max(0, pull));
      // Past 90 % the strip is almost transparent and already leaving: stop
      // rebuilding its paths so the burst gets the frame budget.
      if (p >= 0.9) return;
      const band = stripBand(p);
      stripBandRef.current?.setAttribute('d', band);
      stripClipRef.current?.setAttribute('d', band);
      stripShadowRef.current?.setAttribute('d', band);
      stripTopRef.current?.setAttribute('d', stripEdge(p, -STRIP_H / 2 + 0.5));
      stripBottomRef.current?.setAttribute('d', stripEdge(p, STRIP_H / 2 - 0.5));
      stripCenterRef.current?.setAttribute('d', stripEdge(p, 0));
      stripTabRef.current?.setAttribute('d', stripSegment(p, -4, STRIP_W * 0.13));
      stripShadeRef.current?.setAttribute('opacity', (p * 0.9).toFixed(2));
      stripBarsRef.current.forEach((node, i) => {
        node?.setAttribute('transform', stripTransform(TAB_BARS[i], p));
      });
      stripDiamondsRef.current.forEach((node, i) => {
        node?.setAttribute('transform', stripTransform(STRIP_W * (0.44 + i * 0.06), p));
      });
      // The free end rolls under itself: a crescent that grows with the pull.
      const curl = 12 * p + 20 * p * p;
      if (curl > 0.1) {
        const cy = stripCurve(0, p);
        const top = cy - STRIP_H / 2;
        const bottom = cy + STRIP_H / 2;
        const curve = `Q${curl.toFixed(1)} ${cy.toFixed(2)} 0 ${bottom.toFixed(2)}`;
        stripCurlRef.current?.setAttribute('d', `M0 ${top.toFixed(2)}${curve}Z`);
        stripCurlRef.current?.setAttribute('opacity', (0.5 + p * 0.4).toFixed(2));
        stripCurlEdgeRef.current?.setAttribute('d', `M0 ${top.toFixed(2)}${curve}`);
      } else {
        stripCurlRef.current?.setAttribute('d', '');
        stripCurlEdgeRef.current?.setAttribute('d', '');
      }
    };
    const sync = (pull: number) => {
      latest = pull;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        draw(latest);
      });
    };
    draw(latest);
    const stop = tearProgress.on('change', sync);
    return () => {
      stop();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [tearProgress]);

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
      setSealBroken(false);
      lastTickRef.current = 0;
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
      setSealBroken(false);
      lastTickRef.current = 0;
      animate(tearProgress, 0, { duration: 0.2 });
      tearRef.current = 0;
      push({ tone: 'error', title: 'Ouverture impossible', description: result.error });
      return;
    }
    // Reveal order stays common → iconic (the crescendo the animation is
    // written for); the summary re-sorts rarest-first through the shared
    // rarity order.
    const drawn = [...result.data.cards].sort(
      (a, b) => byRarityAsc(a, b) || a.baseValue - b.baseValue || a.name.localeCompare(b.name, 'fr'),
    );
    setCards(drawn);
    // A five-card pack shows one face at a time: warm every photo now so a
    // later turn never waits on the network or on a decode.
    preloadCardArt(drawn);
    setPacksOpened(result.data.packsOpened);
    setBatchSize(result.data.packsOpened);
    setIndex(0);
    setFlipped(false);
    setCharging(false);
    setStatsOpen(false);
    setPhase('deal');
    clearTimers();
    vibrate([22, 40, 30, 40, 60]);
    const dealt = Math.min(drawn.length, DEAL_MAX);
    // Leave the finished fan face down on screen long enough to read before
    // the first card is brought forward.
    const duration = still ? 240 : (dealt - 1) * DEAL_CADENCE + DEAL_FLIGHT * 1000 + 300;
    timers.current.push(window.setTimeout(() => setPhase('reveal'), duration));
  };

  /**
   * The seal gives way: sharp snap, haptic punch, the strip runs out of the
   * pack on its own and the wrapper bursts open.
   */
  const breakSeal = () => {
    if (tearTriggeredRef.current) return;
    tearTriggeredRef.current = true;
    ensureBoosterAudio();
    setSealBroken(true);
    playSealSnap();
    playRip();
    vibrate([0, 24, 40, 34]);
    if (!still) {
      // Shake the pack only: the whole stage is a heavy scroll container and
      // transforming it cost a frame on slow phones, right at the seal.
      void packShake.start({
        x: [0, -6, 5, -2, 0],
        y: [0, 4, -2, 1, 0],
        rotate: [0, -1.8, 1.2, 0],
        transition: { duration: 0.3, ease: 'easeOut' },
      });
    }
    animate(tearProgress, 1, {
      duration: still ? 0.05 : 0.3,
      ease: [0.3, 0.02, 0.16, 1],
    });
    timers.current.push(
      window.setTimeout(
        () => {
          tearRef.current = 1;
          playPop();
          start();
        },
        still ? 70 : 480,
      ),
    );
  };

  /** A tap (or the keyboard) pulls the strip halfway, then the seal snaps. */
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
    ensureBoosterAudio();
    setTearing(true);
    playTearStart();
    vibrate(10);
    animate(tearProgress, [0, 0.4], { duration: still ? 0.05 : 0.22, ease: 'easeOut' });
    timers.current.push(window.setTimeout(breakSeal, still ? 70 : 230));
  };

  const resetTear = () => {
    tearDragRef.current = null;
    if (tearTriggeredRef.current) return;
    setTearing(false);
    setSealBroken(false);
    lastTickRef.current = 0;
    tearTickedRef.current = false;
    tearRef.current = 0;
    animate(tearProgress, 0, { type: 'spring', stiffness: 380, damping: 28 });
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
    if (tearTriggeredRef.current) return;
    ensureBoosterAudio();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture is a nicety */
    }
    const rect = e.currentTarget.getBoundingClientRect();
    tearDragRef.current = { startX: e.clientX, width: Math.max(80, rect.width * 0.72), moved: false };
    lastTickRef.current = 0;
    tearTickedRef.current = false;
    playTearStart();
    setTearing(true);
  };

  const onTearMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = tearDragRef.current;
    if (!drag || tearTriggeredRef.current) return;
    const progress = Math.min(1, Math.max(0, (e.clientX - drag.startX) / drag.width));
    if (Math.abs(e.clientX - drag.startX) > 6) drag.moved = true;
    tearRef.current = progress;
    tearProgress.set(progress);
    // A crackle and a small tick every 7 % of the pull; they get sharper as
    // the seal gets closer to breaking.
    if (progress - lastTickRef.current >= 0.07) {
      lastTickRef.current = progress;
      playTearTick(progress);
      vibrate(progress >= SEAL_THRESHOLD - 0.1 ? 8 : 5);
    }
    if (progress >= SEAL_THRESHOLD) breakSeal();
  };

  const onTearUp = () => {
    const drag = tearDragRef.current;
    if (!drag) return;
    tearDragRef.current = null;
    if (tearTriggeredRef.current) return;
    setTearing(false);
    // A tap runs the whole ceremony; a drag that stops short springs back.
    if (!drag.moved) {
      tearToOpen();
      return;
    }
    tearTickedRef.current = false;
    lastTickRef.current = 0;
    tearRef.current = 0;
    setSealBroken(false);
    animate(tearProgress, 0, { type: 'spring', stiffness: 380, damping: 28 });
  };

  /**
   * The card face arrives: flip sound, haptics, rarity chime, coin tick and a
   * camera hit on Epic and above. Separated from the tap so the charge-up can
   * play first.
   */
  const landCard = (card: CardDef) => {
    setCharging(false);
    setFlipped(true);
    playFlip();
    vibrate(RARITY_HAPTICS[card.rarity] ?? 12);
    const order = RARITIES[card.rarity].order;
    const big = isBigPull(card);
    timers.current.push(window.setTimeout(() => playReveal(order), big ? 420 : 120));
    timers.current.push(window.setTimeout(() => playRaritySignature(order), big ? 520 : 400));
    if (order >= 5 && !still) {
      const mag = 0.6;
      timers.current.push(
        window.setTimeout(() => {
          // Wait for the card to land: shaking the stage while the 3D face is
          // still turning made the face flicker to black on some phones.
          void screenShake.start({
            x: [0, -10 * mag, 9 * mag, -7 * mag, 4 * mag, -2 * mag, 0],
            y: [0, 5 * mag, -4 * mag, 3 * mag, -2 * mag, 1 * mag, 0],
            transition: { duration: 0.52, ease: [0.36, 0.07, 0.19, 0.97] },
          });
        }, order >= 4 ? 460 : 240),
      );
    }
  };

  /**
   * A tap charges the card first: it trembles, its glow builds and a riser
   * plays. Rarer cards charge longer, so the wait itself gives them away.
   */
  const revealCard = () => {
    if (!active || flipped || charging) return;
    if (!allowAction(110)) return;
    ensureBoosterAudio();
    setStatsOpen(false);
    if (still) {
      landCard(active);
      return;
    }
    const order = RARITIES[active.rarity].order;
    // Suspense is kept for the rare pulls only, and it is short: a long wait on
    // every common card was slowing the whole opening down.
    if (order < 4) {
      landCard(active);
      return;
    }
    setCharging(true);
    playCharge(order);
    vibrate([10, 26, 14]);
    timers.current.push(window.setTimeout(() => landCard(active), order >= 5 ? 220 : 170));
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
    setRevealFx(false);
    setCharging(false);
    setPhase('summary');
  };

  const advance = () => {
    if (!flipped) {
      revealCard();
      return;
    }
    if (!allowAction(130)) return;
    if (index + 1 >= cards.length) {
      setStatsOpen(false);
      setCharging(false);
      setPhase('summary');
    } else {
      setStatsOpen(false);
      setFlipped(false);
      setRevealFx(false);
      setCharging(false);
      setIndex(index + 1);
    }
  };

  const jumpToIndex = (target: number) => {
    if (target < 0 || target === index) return;
    setStatsOpen(false);
    setFlipped(false);
    setRevealFx(false);
    setCharging(false);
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
      className="ceremony fixed inset-0 z-[90] overflow-hidden bg-[#04050a]/97"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      onPointerMove={onSceneMove}
      onPointerLeave={resetScene}
    >
      {/* ambient light that follows the cursor */}
      <motion.div className="pointer-events-none absolute left-1/2 top-1/2" style={{ x: sceneLightX, y: sceneLightY }}>
        <div
          className="h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 transition-colors duration-700"
          style={{
            background: `radial-gradient(circle, ${ambientColor}2e 0%, ${ambientColor}12 40%, transparent 68%)`,
          }}
        />
      </motion.div>
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{ background: 'radial-gradient(120% 92% at 50% 42%, transparent 52%, rgba(0,0,0,0.5) 100%)' }}
      />
      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex items-center gap-2 sm:right-4 sm:top-4">
        <div className="relative">
          <button
            onClick={() => setSoundPanel((open) => !open)}
            className="focus-ring flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black/40 text-white/60 transition hover:text-white"
            aria-label="Réglage du son du booster"
            aria-pressed={soundOn}
            aria-expanded={soundPanel}
            title={soundOn ? 'Sons du booster : activés' : 'Sons du booster : coupés'}
          >
            {soundOn && volumePct > 0 ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <AnimatePresence>
            {soundPanel && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-40 cursor-default"
                  aria-label="Fermer le réglage du son"
                  onClick={() => setSoundPanel(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-12 z-50 w-[198px] rounded-xl border border-white/10 bg-[#0b0d12] p-3 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.92)]"
                  role="dialog"
                  aria-label="Réglage du son du booster"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-white/45">Sons du booster</span>
                    <button
                      type="button"
                      onClick={toggleSound}
                      className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-white/70 transition hover:border-white/30"
                      aria-pressed={soundOn}
                    >
                      {soundOn ? 'Actifs' : 'Coupés'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={volumePct}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setVolumePct(next);
                      setBoosterVolume(next / 100);
                    }}
                    className="mt-3 h-1 w-full cursor-pointer accent-[#e10600]"
                    aria-label="Volume des sons du booster"
                  />
                  <div className="mt-1 flex items-center justify-between font-mono text-[8px] text-white/35">
                    <span>Volume</span>
                    <span className="num text-white/60">{volumePct} %</span>
                  </div>
                  <p className="mt-2 text-[10px] leading-snug text-white/35">Le son reste coupé sur téléphone si le mode silencieux est actif.</p>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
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
              exit={
                still
                  ? { opacity: 0 }
                  : {
                      // The wrapper drops and shrinks toward the spot where the
                      // dealer pack waits, so the two phases read as one object.
                      opacity: 0,
                      scale: 0.52,
                      rotate: -1.5,
                      y: 52,
                      transition: { duration: 0.26, ease: [0.4, 0, 0.7, 1] },
                    }
              }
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
                animate={{ y: tearing ? 0 : [0, -6, 0] }}
                transition={{ y: tearing ? { duration: 0.2 } : { duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
              >
                <motion.div
                  className="pointer-events-none absolute -bottom-3 left-1/2 z-0 h-5 w-[230px] -translate-x-1/2 rounded-[50%]"
                  style={{
                    x: shadowX,
                    scaleX: shadowScale,
                    opacity: shadowOpacity,
                    background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.9), transparent 70%)',
                  }}
                />
                <motion.div animate={packShake} initial={false}>
                  <motion.div
                    className="relative"
                    style={{ rotate: packTilt, y: packLift, scale: packSquash }}
                  >
                  <div className="relative overflow-hidden rounded-[11px]">
                    <PackArt pack={pack} size="lg" glowing interactive live />
                    {/* reflection crossing the foil as the strip is pulled */}
                    <motion.div
                      className="pointer-events-none absolute inset-y-0 z-[32] w-[42%]"
                      style={{
                        x: specularX,
                        opacity: specularOpacity,
                        skewX: -10,
                        background:
                          'linear-gradient(102deg, transparent 16%, rgba(255,255,255,0.26) 48%, rgba(255,255,255,0.05) 62%, transparent 84%)',
                      }}
                    />
                    {/* creases where the top band folds */}
                    <motion.span
                      className="pointer-events-none absolute left-[4%] top-[7%] z-[33] h-[44px] w-px origin-top bg-white/45"
                      style={{ rotate: 27, opacity: creaseOpacity, scaleY: creaseSpread }}
                    />
                    <motion.span
                      className="pointer-events-none absolute right-[4%] top-[7%] z-[33] h-[44px] w-px origin-top bg-white/30"
                      style={{ rotate: -24, opacity: creaseOpacity, scaleY: creaseSpread }}
                    />
                    <div
                      className="absolute inset-x-[1.5%] top-[1%] z-50 h-[13%] touch-none select-none"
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
                      {/* the cavity inside the pack, uncovered as the strip slides off */}
                      <motion.div
                        className="absolute inset-x-[3%] bottom-[4%] top-[4%] overflow-hidden rounded-[2px] bg-[#04050a]"
                        style={{
                          scaleY: slitGrow,
                          boxShadow: 'inset 0 7px 14px rgba(0,0,0,0.98), inset 0 -7px 14px rgba(0,0,0,0.95)',
                          clipPath:
                            'polygon(0 0, 100% 0, 99.2% 12%, 100% 25%, 99.2% 39%, 100% 52%, 99.2% 66%, 100% 79%, 99.2% 91%, 100% 100%, 0 100%, 0.8% 88%, 0 75%, 0.8% 62%, 0 49%, 0.8% 36%, 0 23%, 0.8% 11%, 0 3%)',
                        }}
                      >
                        <div
                          className="pointer-events-none absolute inset-x-0 top-0 h-[38%]"
                          style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.95), transparent)' }}
                        />
                        <div
                          className="absolute inset-0 opacity-40"
                          style={{
                            backgroundImage:
                              'repeating-linear-gradient(90deg, rgba(255,255,255,0.1) 0 1px, transparent 1px 5px)',
                          }}
                        />
                        {/* card edges waiting inside */}
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={`edge-${i}`}
                            className="pointer-events-none absolute h-px rounded-full bg-white/40"
                            style={{
                              left: `${8 + i * 3}%`,
                              right: `${7 + i * 2}%`,
                              top: `${24 + i * 13}%`,
                              opacity: lightLeak,
                              rotate: i % 2 ? -0.7 : 0.8,
                            }}
                          />
                        ))}
                        {/* ripped lower lip: irregular metallic teeth */}
                        <motion.svg
                          className="absolute inset-x-0 bottom-0 h-[54%] w-full"
                          viewBox="0 0 200 26"
                          preserveAspectRatio="none"
                          style={{ opacity: lipOpacity }}
                          aria-hidden
                        >
                          <defs>
                            <linearGradient id={`${stripUid}-lip`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={pack.accent} stopOpacity="0.8" />
                              <stop offset="40%" stopColor={pack.accent} stopOpacity="0.3" />
                              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M0 26L0 9L5 14L10 4L16 12L22 7L28 15L34 5L40 11L47 6L53 14L60 4L66 12L73 6L79 13L86 5L92 12L99 4L105 13L112 6L118 14L125 5L131 12L138 4L144 13L151 6L157 14L164 5L170 12L177 6L183 14L190 5L196 12L200 8L200 26Z"
                            fill={`url(#${stripUid}-lip)`}
                          />
                          <path
                            d="M0 9L5 14L10 4L16 12L22 7L28 15L34 5L40 11L47 6L53 14L60 4L66 12L73 6L79 13L86 5L92 12L99 4L105 13L112 6L118 14L125 5L131 12L138 4L144 13L151 6L157 14L164 5L170 12L177 6L183 14L190 5L196 12L200 8"
                            fill="none"
                            stroke="#ffffff"
                            strokeOpacity="0.35"
                            strokeWidth="0.8"
                          />
                        </motion.svg>
                        {/* light inside the pack */}
                        <motion.div
                          className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
                          style={{
                            background: `linear-gradient(90deg, transparent, ${pack.accent}, #ffffff, ${pack.accent}, transparent)`,
                            opacity: lightLeak,
                          }}
                        />
                        <div className="absolute inset-x-0 top-1/2 h-px bg-white/25" />
                        {!still &&
                          [18, 52, 82].map((left, i) => (
                            <motion.span
                              key={`slit-star-${i}`}
                              className="absolute h-[2px] w-[2px] rounded-full bg-white"
                              style={{ left: `${left}%`, top: `${44 + (i % 3) * 14}%` }}
                              animate={{ opacity: [0.08, 0.9, 0.08], scale: [0.6, 1.3, 0.6] }}
                              transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, delay: i * 0.2 }}
                            />
                          ))}
                      </motion.div>

                      {/* foil shreds flying off the strip while it is pulled */}
                      {tearing && !still && !sealBroken && (
                        <>
                          {[0, 1, 2, 3].map((i) => (
                            <motion.span
                              key={`shred-${i}`}
                              className="absolute h-[3px] w-[6px] rounded-[1px]"
                              style={{
                                left: `${20 + i * 11}%`,
                                top: '44%',
                                background: i % 2 ? pack.accent : '#f3f6fb',
                              }}
                              initial={{ opacity: 0.95, x: 0, y: 0, rotate: 0 }}
                              animate={{
                                opacity: 0,
                                x: 40 + i * 12,
                                y: -24 - (i % 3) * 12,
                                rotate: 180 + i * 40,
                              }}
                              transition={{ duration: 0.6 + (i % 3) * 0.18, repeat: Infinity, ease: 'easeOut' }}
                            />
                          ))}
                        </>
                      )}

                      {/* The printed strip is a ribbon: its free end sags more and
                          more as the pull grows, then the whole band slides out. */}
                      <motion.div
                        className="absolute inset-x-[3%] bottom-[10%] top-[10%] origin-left will-change-transform"
                        style={{ x: stripX, y: stripLift, rotate: stripRotate, opacity: stripOpacity }}
                      >
                        <svg
                          className="absolute inset-0 h-full w-full overflow-visible"
                          viewBox={`0 0 ${STRIP_W} ${STRIP_H}`}
                          preserveAspectRatio="none"
                          aria-hidden
                        >
                          <defs>
                            <linearGradient id={`${stripUid}-metal`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={metalStops[0]} />
                              <stop offset="52%" stopColor={metalStops[1]} />
                              <stop offset="100%" stopColor={metalStops[2]} />
                            </linearGradient>
                            <pattern id={`${stripUid}-lines`} width="3" height={STRIP_H} patternUnits="userSpaceOnUse">
                              <rect width="0.9" height={STRIP_H} fill="#ffffff" fillOpacity="0.72" />
                            </pattern>
                            <pattern
                              id={`${stripUid}-grain`}
                              width="4"
                              height="4"
                              patternUnits="userSpaceOnUse"
                              patternTransform="rotate(6)"
                            >
                              <rect width="1" height="4" fill="#7a6a4d" />
                            </pattern>
                            <linearGradient id={`${stripUid}-shade`} x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#000000" stopOpacity="0.45" />
                              <stop offset="34%" stopColor="#000000" stopOpacity="0" />
                              <stop offset="70%" stopColor="#ffffff" stopOpacity="0" />
                              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.3" />
                            </linearGradient>
                            <clipPath id={`${stripUid}-clip`}>
                              <path ref={stripClipRef} d={stripBand(0)} />
                            </clipPath>
                          </defs>
                          <path
                            ref={stripShadowRef}
                            d={stripBand(0)}
                            fill="#000000"
                            opacity="0.38"
                            transform="translate(2 3)"
                          />
                          <path ref={stripBandRef} d={stripBand(0)} fill={`url(#${stripUid}-metal)`} />
                          <g clipPath={`url(#${stripUid}-clip)`}>
                            <rect width={STRIP_W} height={STRIP_H} fill={`url(#${stripUid}-lines)`} opacity="0.4" />
                            <rect width={STRIP_W} height={STRIP_H} fill={`url(#${stripUid}-grain)`} opacity="0.14" />
                            <path ref={stripTopRef} fill="none" stroke="#e10600" strokeOpacity="0.8" strokeWidth="1" />
                            <path
                              ref={stripCenterRef}
                              fill="none"
                              stroke={stripDot}
                              strokeWidth="1"
                              strokeDasharray="10 6"
                            />
                            <path
                              ref={stripBottomRef}
                              fill="none"
                              stroke="#000000"
                              strokeOpacity="0.25"
                              strokeWidth="1"
                              strokeDasharray="3 3"
                            />
                            {/* red pull tab on the free end */}
                            <path ref={stripTabRef} fill="#e10600" d={stripSegment(0, -4, STRIP_W * 0.13)} />
                            {TAB_BARS.map((x, i) => (
                              <g
                                key={`bar-${i}`}
                                ref={(node) => {
                                  stripBarsRef.current[i] = node;
                                }}
                                transform={stripTransform(x, 0)}
                              >
                                <rect
                                  x={x - 0.8}
                                  y={STRIP_H / 2 - 9}
                                  width="1.6"
                                  height="18"
                                  rx="0.8"
                                  fill="#ffffff"
                                  fillOpacity="0.72"
                                />
                              </g>
                            ))}
                            {/* the diamond marks printed on the strip */}
                            {[0, 1, 2].map((i) => {
                              const x = STRIP_W * (0.44 + i * 0.06);
                              return (
                                <g
                                  key={`diamond-${i}`}
                                  ref={(node) => {
                                    stripDiamondsRef.current[i] = node;
                                  }}
                                  transform={stripTransform(x, 0)}
                                >
                                  <rect
                                    x={x - 2.4}
                                    y={STRIP_H / 2 - 2.4}
                                    width="4.8"
                                    height="4.8"
                                    rx="0.8"
                                    fill={stripDot}
                                    transform={`rotate(45 ${x} ${STRIP_H / 2})`}
                                  />
                                </g>
                              );
                            })}
                            <path ref={stripCurlRef} d="" fill="#4a0100" opacity="0" />
                            <path
                              ref={stripCurlEdgeRef}
                              d=""
                              fill="none"
                              stroke="rgba(255,255,255,0.45)"
                              strokeWidth="0.8"
                            />
                            <rect
                              ref={stripShadeRef}
                              width={STRIP_W}
                              height={STRIP_H}
                              fill={`url(#${stripUid}-shade)`}
                              opacity="0"
                            />
                          </g>
                        </svg>
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-between pl-[16%] pr-3">
                          <motion.span
                            className="font-mono text-[8px] font-semibold uppercase tracking-[0.28em]"
                            style={{ color: stripInk, y: stripTextY, rotate: stripTextTilt }}
                          >
                            Tirer
                          </motion.span>
                          <motion.span
                            className="font-mono text-[7px] uppercase tracking-[0.18em]"
                            style={{ color: stripInk, y: stripArrowY, rotate: stripArrowTilt }}
                          >
                            →
                          </motion.span>
                        </div>
                      </motion.div>

                      {/* fingertip grip with a progress ring */}
                      <motion.span
                        className="pointer-events-none absolute left-[5%] top-1/2 z-[2] -ml-4 -mt-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-black/55 text-white/85 shadow-[0_2px_12px_rgba(0,0,0,0.65)]"
                        animate={
                          sealBroken || tearing || !canOpen
                            ? { opacity: 0, scale: 0.5 }
                            : { opacity: [0.6, 1, 0.6], scale: [0.94, 1.06, 0.94] }
                        }
                        transition={
                          sealBroken || tearing || !canOpen
                            ? { duration: 0.18 }
                            : { duration: 1.7, repeat: Infinity, ease: 'easeInOut' }
                        }
                      >
                        <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 36 36" aria-hidden>
                          <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2.4" />
                          <motion.circle
                            cx="18"
                            cy="18"
                            r="15"
                            fill="none"
                            stroke={pack.accent}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            pathLength={1}
                            style={{ strokeDasharray: '1 1', strokeDashoffset: gripRing }}
                          />
                        </svg>
                        <ChevronsRight className="h-4 w-4" />
                      </motion.span>
                    </div>
                  </div>
                    <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-white/10" />

                    {sealBroken && <PackBurst accent={pack.accent} still={still} />}
                  </motion.div>
                </motion.div>
              </motion.div>

              {canOpen && (
                <div className="mt-6 w-full">
                  <div className="relative h-2 overflow-hidden rounded-full border border-white/10 bg-white/[0.04]">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{
                        width: gaugeWidth,
                        background: `linear-gradient(90deg, ${pack.accent}99, ${pack.accent}, #ffffff)`,
                        boxShadow: `0 0 12px ${pack.accent}aa`,
                      }}
                    />
                    <span className="absolute inset-y-0 z-[1] w-px bg-white/60" style={{ left: '52%' }} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.16em] text-white/35">
                    <span>Tire vers la droite</span>
                    <motion.span style={{ opacity: hintFade }}>Sceau à 52 %</motion.span>
                  </div>
                </div>
              )}
              <p className="mt-4 text-center text-[12px] text-white/60">
                {canOpen
                  ? sealBroken
                    ? 'Le sceau a lâché…'
                    : batchSize > 1
                      ? `Glisse la bande du haut : passé la moitié, les ${batchSize} boosters s’ouvrent seuls`
                      : 'Glisse la bande du haut : passé la moitié, le booster s’ouvre tout seul'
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
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em]">Glisser pour ouvrir</span>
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
                  initial={{ opacity: 0, y: -42, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -120, rotate: -5, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
                  transition={{ type: 'spring', stiffness: 240, damping: 26, mass: 0.85 }}
                >
                  {statsOpen ? (
                    <LegendaryStatsPanel card={active} onReveal={() => setStatsOpen(false)} />
                  ) : (
                    <div className="flex w-full flex-col items-center">
                      {/* The card is one object with two printed sides: both stay
                          mounted and the whole card turns on its Y axis, so it is
                          never swapped for a fading copy while the player looks. */}
                      <motion.div
                        className="relative w-[228px] sm:w-[252px]"
                        style={{
                          perspective: 1400,
                          rotateX: cardTiltX,
                          rotateY: cardTiltY,
                          transformPerspective: 1200,
                        }}
                        onPointerMove={tiltCard}
                        onPointerLeave={untiltCard}
                      >
                        {/* Rarity light leaking from under the face-down card: the
                            stronger the glow, the bigger the pull waiting inside. */}
                        {!flipped && !still && (
                          <motion.div
                            className="pointer-events-none absolute -inset-10 rounded-[42px]"
                            style={{
                              background: `radial-gradient(circle at 50% 55%, ${chargeGlow}${activeOrder >= 4 ? '62' : '38'} 0%, transparent 68%)`,
                            }}
                            animate={
                              charging
                                ? { opacity: [0.6, 1, 0.78, 1], scale: [1, 1.07, 1.03, 1.1] }
                                : { opacity: 0.55, scale: 1 }
                            }
                            transition={{ duration: charging ? 0.34 : 0.3, ease: 'easeInOut' }}
                          />
                        )}
                        {!flipped &&
                          Array.from({ length: Math.min(3, Math.max(0, cards.length - index - 1)) }).map((_, i) => {
                            const offset = i + 1;
                            return (
                              <div
                                key={`stack-${offset}`}
                                className="absolute inset-x-0 top-0 aspect-[300/415] rounded-[14px] border border-white/[0.06] bg-[#080a0f]"
                                style={{
                                  transform: `translateY(${offset * 7}px) scale(${1 - offset * 0.018})`,
                                  opacity: 0.55 - offset * 0.12,
                                  boxShadow: '0 18px 40px -24px rgba(0,0,0,0.9)',
                                }}
                              />
                            );
                          })}

                        {flipped && revealFx && (
                          <RevealBackdrop
                            rarity={active.rarity}
                            seed={active.id}
                            particlesOff={particlesOff}
                            flashOff={flashOff}
                            still={still}
                          />
                        )}
                        {flipped && revealFx && isBigPull(active) && !still && (
                          <BigPullCelebration card={active} particlesOff={particlesOff} flashOff={flashOff} />
                        )}

                        <motion.div
                          role="button"
                          tabIndex={0}
                          aria-label={
                            flipped
                              ? index + 1 >= cards.length
                                ? 'Terminer et voir le résumé'
                                : 'Passer à la carte suivante'
                              : 'Retourner la carte'
                          }
                          onClick={() => (flipped ? advance() : revealCard())}
                          onUpdate={(latest) => {
                            if (!flipped) return;
                            const rotation = typeof latest.rotateY === 'number' ? latest.rotateY : 0;
                            const next = rotation >= 90;
                            setFaceUp((current) => (current === next ? current : next));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (flipped) advance();
                              else revealCard();
                            }
                          }}
                          className="focus-ring relative block aspect-[300/415] w-full cursor-pointer select-none"
                          style={{
                            transformStyle: 'preserve-3d',
                            willChange: 'transform',
                            boxShadow: '0 3px 0 rgba(6, 7, 10, 0.9), 0 28px 60px -32px rgba(0, 0, 0, 0.95)',
                          }}
                          initial={false}
                          animate={
                            charging
                              ? {
                                  rotateY: 0,
                                  y: -2,
                                  scale: [1, 0.965, 1.02, 0.985],
                                  rotateZ: [0, -1.4, 1.4, 0],
                                }
                              : flipped
                                ? { rotateY: 180, y: -6, scale: 1, rotateZ: 0 }
                                : { rotateY: 0, y: 0, scale: 1, rotateZ: 0 }
                          }
                          transition={
                            charging
                              ? { duration: 0.2, ease: 'easeInOut' }
                              : activeOrder >= 4
                                ? { type: 'spring', stiffness: 92, damping: 15, mass: 1.05 }
                                : { type: 'spring', stiffness: 150, damping: 19, mass: 0.9 }
                          }
                        >
                                                        {charging && !still && (
                            <motion.span
                              className="pointer-events-none absolute -inset-3 rounded-[20px] border-2"
                              style={{ borderColor: chargeGlow, boxShadow: `0 0 32px ${chargeGlow}` }}
                              initial={{ opacity: 0, scale: 0.92 }}
                              animate={{ opacity: [0, 0.95, 0.3], scale: [0.92, 1.04, 1.12] }}
                              transition={{ duration: 0.34, ease: 'easeOut' }}
                            />
                          )}
                          <div
                            className="absolute inset-0"
                            style={
                              {
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden',
                                willChange: 'transform, opacity',
                                // Never fully transparent: the idle face stays
                                // painted, so the swap has no blank frame.
                                opacity: faceUp ? 0.01 : 1,
                              } as React.CSSProperties
                            }
                            aria-hidden={faceUp}
                          >
                            <CardBack accent={pack.accent} />
                            <span className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-white/10" />
                          </div>
                          <div
                            className="absolute inset-0"
                            style={
                              {
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden',
                                // Lift the face 0.2px off the back plane: two
                                // coplanar faces z-fight and flash black.
                                transform: 'rotateY(180deg) translateZ(0.2px)',
                                willChange: 'transform, opacity',
                                opacity: faceUp ? 1 : 0.01,
                              } as React.CSSProperties
                            }
                            aria-hidden={!faceUp}
                          >
                            <CardVisual card={active} size="md" price={priceOf(active, ctx)} interactive={false} eager />
                            {/* Both light layers stay mounted and invisible: mounting
                                them at the flip added new layers to the face while
                                it was turning, which flashed black on slow GPUs. */}
                            <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[14px]" aria-hidden>
                              <motion.span
                                className="pointer-events-none absolute left-1/2 top-1/2 -ml-[150px] -mt-[150px] h-[300px] w-[300px] rounded-full"
                                style={{
                                  background: 'radial-gradient(circle, rgba(255,255,255,0.20), transparent 62%)',
                                  x: cardGlareX,
                                  y: cardGlareY,
                                }}
                                animate={{ opacity: flipped ? 0.65 : 0 }}
                                transition={{ duration: 0.3, ease: 'easeOut' }}
                              />
                            </span>
                            {activeOrder >= 3 && !flashOff && (
                              <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[14px]" aria-hidden>
                                <motion.span
                                  className="absolute inset-y-0 -left-[45%] w-[55%] skew-x-[-14deg]"
                                  style={{
                                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.32), transparent)',
                                  }}
                                  initial={{ x: 0, opacity: 0 }}
                                  animate={flipped ? { x: '340%', opacity: 1 } : { x: 0, opacity: 0 }}
                                  transition={{ duration: 0.6, delay: flipped ? 0.12 : 0, ease: 'easeOut' }}
                                />
                              </span>
                            )}
                          </div>
                        </motion.div>
                      </motion.div>

                      {!flipped ? (
                        <>
                          <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.24em] text-white/40">
                            Carte {index + 1} / {cards.length}
                          </p>
                          <p className="mt-1.5 text-[12px] text-white/65">Touche la carte pour la retourner</p>
                          <Button variant="primary" size="md" onClick={revealCard} className="mt-4 w-full max-w-[300px]">
                            <RotateCw className="h-4 w-4" /> Retourner la carte
                          </Button>
                          <button
                            type="button"
                            onClick={revealAll}
                            className="focus-ring mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#ffdc8a]/85 transition hover:bg-[#ffcc4d]/10 hover:text-[#ffdc8a] active:scale-[0.97]"
                            title="Révéler les cartes restantes et aller au résumé"
                          >
                            <Sparkles className="h-3 w-3" /> Tout révéler
                            <ChevronsRight className="h-3 w-3" />
                          </button>
                          <RevealProgress index={index} total={cards.length} />
                        </>
                      ) : (
                        <>
                          <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">
                            {index + 1 >= cards.length
                              ? 'Touche la carte pour terminer'
                              : 'Touche la carte pour passer à la suivante'}
                          </p>

                          <motion.div
                            key={`headline-${active.id}-${index}`}
                            className="mt-3 text-center"
                            initial={{ opacity: 0, y: 18, scale: 0.72 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ delay: 0.1, type: 'spring', stiffness: 380, damping: 16, mass: 0.7 }}
                          >
                            <p
                              className="font-mono text-[9.5px] uppercase tracking-[0.32em]"
                              style={{
                                color: RARITIES[active.rarity].color,
                                textShadow: `0 0 18px ${RARITIES[active.rarity].color}99`,
                              }}
                            >
                              {RARITY_HEADLINE[active.rarity]}
                            </p>
                            <h2
                              className={cx(
                                'display mt-1 uppercase leading-tight text-white',
                                rarityAtLeast(active.rarity, 'legendary') ? 'text-[27px]' : 'text-[23px]',
                              )}
                            >
                              {active.name}
                            </h2>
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
                              transition={{ delay: 0.3 }}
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
                        </>
                      )}
                    </div>
                  )}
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
              {bestCard && rarityAtLeast(bestCard.rarity, 'legendary') && !particlesOff && (
                <SummaryConfetti seed={bestCard.id} color={RARITIES[bestCard.rarity].color} />
              )}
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

              <SummaryGrid cards={cards} />

              <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  variant="primary"
                  onClick={() => {
                    openingRef.current = false;
                    tearTriggeredRef.current = false;
                    tearProgress.set(0);
                    tearRef.current = 0;
                    lastTickRef.current = 0;
                    clearTimers();
                    setTearing(false);
                    setSealBroken(false);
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
 * The wrapper giving way: white flash, shockwave rings and foil shards thrown
 * out of the torn top edge. It mounts the moment the seal snaps.
 */
function PackBurst({ accent, still }: { accent: string; still: boolean }) {
  const shards = useMemo(() => {
    const rng = seededRandom(hashString(`pack-burst-${accent}`));
    return Array.from({ length: 8 }).map(() => ({
      angle: -Math.PI / 2 + (rng() - 0.5) * Math.PI * 1.7,
      distance: 90 + rng() * 230,
      size: 4 + rng() * 8,
      delay: rng() * 0.09,
      duration: 0.8 + rng() * 0.6,
      spin: (rng() - 0.5) * 720,
      white: rng() > 0.5,
    }));
  }, [accent]);

  if (still) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 h-[58%] overflow-visible" aria-hidden>
      <motion.div
        className="absolute left-1/2 top-[14%] h-[170px] w-[170px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
        initial={{ opacity: 0.85, scale: 0.2 }}
        animate={{ opacity: 0, scale: 2.7 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      />
      {[0, 1].map((ring) => (
        <motion.span
          key={`burst-ring-${ring}`}
          className="absolute left-1/2 top-[14%] h-[120px] w-[120px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
          style={{ borderColor: ring ? '#ffffff' : accent }}
          initial={{ opacity: 0.8, scale: 0.2 }}
          animate={{ opacity: 0, scale: 3.1 }}
          transition={{ duration: 0.85 + ring * 0.25, delay: ring * 0.06, ease: 'easeOut' }}
        />
      ))}
      <div className="absolute left-1/2 top-[14%]">
        {shards.map((shard, i) => (
          <motion.span
            key={`burst-shard-${i}`}
            className="absolute block"
            style={{
              width: shard.size,
              height: shard.size * 1.6,
              borderRadius: 1,
              background: shard.white ? '#ffffff' : accent,
            }}
            initial={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 0.5 }}
            animate={{
              opacity: 0,
              x: Math.cos(shard.angle) * shard.distance,
              y: Math.sin(shard.angle) * shard.distance,
              rotate: shard.spin,
              scale: 1,
            }}
            transition={{ duration: shard.duration, delay: shard.delay, ease: 'easeOut' }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Final hit on the recap: a single curtain of confetti in the colour of the
 * best pull, for Legendary and above only.
 */
function SummaryConfetti({ seed, color }: { seed: string; color: string }) {
  const pieces = useMemo(() => {
    const rng = seededRandom(hashString(`${seed}-summary`));
    return Array.from({ length: 18 }).map(() => ({
      left: rng() * 100,
      delay: rng() * 0.7,
      duration: 2.4 + rng() * 1.6,
      size: 4 + rng() * 6,
      tilt: rng() * 360,
      drift: (rng() - 0.5) * 140,
      white: rng() > 0.62,
    }));
  }, [seed]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[15] overflow-hidden" aria-hidden>
      {pieces.map((piece, i) => (
        <motion.span
          key={i}
          className="absolute top-[-8%] block rounded-[2px]"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.size * 1.8,
            background: piece.white ? '#ffffff' : color,
            boxShadow: `0 0 10px ${color}88`,
          }}
          initial={{ y: 0, x: 0, opacity: 0, rotate: piece.tilt }}
          animate={{ y: '108vh', x: piece.drift, opacity: [0, 1, 1, 0], rotate: piece.tilt + 420 }}
          transition={{ duration: piece.duration, delay: piece.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
}

/**
 * Bulk summaries can hold 50–100 cards. Mounting them all in one commit froze
 * mid-range phones for ~100 ms right as the last card landed, so the grid fills
 * in small batches: the reveal reads as a cascade and no frame pays for the
 * whole pack at once.
 */
function SummaryGrid({ cards }: { cards: CardDef[] }) {
  // The recap always reads rarest → least rare, whatever order the reveal
  // used. Tie-break on market value then name so the grid is deterministic.
  const ordered = useMemo(
    () =>
      [...cards].sort(
        (a, b) => byRarityDesc(a, b) || b.baseValue - a.baseValue || a.name.localeCompare(b.name, 'fr'),
      ),
    [cards],
  );
  // 8 per tick: enough to feel like a cascade, small enough that no frame
  // pays for the whole 100-card result, even on a slow phone.
  const STEP = 8;
  const [visible, setVisible] = useState(() => Math.min(STEP, ordered.length));

  useEffect(() => {
    if (visible >= ordered.length) return;
    const id = window.setTimeout(() => setVisible((current) => Math.min(ordered.length, current + STEP)), 90);
    return () => window.clearTimeout(id);
  }, [visible, ordered.length]);

  return (
    <div className="stagger-in grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
      {ordered.slice(0, visible).map((card, i) => (
        <SummaryCard key={`${card.id}-sum-${i}`} card={card} />
      ))}
    </div>
  );
}

/**
 * Lightweight result tile. The full CardVisual carries a dozen animated foil
 * layers; a 100-card summary does not need them, and mounting 100 of them was
 * the second half of the freeze after a bulk opening.
 */
function SummaryCard({ card }: { card: CardDef }) {
  const rarity = RARITIES[card.rarity];
  return (
    <div className="relative aspect-[3/4.15] overflow-hidden rounded-[10px] border border-white/10 bg-[#080a0e]">
      <CardArt card={card} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/15 to-transparent" />
      <span
        className="absolute right-1.5 top-1.5 rounded px-1.5 py-[2px] font-mono text-[7px] font-bold uppercase tracking-[0.06em]"
        style={{ background: rarity.color, color: '#06080d' }}
      >
        {rarity.label}
      </span>
      <div className="absolute inset-x-0 bottom-0 p-2">
        <p className="font-mono text-[7px] uppercase tracking-[0.14em]" style={{ color: rarity.color }}>
          {EDITIONS[card.edition].short}
        </p>
        <p className="display mt-0.5 line-clamp-2 text-[11px] uppercase leading-[1.05] text-white">{card.name}</p>
      </div>
    </div>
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
    return Array.from({ length: 8 + order * 2 }).map(() => ({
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
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
      {order >= 2 &&
        [0, 1].map((ring) => (
          <motion.div
            key={`ring-${ring}`}
            className="absolute rounded-full border"
            style={{ width: 220, height: 220, borderColor: config.color }}
            initial={{ scale: 0.25, opacity: 0.5 }}
            animate={{ scale: 3.4, opacity: 0 }}
            transition={{ duration: 2.2 + ring * 0.2, delay: 0.15 + ring * 0.35, ease: 'easeOut' }}
          />
        ))}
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
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeOut' }}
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
          transition={{ duration: 3.2, repeat: 1, ease: 'easeInOut' }}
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
  const packKick = useAnimationControls();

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

  // The pack flinches each time a card leaves it, just before the card lands.
  useEffect(() => {
    if (still) return;
    const ids = dealt.map((_, i) =>
      window.setTimeout(() => {
        void packKick.start({
          rotate: [0, -3.2, 1.4, 0],
          y: [0, 4, -1, 0],
          transition: { duration: 0.26, ease: 'easeOut' },
        });
      }, 90 + i * DEAL_CADENCE + DEAL_FLIGHT * 620),
    );
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [dealt, still, packKick]);

  return (
    <motion.div
      key="deal"
      className="absolute inset-x-0 top-20 mx-auto h-[440px] w-full max-w-[340px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      {/* A fixed glow from the opened wrapper. It does not pulse: a real pack
          does not breathe light on its own. */}
      <div
        className="pointer-events-none absolute bottom-[15%] left-1/2 h-[260px] w-[300px] -translate-x-1/2 rounded-full opacity-55"
        style={{ background: `radial-gradient(circle, ${pack.accent}3d, transparent 70%)` }}
      />

      {/* the pack waits at the bottom and hands its cards upwards */}
      <div className="absolute bottom-9 left-1/2 w-[150px] -translate-x-1/2">
        <motion.div animate={packKick} initial={false} style={{ transformOrigin: '50% 92%' }}>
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
      style={{ boxShadow: `0 3px 0 #07090d, 0 5px 0 #04050a, 0 18px 26px -14px #000, 0 0 24px -14px ${accent}` }}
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
    return Array.from({ length: 18 }).map(() => {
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
