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
 * Art direction: a matte black "team issue" sleeve instead of warm paper. The
 * livery colour becomes the only saturated element (rail, eyebrow, seal, foil
 * band), the name is set as a poster in white, and the bottom band carries the
 * card count like a spec plate. The format stays a golden rectangle (1:1.618).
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
  const nameSize = name.length > 12 ? 12.2 : name.length > 9 ? 13.8 : 15.4;
  const accent = pack.accent;

  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(0, { stiffness: 170, damping: 20 });
  const rotateY = useSpring(0, { stiffness: 170, damping: 20 });
  const glareX = useTransform(px, (v) => `${v * 100}%`);
  const glareY = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(72% 52% at ${glareX} ${glareY}, rgba(255,255,255,0.4), transparent 64%)`;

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
      className="pack-ink group/pack relative isolate flex aspect-[1/1.618] w-full flex-col overflow-hidden"
      style={{
        containerType: 'inline-size',
        borderRadius: '2.2cqw',
        border: '1px solid rgba(255,255,255,0.10)',
        ['--pack-accent' as string]: accent,
        boxShadow: glowing
          ? `0 30px 90px -30px ${glowColor ?? accent}, 0 0 0 1px rgba(255,255,255,0.06)`
          : '0 2.5cqw 5.5cqw -2.5cqw rgba(0,0,0,0.75)',
        rotateX: interactive ? rotateX : undefined,
        rotateY: interactive ? rotateY : undefined,
        transformPerspective: interactive ? 1100 : undefined,
      }}
    >
      {/* livery rail + crimped seal */}
      <div
        className="absolute inset-x-0 top-0 z-30"
        style={{ height: '1.2cqw', background: `linear-gradient(90deg, ${accent}, ${accent}44 62%, transparent)` }}
      />
      <div
        className="pack-crimp absolute inset-x-0 z-20"
        style={{
          top: '1.2cqw',
          height: '2.4cqw',
          background: `repeating-linear-gradient(90deg, rgba(255,255,255,0.10) 0 1px, transparent 1px 3px), linear-gradient(180deg, #141922, #0a0d13)`,
          boxShadow: `inset 0 -1px 0 ${accent}55`,
        }}
      />

      {/* tear strip */}
      <div
        className="relative z-10 flex items-center justify-between border-b border-dashed border-white/15"
        style={{ marginTop: '3.6cqw', paddingInline: '7cqw', paddingBlock: '2.4cqw' }}
      >
        <span className="font-mono uppercase text-white/50" style={{ ...fs(2.7), letterSpacing: '0.24em' }}>
          Ouvrir ici
        </span>
        <div className="flex gap-[0.6cqw]" aria-hidden>
          {Array.from({ length: 8 }).map((_, i) => (
            <span
              key={i}
              className="block"
              style={{ width: '1.2cqw', height: '1.2cqw', background: i % 2 ? 'transparent' : `${accent}cc` }}
            />
          ))}
        </div>
      </div>

      {/* poster face */}
      <div className="relative z-10 flex flex-1 flex-col" style={{ padding: `${pad}cqw` }}>
        <div className="flex items-start justify-between">
          <span className="display uppercase leading-none text-white" style={{ ...fs(5.4), letterSpacing: '0.02em' }}>
            F1 <span className="text-white/35">Legends</span>
          </span>
          <div
            className="shrink-0 whitespace-nowrap text-right font-mono uppercase text-white/40"
            style={{ ...fs(2.8), letterSpacing: '0.14em', lineHeight: 1.35 }}
          >
            <p style={{ color: accent }}>N° {String(pack.cards).padStart(2, '0')}</p>
            <p>{pack.series}</p>
          </div>
        </div>

        {/* hero */}
        <div className="relative flex flex-1 flex-col items-center justify-center text-center">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: `radial-gradient(62% 46% at 50% 48%, ${accent}42, transparent 74%)` }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-[18%] flex flex-col gap-[2.6cqw] opacity-70">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="block"
                style={{
                  height: '0.4cqw',
                  width: `${38 + i * 20}cqw`,
                  marginLeft: `${4 + i * 10}cqw`,
                  background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
                  opacity: 0.5 - i * 0.1,
                }}
              />
            ))}
          </div>

          <p className="relative font-mono uppercase" style={{ ...fs(2.9), letterSpacing: '0.46em', color: accent }}>
            Booster
          </p>
          <h3
            className="display relative uppercase text-white"
            style={{
              ...fs(nameSize),
              marginTop: '2.2cqw',
              lineHeight: 0.86,
              letterSpacing: '0.01em',
              textShadow: `0 0 6cqw ${accent}55`,
            }}
          >
            {name}
          </h3>
          <div style={{ width: '14cqw', height: '0.6cqw', marginTop: '3cqw', background: accent }} />
          <p
            className="relative hidden leading-snug text-white/50 @min-[230px]:block"
            style={{ ...fs(3.2), marginTop: '2.6cqw', maxWidth: '26ch' }}
          >
            {pack.tagline}
          </p>
        </div>
      </div>

      {/* spec band */}
      <div
        className="relative z-20"
        style={{
          height: '35%',
          background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 18%, #0b0f16) 0%, #070a10 46%, #05070b 100%)`,
          clipPath: 'polygon(0 12%, 100% 0, 100% 100%, 0 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0"
          style={{ height: '0.5cqw', background: `linear-gradient(90deg, ${accent}, ${accent}aa 40%, transparent)` }}
        />
        <div className="carbon pointer-events-none absolute inset-0 opacity-30" />
        <div
          className="relative flex h-full items-center justify-between gap-[4cqw]"
          style={{ padding: '9cqw 7cqw 5cqw' }}
        >
          <div className="relative shrink-0 rounded-full" style={{ width: '26cqw', height: '26cqw' }}>
            <div className="pack-holo absolute inset-0 rounded-full opacity-50" />
            <div
              className="absolute inset-0 rounded-full border"
              style={{ borderColor: `${accent}aa`, boxShadow: `0 0 7cqw -1cqw ${accent}` }}
            />
            <div
              className="absolute inset-[3.4cqw] rounded-full"
              style={{ background: `radial-gradient(circle, ${accent}33, transparent 70%)` }}
            />
            <div className="absolute rounded-full border border-white/10" style={{ inset: '2cqw' }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <svg viewBox="0 0 24 24" style={{ width: '14cqw', height: '14cqw' }} fill="#ffffff" aria-hidden>
                <path d={CAR_PATH} />
              </svg>
            </div>
          </div>

          <div className="min-w-0 flex-1 text-right">
            <p className="display text-white" style={{ ...fs(12), lineHeight: 0.78 }}>
              {String(pack.cards).padStart(2, '0')}
            </p>
            <p className="font-mono uppercase" style={{ ...fs(2.7), letterSpacing: '0.3em', color: accent }}>
              cartes
            </p>
            <p className="font-mono uppercase text-white/35" style={{ ...fs(2.3), letterSpacing: '0.16em', marginTop: '1.8cqw' }}>
              Édition scellée
            </p>
            <div
              className="ml-auto"
              style={{
                marginTop: '2.4cqw',
                width: '21cqw',
                height: '6.4cqw',
                background:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.75) 0 1px, transparent 1px 3px, rgba(255,255,255,0.75) 3px 5px, transparent 5px 6px, rgba(255,255,255,0.75) 6px 7px, transparent 7px 10px)',
                opacity: 0.8,
              }}
            />
            <p className="font-mono uppercase text-white/25" style={{ ...fs(1.9), letterSpacing: '0.16em', marginTop: '1.2cqw' }}>
              F1 Legends · Collector
            </p>
          </div>
        </div>
        <div className="pack-crimp absolute inset-x-0 bottom-0 opacity-40" style={{ height: '1.6cqw' }} />
      </div>

      {/* foil shimmer + light sweep */}
      <div className="pack-holo pointer-events-none absolute inset-0 z-30 opacity-35 transition-opacity duration-500 group-hover/pack:opacity-70" />
      <div className="pack-sweep pointer-events-none absolute inset-0 z-30" />

      {/* edge modelling */}
      <div
        className="pointer-events-none absolute inset-0 z-30"
        style={{
          boxShadow:
            'inset 1.4cqw 0 3cqw -2cqw rgba(0,0,0,0.65), inset -1.4cqw 0 3cqw -2cqw rgba(0,0,0,0.65), inset 0 1cqw 2cqw -1.5cqw rgba(255,255,255,0.14)',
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
