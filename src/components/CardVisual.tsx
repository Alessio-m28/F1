import { memo, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionStyle,
} from 'framer-motion';
import { Sparkles, Star } from 'lucide-react';
import type { CardDef } from '../data/types';
import { EDITIONS, RARITIES } from '../data/rarities';
import { categoryLabel } from '../data/catalog';
import { formatCredits, hashString, seededRandom } from '../utils/format';
import { VARIANT_BY_KEY, type VariantKey } from '../data/variants';
import { CardArt } from './CardArt';
import { usePrefs } from '../hooks/prefs';
import { useStill } from './motion';
import { cx } from './ui';

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

export interface CardVisualProps {
  card: CardDef;
  price?: number;
  size?: CardSize;
  interactive?: boolean;
  tilt?: boolean;
  onClick?: () => void;
  selected?: boolean;
  favorite?: boolean;
  quantity?: number;
  className?: string;
  /** Load the artwork now, without the lazy delay. Used during a reveal. */
  eager?: boolean;
  /** Small ribbon in the top-left, e.g. "NEW" or "VENDU". */
  ribbon?: string;
  dimmed?: boolean;
  /** Rare finish owned on this copy. */
  variant?: VariantKey;
}

const SIZES: Record<CardSize, { pad: string; name: string; sub: string; meta: string }> = {
  xs: { pad: 'p-2', name: 'text-[10.5px] leading-[1.15]', sub: 'text-[8px]', meta: 'text-[7.5px]' },
  sm: { pad: 'p-2.5', name: 'text-[12px] leading-[1.15]', sub: 'text-[8.5px]', meta: 'text-[8px]' },
  md: { pad: 'p-3', name: 'text-[15px] leading-[1.12]', sub: 'text-[9.5px]', meta: 'text-[9px]' },
  lg: { pad: 'p-4', name: 'text-[20px] leading-[1.1]', sub: 'text-[11px]', meta: 'text-[10px]' },
};

/** Decorative particles per rarity. Zero on the low tiers keeps big grids cheap. */
const SPARK_COUNT: Record<string, number> = {
  common: 0,
  uncommon: 2,
  rare: 3,
  epic: 5,
  legendary: 8,
  mythic: 11,
  iconic: 14,
};

/** Two-column spec rows on a 142px card need short labels to stay readable. */
const SHORT_META: Record<string, string> = {
  victoires: 'VIC.',
  podiums: 'POD.',
  titres: 'TIT.',
  courses: 'C.',
  'pole positions': 'POLE',
  poles: 'POLE',
  'meilleur tour': 'M.T.',
  saisons: 'SAIS.',
  saison: 'SAIS.',
  longueur: 'LONG.',
  virages: 'VIR.',
  'années': 'ANS',
  ecuries: 'ÉCUR.',
  'écuries': 'ÉCUR.',
  pilotes: 'PIL.',
  'première apparition': '1RE APP.',
  série: 'SÉR.',
  serie: 'SÉR.',
  surnom: 'SUR.',
  nationalité: 'NAT.',
  'meme collection': 'MEME',
};

const NATIONALITY_CODE: Record<string, string> = {
  'Royaume-Uni': 'GB',
  Italie: 'IT',
  France: 'FR',
  Autriche: 'AT',
  Irlande: 'IE',
};

function compactMetaLabel(label: string, size: CardSize): string {
  // Only the full-bleed card can afford long labels; below that they were
  // rendered as "SU…" or "SAISO…" on phone-width cards.
  if (size === 'lg') return label;
  return SHORT_META[label.toLowerCase()] ?? label;
}

