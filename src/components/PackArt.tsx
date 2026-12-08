import { Sparkles } from 'lucide-react';
import type { PackConfig } from '../data/packs';

const CAR_PATH =
  'M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z';

/** Deterministic barcode used as a printed-pack detail. */
const BARS = [3, 1, 2, 4, 1, 2, 1, 3, 1, 4, 2, 1, 3, 1, 2, 4, 1, 2, 3, 1];

const shortName = (name: string) => name.replace(/^Booster\s+/i, '');

/** Sizes are expressed in container-width units so the wrapper scales as one object. */
const fs = (size: number) => ({ fontSize: `${size}cqw` }) as const;

/**
 * The physical booster wrapper.
 *
 * Art direction: a printed foil pack rather than a dark card. A tear strip
 * runs across the top, the series is printed in the accent colour, the title
 * dominates the upper third, a holographic diamond seal sits in the middle and
 * a barcode closes the bottom. Everything is sized in `cqw` so the same pack
 * stays legible from the 136 px shelf thumbnail to the 290 px opening ceremony.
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
  const pad = { sm: 5.5, md: 7, lg: 7.5 }[size];
  const background = `radial-gradient(120% 72% at 18% 0%, ${pack.accent}2b, transparent 58%), linear-gradient(158deg, #0b0e15 0%, #06080d 62%, #04060a 100%)`;

  return (
    <div
      className="relative isolate flex aspect-[3/4.3] w-full flex-col overflow-hidden border border-white/12"
      style={{
        containerType: 'inline-size',
        borderRadius: '4.2cqw',
        background,
        boxShadow: glowing
          ? `0 30px 90px -30px ${glowColor ?? 'rgba(255,255,255,0.35)'}`
          : 'inset 0 0 0 1px rgba(255,255,255,0.03)',
      }}
    >
      {/* printed accents */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(112deg, ${pack.accent}1f 0%, ${pack.accent}08 30%, transparent 30.4%)`,
        }}
      />
      <div className="pack-grid pointer-events-none absolute inset-0" />
      <div
        className="pointer-events-none absolute rounded-full blur-2xl"
        style={{
          right: '-18cqw',
          top: '18cqw',
          width: '38cqw',
          height: '38cqw',
          background: pack.accent,
          opacity: 0.24,
        }}
      />

      {/* tear strip */}
      <div
        className="relative z-10 flex shrink-0 items-center justify-between border-b border-dashed border-black/25"
        style={{
          background: `repeating-linear-gradient(115deg, ${pack.accent} 0 3.6cqw, ${pack.accent}ba 3.6cqw 7.2cqw)`,
          paddingInline: '4.5cqw',
          paddingBlock: '2.1cqw',
        }}
      >
        <span className="font-mono font-semibold uppercase leading-none tracking-[0.28em] text-black/60" style={fs(2.5)}>
          Ouvrir ici
        </span>
        <span className="font-mono font-semibold uppercase leading-none tracking-[0.2em] text-black/40" style={fs(2.2)}>
          F1L · Scellé
        </span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col" style={{ padding: `${pad}cqw` }}>
        {/* masthead */}
        <div className="flex items-start justify-between" style={{ gap: '2cqw' }}>
          <span
            className="display whitespace-nowrap uppercase leading-none text-white"
            style={{ ...fs(4.4), letterSpacing: '0.04em' }}
          >
            F1 <span className="text-white/35">Legends</span>
          </span>
          <span
            className="hidden text-right font-mono uppercase leading-[1.5] tracking-[0.16em] @min-[118px]:block"
            style={{ ...fs(2.3), color: pack.accent }}
          >
            {pack.series}
          </span>
        </div>

        {/* title */}
        <div style={{ marginTop: '4.5cqw' }}>
          <p className="font-mono uppercase leading-none tracking-[0.34em] text-white/35" style={fs(2.4)}>
            Booster
          </p>
          <h3
            className="display uppercase text-white"
            style={{ ...fs(7.8), marginTop: '1.2cqw', lineHeight: 0.92, letterSpacing: '0.015em' }}
          >
            {shortName(pack.name)}
          </h3>
          <div style={{ marginTop: '2.4cqw', width: '10cqw', height: '0.7cqw', background: pack.accent }} />
          <p
            className="hidden leading-snug text-white/45 @min-[210px]:block"
            style={{ ...fs(3.4), marginTop: '2cqw' }}
          >
            {pack.tagline}
          </p>
        </div>

        {/* holographic seal */}
        <div className="relative flex flex-1 items-center justify-center" style={{ paddingBlock: '2cqw' }}>
          <span
            className="display pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 leading-none text-white/[0.05]"
            style={fs(24)}
            aria-hidden
          >
            {String(pack.cards).padStart(2, '0')}
          </span>
          <div
            className="relative"
            style={{ width: '26cqw', height: '26cqw', transform: 'rotate(45deg)' }}
            aria-hidden
          >
            <div
              className="absolute inset-0 overflow-hidden border"
              style={{
                borderRadius: '2.4cqw',
                borderColor: `${pack.accent}66`,
                background: `linear-gradient(145deg, ${pack.accent}45, #0a0d14 52%, ${pack.accent}2b)`,
              }}
            >
              <div className="pack-foil absolute inset-0 opacity-50" />
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  background:
                    'conic-gradient(from 210deg, #ff5f6d, #ffd166, #6bffb8, #6bb8ff, #c86bff, #ff5f6d)',
                  mixBlendMode: 'screen',
                }}
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                style={{ width: '13cqw', height: '13cqw', transform: 'rotate(-45deg)' }}
                fill={pack.accent}
              >
                <path d={CAR_PATH} />
              </svg>
            </div>
            {pack.id === 'limited' && (
              <Sparkles
                className="absolute text-white"
                style={{
                  width: '7cqw',
                  height: '7cqw',
                  right: '-3cqw',
                  top: '-3cqw',
                  transform: 'rotate(-45deg)',
                }}
              />
            )}
          </div>
        </div>

        {/* printed footer */}
        <div className="mt-auto">
          <div
            style={{ height: 1, background: `linear-gradient(90deg, ${pack.accent}aa, transparent)` }}
          />
          <div className="flex items-end justify-between" style={{ marginTop: '2.2cqw', gap: '2cqw' }}>
            <div>
              <p className="font-mono uppercase tracking-[0.2em] text-white/60" style={fs(2.7)}>
                {pack.cards} cartes
              </p>
              <p
                className="hidden font-mono uppercase tracking-[0.16em] text-white/25 @min-[118px]:block"
                style={{ ...fs(2.2), marginTop: '0.6cqw' }}
              >
                Édition scellée
              </p>
            </div>
            <div
              className="hidden items-stretch @min-[118px]:flex"
              style={{ height: '5cqw', gap: '0.35cqw' }}
              aria-hidden
            >
              {BARS.map((w, i) => (
                <span
                  key={i}
                  style={{
                    width: `${w * 0.42}cqw`,
                    background: i % 3 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.35)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
