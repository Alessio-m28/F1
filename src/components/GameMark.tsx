import { useId } from 'react';

/**
 * The F1 LEGENDS mark: the italic F1 monogram over a red speedometer arc.
 * The white F and racing-red 1 follow the official-looking lockup; gradients
 * are local so the mark keeps its metal finish on the dark chrome.
 */
export function GameMark({ className = 'h-5 w-5' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const silver = `gm-silver-${uid}`;
  const red = `gm-red-${uid}`;
  const arc = `gm-arc-${uid}`;
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden focusable="false">
      <defs>
        <linearGradient id={silver} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.42" stopColor="#e9eef5" />
          <stop offset="0.58" stopColor="#98a2b1" />
          <stop offset="0.74" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c2cad7" />
        </linearGradient>
        <linearGradient id={red} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5347" />
          <stop offset="0.45" stopColor="#f11a0c" />
          <stop offset="1" stopColor="#a10200" />
        </linearGradient>
        <linearGradient id={arc} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e10600" stopOpacity="0" />
          <stop offset="0.22" stopColor="#ff2d20" />
          <stop offset="0.78" stopColor="#ff2d20" />
          <stop offset="1" stopColor="#e10600" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M5.4 29.3A27 27 0 0 1 58.6 29.3"
        stroke={`url(#${arc})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g transform="skewX(-9)">
        <path d="M15 20h21v8.5H24V36h12v8H24v12h-9z" fill={`url(#${silver})`} />
        <path d="M45 25.5 52 20h7v36h-9V33z" fill={`url(#${red})`} />
      </g>
    </svg>
  );
}