function CardVisualBase({
  card,
  price,
  size = 'sm',
  eager = false,
  interactive = true,
  tilt = false,
  onClick,
  selected,
  favorite,
  quantity,
  className,
  ribbon,
  dimmed,
  variant,
}: CardVisualProps) {
  const rarity = RARITIES[card.rarity];
  const finish = variant ? VARIANT_BY_KEY[variant] : undefined;
  const edition = EDITIONS[card.edition];
  const s = SIZES[size];
  const ref = useRef<HTMLDivElement>(null);
  const { prefs } = usePrefs();
  const still = useStill(prefs.reduceMotion);
  const cameraOff = still || prefs.reduceCamera;
  const particlesOff = still || prefs.reduceParticles;
  const flashOff = still || prefs.reduceFlash;

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const hover = useMotionValue(0);
  const springX = useSpring(px, { stiffness: 190, damping: 24, mass: 0.55 });
  const springY = useSpring(py, { stiffness: 190, damping: 24, mass: 0.55 });
  const lift = useSpring(hover, { stiffness: 260, damping: 28 });

  const tiltStrength = tilt ? 1.35 : 1;
  const rotateX = useTransform(springY, [-1, 1], [10 * tiltStrength, -10 * tiltStrength]);
  const rotateY = useTransform(springX, [-1, 1], [-11 * tiltStrength, 11 * tiltStrength]);
  const liftY = useTransform(lift, [0, 1], [0, tilt ? -12 : -8]);
  const liftScale = useTransform(lift, [0, 1], [1, tilt ? 1.04 : 1.028]);
  const artX = useTransform(springX, [-1, 1], [7 * tiltStrength, -7 * tiltStrength]);
  const artY = useTransform(springY, [-1, 1], [5 * tiltStrength, -5 * tiltStrength]);
  const glareX = useTransform(springX, [-1, 1], [22, 78]);
  const glareY = useTransform(springY, [-1, 1], [18, 82]);
  const mxRaw = useTransform(springX, [-1, 1], [0, 100]);
  const myRaw = useTransform(springY, [-1, 1], [0, 100]);
  const mx = useMotionTemplate`${mxRaw}%`;
  const my = useMotionTemplate`${myRaw}%`;
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.12), rgba(255,255,255,0.03) 28%, transparent 62%)`;
  // Text sits on the surface: it drifts a couple of pixels against the artwork.
  const textX = useTransform(springX, [-1, 1], [-3, 3]);
  const textY = useTransform(springY, [-1, 1], [-2, 2]);
  const [burst, setBurst] = useState(0);

  const handleMove = (e: React.PointerEvent) => {
    if (!ref.current || e.pointerType === 'touch' || cameraOff) return;
    const rect = ref.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    px.set(nx);
    py.set(ny);
    hover.set(1);
  };

  const reset = () => {
    px.set(0);
    py.set(0);
    hover.set(0);
  };

  // Legendary, mythic and iconic carry the rarity tint instead of the old foil.
  const tinted = card.rarity === 'legendary' || card.rarity === 'mythic' || card.rarity === 'iconic';
  const activeRing = tinted;
  const prismatic = ['rare', 'epic', 'legendary', 'mythic', 'iconic'].includes(card.rarity);
  const sparks = useMemo(() => {
    const count = particlesOff ? 0 : Math.min(SPARK_COUNT[card.rarity] ?? 0, size === 'xs' ? 5 : 14);
    const rng = seededRandom(hashString(card.id));
    return Array.from({ length: count }).map((_, i) => ({
      left: 8 + rng() * 84,
      top: 8 + rng() * 74,
      size: 1 + rng() * 2.6,
      delay: rng() * 3.8,
      duration: 2.6 + rng() * 2.8,
      drift: -12 - rng() * 26,
      gold: i % 3 === 0,
    }));
  }, [card.id, card.rarity, particlesOff, size]);

  const metaEntries = Object.entries(card.meta)
    .filter(
      ([label]) =>
        !(
          card.category === 'principal' &&
          size !== 'lg' &&
          (label === 'Saisons' || label === 'Écurie')
        ),
    )
    .slice(0, size === 'lg' ? 4 : 2);
  const shownPrice = prefs.showValues ? price : undefined;

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerDown={(e) => {
        if (e.pointerType === 'touch') hover.set(0.55);
        if (!still) setBurst((n) => n + 1);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      onPointerLeave={reset}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={`${card.name}, ${rarity.label}${finish ? `, variante ${finish.label}` : ''}`}
      style={
        {
          '--rarity': rarity.color,
          '--rarity-soft': rarity.colorSoft,
          '--rarity-deep': `color-mix(in srgb, ${rarity.color} 28%, #05070a)`,
          '--rarity-glow': `color-mix(in srgb, ${rarity.color} 55%, transparent)`,
          '--mx': mx,
          '--my': my,
          '--pointer-x': mx,
          '--pointer-y': my,
          ...(cameraOff ? {} : { rotateX, rotateY, transformPerspective: 1100, y: liftY, scale: liftScale }),
        } as unknown as MotionStyle
      }
      whileTap={interactive ? { scale: 0.978 } : undefined}
      transition={{ type: 'spring', stiffness: 430, damping: 28, mass: 0.7 }}
      className={cx(
        'card-visual',
        `card-rarity-${card.rarity}`,
        finish && `card-variant card-variant-${finish.key}`,
        'group relative isolate aspect-[3/4.15] w-full select-none overflow-hidden rounded-[12px]',
        onClick && 'cursor-pointer focus-ring',
        interactive && 'card-interactive',
        tilt && 'card-feature',
        selected && 'card-selected ring-2 ring-white/85 ring-offset-2 ring-offset-[#06070a]',
        dimmed && 'opacity-40 saturate-50',
        still && 'card-still',
        cameraOff && 'card-no-camera',
        (size === 'xs' || size === 'sm') && 'card-static',
        className,
      )}
      data-rarity={card.rarity}
      data-variant={finish?.key}
    >
      {/* livery rail + matte plate: the new frame holds the art, it does not compete with it */}
      <span className="card-rail" aria-hidden />
      <div className="card-metal pointer-events-none absolute inset-0 rounded-[10px]" aria-hidden />
      <div className="card-inner absolute inset-[3px] overflow-hidden rounded-[8px]">
        <motion.div
          className={cx('card-artwork absolute', card.category === 'principal' ? 'inset-0' : 'inset-[-2.5%]')}
          style={cameraOff ? undefined : { x: artX, y: artY, scale: card.category === 'principal' ? 1.03 : 1.07 }}
        >
          <CardArt card={card} eager={eager} />
        </motion.div>

        {/* carbon fibre grain, artwork shading and speed texture */}
        <div className="card-carbon pointer-events-none absolute inset-0 opacity-[0.17]" aria-hidden />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(3,5,9,0.35)_0%,transparent_28%,transparent_52%,rgba(3,5,9,0.9)_100%)]" />
        {prismatic && <div className="card-speedlines pointer-events-none absolute inset-0 opacity-[0.08]" aria-hidden />}

        {/* rarity tint: 90% transparent colour filter over the artwork */}
        {tinted && <div className="card-tint pointer-events-none absolute inset-0" aria-hidden />}
        {tinted && <div className="card-rank pointer-events-none absolute inset-0" aria-hidden />}
        {card.rarity === 'uncommon' && <div className="card-satin pointer-events-none absolute inset-0" aria-hidden />}
        {activeRing && <div className="card-energy-ring pointer-events-none absolute inset-0" aria-hidden />}
        {finish && (
          <div
            className="card-variant-layer pointer-events-none absolute inset-0 z-[5]"
            style={{ '--variant': finish.color } as React.CSSProperties}
            aria-hidden
          />
        )}

        {/* tactile glare follows the pointer (and lights up on press) */}
        <motion.div
          className="card-glare pointer-events-none absolute inset-0 z-[6]"
          style={{ background: glare }}
        />
        <div className="card-shine pointer-events-none absolute inset-0" aria-hidden />
        <div className="card-sheen pointer-events-none absolute inset-0 z-[7]" aria-hidden />
        {burst > 0 && (
          <motion.span
            key={burst}
            className="pointer-events-none absolute inset-0 z-[11] rounded-[9px]"
            style={{ background: `radial-gradient(circle at 50% 50%, ${rarity.color}66, transparent 66%)` }}
            initial={{ opacity: 0.55, scale: 0.55 }}
            animate={{ opacity: 0, scale: 1.25 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden
          />
        )}
        {!flashOff && activeRing && <div className="card-flash pointer-events-none absolute inset-0 z-[8]" aria-hidden />}

        {/* floating dust for high rarities, only mounted when the pref allows it */}
        {sparks.length > 0 && (
          <div className="card-sparks pointer-events-none absolute inset-0 z-[9]" aria-hidden>
            {sparks.map((spark, i) => (
              <span
                key={i}
                className="card-spark"
                style={{
                  left: `${spark.left}%`,
                  top: `${spark.top}%`,
                  width: spark.size,
                  height: spark.size,
                  animationDelay: `${spark.delay}s`,
                  animationDuration: `${spark.duration}s`,
                  '--spark-drift': `${spark.drift}px`,
                  background: spark.gold ? '#ffffff' : rarity.color,
                  boxShadow: `0 0 7px ${rarity.color}`,
                } as React.CSSProperties}
              />
            ))}
          </div>
        )}

        {/* top row */}
        <div className={cx('relative z-10 flex items-start justify-between gap-1', s.pad, 'pb-0')}>
          <div className="flex min-w-0 flex-col items-start gap-1">
            <span
              className="rounded border px-1 py-[2px] font-mono text-[7.5px] uppercase tracking-[0.1em]"
              style={{
                borderColor: `color-mix(in srgb, ${edition.accent} 42%, transparent)`,
                color: edition.accent,
                background: 'rgba(6,8,12,0.58)',
              }}
            >
              {edition.short}
            </span>
            {finish && (
              <span
                className="card-variant-chip"
                style={{ '--variant': finish.color } as React.CSSProperties}
                title={finish.hint}
              >
                {finish.short}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {favorite && <Star className="h-3 w-3 fill-[#ffcc4d] text-[#ffcc4d] drop-shadow" />}
            {card.rarity === 'iconic' && <Sparkles className="h-3 w-3 text-white" />}
            <span
              className="rounded-[3px] px-1.5 py-[2px] font-mono text-[7.5px] font-bold uppercase tracking-[0.08em]"
              style={{ background: rarity.color, color: '#06080d' }}
            >
              {rarity.label}
            </span>
          </div>
        </div>

        {ribbon && (
          <div className="absolute left-0 top-[26px] z-10 rounded-r bg-racing px-2 py-[3px] font-mono text-[8px] font-bold uppercase tracking-wider text-white shadow-lg">
            {ribbon}
          </div>
        )}

        {/* footer */}
        <motion.div
          className={cx('absolute inset-x-0 bottom-0 z-10', s.pad)}
          style={cameraOff ? undefined : { x: textX, y: textY }}
        >
          <span className="card-livery-slash" aria-hidden />
          <div className="relative mb-1 flex items-center gap-1.5">
            <span className="h-[2px] w-4 rounded-full" style={{ background: rarity.color }} />
            <span className={cx('font-mono uppercase tracking-[0.16em] text-white/50', s.meta)}>
              {categoryLabel(card.category)}
            </span>
            {quantity && quantity > 1 && (
              <span className="ml-auto rounded bg-white/15 px-1 font-mono text-[8px] text-white">×{quantity}</span>
            )}
          </div>
          <h3
            className={cx('relative display uppercase leading-[0.95] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]', s.name)}
            style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          >
            {card.name}
          </h3>
          <p className={cx('relative mt-0.5 truncate text-white/55', s.sub)}>{card.subtitle}</p>

          {size !== 'xs' && (
            <div className={cx('card-spec relative mt-1.5', s.meta)}>
              {metaEntries.map(([label, value]) => (
                <div key={label}>
                  <span>{compactMetaLabel(label, size)}</span>
                  <span className="num">
                    {label === 'Nationalité' && size !== 'lg'
                      ? (NATIONALITY_CODE[value] ?? value)
                      : value}
                  </span>
                </div>
              ))}
            </div>
          )}

          {shownPrice !== undefined && (
            <div className="card-value relative">
              <span>Valeur</span>
              <span className={size === 'xs' ? 'text-[9px]' : 'text-[10.5px]'}>{formatCredits(shownPrice)}</span>
            </div>
          )}
        </motion.div>
      </div>

      {/* outer edge highlights; separate from the clipping inner surface */}
      <div className="card-edge pointer-events-none absolute inset-0 rounded-[12px]" aria-hidden />
      {activeRing && (
        <div
          className="pointer-events-none absolute inset-0 rounded-[12px] transition-shadow duration-500 group-hover:shadow-[0_30px_80px_-24px_var(--rarity-glow)]"
          aria-hidden
          style={{ boxShadow: `0 24px 54px -26px ${rarity.color}99` }}
        />
      )}
    </motion.div>
  );
}

/**
 * Memoised: a card only depends on its props, so credit ticks, world ticks and
 * booster openings no longer re-render every thumbnail of a grid.
 */
export const CardVisual = memo(CardVisualBase);
