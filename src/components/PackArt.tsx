import { memo, useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import type { PackConfig } from '../data/packs';

const CAR_PATH =
  'M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z';

const shortName = (name: string) => name.replace(/^Booster\s+/i, '');

/** Sizes are expressed in container-width units so the wrapper scales as one object. */
const fs = (size: number) => ({ fontSize: `${size}cqw` }) as const;

/**
 * The booster wrapper.
 *
 * Art direction: a premium sealed foil pouch. Warm paper stock, a deep ink
 * band, a crimped tear edge, a holographic seal and a foil shimmer that runs
 * across the whole object. The format stays a golden rectangle (1:1.618).
 *
 * When `interactive`, the pack tilts in 3D under the pointer and a glare
 * follows the cursor; both are disabled for reduced motion.
 */
function PackArtBase({
  pack,
  size = 'md',
  glowing = false,
  glowColor,
  interactive = false,
  live = false,
}: {
  pack: PackConfig;
  size?: 'sm' | 'md' | 'lg';
  glowing?: boolean;
  /** Override the halo colour, e.g. with the best card's rarity colour. */
  glowColor?: string;
  interactive?: boolean;
  /** Keeps the foil shimmer running: the pack currently being opened. */
  live?: boolean;
}) {
  const pad = { sm: 5.5, md: 6.5, lg: 7 }[size];
  const name = shortName(pack.name);
  const nameSize = name.length > 12 ? 11.4 : name.length > 9 ? 12.8 : 14.4;
  /** Accent darkened towards ink so it stays legible on paper. */
  const ink = `color-mix(in srgb, ${pack.accent} 42%, #201b13)`;

  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(0, { stiffness: 170, damping: 20 });
  const rotateY = useSpring(0, { stiffness: 170, damping: 20 });
  const glareX = useTransform(px, (v) => `${v * 100}%`);
  const glareY = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(72% 52% at ${glareX} ${glareY}, rgba(255,255,255,0.55), transparent 62%)`;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || reduce || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    px.set(x);
    py.set(y);
    rotateY.set((x - 0.5) * 14);
    rotateX.set((0.5 - y) * 10);
  };
  const onLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <motion.div
      ref={frame}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-pack-live={live ? 'true' : undefined}
      className="pack-paper group/pack relative isolate flex aspect-[1/1.618] w-full flex-col overflow-hidden border"
      style={{
        containerType: 'inline-size',
        borderRadius: '2.4cqw',
        borderColor: 'rgba(23,20,15,0.18)',
        boxShadow: glowing
          ? `0 30px 90px -30px ${glowColor ?? 'rgba(255,255,255,0.35)'}, 0 0 0 1px rgba(255,255,255,0.05)`
          : '0 2.5cqw 5.5cqw -2.5cqw rgba(0,0,0,0.5)',
        rotateX: interactive ? rotateX : undefined,
        rotateY: interactive ? rotateY : undefined,
        transformPerspective: interactive ? 1100 : undefined,
      }}
    >
      {/* printed accent edge + crimped seal */}
      <div className="absolute inset-x-0 top-0 z-30" style={{ height: '1.1cqw', background: `linear-gradient(90deg, ${ink}, ${pack.accent})` }} />
      <div className="pack-crimp absolute inset-x-0 z-20" style={{ top: '1.1cqw', height: '2.6cqw' }} />

      {/* tear strip */}
      <div
        className="relative z-10 flex items-center justify-between border-b border-dashed border-black/20"
        style={{ marginTop: '3.8cqw', paddingInline: '7cqw', paddingBlock: '2.6cqw' }}
      >
        <span className="font-mono uppercase text-black/50" style={{ ...fs(2.7), letterSpacing: '0.24em' }}>
          Ouvrir ici
        </span>
        <div className="flex gap-[0.6cqw]" aria-hidden>
          {Array.from({ length: 8 }).map((_, i) => (
            <span
              key={i}
              className="block"
              style={{ width: '1.2cqw', height: '1.2cqw', background: i % 2 ? 'transparent' : 'rgba(23,20,15,0.55)' }}
            />
          ))}
        </div>
      </div>

      {/* paper face */}
      <div className="relative z-10 flex flex-1 flex-col" style={{ padding: `${pad}cqw` }}>
        <div className="flex items-start justify-between">
          <span
            className="display uppercase leading-none"
            style={{ ...fs(5.8), letterSpacing: '0.02em', color: '#17140f' }}
          >
            F1 <span style={{ color: 'rgba(23,20,15,0.34)' }}>Legends</span>
          </span>
          <div
            className="shrink-0 whitespace-nowrap text-right font-mono uppercase text-black/45"
            style={{ ...fs(2.9), letterSpacing: '0.14em', lineHeight: 1.3 }}
          >
            <p>N° {String(pack.cards).padStart(2, '0')}</p>
            <p>{pack.series}</p>
          </div>
        </div>

        {/* hero */}
        <div className="relative flex flex-1 flex-col items-center justify-center text-center">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              style={{ width: '108cqw', opacity: 0.085, transform: 'rotate(-8deg)' }}
              fill={ink}
            >
              <path d={CAR_PATH} />
            </svg>
          </div>
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: `radial-gradient(62% 46% at 50% 52%, ${pack.accent}3d, transparent 72%)` }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-[24%] flex flex-col gap-[2.8cqw] opacity-90">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="block"
                style={{
                  height: '0.5cqw',
                  width: `${40 + i * 18}cqw`,
                  marginLeft: `${5 + i * 8}cqw`,
                  background: `linear-gradient(90deg, transparent, ${ink})`,
                }}
              />
            ))}
          </div>

          <p className="relative font-mono uppercase" style={{ ...fs(3.1), letterSpacing: '0.4em', color: ink }}>
            Booster
          </p>
          <h3
            className="display relative uppercase"
            style={{ ...fs(nameSize), marginTop: '2cqw', lineHeight: 0.88, letterSpacing: '0.01em', color: '#17140f' }}
          >
            {name}
          </h3>
          <div style={{ width: '13cqw', height: '0.7cqw', marginTop: '3.2cqw', background: ink }} />
          <p
            className="relative hidden leading-snug text-black/65 @min-[230px]:block"
            style={{ ...fs(3.4), marginTop: '2.8cqw', maxWidth: '26ch' }}
          >
            {pack.tagline}
          </p>
        </div>
      </div>

      {/* ink band */}
      <div
        className="relative z-20"
        style={{
          height: '37%',
          backgroundColor: '#0a0c11',
          clipPath: 'polygon(0 10%, 100% 0, 100% 100%, 0 100%)',
        }}
      >
        <div className="carbon pointer-events-none absolute inset-0 opacity-50" />
        <div
          className="pointer-events-none absolute inset-x-0"
          style={{
            top: '0.7cqw',
            height: '0.4cqw',
            background: `linear-gradient(90deg, transparent, ${pack.accent} 30%, ${pack.accent}aa 70%, transparent)`,
            transform: 'rotate(-2.15deg)',
            transformOrigin: 'left center',
          }}
        />
        <div
          className="relative flex h-full items-center justify-between gap-[4cqw]"
          style={{ padding: '10cqw 7cqw 5cqw' }}
        >
          <div className="relative shrink-0 rounded-full" style={{ width: '28cqw', height: '28cqw' }}>
            <div className="pack-holo absolute inset-0 rounded-full opacity-70" />
            <div className="absolute inset-0 rounded-full border" style={{ borderColor: `${pack.accent}66` }} />
            <div className="absolute rounded-full border border-white/10" style={{ inset: '2cqw' }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <svg viewBox="0 0 24 24" style={{ width: '15.5cqw', height: '15.5cqw' }} fill="#ffffff" aria-hidden>
                <path d={CAR_PATH} />
              </svg>
            </div>
          </div>

          <div className="min-w-0 flex-1 text-right">
            <p className="display text-white" style={{ ...fs(11), lineHeight: 0.8 }}>
              {String(pack.cards).padStart(2, '0')}
            </p>
            <p className="font-mono uppercase text-white/45" style={{ ...fs(2.8), letterSpacing: '0.26em' }}>
              cartes
            </p>
            <p
              className="font-mono uppercase text-white/45"
              style={{ ...fs(2.4), letterSpacing: '0.16em', marginTop: '1.8cqw' }}
            >
              Édition scellée
            </p>
            <div
              className="ml-auto"
              style={{
                marginTop: '2.6cqw',
                width: '21cqw',
                height: '7cqw',
                background:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.85) 0 1px, transparent 1px 3px, rgba(255,255,255,0.85) 3px 5px, transparent 5px 6px, rgba(255,255,255,0.85) 6px 7px, transparent 7px 10px)',
              }}
            />
            <p
              className="font-mono uppercase text-white/25"
              style={{ ...fs(1.9), letterSpacing: '0.16em', marginTop: '1.4cqw' }}
            >
              F1 Legends · Collector
            </p>
          </div>
        </div>
        <div className="pack-crimp absolute inset-x-0 bottom-0 opacity-60" style={{ height: '1.8cqw' }} />
      </div>

      {/* foil shimmer + light sweep */}
      <div className="pack-holo pointer-events-none absolute inset-0 z-30 opacity-60 transition-opacity duration-500 group-hover/pack:opacity-100" />
      <div className="pack-sweep pointer-events-none absolute inset-0 z-30" />

      {/* edge modelling */}
      <div
        className="pointer-events-none absolute inset-0 z-30"
        style={{
          boxShadow:
            'inset 1.4cqw 0 3cqw -2cqw rgba(0,0,0,0.45), inset -1.4cqw 0 3cqw -2cqw rgba(0,0,0,0.45), inset 0 1cqw 2cqw -1.5cqw rgba(255,255,255,0.5)',
        }}
      />

      {interactive && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-40 opacity-0 mix-blend-screen transition-opacity duration-300 group-hover/pack:opacity-100"
          style={{ background: glare }}
        />
      )}
    </motion.div>
  );
}

/**
 * Memoised so a wallet tick, a world tick or a booster opening cannot force
 * every wrapper on screen to re-render: the art only depends on its props.
 */
export const PackArt = memo(PackArtBase);
