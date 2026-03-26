export function WinWiLogo({ size = 48, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 56 56"
      fill="none"
      width={size}
      height={size}
      className={className}
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="ww-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="ww-gem" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.8" />
        </linearGradient>
      </defs>

      {/* Dark circle */}
      <circle cx="28" cy="28" r="27" fill="url(#ww-bg)" />
      <circle cx="28" cy="28" r="26.5" stroke="rgba(255,255,255,0.08)" strokeWidth="1" fill="none" />

      {/* Diamond gem — top triangle */}
      <path
        d="M28 12 L40 24 L28 44 L16 24 Z"
        stroke="url(#ww-gem)"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="rgba(255,255,255,0.06)"
      />

      {/* Gem facet line — horizontal cut */}
      <line x1="16" y1="24" x2="40" y2="24" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />

      {/* Facet lines from top to cut */}
      <line x1="28" y1="12" x2="22" y2="24" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
      <line x1="28" y1="12" x2="34" y2="24" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />

    </svg>
  );
}
