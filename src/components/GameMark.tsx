/** The F1 Legends mark: a racing helmet over a checkered flag. */
export function GameMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} fill="none" aria-hidden focusable="false">
      <path
        d="M142 300c0-86 50-150 114-150s114 64 114 150v34c0 20-16 36-36 36H178c-20 0-36-16-36-36z"
        fill="currentColor"
      />
      <path
        d="M190 270h132c12 0 22 10 22 22v10c0 12-10 22-22 22H190c-12 0-22-10-22-22v-10c0-12 10-22 22-22z"
        fill="#07080a"
      />
      <path
        d="M178 330h156v4c0 20-16 36-36 36H214c-20 0-36-16-36-36z"
        fill="#07080a"
        opacity="0.16"
      />
      <path d="M236 350h40" stroke="#07080a" strokeWidth="9" strokeLinecap="round" />
      <g fill="currentColor">
        <rect x="112" y="392" width="48" height="48" />
        <rect x="208" y="392" width="48" height="48" />
        <rect x="304" y="392" width="48" height="48" />
        <rect x="160" y="440" width="48" height="48" />
        <rect x="256" y="440" width="48" height="48" />
        <rect x="352" y="440" width="48" height="48" />
      </g>
      <g fill="#07080a">
        <rect x="160" y="392" width="48" height="48" />
        <rect x="256" y="392" width="48" height="48" />
        <rect x="352" y="392" width="48" height="48" />
        <rect x="112" y="440" width="48" height="48" />
        <rect x="208" y="440" width="48" height="48" />
        <rect x="304" y="440" width="48" height="48" />
      </g>
    </svg>
  );
}
