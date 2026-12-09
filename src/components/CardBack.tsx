/**
 * The back of every booster card.
 *
 * It uses the same printed language as the foil wrapper: the F1 LEGENDS
 * wordmark, two checker flag bands, the red tears and a metal frame. The pack
 * series ties the back to the booster it came from.
 */
const CHECKER = 'repeating-conic-gradient(rgba(233,238,246,0.82) 0% 25%, rgba(8,10,15,0.72) 0% 50%)';

export function CardBack({ accent, series }: { accent: string; series: string }) {
  return (
    <div
      className="relative aspect-[300/415] w-full overflow-hidden rounded-[14px] p-[2px]"
      style={{
        background:
          'linear-gradient(135deg, #aeb6c2 0%, #3a414c 13%, #737c89 30%, #191d24 48%, #8b94a1 68%, #2a3039 84%, #b7bfca 100%)',
        boxShadow: `0 26px 70px -30px ${accent}66, inset 0 1px 0 rgba(255,255,255,0.4)`,
      }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[12px] border border-white/10 bg-[#07090e]">
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(120% 80% at 50% 0%, ${accent}26, transparent 58%), radial-gradient(120% 90% at 50% 100%, #10151d, #05070a 70%)`,
          }}
        />
        <div className="carbon absolute inset-0 opacity-50" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: 'repeating-linear-gradient(115deg, #fff 0 1px, transparent 1px 8px)' }}
        />

        {/* checkered flag bands, like the ones printed on the booster */}
        <div
          className="pointer-events-none absolute -left-[14%] top-[5%] h-[15%] w-[74%] -rotate-[5deg]"
          style={{
            backgroundImage: CHECKER,
            backgroundSize: '18px 18px',
            opacity: 0.42,
            maskImage: 'linear-gradient(112deg, #000 52%, transparent 98%)',
            WebkitMaskImage: 'linear-gradient(112deg, #000 52%, transparent 98%)',
          }}
        />
        <div
          className="pointer-events-none absolute -right-[14%] bottom-[5%] h-[17%] w-[76%] rotate-[6deg]"
          style={{
            backgroundImage: CHECKER,
            backgroundSize: '18px 18px',
            opacity: 0.32,
            maskImage: 'linear-gradient(292deg, #000 52%, transparent 98%)',
            WebkitMaskImage: 'linear-gradient(292deg, #000 52%, transparent 98%)',
          }}
        />

        {/* red tears, copied from the foil wrapper */}
        <span
          className="pointer-events-none absolute -right-[4%] top-[24%] h-[5%] w-[48%] -rotate-[34deg]"
          style={{
            background: 'linear-gradient(115deg, #ff463b 0%, #d90500 48%, #780000 100%)',
            clipPath: 'polygon(0 100%, 58% 0, 100% 0, 42% 100%)',
            filter: 'drop-shadow(0 0 6px rgba(225,6,0,0.35))',
          }}
        />
        <span
          className="pointer-events-none absolute -left-[3%] bottom-[21%] h-[4.4%] w-[42%] -rotate-[34deg]"
          style={{
            background: 'linear-gradient(115deg, #ff463b 0%, #d90500 48%, #780000 100%)',
            clipPath: 'polygon(0 0, 58% 0, 100% 100%, 42% 100%)',
            opacity: 0.9,
            filter: 'drop-shadow(0 0 6px rgba(225,6,0,0.3))',
          }}
        />

        <div
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ background: `linear-gradient(90deg, transparent, ${accent}, #fff, ${accent}, transparent)` }}
        />
        <div className="pointer-events-none absolute inset-[9px] rounded-[7px] border border-white/10" />
        <div className="pointer-events-none absolute inset-[12px] rounded-[5px] border border-white/[0.04]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-black/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        <div className="relative z-10 flex h-full flex-col items-center justify-between px-5 py-5 text-center">
          <p className="font-mono text-[7.5px] uppercase tracking-[0.3em] text-white/55">
            <span style={{ color: accent }}>◆</span> F1 LEGENDS
          </p>

          <div className="flex flex-col items-center">
            <div
              className="display font-bold italic"
              style={{ transform: 'skewX(-9deg)', textShadow: '0 2px 18px rgba(0,0,0,0.9)' }}
            >
              <div className="text-[56px] leading-[0.74] text-white">F1</div>
              <div className="text-[23px] leading-[0.95] tracking-[0.07em] text-white/95">LEGENDS</div>
            </div>
            <div
              className="mt-4 h-[3px] w-14 rounded-full"
              style={{ background: accent, boxShadow: `0 0 14px ${accent}66` }}
            />
            <p className="mt-3 font-mono text-[7px] uppercase tracking-[0.3em] text-white/35">ÉDITION SCELLÉE</p>
          </div>

          <div className="flex w-full flex-col items-center">
            <div className="mb-2 h-1 w-1 rotate-45" style={{ background: accent }} />
            <p className="font-mono text-[7.5px] uppercase tracking-[0.22em] text-white/50">{series}</p>
            <p className="mt-1 font-mono text-[6.5px] uppercase tracking-[0.2em] text-white/45">
              CARTE COLLECTOR
            </p>
          </div>
        </div>

        <div className="pack-holo pointer-events-none absolute inset-0 opacity-20" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_18%,rgba(255,255,255,0.10)_34%,transparent_48%,transparent_72%,rgba(255,255,255,0.05)_86%,transparent_98%)]" />
        <div className="pointer-events-none absolute inset-0 rounded-[12px] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-1px_0_rgba(0,0,0,0.85)]" />
      </div>
    </div>
  );
}
