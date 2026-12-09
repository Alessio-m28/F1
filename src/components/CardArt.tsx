import { useId, useState } from 'react';
import type { CardDef } from '../data/types';
import { photoForCard } from '../data/photos';
import { TEAM_LOGOS, type TeamLogo } from '../data/teamLogos';
import { MemeArt } from './MemeArt';

/**
 * Category-specific artwork.
 *
 * A verified photo (or a clearly flagged illustrative photo) is used first;
 * the hand-drawn vector art remains the fallback for memes and failed loads.
 */
export function CardArt({ card, eager = false }: { card: CardDef; eager?: boolean }) {
  const id = useId().replace(/[:]/g, '');
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const candidate = photoForCard(card);
  const photo = candidate && candidate.src !== failedSrc ? candidate : undefined;
  const logo = card.category === 'team' ? TEAM_LOGOS[card.refId] : undefined;

  if (logo) {
    return (
      <TeamLogoArt
        logo={logo}
        name={card.name}
        colors={[card.theme.primary, card.theme.secondary, card.theme.accent]}
        failed={!!logo.src && failedSrc === logo.src}
        onError={() => logo.src && setFailedSrc(logo.src)}
      />
    );
  }

  if (photo) {
    // Landscape car photos are letterboxed; illustrative cards use the full
    // frame so every card has a strong visual.
    const contain = photo.fit
      ? photo.fit === 'contain'
      : !photo.illustrative && (card.category === 'team' || card.category === 'livery');
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#0b0b0d]">
        <img
          src={photo.src}
          alt={photo.alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding={eager ? 'sync' : 'async'}
          draggable={false}
          onError={() => setFailedSrc(candidate?.src ?? null)}
          className={`h-full w-full ${contain ? 'object-contain p-1.5' : 'object-cover'}`}
          style={{
            objectPosition:
              card.category === 'principal' ? 'center top' : (photo.position ?? 'center'),
          }}
        />
      </div>
    );
  }
  const [a, b, c] = [card.theme.primary, card.theme.secondary, card.theme.accent];

  if (card.art.kind === 'meme') {
    return <MemeArt motif={card.art.motif} colors={[a, b, c]} />;
  }
  if (card.art.kind === 'circuit') {
    return <CircuitArt layout={card.art.layout} color={a} accent={c} id={id} code={card.tags.find((t) => t.length === 2) ?? 'F1'} />;
  }
  if (card.art.kind === 'driver') {
    return <DriverArt number={card.art.number} colors={card.art.helmet ?? [a, b]} accent={c} id={id} name={card.name} />;
  }
  if (card.art.kind === 'team') {
    return <CarArt colors={[card.art.colors[0], card.art.colors[1], c]} id={id} label={card.name} />;
  }
  if (card.art.kind === 'principal') {
    return <PrincipalArt colors={card.art.colors} accent={c} name={card.name} />;
  }
  return <CarArt colors={[card.art.colors[0], card.art.colors[1], card.art.colors[2]]} id={id} label={card.name} sponsors={card.art.sponsors} />;
}

/** Warms the photo of every card before the player turns it over. */
export function preloadCardArt(cards: CardDef[]): void {
  for (const card of cards) {
    const photo = photoForCard(card);
    if (!photo) continue;
    const image = new Image();
    image.decoding = 'async';
    image.src = photo.src;
    // Fetch is not enough: a phone can still paint a blank frame while it
    // decodes. Start that work now, not on the turn.
    void image.decode?.().catch(() => undefined);
  }
}

/* --------------------------------------------------------------- team logo */

function TeamLogoArt({
  logo,
  name,
  colors,
  failed,
  onError,
}: {
  logo: TeamLogo;
  name: string;
  colors: [string, string, string];
  failed: boolean;
  onError: () => void;
}) {
  const [primary, secondary] = colors;

  if (logo.generated || !logo.src || failed) {
    return <TeamWordmark name={name} colors={colors} />;
  }

  const light = logo.tone === 'light';
  return (
    <div className="relative flex h-full w-full items-start justify-center overflow-hidden bg-[#080a0e] pt-[13%]">
      <div
        className="absolute inset-0 opacity-80"
        style={{
          background: `radial-gradient(circle at 18% 4%, ${primary}66, transparent 58%), radial-gradient(circle at 92% 100%, ${secondary}4d, transparent 58%)`,
        }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:28px_28px] opacity-40" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/65 to-transparent" />
      <div
        className={`relative flex h-[47%] w-[80%] items-center justify-center rounded-xl border p-3 shadow-[0_18px_45px_rgba(0,0,0,0.45)] ${
          light ? 'border-black/10 bg-white' : 'border-white/15 bg-[#090b10]/95'
        }`}
      >
        <img
          src={logo.src}
          alt={logo.alt}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={onError}
          className="max-h-full max-w-full object-contain"
        />
      </div>
    </div>
  );
}

