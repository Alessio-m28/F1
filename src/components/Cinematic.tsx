import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion, type MotionStyle } from 'framer-motion';
import { ArrowLeftRight, Check, Gavel, ShoppingBag, Sparkles, X } from 'lucide-react';
import type { CardDef } from '../data/types';
import { RARITIES } from '../data/rarities';
import { hashString, seededRandom } from '../utils/format';
import { usePrefs } from '../hooks/prefs';
import { CardVisual } from './CardVisual';
import { Button } from './ui';
import { cx } from './ui';

export type MomentTone = 'buy' | 'auction' | 'trade';

export interface Moment {
  tone: MomentTone;
  kicker: string;
  title: string;
  description?: string;
  cards: CardDef[];
  value?: string;
  /** Extra line for the second party in a trade. */
  partner?: string;
}

const TONE = {
  buy: { icon: ShoppingBag, color: '#47d16c', label: 'ACQUISITION' },
  auction: { icon: Gavel, color: '#ffcc4d', label: 'LOT REMPORTÉ' },
  trade: { icon: ArrowLeftRight, color: '#b06bff', label: 'ÉCHANGE CONCLU' },
} as const;

/**
 * A short, skippable reward ceremony shared by market, auctions and trades.
 * It never blocks the game for long, and it honours every motion preference.
 */
