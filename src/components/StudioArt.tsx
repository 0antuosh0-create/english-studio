/**
 * Small, warm geometric SVG spot illustrations for English Studio.
 * Inspired by soft rounded shape-language principles (rounded rects + circles,
 * zero harsh corners, flat 3-tone palette matching English Studio's paper/ink/teal/amber).
 * Zero gradients, zero external files, zero animation bloat.
 */

export function StudioMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12" fill="#19222E" />
      {/* Friendly rounded open book */}
      <rect x="7" y="12" width="12" height="17" rx="3.5" fill="#FFFDF9" />
      <rect x="21" y="12" width="12" height="17" rx="3.5" fill="#E5F1ED" />
      <rect x="18.2" y="12" width="3.6" height="17" rx="1.8" fill="#0C7564" />
      {/* Text rhythm lines */}
      <rect x="10" y="16.5" width="6" height="2" rx="1" fill="#C7BBA3" />
      <rect x="10" y="20.5" width="5" height="2" rx="1" fill="#C7BBA3" />
      <rect x="24" y="16.5" width="6" height="2" rx="1" fill="#0C7564" opacity="0.55" />
      <rect x="24" y="20.5" width="4.5" height="2" rx="1" fill="#0C7564" opacity="0.55" />
      {/* Warm bookmark dot */}
      <circle cx="29.5" cy="11.5" r="4" fill="#E6B664" />
      <circle cx="29.5" cy="11.5" r="1.5" fill="#19222E" />
    </svg>
  );
}

export function CelebrationBadge({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" fill="#0C7564" opacity="0.22" />
      <circle cx="24" cy="24" r="15" fill="#0C7564" />
      <path
        d="M17.5 24.5L22 29L31 19.5"
        stroke="#FFFDF9"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="38" cy="11" r="3" fill="#E6B664" />
      <circle cx="9.5" cy="15" r="2.2" fill="#73C7B5" />
      <circle cx="40" cy="34" r="2" fill="#73C7B5" opacity="0.85" />
    </svg>
  );
}

export function EmptyStateArt({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="26" fill="#EDE6D8" />
      <rect x="16" y="18" width="22" height="28" rx="5" fill="#FFFDF9" stroke="#C7BBA3" strokeWidth="2" />
      <rect x="21" y="25" width="12" height="2.6" rx="1.3" fill="#0C7564" opacity="0.55" />
      <rect x="21" y="31" width="9" height="2.6" rx="1.3" fill="#C7BBA3" />
      <rect x="21" y="37" width="11" height="2.6" rx="1.3" fill="#C7BBA3" />
      {/* Friendly rounded lens */}
      <circle cx="41" cy="39" r="9.5" fill="#FAF0DD" stroke="#A85E0B" strokeWidth="2.5" />
      <line x1="47.8" y1="45.8" x2="53" y2="51" stroke="#A85E0B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="38" cy="36" r="2" fill="#FFFDF9" opacity="0.9" />
    </svg>
  );
}