function TeamWordmark({ name, colors }: { name: string; colors: [string, string, string] }) {
  const [primary, secondary, accent] = colors;
  const size = name.length > 14 ? 'text-[1.35rem]' : name.length > 10 ? 'text-[1.65rem]' : 'text-[2rem]';
  return (
    <div className="relative flex h-full w-full flex-col justify-start overflow-hidden bg-[#080a0e] px-5 pt-[26%]">
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 12% 0%, ${primary}70, transparent 60%), radial-gradient(circle at 100% 90%, ${secondary}40, transparent 58%)`,
        }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:24px_24px] opacity-35" />
      <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border-[12px]" style={{ borderColor: `${accent}2e` }} />
      <div className="relative flex items-center gap-2">
        <span className="h-1.5 w-10 rounded-full" style={{ background: primary }} />
        <span className="font-mono text-[7px] uppercase tracking-[0.3em] text-white/50">Écurie</span>
      </div>
      <p className={`relative mt-3 font-display font-bold uppercase leading-[0.9] tracking-tight text-white ${size}`}>{name}</p>
      <p className="relative mt-3 font-mono text-[7px] uppercase tracking-[0.28em] text-white/40">Constructeur</p>
    </div>
  );
}

/* ------------------------------------------------------------------ driver */

function DriverArt({
  number,
  colors,
  accent,
  id,
  name,
}: {
  number?: string;
  colors: [string, string];
  accent: string;
  id: string;
  name: string;
}) {
  const [primary, secondary] = colors;
  return (
    <svg viewBox="0 0 300 260" className="h-full w-full" role="img" aria-label={`Portrait ${name}`}>
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primary} stopOpacity="0.55" />
          <stop offset="58%" stopColor="#0a0c11" stopOpacity="0.92" />
          <stop offset="100%" stopColor={secondary} stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={`hel-${id}`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
        <radialGradient id={`halo-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.5" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="260" fill={`url(#bg-${id})`} />
      <circle cx="150" cy="132" r="98" fill={`url(#halo-${id})`} />
      <g opacity="0.22" stroke="#ffffff" strokeWidth="1">
        {Array.from({ length: 9 }).map((_, i) => (
          <path key={i} d={`M-20 ${40 + i * 22} L320 ${-10 + i * 22}`} />
        ))}
      </g>
      {number && (
        <text
          x="150"
          y="196"
          textAnchor="middle"
          fontFamily="'Chakra Petch', sans-serif"
          fontSize="150"
          fontWeight="700"
          fill="#ffffff"
          opacity="0.07"
        >
          {number}
        </text>
      )}
      <g transform="translate(150 132)">
        <path
          d="M-78 24 C-78 -44 -40 -82 4 -82 C50 -82 82 -48 82 6 L82 24 C82 44 68 56 46 56 L-52 56 C-70 56 -78 44 -78 24 Z"
          fill={`url(#hel-${id})`}
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="2"
        />
        <path d="M-72 8 L78 8 L78 30 C78 42 68 48 52 48 L-58 48 C-68 48 -72 40 -72 30 Z" fill="#080a0e" opacity="0.9" />
        <path d="M-44 16 C-14 2 26 2 58 12" stroke={accent} strokeWidth="5" fill="none" opacity="0.85" />
        <path d="M-6 -74 C8 -88 30 -90 46 -78" stroke="#ffffff" strokeWidth="6" fill="none" opacity="0.4" />
        <path d="M-78 34 C-92 42 -96 56 -88 68 L-58 68 L-64 40 Z" fill={primary} opacity="0.9" />
        <rect x="58" y="-6" width="28" height="16" rx="5" fill={accent} opacity="0.9" />
        <path d="M-30 -66 L-18 -46 L-34 -42 L-16 -18" stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.35" />
      </g>
      <g opacity="0.75" stroke="#ffffff" strokeWidth="2">
        <path d="M24 224 H276" opacity="0.18" />
        <path d="M44 232 H226" opacity="0.1" />
      </g>
      <text x="24" y="240" fontFamily="'JetBrains Mono', monospace" fontSize="9" letterSpacing="3" fill="#ffffff" opacity="0.45">
        F1 LEGENDS · PILOTE
      </text>
    </svg>
  );
}

/* --------------------------------------------------------------- principal */

