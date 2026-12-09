/** A gold F1C token with the racing-red centre and a tiny car. */
export function CreditIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden focusable="false">
      <circle cx="12" cy="12" r="10" fill="#2a1c05" stroke="#ffcc4d" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="7.4" fill="#e10600" />
      <path d="M7.4 14.2h9.2l-1.2-2.2h-3.2l-.9-1.3H8.5z" fill="#fff" />
      <path d="M7.2 16.8h2.1M14.7 16.8h2.1" stroke="#ffcc4d" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
