import { useId } from 'react';
import type { MemeMotif } from '../data/types';

/**
 * Original vector illustrations for the MEME category.
 *
 * Every motif is drawn from scratch with SVG shapes — no emoji, no stock
 * imagery, no attempt to imitate a photograph. The palette comes from the
 * card theme so each rarity/edition still reads at a glance.
 */
export interface MemeArtProps {
  motif: MemeMotif;
  colors: [string, string, string];
}

const LIGHT = '#f5f8ff';
const DARK = '#0a0c11';

export function MemeArt({ motif, colors }: MemeArtProps) {
  const [primary, secondary, accent] = colors;
  const id = useId().replace(/[:]/g, '');
  const dot = `dot-${id}`;
  const glow = `glow-${id}`;

  const stroke = { fill: 'none', stroke: LIGHT, strokeWidth: 5, strokeLinecap: 'round' as const };

  const content = (() => {
    switch (motif) {
      case 'radio':
        return (
          <g>
            <rect x="74" y="96" width="96" height="128" rx="14" fill={DARK} stroke={LIGHT} strokeWidth="5" />
            <rect x="86" y="108" width="72" height="40" rx="6" fill={primary} opacity="0.85" />
            <circle cx="122" cy="168" r="17" fill="none" stroke={LIGHT} strokeWidth="4" />
            <circle cx="122" cy="168" r="6" fill={accent} />
            <rect x="86" y="196" width="72" height="10" rx="5" fill={LIGHT} opacity="0.5" />
            <path d="M190 132 a44 44 0 0 1 0 56" {...stroke} strokeWidth="6" opacity="0.9" />
            <path d="M210 114 a72 72 0 0 1 0 92" {...stroke} strokeWidth="4" opacity="0.55" />
            <path d="M182 150 h18 M212 150 h14" stroke={LIGHT} strokeWidth="4" strokeLinecap="round" opacity="0.4" />
            <circle cx="152" cy="92" r="4" fill={LIGHT} />
            <path d="M150 88 l-6 -18 h14 z" fill={primary} />
          </g>
        );
      case 'strategy':
        return (
          <g>
            <rect x="62" y="72" width="132" height="152" rx="10" fill={LIGHT} opacity="0.94" transform="rotate(-6 128 148)" />
            <rect x="78" y="96" width="84" height="8" rx="4" fill={DARK} opacity="0.5" transform="rotate(-6 128 148)" />
            <path d="M84 186 l20 -26 18 14 22 -40" fill="none" stroke="#c81f1f" strokeWidth="6" strokeLinecap="round" transform="rotate(-6 128 148)" />
            <rect x="80" y="196" width="90" height="7" rx="3" fill={DARK} opacity="0.3" transform="rotate(-6 128 148)" />
            <circle cx="196" cy="176" r="26" fill="none" stroke={primary} strokeWidth="8" />
            <path d="M216 196 l26 26" stroke={primary} strokeWidth="10" strokeLinecap="round" />
            <path d="M44 84 l-12 -18 M40 108 h-16" stroke={LIGHT} strokeWidth="3" opacity="0.3" />
            <path d="M236 96 l14 -14 M248 118 h14" stroke={LIGHT} strokeWidth="3" opacity="0.3" />
          </g>
        );
      case 'tyre':
        return (
          <g>
            <circle cx="150" cy="150" r="72" fill={DARK} stroke={LIGHT} strokeWidth="6" />
            <circle cx="150" cy="150" r="30" fill={primary} />
            <circle cx="150" cy="150" r="12" fill={DARK} />
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i * Math.PI * 2) / 12;
              const x1 = 150 + Math.cos(a) * 56;
              const y1 = 150 + Math.sin(a) * 56;
              const x2 = 150 + Math.cos(a) * 72;
              const y2 = 150 + Math.sin(a) * 72;
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={LIGHT} strokeWidth="4" opacity="0.45" />;
            })}
            <path d="M214 96 c22 12 34 32 34 56" stroke={primary} strokeWidth="8" fill="none" strokeLinecap="round" />
            <path d="M240 138 l10 16 l-19 4" fill="none" stroke={primary} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="48" y="196" width="44" height="24" rx="4" fill={LIGHT} opacity="0.85" transform="rotate(-14 70 208)" />
            <path d="M54 206 h30 M54 214 h22" stroke={DARK} strokeWidth="3" strokeLinecap="round" transform="rotate(-14 70 208)" />
          </g>
        );
      case 'pitstop':
        return (
          <g>
            <path d="M36 190 h228" stroke={LIGHT} strokeWidth="3" opacity="0.35" />
            <circle cx="176" cy="166" r="42" fill={DARK} stroke={LIGHT} strokeWidth="5" />
            <circle cx="176" cy="166" r="18" fill={primary} />
            <path d="M96 138 h56 M96 156 h44" stroke={LIGHT} strokeWidth="7" strokeLinecap="round" opacity="0.85" />
            <rect x="72" y="112" width="26" height="70" rx="8" fill={primary} opacity="0.85" />
            <path d="M58 120 h22" stroke={LIGHT} strokeWidth="5" strokeLinecap="round" />
            <circle cx="60" cy="196" r="12" fill={LIGHT} opacity="0.9" />
            <rect x="46" y="204" width="28" height="34" rx="10" fill={LIGHT} opacity="0.7" />
            <circle cx="240" cy="196" r="12" fill={LIGHT} opacity="0.9" />
            <rect x="226" y="204" width="28" height="34" rx="10" fill={LIGHT} opacity="0.7" />
            <path d="M120 84 l14 -22 M150 74 l4 -26 M180 84 l18 -20" stroke={accent} strokeWidth="4" opacity="0.7" />
            <circle cx="132" cy="96" r="5" fill={accent} />
            <circle cx="186" cy="98" r="4" fill={accent} />
          </g>
        );
      case 'podium':
        return (
          <g>
            <rect x="52" y="168" width="58" height="66" rx="6" fill={LIGHT} opacity="0.75" />
            <rect x="110" y="140" width="62" height="94" rx="6" fill={primary} />
            <rect x="172" y="182" width="58" height="52" rx="6" fill={LIGHT} opacity="0.55" />
            <text x="81" y="206" textAnchor="middle" fontSize="26" fontWeight="700" fill={DARK}>
              2
            </text>
            <text x="141" y="196" textAnchor="middle" fontSize="34" fontWeight="700" fill={DARK}>
              1
            </text>
            <text x="201" y="216" textAnchor="middle" fontSize="24" fontWeight="700" fill={DARK}>
              3
            </text>
            <path d="M126 116 h30 v-10 h-30 z" fill={accent} />
            <path d="M130 106 c0 -18 8 -26 11 -34 c3 8 11 16 11 34" fill={accent} opacity="0.8" />
            <circle cx="141" cy="64" r="10" fill={LIGHT} opacity="0.9" />
            <path d="M96 60 l8 -14 M186 62 l-8 -14" stroke={accent} strokeWidth="4" opacity="0.8" />
            <path d="M40 104 l-16 -10 M250 116 l18 -8" stroke={LIGHT} strokeWidth="3" opacity="0.35" />
          </g>
        );
      case 'trophy':
        return (
          <g>
            <path d="M104 78 h92 v38 c0 34 -18 58 -46 58 s-46 -24 -46 -58 z" fill={primary} />
            <path d="M104 86 c-28 0 -36 12 -36 26 c0 18 16 28 36 28" fill="none" stroke={primary} strokeWidth="9" />
            <path d="M196 86 c28 0 36 12 36 26 c0 18 -16 28 -36 28" fill="none" stroke={primary} strokeWidth="9" />
            <rect x="138" y="172" width="24" height="24" fill={primary} opacity="0.9" />
            <rect x="112" y="196" width="76" height="14" rx="5" fill={accent} />
            <path d="M124 94 l14 22 l14 -22 l14 22 l14 -22" stroke={DARK} strokeWidth="6" fill="none" opacity="0.45" />
            <circle cx="122" cy="56" r="4" fill={accent} />
            <circle cx="150" cy="46" r="5" fill={accent} />
            <circle cx="180" cy="56" r="4" fill={accent} />
            <path d="M60 200 h180" stroke={LIGHT} strokeWidth="3" opacity="0.3" />
          </g>
        );
      case 'safetycar':
        return (
          <g>
            <path d="M34 168 l24 -34 c6 -8 16 -12 26 -12 h84 l30 24 l58 10 c14 3 20 10 20 20 v14 h-242 z" fill={accent} opacity="0.95" />
            <rect x="96" y="96" width="46" height="16" rx="6" fill={DARK} />
            <rect x="100" y="88" width="10" height="10" rx="3" fill={primary} />
            <rect x="118" y="84" width="10" height="12" rx="3" fill={primary} />
            <rect x="136" y="88" width="10" height="10" rx="3" fill={primary} />
            <path d="M60 148 h52 v10 h-58 z" fill={DARK} opacity="0.35" />
            <circle cx="92" cy="182" r="24" fill={DARK} stroke={LIGHT} strokeWidth="4" />
            <circle cx="92" cy="182" r="9" fill={LIGHT} opacity="0.7" />
            <circle cx="226" cy="182" r="24" fill={DARK} stroke={LIGHT} strokeWidth="4" />
            <circle cx="226" cy="182" r="9" fill={LIGHT} opacity="0.7" />
            <text x="150" y="160" textAnchor="middle" fontSize="22" fontWeight="700" fill={DARK} opacity="0.75">
              SAFETY CAR
            </text>
            <path d="M258 120 l16 -8 M254 106 l12 -18" stroke={primary} strokeWidth="5" opacity="0.8" />
          </g>
        );
      case 'drs':
        return (
          <g>
            <path d="M28 132 h96 l22 -18 h44 l16 18 h56 v12 h-234 z" fill={primary} opacity="0.85" />
            <path d="M60 180 h96 l20 -14 h40 l14 14 h52 v10 h-222 z" fill={LIGHT} opacity="0.35" />
            <circle cx="72" cy="190" r="14" fill={DARK} />
            <circle cx="216" cy="190" r="14" fill={DARK} />
            <path d="M28 132 h-14 M60 180 h-16" stroke={LIGHT} strokeWidth="4" opacity="0.5" />
            <path d="M150 84 h92" stroke={accent} strokeWidth="7" strokeLinecap="round" />
            <path d="M236 72 l18 12 l-18 12" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="120" y="60" width="48" height="22" rx="4" fill={DARK} stroke={accent} strokeWidth="3" />
            <text x="144" y="76" textAnchor="middle" fontSize="14" fontWeight="700" fill={accent}>
              DRS
            </text>
            <path d="M44 106 l10 -10 M70 100 l6 -12" stroke={LIGHT} strokeWidth="3" opacity="0.3" />
          </g>
        );
      case 'shoey':
        return (
          <g>
            <path d="M106 80 h104 v32 l-16 96 c-2 10 -10 16 -20 16 h-40 c-12 0 -18 -8 -16 -18 z" fill={primary} opacity="0.9" />
            <path d="M104 80 h108 v16 h-108 z" fill={LIGHT} opacity="0.7" />
            <path d="M118 112 h84 l-6 34 h-70 z" fill={DARK} opacity="0.35" />
            <path d="M132 96 l6 58" stroke={LIGHT} strokeWidth="4" opacity="0.7" />
            <path d="M172 96 l-4 58" stroke={LIGHT} strokeWidth="4" opacity="0.7" />
            <path d="M206 58 c16 10 22 24 18 38" stroke={accent} strokeWidth="7" fill="none" strokeLinecap="round" />
            <circle cx="228" cy="106" r="7" fill={accent} opacity="0.9" />
            <circle cx="212" cy="128" r="5" fill={accent} opacity="0.7" />
            <circle cx="238" cy="140" r="4" fill={accent} opacity="0.5" />
            <path d="M44 200 c26 -12 52 -8 70 6" stroke={LIGHT} strokeWidth="4" fill="none" opacity="0.35" />
          </g>
        );
      case 'engine':
        return (
          <g>
            <rect x="76" y="100" width="148" height="96" rx="14" fill={primary} opacity="0.9" />
            <rect x="96" y="80" width="46" height="30" rx="6" fill={DARK} opacity="0.6" />
            <rect x="156" y="84" width="40" height="26" rx="6" fill={DARK} opacity="0.45" />
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <rect x={92 + i * 44} y="116" width="28" height="10" rx="4" fill={DARK} opacity="0.4" />
                <rect x={92 + i * 44} y="136" width="28" height="10" rx="4" fill={DARK} opacity="0.3" />
              </g>
            ))}
            <path d="M76 170 h148" stroke={LIGHT} strokeWidth="4" opacity="0.4" />
            <path d="M224 140 l24 -12 M228 156 l26 2" stroke={LIGHT} strokeWidth="6" strokeLinecap="round" opacity="0.5" />
            <path d="M58 96 c-10 -14 -6 -28 6 -34 M48 112 c-16 -4 -24 -16 -22 -30" stroke={accent} strokeWidth="5" fill="none" opacity="0.7" strokeLinecap="round" />
            <path d="M60 190 l24 20 M240 196 l-22 16" stroke={LIGHT} strokeWidth="4" opacity="0.25" />
          </g>
        );
      case 'helmet':
        return (
          <g>
            <path d="M80 156 c0 -50 32 -84 76 -84 c46 0 74 30 74 74 v14 c0 16 -10 26 -26 26 h-98 c-16 0 -26 -12 -26 -30 z" fill={primary} />
            <path d="M84 140 h144 v18 c0 10 -8 16 -18 16 h-98 c-16 0 -28 -10 -28 -24 z" fill={DARK} opacity="0.72" />
            <path d="M96 148 h120" stroke={LIGHT} strokeWidth="4" opacity="0.6" />
            <path d="M136 78 c22 -8 48 -6 66 6" stroke={LIGHT} strokeWidth="6" fill="none" opacity="0.55" />
            <rect x="196" y="128" width="26" height="16" rx="5" fill={accent} />
            <path d="M88 186 c-6 14 -2 26 10 32 h56" fill={primary} />
            <path d="M96 202 h52" stroke={LIGHT} strokeWidth="4" opacity="0.5" />
            <path d="M64 62 l-18 -14 M250 90 l20 -8" stroke={LIGHT} strokeWidth="4" opacity="0.3" />
            <path d="M116 108 c18 -10 44 -12 66 -2" stroke={accent} strokeWidth="3" fill="none" opacity="0.7" />
          </g>
        );
      case 'crash':
        return (
          <g>
            <path d="M20 176 h60 l16 -24 h64 l18 24 h62 v16 h-220 z" fill={primary} opacity="0.8" />
            <circle cx="76" cy="196" r="16" fill={DARK} />
            <circle cx="204" cy="196" r="16" fill={DARK} />
            <path d="M232 168 l34 -22 l18 8 l-26 30 z" fill={LIGHT} opacity="0.45" />
            <path d="M238 92 l14 -12 l6 26 l18 -6 l-10 24 l22 6 l-22 16" fill="none" stroke={accent} strokeWidth="5" strokeLinejoin="round" />
            <path d="M96 94 l10 18 l-16 4 l14 20" fill="none" stroke={LIGHT} strokeWidth="4" opacity="0.6" />
            <circle cx="212" cy="120" r="5" fill={accent} />
            <circle cx="248" cy="146" r="4" fill={accent} />
            <path d="M40 106 l-18 -8 M66 96 l-6 -20" stroke={LIGHT} strokeWidth="3" opacity="0.3" />
            <path d="M22 218 h256" stroke={LIGHT} strokeWidth="3" opacity="0.2" />
          </g>
        );
      case 'rain':
        return (
          <g>
            <path d="M74 108 c0 -22 18 -38 40 -38 c10 -16 30 -24 48 -18 c22 -12 48 2 50 26 c20 2 34 16 34 34 c0 20 -16 34 -36 34 h-96 c-22 0 -40 -16 -40 -38 z" fill={LIGHT} opacity="0.24" />
            <path d="M96 164 l-10 34 M138 158 l-12 40 M180 164 l-10 34 M222 156 l-12 42" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <path d="M36 196 h228" stroke={LIGHT} strokeWidth="3" opacity="0.35" />
            <path d="M80 208 c28 -12 60 -18 96 -16 c28 2 52 8 70 16" stroke={primary} strokeWidth="4" fill="none" opacity="0.7" />
            <path d="M108 224 c26 -10 50 -14 76 -12" stroke={LIGHT} strokeWidth="3" fill="none" opacity="0.3" />
            <path d="M66 62 l-12 -16 M246 70 l14 -14" stroke={LIGHT} strokeWidth="3" opacity="0.3" />
          </g>
        );
      case 'grid':
        return (
          <g>
            <path d="M30 210 h240" stroke={LIGHT} strokeWidth="3" opacity="0.4" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x={46 + i * 40} y="176" width="30" height="8" rx="3" fill={LIGHT} opacity="0.45" transform={`skewX(-12)`} />
                <rect x={46 + i * 40} y="192" width="30" height="8" rx="3" fill={LIGHT} opacity="0.25" transform={`skewX(-12)`} />
              </g>
            ))}
            <rect x="196" y="54" width="76" height="34" rx="8" fill={DARK} stroke={LIGHT} strokeWidth="3" />
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={208 + i * 13} cy="71" r="5" fill={i < 3 ? '#ff2d20' : LIGHT} opacity={i < 3 ? 1 : 0.25} />
            ))}
            <path d="M52 132 l-20 -18 M78 132 l-20 -18" stroke={accent} strokeWidth="4" opacity="0.6" />
            <path d="M118 34 v18 M148 30 v22 M178 34 v18" stroke={LIGHT} strokeWidth="3" opacity="0.2" />
          </g>
        );
      case 'flag':
        return (
          <g>
            <path d="M78 224 V60" stroke={LIGHT} strokeWidth="7" strokeLinecap="round" />
            <path d="M78 64 c34 -18 64 16 100 0 c22 -10 40 -6 52 4 v62 c-16 -10 -32 -14 -52 -4 c-36 16 -66 -18 -100 0 z" fill={LIGHT} opacity="0.92" />
            {Array.from({ length: 18 }).map((_, i) => {
              const col = i % 6;
              const row = Math.floor(i / 6);
              if ((col + row) % 2 === 0) return null;
              return <rect key={i} x={86 + col * 22} y={70 + row * 20} width="20" height="18" fill={DARK} opacity="0.82" />;
            })}
            <path d="M78 64 c34 -18 64 16 100 0 c22 -10 40 -6 52 4" fill="none" stroke={accent} strokeWidth="3" opacity="0.7" />
            <circle cx="78" cy="232" r="8" fill={accent} />
            <path d="M198 40 l14 -16 M228 34 l4 -18" stroke={accent} strokeWidth="3" opacity="0.6" />
          </g>
        );
      case 'money':
        return (
          <g>
            <rect x="58" y="104" width="160" height="82" rx="10" fill={primary} opacity="0.92" transform="rotate(-7 138 145)" />
            <rect x="74" y="120" width="128" height="50" rx="6" fill="none" stroke={DARK} strokeWidth="3" opacity="0.35" transform="rotate(-7 138 145)" />
            <circle cx="138" cy="145" r="17" fill={DARK} opacity="0.28" />
            <text x="138" y="152" textAnchor="middle" fontSize="20" fontWeight="700" fill={DARK} opacity="0.6">
              F1C
            </text>
            <ellipse cx="222" cy="196" rx="34" ry="12" fill={accent} opacity="0.4" />
            <ellipse cx="222" cy="182" rx="34" ry="12" fill={accent} />
            <ellipse cx="222" cy="170" rx="34" ry="12" fill={accent} opacity="0.8" />
            <ellipse cx="222" cy="158" rx="34" ry="12" fill={accent} opacity="0.6" />
            <path d="M52 66 l12 12 M76 58 v16 M100 64 l-4 14" stroke={accent} strokeWidth="4" opacity="0.7" />
            <path d="M44 210 h96" stroke={LIGHT} strokeWidth="4" opacity="0.25" />
          </g>
        );
      case 'binoculars':
        return (
          <g>
            <rect x="72" y="108" width="60" height="92" rx="18" fill={DARK} stroke={LIGHT} strokeWidth="5" />
            <rect x="168" y="108" width="60" height="92" rx="18" fill={DARK} stroke={LIGHT} strokeWidth="5" />
            <circle cx="102" cy="126" r="22" fill={primary} opacity="0.85" />
            <circle cx="198" cy="126" r="22" fill={primary} opacity="0.85" />
            <circle cx="102" cy="126" r="9" fill={LIGHT} opacity="0.7" />
            <circle cx="198" cy="126" r="9" fill={LIGHT} opacity="0.7" />
            <rect x="126" y="138" width="48" height="24" rx="8" fill={accent} />
            <path d="M102 96 c-20 -26 -14 -52 10 -62 M198 96 c20 -26 14 -52 -10 -62" stroke={LIGHT} strokeWidth="4" fill="none" opacity="0.45" />
            <circle cx="150" cy="196" r="26" fill="none" stroke={LIGHT} strokeWidth="3" opacity="0.35" />
            <circle cx="150" cy="196" r="14" fill="none" stroke={accent} strokeWidth="3" opacity="0.8" />
            <path d="M150 182 v-12 M150 210 v12 M136 196 h-12 M164 196 h12" stroke={LIGHT} strokeWidth="2" opacity="0.4" />
          </g>
        );
      case 'calendar':
      default:
        return (
          <g>
            <rect x="58" y="80" width="184" height="144" rx="12" fill={LIGHT} opacity="0.9" />
            <rect x="58" y="80" width="184" height="38" rx="12" fill={primary} />
            <rect x="58" y="104" width="184" height="14" fill={primary} />
            <path d="M100 68 v24 M200 68 v24" stroke={DARK} strokeWidth="8" strokeLinecap="round" />
            {Array.from({ length: 20 }).map((_, i) => {
              const col = i % 5;
              const row = Math.floor(i / 5);
              const crossed = i % 7 === 3 || i % 9 === 5;
              return (
                <g key={i}>
                  <rect x={76 + col * 33} y={134 + row * 24} width="24" height="16" rx="3" fill={DARK} opacity={crossed ? 0.6 : 0.18} />
                  {crossed && <path d={`M${78 + col * 33} ${150 + row * 24} l20 -16`} stroke={accent} strokeWidth="3" />}
                </g>
              );
            })}
            <circle cx="220" cy="196" r="16" fill={accent} opacity="0.9" />
            <path d="M213 196 l5 6 l10 -12" stroke={DARK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
    }
  })();

  return (
    <svg viewBox="0 0 300 260" className="h-full w-full" role="img" aria-label={`Illustration ${motif}`}>
      <defs>
        <radialGradient id={glow} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor={primary} stopOpacity="0.55" />
          <stop offset="100%" stopColor={secondary} stopOpacity="0.95" />
        </radialGradient>
        <pattern id={dot} width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill={LIGHT} opacity="0.13" />
        </pattern>
      </defs>
      <rect width="300" height="260" fill={`url(#${glow})`} />
      <rect width="300" height="260" fill={`url(#${dot})`} />
      <g opacity="0.5">
        <path d="M-20 232 L320 88" stroke={LIGHT} strokeWidth="1.5" opacity="0.25" />
        <path d="M-20 250 L320 106" stroke={LIGHT} strokeWidth="1.5" opacity="0.15" />
      </g>
      <g transform="translate(0, 6)">{content}</g>
    </svg>
  );
}
