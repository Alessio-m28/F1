import { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform, type MotionStyle } from 'framer-motion';
import { Sparkles, Star } from 'lucide-react';
import type { CardDef } from '../data/types';
import { EDITIONS, RARITIES } from '../data/rarities';
import { categoryLabel } from '../data/catalog';
import { formatCredits } from '../utils/format';
import { CardArt } from './CardArt';
import { usePrefs } from '../hooks/prefs';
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
  /** Small ribbon in the top-left, e.g. "NEW" or "VENDU". */
  ribbon?: string;
  dimmed?: boolean;
}

const SIZES: Record<CardSize, { pad: string; name: string; sub: string; meta: string; holo: string }> = {
  xs: { pad: 'p-2', name: 'text-[10.5px] leading-[1.15]', sub: 'text-[8px]', meta: 'text-[7.5px]', holo: '0.22' },
  sm: { pad: 'p-2.5', name: 'text-[12px] leading-[1.15]', sub: 'text-[8.5px]', meta: 'text-[8px]', holo: '0.26' },
  md: { pad: 'p-3', name: 'text-[15px] leading-[1.12]', sub: 'text-[9.5px]', meta: 'text-[9px]', holo: '0.3' },
  lg: { pad: 'p-4', name: 'text-[20px] leading-[1.1]', sub: 'text-[11px]', meta: 'text-[10px]', holo: '0.34' },
};

export function CardVisual({
  card,
  price,
  size = 'sm',
  interactive = true,
  tilt = false,
  onClick,
  selected,
  favorite,
  quantity,
  className,
  ribbon,
  dimmed,
}: CardVisualProps) {
  const rarity = RARITIES[card.rarity];
  const edition = EDITIONS[card.edition];
  const s = SIZES[size];
  const ref = useRef<HTMLDivElement>(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glare = useMotionTemplate`radial-gradient(220px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.3), transparent 62%)`;
  const rotateX = useSpring(useTransform(py, [-1, 1], [8, -8]), { stiffness: 220, damping: 22 });
  const rotateY = useSpring(useTransform(px, [-1, 1], [-9, 9]), { stiffness: 220, damping: 22 });

  const handleMove = (e: React.PointerEvent) => {
    if (!ref.current || e.pointerType === 'touch') return;
    const rect = ref.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    glareX.set(((nx + 1) / 2) * 100);
    glareY.set(((ny + 1) / 2) * 100);
    if (!tilt) return;
    px.set(nx);
    py.set(ny);
  };

  const reset = () => {
    px.set(0);
    py.set(0);
    glareX.set(50);
    glareY.set(50);
  };

  const metaEntries = Object.entries(card.meta).slice(0, size === 'xs' || size === 'sm' ? 2 : 4);
  const isHolo = card.rarity === 'iconic' || card.rarity === 'mythic';
  const { prefs } = usePrefs();
  const shownPrice = prefs.showValues ? price : undefined;

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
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
      aria-label={`${card.name}, ${rarity.label}`}
      style={
        {
          ...(tilt ? { rotateX, rotateY, transformPerspective: 900 } : {}),
          ...(interactive
            ? { '--rarity-glow': `color-mix(in srgb, ${rarity.color} 55%, transparent)` }
            : {}),
        } as unknown as MotionStyle
      }
      whileHover={interactive ? { y: -7, scale: 1.025 } : undefined}
      whileTap={interactive ? { scale: 0.978 } : undefined}
      transition={{ type: 'spring', stiffness: 430, damping: 28, mass: 0.7 }}
      className={cx(
        'rarity-' + card.rarity,
        'card-sheen group relative isolate aspect-[3/4.15] w-full select-none overflow-hidden rounded-[11px]',
        'border transition-shadow duration-300',
        onClick && 'cursor-pointer focus-ring',
        interactive && 'will-change-transform hover:shadow-[0_26px_60px_-24px_var(--rarity-glow)]',
        selected && 'ring-2 ring-white/80 ring-offset-2 ring-offset-[#06070a]',
        dimmed && 'opacity-40 saturate-50',
        className,
      )}
    >
      {/* rarity frame */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[11px]"
        style={{
          borderColor: `color-mix(in srgb, ${rarity.color} 55%, transparent)`,
          boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.04), 0 0 0 1px color-mix(in srgb, ${rarity.color} 24%, transparent)`,
        }}
      />

      {/* artwork */}
      <div className="card-artwork absolute inset-0">
        <CardArt card={card} />
      </div>

      {/* readability gradients */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06080c] via-[#06080c]/50 to-transparent" />

      {isHolo && <div className="holo pointer-events-none absolute inset-0 rounded-[11px]" style={{ opacity: 0.9 }} />}

      {interactive && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-[5] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glare }}
        />
      )}

      {/* top row */}
      <div className={cx('relative z-10 flex items-start justify-between gap-1', s.pad, 'pb-0')}>
        <span
          className="rounded border px-1 py-[2px] font-mono text-[7.5px] uppercase tracking-[0.1em] backdrop-blur-sm"
          style={{
            borderColor: `color-mix(in srgb, ${edition.accent} 40%, transparent)`,
            color: edition.accent,
            background: 'rgba(6,8,12,0.55)',
          }}
        >
          {edition.short}
        </span>
        <div className="flex items-center gap-1">
          {favorite && <Star className="h-3 w-3 fill-[#ffcc4d] text-[#ffcc4d] drop-shadow" />}
          {card.rarity === 'iconic' && <Sparkles className="h-3 w-3 text-white" />}
          <span
            className="rounded px-1 py-[2px] font-mono text-[7.5px] uppercase tracking-[0.08em] text-white/90 backdrop-blur-sm"
            style={{ background: 'rgba(6,8,12,0.6)', boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${rarity.color} 45%, transparent)` }}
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
      <div className={cx('absolute inset-x-0 bottom-0 z-10', s.pad)}>
        <div className="mb-1 flex items-center gap-1.5">
          <span className="h-[2px] w-4 rounded-full" style={{ background: rarity.color }} />
          <span className={cx('font-mono uppercase tracking-[0.16em] text-white/45', s.meta)}>{categoryLabel(card.category)}</span>
          {quantity && quantity > 1 && (
            <span className="ml-auto rounded bg-white/15 px-1 font-mono text-[8px] text-white">×{quantity}</span>
          )}
        </div>
        <h3 className={cx('display uppercase text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]', s.name)} style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {card.name}
        </h3>
        <p className={cx('mt-0.5 truncate text-white/55', s.sub)}>{card.subtitle}</p>

        {size !== 'xs' && (
          <div className={cx('mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 border-t border-white/[0.08] pt-1.5', s.meta)}>
            {metaEntries.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-1">
                <span className="truncate font-mono uppercase tracking-wider text-white/35">{label}</span>
                <span className="num truncate text-white/85">{value}</span>
              </div>
            ))}
          </div>
        )}

        {shownPrice !== undefined && (
          <div className="mt-1.5 flex items-center justify-between">
            <span className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-white/35">Valeur</span>
            <span className={cx('num font-semibold', size === 'xs' ? 'text-[9px]' : 'text-[10.5px]')} style={{ color: rarity.color }}>
              {formatCredits(shownPrice)}
            </span>
          </div>
        )}
      </div>

    </motion.div>
  );
}
