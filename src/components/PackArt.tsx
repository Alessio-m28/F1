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

const shortName = (name: string) => name.replace(/^Booster\s+/i, '');

/** Sizes are expressed in container-width units so the wrapper scales as one object. */
const fs = (size: number) => ({ fontSize: `${size}cqw` }) as const;

interface FoilPalette {
  foil: string;
  grain: string;
  edge: string;
  crimp: string;
  checker: string;
  checkOpacity: number;
  slash: string;
  slashGlow: string;
  logo: string;
  logoShadow: string;
  line: string;
  label: string;
  meta: string;
  sheen: string;
  shadow: string;
}

/**
 * Two physical wrappers share one printed layout:
 * - Classique: matte black foil, graphite checkerboard, red tears.
 * - Ultra: the same plate on a gold foil, with the printer's ink reversed so
 *   the wordmark and the checks stay legible.
 */
function paletteFor(pack: PackConfig): FoilPalette {
  const gold = pack.id === 'ultra';
  if (gold) {
    return {
      foil:
        'radial-gradient(120% 92% at 22% 0%, #fff6d2 0%, #f0d072 24%, #d1a63a 50%, #9c7318 76%, #63470b 100%)',
      grain:
        'repeating-linear-gradient(112deg, rgba(255,255,255,0.10) 0 1px, transparent 1px 5px), repeating-linear-gradient(22deg, rgba(80,52,4,0.10) 0 1px, transparent 1px 7px)',
      edge: 'rgba(255,237,170,0.55)',
      crimp:
        'repeating-linear-gradient(90deg, rgba(255,249,214,0.85) 0 1px, rgba(90,60,6,0.55) 1px 3px, rgba(255,240,180,0.30) 3px 5px), linear-gradient(180deg, #ffeeb0 0%, #d9b04a 45%, #8e6716 100%)',
      checker: 'repeating-conic-gradient(rgba(28,19,3,0.72) 0% 25%, rgba(92,64,10,0.34) 0% 50%)',
      checkOpacity: 0.9,
      slash:
        'linear-gradient(115deg, #ff5a4a 0%, #e10600 45%, #8d0300 100%)',
      slashGlow: 'drop-shadow(0 0 2.2cqw rgba(120,4,0,0.45))',
      logo: '#160f02',
      logoShadow: '0 0.3cqw 0 rgba(255,245,205,0.35)',
      line: '#e10600',
      label: '#1a1203',
      meta: 'rgba(26,18,3,0.62)',
      sheen:
        'linear-gradient(115deg, transparent 18%, rgba(255,255,255,0.30) 30%, transparent 42%, transparent 58%, rgba(255,246,214,0.18) 72%, transparent 86%)',
      shadow: '0 2.5cqw 5.5cqw -2.5cqw rgba(0,0,0,0.7)',
    };
  }
  return {
    foil:
      'radial-gradient(120% 92% at 20% 0%, #34363b 0%, #1b1d21 32%, #0d0f12 62%, #050506 100%)',
    grain:
      'repeating-linear-gradient(112deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 5px), repeating-linear-gradient(22deg, rgba(0,0,0,0.28) 0 1px, transparent 1px 7px)',
    edge: 'rgba(255,255,255,0.16)',
    crimp:
      'repeating-linear-gradient(90deg, rgba(233,238,246,0.75) 0 1px, rgba(22,24,29,0.9) 1px 3px, rgba(190,198,210,0.28) 3px 5px), linear-gradient(180deg, #d5dae2 0%, #737a86 45%, #23262c 100%)',
    checker: 'repeating-conic-gradient(rgba(255,255,255,0.26) 0% 25%, rgba(8,9,11,0.55) 0% 50%)',
    checkOpacity: 0.8,
    slash:
      'linear-gradient(115deg, #ff463b 0%, #d90500 48%, #780000 100%)',
    slashGlow: 'drop-shadow(0 0 2.4cqw rgba(225,6,0,0.55))',
    logo: '#ffffff',
    logoShadow: '0 0.3cqw 1.2cqw rgba(0,0,0,0.45)',
    line: '#e10600',
    label: '#ffffff',
    meta: 'rgba(255,255,255,0.5)',
    sheen:
      'linear-gradient(115deg, transparent 18%, rgba(255,255,255,0.14) 30%, transparent 42%, transparent 58%, rgba(255,255,255,0.08) 72%, transparent 86%)',
    shadow: '0 2.5cqw 5.5cqw -2.5cqw rgba(0,0,0,0.8)',
  };
}

