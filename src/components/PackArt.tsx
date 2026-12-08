import { Sparkles } from 'lucide-react';
import type { PackConfig } from '../data/packs';

const CAR_PATH =
  'M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z';

const shortName = (name: string) => name.replace(/^Booster\s+/i, '');

/** Sizes are expressed in container-width units so the wrapper scales as one object. */
const fs = (size: number) => ({ fontSize: `${size}cqw` }) as const;

/**
 * The booster wrapper.
 *
 * Art direction: minimal print. Warm paper, one accent ink, a perforated tear
 * edge and a foil-sealed emblem. The format is a golden rectangle (1:1.618),
 * so the pack reads as a designed object rather than a dark card.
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
  const pad = { sm: 5.5, md: 6.5, lg: 7 }[size];
  const name = shortName(pack.name);
  const nameSize = name.length > 12 ? 9.4 : name.length > 9 ? 10.4 : 11.6;
  /** Accent darkened towards ink so it stays legible on paper. */
  const ink = `color-mix(in srgb, ${pack.accent} 52%, #201b13)`;

  return (
    <div
      className="pack-paper relative isolate flex aspect-[1/1.618] w-full flex-col overflow-hidden border"
      style={{
        containerType: 'inline-size',
        borderRadius: '2.4cqw',
        borderColor: 'rgba(23,20,15,0.16)',
        boxShadow: glowing
          ? `0 30px 90px -30px ${glowColor ?? 'rgba(255,255,255,0.35)'}`
          : '0 2.5cqw 5cqw -2.5cqw rgba(0,0,0,0.45)',
      }}
    >
      {/* accent edge + printed keyline */}
      <div className="absolute inset-x-0 top-0 z-10" style={{ height: '1.3cqw', background: pack.accent }} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(95% 62% at 100% 0%, ${pack.accent}26, transparent 64%)` }}
      />
      <div
        className="pointer-events-none absolute border border-black/[0.07]"
        style={{ inset: '3.2cqw', borderRadius: '1.4cqw' }}
      />

      {/* perforation */}
      <div
        className="relative z-10 flex items-center justify-between border-b border-dashed border-black/20"
        style={{ marginTop: '0.9cqw', paddingInline: '7.5cqw', paddingBlock: '2.4cqw' }}
      >
        <span className="font-mono uppercase tracking-[0.28em] text-black/40" style={fs(2.1)}>
          Ouvrir ici
        </span>
        <span className="font-mono uppercase tracking-[0.22em] text-black/30" style={fs(2)}>
          {pack.series}
        </span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col" style={{ padding: `${pad}cqw` }}>
        {/* masthead */}
        <div className="flex items-center justify-between">
          <span
            className="display uppercase leading-none"
            style={{ ...fs(4.1), letterSpacing: '0.04em', color: '#17140f' }}
          >
            F1 <span style={{ color: 'rgba(23,20,15,0.36)' }}>Legends</span>
          </span>
          <span className="font-mono uppercase tracking-[0.2em] text-black/35" style={fs(2)}>
            N° {String(pack.cards).padStart(2, '0')}
          </span>
        </div>

        {/* title */}
        <div className="flex flex-col items-center text-center" style={{ marginTop: '14cqw' }}>
          <p className="font-mono uppercase" style={{ ...fs(2.4), letterSpacing: '0.42em', color: ink }}>
            Booster
          </p>
          <h3
            className="display uppercase"
            style={{
              ...fs(nameSize),
              marginTop: '2.4cqw',
              lineHeight: 0.9,
              letterSpacing: '0.015em',
              color: '#17140f',
            }}
          >
            {name}
          </h3>
          <div style={{ width: '9cqw', height: '0.55cqw', marginTop: '3.6cqw', background: pack.accent }} />
          <p
            className="hidden leading-relaxed text-black/55 @min-[200px]:block"
            style={{ ...fs(3), marginTop: '2.8cqw', maxWidth: '25ch' }}
          >
            {pack.tagline}
          </p>
        </div>

        {/* foil seal */}
        <div className="mt-auto flex flex-col items-center">
          <div className="relative flex items-center justify-center rounded-full" style={{ width: '30cqw', height: '30cqw' }}>
            <div className="absolute inset-0 rounded-full border" style={{ borderColor: `${pack.accent}55` }} />
            <div className="pack-foil absolute inset-[8%] rounded-full opacity-25" />
            <div className="absolute rounded-full border border-black/10" style={{ inset: '5.5cqw' }} />
            <svg viewBox="0 0 24 24" style={{ width: '15cqw', height: '15cqw' }} fill={ink} aria-hidden>
              <path d={CAR_PATH} />
            </svg>
            {pack.id === 'limited' && (
              <Sparkles
                className="absolute text-black/70"
                style={{ width: '6cqw', height: '6cqw', right: '3cqw', top: '1cqw' }}
              />
            )}
          </div>
        </div>

        {/* footer */}
        <div
          className="flex items-end justify-between border-t border-black/10"
          style={{ marginTop: '4cqw', paddingTop: '2.4cqw' }}
        >
          <span className="font-mono uppercase tracking-[0.18em] text-black/45" style={fs(2)}>
            Édition scellée
          </span>
          <span className="font-mono uppercase tracking-[0.18em]" style={{ ...fs(2), color: ink }}>
            {pack.cards} cartes
          </span>
        </div>
      </div>
    </div>
  );
}
