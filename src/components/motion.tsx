import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/**
 * Counts up to a new value with a short spring-like easing.
 * The first render starts at zero so wallet/stat changes feel alive.
 */
export function AnimatedNumber({
  value,
  format = (next) => Math.round(next).toLocaleString('fr-FR'),
  className,
}: {
  value: number;
  format?: (value: number) => string;
  className?: string;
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
      const progress = Math.min(1, (now - started) / 700);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (value - from) * eased;
      current.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else current.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce]);

  return <span className={className}>{format(display)}</span>;
}
