import {
  motion,
  useMotionValue,
  useReducedMotion,
  type MotionProps,
  type Transition,
  type Variants,
} from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { usePrefs } from '../hooks/prefs';

/* ==========================================================================
   F1 LEGENDS — MOTION SYSTEM
   ==========================================================================
   One timing language for the whole game, borrowed from race telemetry:

   - `race`   : long deceleration, the car crosses the line and settles.
   - `out`    : the standard interface settle (fast in, soft stop).
   - `in`     : leaving the frame, gently accelerating away.
   - `inOut`  : camera moves that must start and stop on the same breath.
   - `snap`   : a controlled kerb hop — tiny overshoot, never a bounce house.

   Rules of the house:
   1. Entrances decelerate. Exits accelerate. Nothing moves linearly unless it
      is a continuous loop (holo, rays, ticker).
   2. Distance follows hierarchy: a toast moves 12px, a page moves 18px, a
      ceremony moves 40px+. Bigger object, smaller offset per pixel of travel.
   3. Anything the user triggers answers within 100ms, even if the full
      choreography takes 400ms.
   4. Everything is written against MotionConfig's reducedMotion setting, so
      transforms disappear and only opacity/colour survive.
   ========================================================================== */

export const DUR = {
  instant: 0.12,
  fast: 0.2,
  base: 0.32,
  slow: 0.46,
  cinematic: 0.72,
} as const;

export const EASE = {
  /** Decelerating settle used by 90% of the interface. */
  out: [0.16, 1, 0.3, 1] as const,
  /** Longer tail, feels like a racing line bleeding speed. */
  race: [0.22, 1, 0.36, 1] as const,
  /** Leaving the frame. */
  in: [0.4, 0, 1, 1] as const,
  /** Symmetric camera move. */
  inOut: [0.65, 0, 0.35, 1] as const,
  /** Small overshoot (2–4%), never a cartoon bounce. */
  snap: [0.34, 1.36, 0.64, 1] as const,
} as const;

export const SPRING = {
  /** UI answer: press, tab pill, favorite star. */
  snap: { type: 'spring', stiffness: 460, damping: 30, mass: 0.6 } as const,
  /** Surfaces and cards settling into place. */
  soft: { type: 'spring', stiffness: 220, damping: 26, mass: 0.9 } as const,
  /** Ceremony: a heavy object arriving. */
  heavy: { type: 'spring', stiffness: 150, damping: 22, mass: 1.25 } as const,
  /** Floating / idle. */
  gentle: { type: 'spring', stiffness: 110, damping: 20, mass: 1 } as const,
} as const;

/** Travel distances, by hierarchy. */
export const DIST = { xs: 6, sm: 12, md: 18, lg: 32, xl: 56 } as const;

export const T = (duration: number, ease: readonly number[] = EASE.out, delay = 0): Transition => ({
  duration,
  ease: ease as unknown as number[],
  delay,
});

/* --------------------------------------------------------------- variants */

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: DIST.md },
  show: { opacity: 1, y: 0, transition: T(DUR.slow, EASE.out) },
};

export const staggerGrid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } },
};

export const cardEntrance: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.965, rotateX: -6 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: T(0.42, EASE.out),
  },
};

/** Page-level camera move per section. Exits are faster than entrances. */
export function routeVariants(section: string): Variants {
  const camera: Record<string, { from: Record<string, number>; to?: Record<string, number> }> = {
    home: { from: { y: 22, scale: 0.994 } },
    collection: { from: { x: 26 } },
    market: { from: { y: 12, scale: 0.98 } },
    auctions: { from: { x: 18, rotateX: 3 } },
    trading: { from: { x: -22 } },
    friends: { from: { y: 14, scale: 0.986 } },
    packs: { from: { y: 26, scale: 0.986 } },
    card: { from: { y: 14, scale: 0.99 } },
    hall: { from: { y: 18 } },
    catalog: { from: { y: 10 } },
  };
  const from = camera[section]?.from ?? { y: 14 };
  return {
    hidden: { opacity: 0, ...from },
    show: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotateX: 0,
      transition: { duration: DUR.slow, ease: EASE.out },
    },
    exit: {
      opacity: 0,
      y: -8,
      scale: 0.996,
      transition: { duration: DUR.fast, ease: EASE.in },
    },
  };
}

/* ------------------------------------------------------------------- hooks */

/** True when decorative motion should be reduced, either by system or prefs. */
export function useStill(prefReduce = false): boolean {
  const system = useReducedMotion();
  return Boolean(system || prefReduce);
}