export function MomentOverlay({ moment, onClose }: { moment: Moment | null; onClose: () => void }) {
  const systemReduce = useReducedMotion();
  const { prefs } = usePrefs();
  const still = Boolean(systemReduce || prefs.reduceMotion);
  const flashOff = still || prefs.reduceFlash;
  const particlesOff = still || prefs.reduceParticles;
  const tone = moment ? TONE[moment.tone] : TONE.buy;
  const Icon = tone.icon;

  useEffect(() => {
    if (!moment) return;
    const timer = window.setTimeout(onClose, still ? 2200 : 4200);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [moment, onClose, still]);

  const particles = useMemo(() => {
    if (!moment || particlesOff) return [];
    const random = seededRandom(hashString(moment.title));
    return Array.from({ length: moment.tone === 'trade' ? 22 : 30 }).map(() => ({
      left: 6 + random() * 88,
      top: 12 + random() * 76,
      size: 1.5 + random() * 3,
      delay: random() * 0.8,
      duration: 1.8 + random() * 2.2,
      drift: -20 - random() * 90,
      hue: random() > 0.55 ? '#ffffff' : tone.color,
    }));
  }, [moment, particlesOff, tone.color]);

  return createPortal(
    <AnimatePresence>
      {moment && (
        <motion.div
          key="moment"
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: still ? 0.12 : 0.26 }}
          role="status"
          aria-live="assertive"
          aria-label={`${moment.kicker} — ${moment.title}`}
        >
          <div
            className="absolute inset-0 bg-[rgba(2,3,6,0.975)] backdrop-blur-xl"
            onClick={onClose}
            aria-hidden
          />
          <div
            className="moment-vignette pointer-events-none absolute inset-0"
            style={{ '--tone': tone.color } as React.CSSProperties}
            aria-hidden
          />
          {!still && (
            <motion.div
              className="moment-rays pointer-events-none absolute left-1/2 top-[45%] h-[150vmax] w-[150vmax] -translate-x-1/2 -translate-y-1/2"
              style={{ '--tone': tone.color } as unknown as MotionStyle}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 0.4, scale: 1 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden
            />
          )}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 44%, ${tone.color}2e 0%, ${tone.color}0d 34%, transparent 66%)`,
            }}
            aria-hidden
          />
          <div className="route-scanlines pointer-events-none absolute inset-0" aria-hidden />
          <div className="checker-strip pointer-events-none absolute inset-x-0 top-0 h-8 opacity-30" aria-hidden />
          <div className="checker-strip pointer-events-none absolute inset-x-0 bottom-0 h-8 opacity-20" aria-hidden />

          {!flashOff && (
            <motion.div
              className="cinematic-flash pointer-events-none absolute inset-0"
              style={{ background: `radial-gradient(circle at 50% 46%, #ffffff, ${tone.color}55 24%, transparent 62%)` }}
              initial={{ opacity: 0.8, scale: 0.25 }}
              animate={{ opacity: 0, scale: 2.6 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              aria-hidden
            />
          )}

          <motion.div
            className="cinematic-push relative flex w-full max-w-2xl flex-col items-center text-center"
            initial={{ opacity: 0, y: 28, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.97 }}
            transition={still ? { duration: 0.18 } : { type: 'spring', stiffness: 220, damping: 24 }}
          >
            <div className="relative flex w-full flex-col items-center px-3 pb-6 pt-5 sm:px-8">
              <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full border"
                style={{ borderColor: `${tone.color}66`, background: `${tone.color}16`, color: tone.color }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.36em]" style={{ color: tone.color }}>
                {moment.kicker}
              </p>
              <h2 className="display mt-1.5 text-[28px] uppercase leading-[1.02] tracking-tight text-white sm:text-[38px]">
                <motion.span
                  className="inline-block"
                  initial={still ? false : { opacity: 0, y: 14, letterSpacing: '0.18em' }}
                  animate={{ opacity: 1, y: 0, letterSpacing: '0.01em' }}
                  transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                >
                  {moment.title}
                </motion.span>
              </h2>
              {moment.description && (
                <p className="mt-2 max-w-md text-[12px] leading-relaxed text-white/65">{moment.description}</p>
              )}

              <div
                className={cx(
                  'relative mt-5 flex items-end justify-center',
                  moment.cards.length > 1 ? 'gap-3 sm:gap-6' : 'gap-0',
                )}
              >
                {moment.cards.slice(0, 2).map((card, index) => {
                  const rarity = RARITIES[card.rarity];
                  const offset = moment.cards.length > 1 ? (index === 0 ? -1 : 1) : 0;
                  return (
                    <motion.div
                      key={`${card.id}-${index}`}
                      className={cx(
                        'relative',
                        moment.cards.length > 1 ? 'w-[142px] sm:w-[178px]' : 'w-[184px] sm:w-[214px]',
                      )}
                      initial={
                        still
                          ? { opacity: 0 }
                          : { opacity: 0, y: 52, x: offset * 30, rotateY: offset ? offset * 52 : -88, rotateZ: offset * 4, scale: 0.7 }
                      }
                      animate={{ opacity: 1, y: 0, x: 0, rotateY: offset * -5, rotateZ: 0, scale: 1 }}
                      transition={
                        still
                          ? { duration: 0.15 }
                          : { delay: 0.16 + index * 0.14, type: 'spring', stiffness: 150, damping: 18, mass: 0.95 }
                      }
                      style={{ transformPerspective: 1000, transformStyle: 'preserve-3d' }}
                    >
                      <motion.div
                        className="pointer-events-none absolute -inset-4 rounded-2xl blur-xl"
                        style={{ background: `radial-gradient(circle, ${rarity.color}55, transparent 70%)` }}
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: [0, 0.9, 0.7], scale: [0.6, 1.15, 1] }}
                        transition={{ delay: 0.24 + index * 0.14, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                        aria-hidden
                      />
                      <CardVisual card={card} size={moment.cards.length > 1 ? 'sm' : 'lg'} interactive={false} />
                      <span
                        className="mt-2 block font-mono text-[8px] uppercase tracking-[0.18em]"
                        style={{ color: rarity.color }}
                      >
                        {rarity.label}
                      </span>
                    </motion.div>
                  );
                })}
                {moment.cards.length > 1 && (
                  <motion.span
                    className="absolute left-1/2 top-[38%] z-20 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-white/20 bg-[#080b11] text-white shadow-xl"
                    initial={{ opacity: 0, scale: 0.4, rotate: -90 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ delay: 0.46, type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </motion.span>
                )}
              </div>

              {moment.value && (
                <motion.p
                  className="num mt-4 rounded-full border px-4 py-1.5 text-[15px] font-semibold text-white"
                  style={{ borderColor: `${tone.color}55`, background: `${tone.color}12` }}
                  initial={still ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.86 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={
                    still
                      ? { duration: 0.15 }
                      : { delay: 0.42, type: 'spring', stiffness: 380, damping: 16, mass: 0.7 }
                  }
                >
                  {moment.value}
                </motion.p>
              )}
              {moment.partner && (
                <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.18em] text-white/45">
                  avec {moment.partner}
                </p>
              )}

              <motion.div
                className="mt-5 flex items-center gap-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.55 }}
              >
                <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.18em] text-white/40">
                  <Check className="h-3 w-3" style={{ color: tone.color }} /> Enregistré dans votre collection
                </span>
              </motion.div>

              <Button variant="ghost" size="sm" onClick={onClose} className="mt-3 text-white/50">
                Continuer <X className="h-3 w-3" />
              </Button>
            </div>

            {particles.length > 0 && (
              <div className="cinematic-particles pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                {particles.map((particle, index) => (
                  <motion.span
                    key={index}
                    className="absolute rounded-full"
                    style={{
                      left: `${particle.left}%`,
                      top: `${particle.top}%`,
                      width: particle.size,
                      height: particle.size,
                      background: particle.hue,
                      boxShadow: `0 0 8px ${particle.hue}`,
                    }}
                    initial={{ opacity: 0, y: 20, scale: 0.4 }}
                    animate={{ opacity: [0, 0.9, 0], y: particle.drift, scale: 1.2 }}
                    transition={{
                      duration: particle.duration,
                      delay: 0.3 + particle.delay,
                      repeat: Infinity,
                      repeatDelay: 0.45,
                      ease: 'easeOut',
                    }}
                  />
                ))}
              </div>
            )}
          </motion.div>

          <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-[8px] uppercase tracking-[0.24em] text-white/25">
            <Sparkles className="mr-1 inline h-3 w-3" /> F1 Legends · {tone.label}
          </p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
