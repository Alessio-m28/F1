import { Sparkles } from 'lucide-react';
import type { PackConfig } from '../data/packs';

const CAR_PATH =
  'M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z';

/** Deterministic barcode used as a printed-pack detail. */
const BARS = [3, 1, 2, 4, 1, 2, 1, 3, 1, 4, 2, 1, 3, 1, 2, 4, 1, 2, 3, 1];

const shortName = (name: string) => name.replace(/^Booster\s+/i, '');

/** Sizes are expressed in container-width units so the wrapper scales as one object. */
const fs = (size: number) => ({ fontSize: `${size}cqw` }) as const;

const CORNERS = [
  'left-[6%] top-[6%] border-l border-t',
  'right-[6%] top-[6%] border-r border-t',
  'left-[6%] bottom-[6%] border-l border-b',
  'right-[6%] bottom-[6%] border-r border-b',
];

/**
 * The physical booster wrapper.
 *
 * Art direction: a laminated foil pack with a die-cut window that shows a
 * mystery card. A tear strip opens it, the series is foil-stamped, a
 * holographic licence seal sits over the window and a barcode closes the
 * bottom. Everything is sized in `cqw` so the same pack stays coherent from
 * the shelf thumbnail to the opening ceremony.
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
      {/* printed layers */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `linear-gradient(112deg, ${pack.accent}1f 0%, ${pack.accent}08 30%, transparent 30.4%)` }}
      />
      <div className="pack-grid pointer-events-none absolute inset-0" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(118deg, rgba(255,255,255,0.09) 0%, transparent 24%, transparent 76%, rgba(255,255,255,0.05) 100%)',
        }}
      />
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

      {/* microtext band */}
      <div
        className="relative z-10 flex shrink-0 items-center overflow-hidden border-b border-white/[0.06] bg-[#05070b]"
        style={{ paddingInline: '4.5cqw', paddingBlock: '1.1cqw' }}
      >
        <p className="truncate whitespace-nowrap font-mono uppercase tracking-[0.26em] text-white/20" style={fs(1.9)}>
          F1 Legends · Édition scellée · Ne pas ouvrir avant l'achat
        </p>
      </div>

      <div className="relative z-10 flex flex-1 flex-col" style={{ padding: `${pad}cqw` }}>
        {/* masthead */}
        <div className="flex items-start justify-between" style={{ gap: '2cqw' }}>
          <span className="display whitespace-nowrap uppercase leading-none text-white" style={{ ...fs(4.4), letterSpacing: '0.04em' }}>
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
        <div style={{ marginTop: '3.6cqw' }}>
          <p className="flex items-center font-mono uppercase leading-none tracking-[0.34em] text-white/35" style={{ ...fs(2.4), gap: '1.6cqw' }}>
            <span style={{ width: '2.4cqw', height: '2.4cqw', background: pack.accent }} />
            Booster
          </p>
          <h3
            className="display uppercase text-white"
            style={{ ...fs(8), marginTop: '1.2cqw', lineHeight: 0.92, letterSpacing: '0.015em' }}
          >
            {shortName(pack.name)}
          </h3>
          <div className="flex items-center" style={{ gap: '0.9cqw', marginTop: '2.2cqw' }}>
            {[1, 0.55, 0.28].map((opacity, i) => (
              <span
                key={i}
                style={{
                  width: `${11 - i * 2.6}cqw`,
                  height: '1.1cqw',
                  background: pack.accent,
                  opacity,
                  transform: 'skewX(-24deg)',
                }}
              />
            ))}
          </div>
          <p className="hidden leading-snug text-white/45 @min-[210px]:block" style={{ ...fs(3.4), marginTop: '2cqw' }}>
            {pack.tagline}
          </p>
        </div>

        {/* die-cut mystery window */}
        <div className="relative flex flex-1 items-center justify-center" style={{ paddingBlock: '2.5cqw' }}>
          <div
            className="pointer-events-none absolute rounded-full"
            style={{
              width: '58cqw',
              height: '58cqw',
              background: `radial-gradient(circle, ${pack.accent}3d, transparent 68%)`,
              filter: 'blur(5cqw)',
            }}
          />
          <span
            className="display pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 leading-none text-white/[0.045]"
            style={fs(24)}
            aria-hidden
          >
            {String(pack.cards).padStart(2, '0')}
          </span>

          <div className="relative" style={{ width: '42cqw', transform: 'rotate(-7deg)' }}>
            <div
              className="relative overflow-hidden border"
              style={{
                aspectRatio: '3 / 4.15',
                borderRadius: '2.6cqw',
                borderColor: `${pack.accent}88`,
                background: `linear-gradient(165deg, ${pack.accent}30 0%, #0c1018 46%, #05070b 100%)`,
                boxShadow: `0 6cqw 14cqw -4cqw rgba(0,0,0,0.85), inset 0 0 0 0.6cqw rgba(255,255,255,0.035)`,
              }}
            >
              <div
                className="absolute border border-dashed"
                style={{ inset: '7%', borderRadius: '1.6cqw', borderColor: `${pack.accent}3d` }}
              />
              <svg
                viewBox="0 0 24 24"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ width: '26cqw', height: '26cqw', opacity: 0.14 }}
                fill={pack.accent}
                aria-hidden
              >
                <path d={CAR_PATH} />
              </svg>
              <span
                className="display absolute inset-0 flex items-center justify-center text-white/85"
                style={{ ...fs(20), textShadow: `0 0 4cqw ${pack.accent}` }}
                aria-hidden
              >
                ?
              </span>
              {pack.id === 'limited' && (
                <div
                  className="absolute inset-0 opacity-25"
                  style={{
                    background:
                      'conic-gradient(from 210deg, #ff5f6d, #ffd166, #6bffb8, #6bb8ff, #c86bff, #ff5f6d)',
                    mixBlendMode: 'screen',
                  }}
                />
              )}
              <div className="pack-foil absolute inset-0 opacity-25" />

              <div
                className="absolute inset-x-0 bottom-0 flex items-center justify-between"
                style={{ padding: '2.4cqw', background: 'linear-gradient(to top, rgba(0,0,0,0.72), transparent)' }}
              >
                <span className="font-mono uppercase tracking-[0.22em] text-white/60" style={fs(2.1)}>
                  Tirage aléatoire
                </span>
                <span className="font-mono uppercase tracking-[0.18em]" style={{ ...fs(2.1), color: pack.accent }}>
                  {pack.cards}
                </span>
              </div>

              {CORNERS.map((corner) => (
                <span
                  key={corner}
                  className={`absolute ${corner}`}
                  style={{ width: '4cqw', height: '4cqw', borderColor: `${pack.accent}66` }}
                  aria-hidden
                />
              ))}
            </div>

            {/* holographic licence seal */}
            <div
              className="absolute flex items-center justify-center overflow-hidden rounded-full border border-white/35"
              style={{
                width: '13cqw',
                height: '13cqw',
                right: '-5cqw',
                top: '-4cqw',
                background:
                  pack.id === 'limited'
                    ? 'conic-gradient(from 210deg, #ff5f6d, #ffd166, #6bffb8, #6bb8ff, #c86bff, #ff5f6d)'
                    : `linear-gradient(140deg, ${pack.accent}, #0b0e15 52%, ${pack.accent})`,
                boxShadow: '0 1.5cqw 4cqw rgba(0,0,0,0.5)',
              }}
              aria-hidden
            >
              <div className="absolute inset-[12%] rounded-full bg-[#07090e]/55" />
              <Sparkles className="relative text-white" style={{ width: '6cqw', height: '6cqw' }} />
            </div>
          </div>
        </div>

        {/* printed footer */}
        <div className="mt-auto">
          <div style={{ height: 1, background: `linear-gradient(90deg, ${pack.accent}aa, transparent)` }} />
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
            <div className="hidden items-stretch @min-[118px]:flex" style={{ height: '5cqw', gap: '0.35cqw' }} aria-hidden>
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
