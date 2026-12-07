import { Sparkles } from 'lucide-react';
import type { PackConfig } from '../data/packs';
import { cx } from './ui';

/**
 * The physical booster artwork. Purely CSS/SVG so it stays crisp at any size
 * and can be re-used by the opening ceremony.
 */
export function PackArt({
  pack,
  size = 'md',
  glowing = false,
  glowColor,
}: {
  pack: PackConfig;
  size?: 'sm' | 'md' | 'lg';
  glowing?: boolean;
  /** Override the halo colour, e.g. with the best card's rarity colour. */
  glowColor?: string;
}) {
  const scale = { sm: 'p-3', md: 'p-4', lg: 'p-5' }[size];
  const background = `linear-gradient(155deg, ${pack.accent}2e 0%, #0a0c12 38%, #06070b 70%, ${pack.accent}22 100%)`;

  if (size === 'sm') {
    return (
      <div
        className="relative isolate flex aspect-[3/4.3] w-full items-center justify-center overflow-hidden rounded-lg border border-white/10"
        style={{ background }}
      >
        <div
          className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full blur-2xl"
          style={{ background: pack.accent, opacity: 0.22 }}
        />
        <div className="pointer-events-none absolute inset-0 carbon opacity-30" />
        <div
          className="relative flex h-11 w-11 items-center justify-center rounded-lg border"
          style={{ borderColor: `${pack.accent}55`, background: `${pack.accent}18` }}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill={pack.accent} aria-hidden>
            <path d="M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx(
        'relative isolate flex aspect-[3/4.3] w-full flex-col overflow-hidden rounded-xl border border-white/12',
        scale,
      )}
      style={{
        background,
        boxShadow: glowing ? `0 30px 90px -30px ${glowColor ?? 'rgba(255,255,255,0.35)'}` : undefined,
      }}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full blur-2xl"
        style={{ background: pack.accent, opacity: 0.28 }}
      />
      <div className="pointer-events-none absolute inset-0 carbon opacity-40" />
      <div className="sheen pointer-events-none absolute inset-0" />

      <div className="relative flex items-center justify-between">
        <span className="font-mono text-[8px] uppercase tracking-[0.2em] text-white/55">F1 Legends</span>
        <span className="font-mono text-[7.5px] uppercase tracking-[0.14em]" style={{ color: pack.accent }}>
          {pack.series}
        </span>
      </div>

      <div className="relative mt-auto mb-auto flex flex-col items-center py-3 text-center">
        <div
          className="relative flex h-14 w-14 items-center justify-center rounded-xl border"
          style={{ borderColor: `${pack.accent}55`, background: `${pack.accent}18` }}
        >
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill={pack.accent} aria-hidden>
            <path d="M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z" />
          </svg>
          {pack.id === 'limited' && (
            <Sparkles className="absolute -right-1.5 -top-1.5 h-4 w-4 text-white" />
          )}
        </div>
        <h3 className="display mt-3 text-[17px] uppercase leading-tight tracking-wide text-white">{pack.name}</h3>
        <p className="mt-1 max-w-[15ch] text-[9.5px] leading-snug text-white/55">{pack.tagline}</p>
      </div>

      <div className="relative mt-auto">
        <div className="mb-2 h-px w-full" style={{ background: `linear-gradient(90deg, transparent, ${pack.accent}88, transparent)` }} />
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono text-[7px] uppercase tracking-[0.16em] text-white/40">{pack.cards} cartes</p>
            <p className="mt-0.5 font-mono text-[7px] uppercase tracking-[0.16em] text-white/30">Booster scellé</p>
          </div>
          <div className="flex h-6 items-end gap-[2px]" aria-hidden>
            {[3, 6, 4, 8, 5, 9, 4, 7, 3, 6, 8, 5].map((h, i) => (
              <span key={i} className="w-[2px] bg-white/45" style={{ height: `${h + 4}px` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
