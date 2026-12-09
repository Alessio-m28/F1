import { motion, useTransform, type MotionValue } from 'framer-motion';

/**
 * The seal tape on top of a booster.
 *
 * A brushed-metal band with a red pull tab. The tab end lifts, folds back in
 * 3D and rips away along a jagged edge; the pack cavity glows underneath.
 * The whole effect is driven by the same `progress` value as the drag, so it
 * stays in sync with the pointer and with the automatic opening.
 */
export function SealTape({
  progress,
  accent,
  gold,
  broken,
  still,
}: {
  progress: MotionValue<number>;
  accent: string;
  gold: boolean;
  broken: boolean;
  still: boolean;
}) {
  const p = useTransform(progress, (v) => Math.min(1, Math.max(0, v)));
  const exitDuration = still ? 0.05 : 0.7;
  const exitDelay = still ? 0 : 0.06;
  // The tear line runs from the left tab to the right edge.
  const tear = useTransform(p, [0, 0.52], [18, 82]);
  const tearLeft = useTransform(tear, (x) => `${x}%`);
  const tearClip = useTransform(tear, (x) => `inset(0 0 0 ${x}%)`);
  const flapClip = useTransform(tear, (x) => `inset(0 ${100 - x}% 0 0)`);
  const origin = useTransform(tear, (x) => `${x}% 50%`);
  const flapRotate = useTransform(p, [0, 0.52], [0, 152]);
  const flapLift = useTransform(p, [0, 0.52], [0, -24]);
  const flapDepth = useTransform(p, [0, 0.52], [0, 38]);
  const backOpacity = useTransform(p, [0, 0.16, 0.52], [0, 0.5, 0.94]);
  const glow = useTransform(p, [0, 0.16, 0.52], [0, 0.5, 1]);
  const cavityScale = useTransform(p, [0, 0.52], [0.5, 1]);
  const shadowOpacity = useTransform(p, [0, 0.52], [0, 0.7]);
  const shadowX = useTransform(p, [0, 0.52], [0, -22]);
  const edgeOpacity = useTransform(p, [0, 0.08, 0.52], [0, 0.65, 1]);

  const metal = gold
    ? 'linear-gradient(180deg, #fff8dd 0%, #e0b34e 9%, #9a6a1a 30%, #4a3008 50%, #9a6a1a 66%, #e8c56a 90%, #5f420f 100%)'
    : 'linear-gradient(180deg, #f4f8fd 0%, #b9c6d6 8%, #667282 30%, #2f3742 50%, #667282 66%, #c3cedb 90%, #4a525e 100%)';
  const brushed = gold
    ? 'repeating-linear-gradient(90deg, rgba(255,255,255,0.28) 0 1px, transparent 1px 3px)'
    : 'repeating-linear-gradient(90deg, rgba(255,255,255,0.32) 0 1px, transparent 1px 3px)';

  return (
    <div
      className="pointer-events-none absolute inset-x-[1.5%] top-[1%] z-50 h-[13%] select-none"
      style={{ perspective: 720 }}
    >
      {/* cavity under the tape */}
      <motion.div
        className="absolute inset-x-[2%] bottom-[2%] top-[2%] overflow-hidden rounded-[3px] bg-[#04050a]"
        style={{
          scaleY: cavityScale,
          boxShadow: 'inset 0 8px 16px rgba(0,0,0,0.98), inset 0 -8px 16px rgba(0,0,0,0.95)',
        }}
      >
        <div
          className="absolute inset-x-0 top-0 h-[45%]"
          style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.95), transparent)' }}
        />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.12) 0 1px, transparent 1px 5px)',
          }}
        />
        {/* inner foil walls */}
        <div
          className="absolute inset-x-0 top-0 h-[24%]"
          style={{ background: 'linear-gradient(180deg, #b9c4d3, #4a525e 60%, transparent)' }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[30%]"
          style={{ background: 'linear-gradient(0deg, #c7d1df, #5a6472 45%, transparent)' }}
        />
        {/* stack of cards waiting inside */}
        <div
          className="absolute inset-x-[6%] bottom-[18%] h-[38%] overflow-hidden rounded-[3px]"
          style={{
            background: 'linear-gradient(180deg, #2a313c 0%, #11161e 45%, #1c232d 100%)',
            boxShadow: '0 -6px 14px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.28)',
          }}
        >
          <div className="absolute inset-x-0 top-0 h-[2px] bg-white/50" />
          {[0, 1, 2, 3].map((i) => (
            <span
              key={`sheet-${i}`}
              className="absolute inset-x-0 h-px bg-white/15"
              style={{ top: `${18 + i * 18}%` }}
            />
          ))}
          <div
            className="absolute inset-x-0 top-[44%] h-[2px]"
            style={{ background: 'linear-gradient(90deg, transparent, #e10600, transparent)', opacity: 0.7 }}
          />
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'repeating-linear-gradient(115deg, rgba(255,255,255,0.35) 0 1px, transparent 1px 6px)',
            }}
          />
        </div>
        <motion.div
          className="absolute inset-x-0 bottom-[20%] h-[3px]"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent}, #ffffff, ${accent}, transparent)`,
            opacity: glow,
            boxShadow: `0 0 18px ${accent}`,
          }}
        />
        {/* jagged lower lip of the torn foil */}
        <div className="absolute inset-x-0 bottom-0 h-[18%]">
          <svg viewBox="0 0 200 12" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
            <path
              d="M0 12L0 5L6 9L12 2L18 8L25 3L32 9L39 2L46 8L53 3L60 9L67 2L74 8L81 3L88 9L95 2L102 8L109 3L116 9L123 2L130 8L137 3L144 9L151 2L158 8L165 3L172 9L179 2L186 8L193 3L200 7L200 12Z"
              fill="#e9eef6"
              opacity="0.5"
            />
          </svg>
        </div>
      </motion.div>

      {/* shadow of the lifted tape on the pack */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 top-[92%] h-7"
        style={{
          background: 'linear-gradient(180deg, rgba(0,0,0,0.6), transparent)',
          opacity: shadowOpacity,
          x: shadowX,
        }}
      />

      {/* light trail left by the band as it rips away */}
      <motion.div
        className="pointer-events-none absolute inset-y-[18%] left-0 w-[36%] rounded-full"
        style={{
          background: `linear-gradient(90deg, transparent, ${accent}aa, transparent)`,
          filter: 'blur(5px)',
        }}
        animate={broken ? { x: '260%', opacity: [0, 0.9, 0] } : { x: 0, opacity: 0 }}
        transition={{ duration: exitDuration, delay: exitDelay, ease: [0.2, 0, 0.2, 1] }}
        aria-hidden
      />

      {/* the part of the tape still on the pack */}
      <motion.div
        className="absolute inset-0"
        animate={broken ? { x: '118%', opacity: 0 } : { x: 0, opacity: 1 }}
        transition={{ duration: exitDuration, delay: exitDelay, ease: [0.4, 0, 0.2, 1] }}
      >
        <motion.div className="absolute inset-0" style={{ clipPath: tearClip }}>
          <div
            className="absolute inset-0 rounded-[2px]"
            style={{
              background: metal,
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.85), inset 0 -1px 0 rgba(0,0,0,0.65), 0 5px 12px rgba(0,0,0,0.55)',
            }}
          />
          <div className="absolute inset-0 opacity-40" style={{ backgroundImage: brushed }} />
          <div
            className="absolute inset-x-0 bottom-[16%] h-px"
            style={{ background: 'repeating-linear-gradient(90deg, rgba(225,6,0,0.85) 0 3px, transparent 3px 6px)' }}
          />
          <div className="absolute inset-x-0 top-0 h-px bg-white/90" />
          <div className="absolute inset-x-0 top-[10%] h-px bg-white/45" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-black/80" />
          <div
            className="absolute inset-y-[24%] left-[32%] right-[6%] opacity-25"
            style={{
              background: 'linear-gradient(100deg, transparent, #ff4d8d, #ffd166, #4dffd2, #6aa8ff, transparent)',
              mixBlendMode: 'screen',
            }}
          />
          {/* fold shadow on the flat tape */}
          <motion.div
            className="absolute inset-y-0 w-[14px]"
            style={{
              left: tearLeft,
              background: 'linear-gradient(90deg, rgba(0,0,0,0.65), transparent)',
              opacity: backOpacity,
            }}
          />
          {/* torn edge */}
          <motion.div
            className="absolute inset-y-0 w-[7px] -translate-x-1/2"
            style={{ left: tearLeft, opacity: edgeOpacity }}
          >
            <svg viewBox="0 0 7 40" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
              <path
                d="M1 0L6 4L2 8L6 12L1 16L6 20L2 24L6 28L1 32L6 36L2 40L0 40L0 0Z"
                fill="#e9eef6"
                opacity="0.9"
              />
              <path
                d="M1 0L6 4L2 8L6 12L1 16L6 20L2 24L6 28L1 32L6 36L2 40"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.8"
                strokeWidth="0.8"
              />
            </svg>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* the tab end, folding back and ripping away */}
      <motion.div
        className="absolute inset-0"
        animate={broken ? { x: '-135%', y: '-95%', rotate: -26, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: exitDuration + (still ? 0 : 0.05), delay: exitDelay, ease: [0.3, 0, 0.2, 1] }}
      >
        <motion.div
          className="absolute inset-0"
          style={{
            clipPath: flapClip,
            transformOrigin: origin,
            rotateY: flapRotate,
            y: flapLift,
            z: flapDepth,
            transformStyle: 'preserve-3d',
          }}
        >
          <div
            className="absolute inset-0 rounded-[2px]"
            style={{
              background: metal,
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.85), inset 0 -1px 0 rgba(0,0,0,0.65), 0 8px 18px rgba(0,0,0,0.6)',
            }}
          />
          <div className="absolute inset-0 opacity-40" style={{ backgroundImage: brushed }} />
          <div
            className="absolute inset-x-0 bottom-[16%] h-px"
            style={{ background: 'repeating-linear-gradient(90deg, rgba(225,6,0,0.85) 0 3px, transparent 3px 6px)' }}
          />
          <div className="absolute inset-x-0 top-0 h-px bg-white/90" />
          <div className="absolute inset-x-0 top-[10%] h-px bg-white/45" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-black/80" />
          <div
            className="absolute inset-y-[24%] left-[34%] right-[8%] opacity-30"
            style={{
              background: 'linear-gradient(100deg, transparent, #ff4d8d, #ffd166, #4dffd2, #6aa8ff, transparent)',
              mixBlendMode: 'screen',
            }}
          />

          {/* back of the foil, visible once the tab folds over */}
          <motion.div
            className="absolute inset-0 rounded-[2px]"
            style={{
              background:
                'linear-gradient(180deg, #8d949e 0%, #3a404a 34%, #14181f 52%, #3a404a 68%, #6f7681 88%, #1b1f26 100%)',
              opacity: backOpacity,
            }}
          >
            <div
              className="absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(115deg, rgba(255,255,255,0.24) 0 1px, transparent 1px 5px)',
              }}
            />
            <div className="absolute inset-x-0 bottom-[16%] h-px bg-white/25" />
          </motion.div>

          {/* red pull tab */}
          <div
            className="absolute inset-y-[6%] left-[1.2%] w-[16%] rounded-[3px]"
            style={{
              background: 'linear-gradient(180deg, #ff4a3d 0%, #d4080e 46%, #8c0307 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(0,0,0,0.55), 0 2px 5px rgba(0,0,0,0.45)',
            }}
          >
            <div className="absolute inset-x-[16%] top-[12%] h-px bg-white/50" />
            <div className="absolute inset-x-[16%] bottom-[12%] h-px bg-black/45" />
            {[0, 1, 2].map((i) => (
              <span
                key={`grip-${i}`}
                className="absolute left-[22%] h-[2px] w-[26%] rounded-full bg-white/75"
                style={{ top: `${34 + i * 14}%` }}
              />
            ))}
            <svg
              viewBox="0 0 10 10"
              className="absolute right-[12%] top-1/2 h-[9px] w-[9px] -translate-y-1/2"
              aria-hidden
            >
              <path d="M2 1L7 5L2 9" fill="none" stroke="#fff7f2" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>

          {/* bright fold at the tear line */}
          <motion.div
            className="absolute inset-y-0 right-0 w-[9px]"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), rgba(0,0,0,0.55))',
              opacity: backOpacity,
            }}
          />

          {/* shadow the lifted tab casts on the pack */}
          <motion.div
            className="absolute -bottom-4 left-0 right-0 h-5"
            style={{
              background: 'linear-gradient(180deg, rgba(0,0,0,0.6), transparent)',
              opacity: shadowOpacity,
              x: shadowX,
            }}
          />
        </motion.div>
      </motion.div>

      {/* light at the tear line */}
      <motion.div
        className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2"
        style={{
          left: tearLeft,
          background: `linear-gradient(180deg, transparent, ${accent}, #ffffff, ${accent}, transparent)`,
          opacity: glow,
          boxShadow: `0 0 14px ${accent}`,
        }}
      />

      {!still && (
        <motion.div
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${accent}aa, transparent)`, opacity: glow }}
        />
      )}
    </div>
  );
}
