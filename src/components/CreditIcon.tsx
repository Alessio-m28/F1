import { useId } from 'react';

/** Seven laurel leaves per side, laid on the coin face. */
const LEAVES = Array.from({ length: 6 }, (_, index) => {
  const angle = 122 + (116 * index) / 5;
  const rad = (angle * Math.PI) / 180;
  const radius = 22.6;
  return {
    angle,
    x: 32 + radius * Math.cos(rad),
    y: 32 + radius * Math.sin(rad),
  };
});

/**
 * The F1C credit: a gold medal with a laurel wreath, a checkered core and the
 * F1 emblem in the middle. It reads as gold at 12 px and as a medal at 64 px.
 */
export function CreditIcon({ className = 'h-4 w-4' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gold = `fc-gold-${uid}`;
  const deep = `fc-deep-${uid}`;
  const face = `fc-face-${uid}`;
  const checker = `fc-checker-${uid}`;
  const core = `fc-core-${uid}`;

  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden focusable="false">
      <defs>
        <linearGradient id={gold} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#fff6c4" />
          <stop offset="0.3" stopColor="#ffd45c" />
          <stop offset="0.55" stopColor="#b77c11" />
          <stop offset="0.78" stopColor="#ffe27f" />
          <stop offset="1" stopColor="#8a5906" />
        </linearGradient>
        <radialGradient id={deep} cx="0.5" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#332b16" />
          <stop offset="0.7" stopColor="#14110a" />
          <stop offset="1" stopColor="#07060a" />
        </radialGradient>
        <radialGradient id={face} cx="0.4" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#3a3527" />
          <stop offset="1" stopColor="#0b0a08" />
        </radialGradient>
        <pattern id={checker} width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill="#000" fillOpacity="0" />
          <rect width="3.5" height="3.5" fill="#ffffff" fillOpacity="0.14" />
          <rect x="3.5" y="3.5" width="3.5" height="3.5" fill="#ffffff" fillOpacity="0.14" />
        </pattern>
        <clipPath id={core}>
          <circle cx="32" cy="32" r="16" />
        </clipPath>
      </defs>

      <circle cx="32" cy="32" r="31" fill={`url(#${gold})`} stroke="#6c4704" strokeWidth="1" />
      <circle cx="32" cy="32" r="26.6" fill={`url(#${deep})`} />
      <circle cx="32" cy="32" r="26.6" stroke="#8a5c07" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="27.9" stroke="#fff3bd" strokeOpacity="0.35" strokeWidth="0.8" />

      <g fill={`url(#${gold})`}>
        {LEAVES.map((leaf) => (
          <ellipse
            key={`l-${leaf.angle}`}
            cx={leaf.x}
            cy={leaf.y}
            rx="5.2"
            ry="1.9"
            transform={`rotate(${leaf.angle + 108} ${leaf.x} ${leaf.y})`}
          />
        ))}
        {LEAVES.map((leaf) => (
          <ellipse
            key={`r-${leaf.angle}`}
            cx={64 - leaf.x}
            cy={leaf.y}
            rx="5.2"
            ry="1.9"
            transform={`rotate(${-leaf.angle - 108} ${64 - leaf.x} ${leaf.y})`}
          />
        ))}
      </g>

      <g fill="#ffe89a">
        <path d="M32 3.4l0.9 2.3 2.5 0.2-1.9 1.6 0.6 2.4-2.1-1.3-2.1 1.3 0.6-2.4-1.9-1.6 2.5-0.2z" />
        <path d="M32 60.6l0.9-2.3 2.5-0.2-1.9-1.6 0.6-2.4-2.1 1.3-2.1-1.3 0.6 2.4-1.9 1.6 2.5 0.2z" />
      </g>

      <circle cx="32" cy="32" r="16.6" fill={`url(#${face})`} />
      <rect x="16" y="16" width="32" height="32" fill={`url(#${checker})`} clipPath={`url(#${core})`} />
      <circle cx="32" cy="32" r="16.6" stroke={`url(#${gold})`} strokeWidth="1.6" />

      <g transform="skewX(-8) translate(2 0)">
        <path d="M23 24h12.5v4.2h-8v3.4h6.8v4.2h-6.8v5h-4.5z" fill="#ffffff" />
        <path d="M36 28.6 40.5 24h1.6v17H36z" fill="#ff2d20" />
      </g>

      <path
        d="M13.5 19.5A23 23 0 0 1 27 8.6"
        stroke="#fff6cf"
        strokeOpacity="0.5"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