/** Motion-safe helper for components that already read prefs. */
export function useMotionSafe(): { still: boolean; prefs: ReturnType<typeof usePrefs>['prefs'] } {
  const { prefs } = usePrefs();
  const still = useStill(prefs.reduceMotion);
  return { still, prefs };
}

/**
 * Pointer parallax with springs. Returns normalised −1..1 values and a
 * `bind` object to spread on the element that owns the surface.
 * Ignores touch (no fake hover) and reduced motion.
 */
export function usePointerParallax(enabled = true) {
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const active = useMotionValue(0);
  const ref = useRef<HTMLDivElement | null>(null);

  const bind = {
    ref,
    onPointerMove: (event: React.PointerEvent) => {
      if (!enabled || event.pointerType === 'touch' || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      px.set((((event.clientX - rect.left) / rect.width) * 2 - 1));
      py.set((((event.clientY - rect.top) / rect.height) * 2 - 1));
      active.set(1);
    },
    onPointerLeave: () => {
      px.set(0);
      py.set(0);
      active.set(0);
    },
    onPointerCancel: () => {
      px.set(0);
      py.set(0);
      active.set(0);
    },
  };

  return { ref, px, py, active, bind };
}

/* -------------------------------------------------------------- primitives */

/**
 * Wraps a page in the shared camera language. Used by the router shell; pages
 * themselves should not need to think about transitions.
 */
export function PageTransition({
  children,
  section,
  className,
  still,
  ...rest
}: {
  children: ReactNode;
  section: string;
  className?: string;
  still?: boolean;
} & MotionProps) {
  return (
    <motion.div
      className={className}
      initial={still ? { opacity: 0 } : 'hidden'}
      animate={still ? { opacity: 1 } : 'show'}
      exit={still ? { opacity: 0 } : 'exit'}
      variants={still ? undefined : routeVariants(section)}
      transition={still ? { duration: DUR.fast } : undefined}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-triggered reveal. Content stays in the DOM and only animates once, on
 * entry, so long pages never replay choreography when scrolling back up.
 */
export function Reveal({
  children,
  delay = 0,
  y = DIST.lg,
  scale = 1,
  className,
  as = 'div',
  amount = 0.15,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  scale?: number;
  className?: string;
  as?: 'div' | 'section' | 'li' | 'article';
  amount?: number;
}) {
  const Tag = motion[as];
  const still = useStill();
  return (
    <Tag
      className={className}
      initial={still ? { opacity: 0 } : { opacity: 0, y, scale }}
      whileInView={still ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount }}
      transition={{ duration: DUR.slow, ease: EASE.out, delay }}
    >
      {children}
    </Tag>
  );
}

/** Orchestrates children entrances; pair with `StaggerItem`. */
export function StaggerGroup({
  children,
  className,
  delay = 0,
  stagger = 0.045,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  stagger?: number;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  y = DIST.md,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
}) {
  const still = useStill();
  return (
    <motion.div
      className={className}
      variants={{
        hidden: still ? { opacity: 0 } : { opacity: 0, y, scale: 0.985 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: DUR.base, ease: EASE.out } },
      }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ number */

/**
 * Counts up to a new value with an expo-out curve. The first render starts at
 * zero so wallet/stat changes feel alive; infinities skip the interpolation.
 */
export function AnimatedNumber({
  value,
  format = (next) => Math.round(next).toLocaleString('fr-FR'),
  className,
  duration = 700,
}: {
  value: number;
  format?: (value: number) => string;
  className?: string;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const current = useRef(Number.isFinite(value) ? 0 : value);
  // Keep the formatter out of the effect deps: callers pass a fresh arrow on
  // every render, and restarting the count-up on each parent render was both
  // wrong and costly.
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const write = (next: number) => {
      node.textContent = formatRef.current(next);
    };
    const from = current.current;
    if (reduce || !Number.isFinite(value) || !Number.isFinite(from)) {
      current.current = value;
      write(value);
      return;
    }
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      // expo-out: immediate response, long soft landing — the motion signature
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const next = from + (value - from) * eased;
      current.current = next;
      write(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else current.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce, duration]);

  return (
    <span className={className} ref={ref}>
      {format(current.current)}
    </span>
  );
}

/** A tiny HUD tick used next to live values (prices, countdowns). */
export function LiveTicker({ className }: { className?: string }) {
  return (
    <span className={className} aria-hidden>
      <span className="ticker-dot" />
    </span>
  );
}