/**
 * The booster wrapper.
 *
 * Art direction: a sealed foil sleeve printed like the team-issue packs —
 * checkerboard flag bands in opposite corners, two red tears, and the
 * F1 LEGENDS wordmark printed large with the booster's own name underneath
 * (CLASSIQUE or ULTRA). The ULTRA is the same plate on gold foil.
 *
 * When `interactive`, the pack tilts in 3D under the pointer and a glare
 * follows the cursor; both are disabled for reduced motion.
 */
function PackArtBase({
  pack,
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
  const palette = paletteFor(pack);
  const label = shortName(pack.name).toUpperCase();
  const accent = pack.accent;

  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(0, { stiffness: 170, damping: 20 });
  const rotateY = useSpring(0, { stiffness: 170, damping: 20 });
  const glareX = useTransform(px, (v) => `${v * 100}%`);
  const glareY = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(72% 52% at ${glareX} ${glareY}, rgba(255,255,255,0.38), transparent 64%)`;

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
        borderRadius: '2.4cqw',
        border: `1px solid ${palette.edge}`,
        background: palette.foil,
        ['--pack-accent' as string]: accent,
        boxShadow: glowing
          ? `0 30px 90px -30px ${glowColor ?? accent}, 0 0 0 1px rgba(255,255,255,0.06)`
          : palette.shadow,
        rotateX: interactive ? rotateX : undefined,
        rotateY: interactive ? rotateY : undefined,
        transformPerspective: interactive ? 1100 : undefined,
      }}
    >
      {/* brushed foil grain */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: palette.grain, opacity: 0.55, mixBlendMode: 'overlay' }}
      />

      {/* checkerboard flag bands, opposite corners like the printed reference */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: '-10%',
          top: '5.5%',
          width: '78%',
          height: '18%',
          transform: 'rotate(-5deg)',
          backgroundImage: palette.checker,
          backgroundSize: '6.4cqw 6.4cqw',
          opacity: palette.checkOpacity,
          clipPath: 'polygon(0 0, 100% 0, 84% 100%, 0 100%)',
          maskImage: 'linear-gradient(112deg, #000 46%, transparent 96%)',
          WebkitMaskImage: 'linear-gradient(112deg, #000 46%, transparent 96%)',
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          right: '-12%',
          bottom: '6%',
          width: '80%',
          height: '20%',
          transform: 'rotate(6deg)',
          backgroundImage: palette.checker,
          backgroundSize: '6.4cqw 6.4cqw',
          opacity: palette.checkOpacity,
          clipPath: 'polygon(12% 0, 100% 0, 100% 100%, 0 100%)',
          maskImage: 'linear-gradient(292deg, #000 46%, transparent 96%)',
          WebkitMaskImage: 'linear-gradient(292deg, #000 46%, transparent 96%)',
        }}
      />

      {/* red tears: one pair top-right, one long mark bottom-left */}
      <span
        className="pointer-events-none absolute"
        style={{
          right: '2%',
          top: '10%',
          width: '46%',
          height: '4.6%',
          transform: 'rotate(-36deg)',
          background: palette.slash,
          clipPath: 'polygon(0 100%, 62% 0, 100% 0, 40% 100%)',
          filter: palette.slashGlow,
        }}
      />
      <span
        className="pointer-events-none absolute"
        style={{
          right: '-2%',
          top: '17%',
          width: '30%',
          height: '3%',
          transform: 'rotate(-36deg)',
          background: palette.slash,
          clipPath: 'polygon(0 100%, 66% 0, 100% 0, 36% 100%)',
          opacity: 0.85,
          filter: palette.slashGlow,
        }}
      />
      <span
        className="pointer-events-none absolute"
        style={{
          left: '0%',
          bottom: '15%',
          width: '40%',
          height: '4.2%',
          transform: 'rotate(-36deg)',
          background: palette.slash,
          clipPath: 'polygon(0 0, 60% 0, 100% 100%, 40% 100%)',
          filter: palette.slashGlow,
        }}
      />
      <span
        className="pointer-events-none absolute"
        style={{
          left: '9%',
          bottom: '11%',
          width: '26%',
          height: '2.6%',
          transform: 'rotate(-36deg)',
          background: palette.slash,
          clipPath: 'polygon(0 0, 64% 0, 100% 100%, 38% 100%)',
          opacity: 0.8,
          filter: palette.slashGlow,
        }}
      />

      {/* crimped foil seals */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20"
        style={{ height: '5.4%', background: palette.crimp, boxShadow: 'inset 0 -1px 0 rgba(0,0,0,0.55)' }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20"
        style={{ height: '4.8%', background: palette.crimp, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)' }}
      />

      {/* printed plate */}
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-[11%] pb-[7%] pt-[8%] text-center">
        <div style={{ transform: 'skewX(-9deg)' }} aria-hidden>
          <div
            className="display font-bold italic"
            style={{
              ...fs(21.5),
              lineHeight: 0.78,
              letterSpacing: '-0.04em',
              color: palette.logo,
              textShadow: palette.logoShadow,
            }}
          >
            F1
          </div>
          <div
            className="display font-bold italic"
            style={{
              ...fs(11.2),
              lineHeight: 0.9,
              letterSpacing: '0.005em',
              color: palette.logo,
              textShadow: palette.logoShadow,
            }}
          >
            LEGENDS
          </div>
        </div>

        <div
          style={{
            marginTop: '4.8cqw',
            width: '54%',
            height: '0.85cqw',
            minHeight: 2,
            borderRadius: '99px',
            background: palette.line,
            boxShadow: pack.id === 'ultra' ? '0 0.4cqw 1.6cqw rgba(0,0,0,0.25)' : '0 0 2cqw rgba(225,6,0,0.45)',
          }}
        />

        <p
          className="font-display font-bold uppercase"
          style={{
            ...fs(4.6),
            marginTop: '4cqw',
            letterSpacing: '0.52em',
            paddingLeft: '0.52em',
            color: palette.label,
            textShadow: pack.id === 'ultra' ? '0 0.2cqw 0 rgba(255,247,214,0.4)' : '0 0.2cqw 1cqw rgba(0,0,0,0.5)',
          }}
        >
          {label}
        </p>

        <p
          className="font-mono uppercase"
          style={{
            ...fs(2.15),
            marginTop: '1.8cqw',
            letterSpacing: '0.22em',
            color: palette.meta,
          }}
        >
          {String(pack.cards).padStart(2, '0')} cartes · édition scellée
        </p>
      </div>

      {/* satin sheen + slow foil sweep */}
      <div className="pointer-events-none absolute inset-0 z-30" style={{ background: palette.sheen }} />
      <div className="pack-sweep pointer-events-none absolute inset-0 z-30 opacity-30" />

      {/* edge modelling */}
      <div
        className="pointer-events-none absolute inset-0 z-30"
        style={{
          boxShadow:
            'inset 1.6cqw 0 3.4cqw -2.2cqw rgba(0,0,0,0.6), inset -1.6cqw 0 3.4cqw -2.2cqw rgba(0,0,0,0.6), inset 0 1cqw 2cqw -1.5cqw rgba(255,255,255,0.18)',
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
