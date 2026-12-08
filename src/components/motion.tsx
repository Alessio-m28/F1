import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/** One timing language for the whole game: fast in, soft settle. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_RACING = [0.22, 1, 0.36, 1] as const;
export const SPRING_SNAP = { type: 'spring', stiffness: 430, damping: 28, mass: 0.7 } as const;
export const SPRING_SOFT = { type: 'spring', stiffness: 220, damping: 26 } as const;

/** Reusable entrances. They intentionally avoid exit animations on route changes. */
export const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: EASE_OUT } },
};

export const staggerGrid = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } },
};

export const cardEntrance = {
  hidden: { opacity: 0, y: 20, scale: 0.965, rotateX: -6 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: { duration: 0.42, ease: EASE_OUT },
  },
};

/** True when decorative motion should be reduced, either by system or in-game prefs. */
export function useStill(prefReduce = false): boolean {
  const system = useReducedMotion();
  return Boolean(system || prefReduce);
}

/**
 * Counts up to a new value with a short spring-like easing.
 * The first render starts at zero so wallet/stat changes feel alive.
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
  const [display, setDisplay] = useState(() => (Number.isFinite(value) ? 0 : value));
  const current = useRef(0);

  useEffect(() => {
    const from = current.current;
    // Infinite balances (and coming back from one) must skip the count-up:
    // interpolating through Infinity would produce NaN.
    if (reduce || !Number.isFinite(value) || !Number.isFinite(from)) {
      current.current = value;
      setDisplay(value);
      return;
    }
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (value - from) * eased;
      current.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else current.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce, duration]);

  return <span className={className}>{format(display)}</span>;
}

/** A tiny HUD tick used next to live values (prices, countdowns). */
export function LiveTicker({ className }: { className?: string }) {
  return (
    <span className={className} aria-hidden>
      <span className="ticker-dot" />
    </span>
  );
}