function PrincipalArt({ colors, accent, name }: { colors: [string, string]; accent: string; name: string }) {
  const [primary, secondary] = colors;
  const gid = name.replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg viewBox="0 0 300 260" className="h-full w-full" role="img" aria-label={`Portrait ${name}`}>
      <defs>
        <linearGradient id={`pbg-${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primary} stopOpacity="0.55" />
          <stop offset="58%" stopColor="#080a0e" stopOpacity="0.96" />
          <stop offset="100%" stopColor={secondary} stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <rect width="300" height="260" fill={`url(#pbg-${gid})`} />
      <g opacity="0.18" stroke="#ffffff" strokeWidth="1">
        {Array.from({ length: 10 }).map((_, i) => (
          <path key={i} d={`M${-30 + i * 34} 260 L${50 + i * 34} 0`} />
        ))}
      </g>
      {/* shoulders and suit */}
      <path d="M34 260 C40 206 82 184 150 184 C218 184 260 206 266 260 Z" fill="#0b0e14" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
      <path d="M118 188 L150 232 L182 188 L166 184 L150 204 L134 184 Z" fill="#f4f6fa" opacity="0.9" />
      <path d="M150 204 L160 232 L150 260 L140 232 Z" fill={accent} opacity="0.9" />
      <path d="M118 188 L96 260" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
      <path d="M182 188 L204 260" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
      {/* head */}
      <ellipse cx="150" cy="126" rx="43" ry="52" fill="#c99a72" />
      <path d="M107 120 C107 78 128 62 150 62 C172 62 193 78 193 120 C193 100 178 88 150 88 C122 88 107 100 107 120 Z" fill="#2a211c" />
      <ellipse cx="107" cy="132" rx="7" ry="12" fill="#c99a72" />
      <ellipse cx="193" cy="132" rx="7" ry="12" fill="#c99a72" />
      {/* headset */}
      <path d="M104 120 C104 74 196 74 196 120" stroke="#1b2029" strokeWidth="7" fill="none" />
      <rect x="98" y="116" width="10" height="22" rx="4" fill="#1b2029" />
      <rect x="192" y="116" width="10" height="22" rx="4" fill="#1b2029" />
      <path d="M196 138 C196 156 180 162 166 162" stroke={accent} strokeWidth="3" fill="none" />
      <circle cx="164" cy="162" r="4" fill={accent} />
      <text x="24" y="240" fontFamily="'JetBrains Mono', monospace" fontSize="9" letterSpacing="3" fill="#ffffff" opacity="0.45">
        F1 LEGENDS · DIRECTEUR
      </text>
    </svg>
  );
}

/* --------------------------------------------------------------------- car */

const CAR_BODY =
  'M28 176 C28 160 40 152 58 151 L92 150 L120 128 L166 128 L182 148 L218 152 L248 160 L266 170 L266 182 L28 182 Z';
const CAR_DARK = '#0b0d11';

function CarArt({
  colors,
  id,
  label,
  sponsors,
}: {
  colors: [string, string, string];
  id: string;
  label: string;
  sponsors?: string[];
}) {
  const [primary, secondary, accent] = colors;
  return (
    <svg viewBox="0 0 300 260" className="h-full w-full" role="img" aria-label={`Monoplace ${label}`}>
      <defs>
        <linearGradient id={`cbg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={secondary} stopOpacity="0.6" />
          <stop offset="55%" stopColor="#080a0e" stopOpacity="0.95" />
          <stop offset="100%" stopColor={primary} stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={`cbody-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={secondary} />
          <stop offset="45%" stopColor={primary} />
          <stop offset="100%" stopColor={primary} />
        </linearGradient>
        <radialGradient id={`cglow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="260" fill={`url(#cbg-${id})`} />
      <circle cx="150" cy="160" r="110" fill={`url(#cglow-${id})`} />
      <g opacity="0.16" stroke="#ffffff" strokeWidth="1">
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d={`M${-30 + i * 30} 260 L${60 + i * 30} 0`} />
        ))}
      </g>
      <g transform="translate(0 8)">
        <ellipse cx="150" cy="196" rx="120" ry="14" fill="#000" opacity="0.45" />
        {/* rear wing */}
        <rect x="22" y="122" width="52" height="14" rx="3" fill={secondary} />
        <rect x="28" y="136" width="10" height="26" fill={CAR_DARK} opacity="0.75" />
        <rect x="58" y="136" width="10" height="26" fill={CAR_DARK} opacity="0.75" />
        {/* body */}
        <path d={CAR_BODY} fill={`url(#cbody-${id})`} stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
        {/* sidepod stripe */}
        <path d="M86 168 L214 166 L242 174 L96 176 Z" fill={accent} opacity="0.85" />
        {/* cockpit + halo */}
        <path d="M136 130 C142 112 164 108 176 122 L172 132 L146 134 Z" fill={CAR_DARK} />
        <path d="M132 132 C144 108 174 108 188 132" stroke="#e9ecf1" strokeWidth="4" fill="none" opacity="0.75" />
        <circle cx="160" cy="122" r="7" fill={accent} opacity="0.9" />
        {/* engine cover fin */}
        <path d="M92 150 L124 132 L130 146 L96 160 Z" fill={secondary} opacity="0.8" />
        {/* front wing */}
        <path d="M252 166 L288 168 L288 178 L250 178 Z" fill={secondary} />
        <rect x="248" y="158" width="7" height="18" fill={CAR_DARK} opacity="0.7" />
        {/* wheels */}
        <g>
          <circle cx="88" cy="178" r="27" fill={CAR_DARK} stroke="#3a4150" strokeWidth="3" />
          <circle cx="88" cy="178" r="12" fill={primary} />
          <circle cx="88" cy="178" r="5" fill="#0a0c11" />
          <circle cx="230" cy="178" r="27" fill={CAR_DARK} stroke="#3a4150" strokeWidth="3" />
          <circle cx="230" cy="178" r="12" fill={primary} />
          <circle cx="230" cy="178" r="5" fill="#0a0c11" />
        </g>
        {/* sponsor marks */}
        <g opacity="0.85">
          <rect x="112" y="156" width="22" height="7" rx="2" fill="#ffffff" opacity="0.55" />
          <rect x="142" y="156" width="16" height="7" rx="2" fill="#ffffff" opacity="0.4" />
          {sponsors?.slice(0, 2).map((s, i) => (
            <text
              key={s}
              x={112 + i * 36}
              y="188"
              fontFamily="'Chakra Petch', sans-serif"
              fontSize="8"
              letterSpacing="1"
              fill="#ffffff"
              opacity="0.5"
            >
              {s.slice(0, 12).toUpperCase()}
            </text>
          ))}
        </g>
        <path d="M70 118 L120 104" stroke="#ffffff" strokeWidth="2" opacity="0.25" />
        <path d="M186 112 L236 104" stroke="#ffffff" strokeWidth="2" opacity="0.2" />
      </g>
      <text x="24" y="240" fontFamily="'JetBrains Mono', monospace" fontSize="9" letterSpacing="3" fill="#ffffff" opacity="0.45">
        F1 LEGENDS · MONOPLACE
      </text>
    </svg>
  );
}

/* ----------------------------------------------------------------- circuit */

function CircuitArt({
  layout,
  color,
  accent,
  id,
  code,
}: {
  layout: string;
  color: string;
  accent: string;
  id: string;
  code: string;
}) {
  return (
    <svg viewBox="0 0 300 260" className="h-full w-full" role="img" aria-label="Tracé du circuit">
      <defs>
        <linearGradient id={`gbg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="60%" stopColor="#080a0e" stopOpacity="0.95" />
          <stop offset="100%" stopColor={color} stopOpacity="0.2" />
        </linearGradient>
        <filter id={`gl-${id}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="300" height="260" fill={`url(#gbg-${id})`} />
      <g opacity="0.2" stroke="#ffffff" strokeWidth="1">
        {Array.from({ length: 8 }).map((_, i) => (
          <path key={i} d={`M0 ${i * 36} H300`} opacity={0.5} />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <path key={`v${i}`} d={`M${i * 40} 0 V260`} opacity={0.5} />
        ))}
      </g>
      <g transform="translate(150 132)">
        <g transform="translate(-112 -92) scale(2.24)">
          <path d={layout} fill="none" stroke={accent} strokeWidth="5.5" opacity="0.25" filter={`url(#gl-${id})`} />
          <path d={layout} fill="none" stroke="#f1f5fb" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" opacity="0.92" />
          <path d={layout} fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 3" strokeLinejoin="round" opacity="0.8" />
        </g>
        <circle cx="-92" cy="66" r="5" fill={accent} />
        <circle cx="-92" cy="66" r="10" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.7" />
      </g>
      <g opacity="0.8">
        <rect x="22" y="22" width="54" height="26" rx="4" fill="#ffffff" opacity="0.08" />
        <text x="49" y="40" textAnchor="middle" fontFamily="'Chakra Petch', sans-serif" fontSize="14" fontWeight="700" fill="#ffffff" opacity="0.8">
          {code}
        </text>
      </g>
      <text x="24" y="240" fontFamily="'JetBrains Mono', monospace" fontSize="9" letterSpacing="3" fill="#ffffff" opacity="0.45">
        F1 LEGENDS · TRACÉ STYLISÉ
      </text>
    </svg>
  );
}
