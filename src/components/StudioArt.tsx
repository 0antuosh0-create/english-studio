/**
 * Small, warm geometric SVG spot illustrations for English Studio.
 * Inspired by soft rounded shape-language principles (rounded rects + circles,
 * zero harsh corners, flat palette matching English Studio's paper/ink/teal/amber/coral).
 * Zero gradients, zero external files, zero heavy animations.
 */

export function StudioMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#19222E" />
      <rect x="7" y="12" width="12" height="17" rx="3.5" fill="#FFFDF9" />
      <rect x="21" y="12" width="12" height="17" rx="3.5" fill="#E5F1ED" />
      <rect x="18.2" y="12" width="3.6" height="17" rx="1.8" fill="#0C7564" />
      <rect x="10" y="16.5" width="6" height="2" rx="1" fill="#C7BBA3" />
      <rect x="10" y="20.5" width="5" height="2" rx="1" fill="#C7BBA3" />
      <rect x="24" y="16.5" width="6" height="2" rx="1" fill="#0C7564" opacity="0.55" />
      <rect x="24" y="20.5" width="4.5" height="2" rx="1" fill="#0C7564" opacity="0.55" />
      <circle cx="29.5" cy="11.5" r="4" fill="#E6B664" />
      <circle cx="29.5" cy="11.5" r="1.5" fill="#19222E" />
    </svg>
  );
}

export function CelebrationBadge({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="#0C7564" opacity="0.22" />
      <circle cx="24" cy="24" r="15" fill="#0C7564" />
      <path d="M17.5 24.5L22 29L31 19.5" stroke="#FFFDF9" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="38" cy="11" r="3" fill="#E6B664" />
      <circle cx="9.5" cy="15" r="2.2" fill="#73C7B5" />
      <circle cx="40" cy="34" r="2" fill="#73C7B5" opacity="0.85" />
    </svg>
  );
}

export function EmptyStateArt({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#EDE6D8" />
      <rect x="16" y="18" width="22" height="28" rx="5" fill="#FFFDF9" stroke="#C7BBA3" strokeWidth="2" />
      <rect x="21" y="25" width="12" height="2.6" rx="1.3" fill="#0C7564" opacity="0.55" />
      <rect x="21" y="31" width="9" height="2.6" rx="1.3" fill="#C7BBA3" />
      <rect x="21" y="37" width="11" height="2.6" rx="1.3" fill="#C7BBA3" />
      <circle cx="41" cy="39" r="9.5" fill="#FAF0DD" stroke="#A85E0B" strokeWidth="2.5" />
      <line x1="47.8" y1="45.8" x2="53" y2="51" stroke="#A85E0B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="38" cy="36" r="2" fill="#FFFDF9" opacity="0.9" />
    </svg>
  );
}

export function GuideLampArt({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="36" cy="36" r="30" fill="#FAF0DD" />
      {/* Open notebook */}
      <rect x="16" y="38" width="19" height="20" rx="4" fill="#FFFDF9" stroke="#C7BBA3" strokeWidth="2" />
      <rect x="37" y="38" width="19" height="20" rx="4" fill="#E5F1ED" stroke="#0C7564" strokeWidth="2" />
      <rect x="21" y="44" width="9" height="2.4" rx="1.2" fill="#C7BBA3" />
      <rect x="21" y="49" width="7" height="2.4" rx="1.2" fill="#C7BBA3" />
      <rect x="42" y="44" width="9" height="2.4" rx="1.2" fill="#0C7564" opacity="0.6" />
      <rect x="42" y="49" width="7" height="2.4" rx="1.2" fill="#0C7564" opacity="0.6" />
      {/* Warm rounded bulb accent */}
      <circle cx="36" cy="24" r="10.5" fill="#E6B664" />
      <rect x="32" y="32.5" width="8" height="4.5" rx="2" fill="#19222E" />
      <circle cx="33" cy="21" r="2.6" fill="#FFFDF9" opacity="0.65" />
      {/* Friendly light rays */}
      <rect x="34.8" y="8" width="2.4" height="4" rx="1.2" fill="#A85E0B" />
      <rect x="20" y="15" width="4" height="2.4" rx="1.2" transform="rotate(35 20 15)" fill="#A85E0B" />
      <rect x="48" y="17.5" width="4" height="2.4" rx="1.2" transform="rotate(-35 48 17.5)" fill="#A85E0B" />
    </svg>
  );
}

export function ToolkitBlocksArt({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#E5F1ED" />
      <rect x="15" y="30" width="16" height="16" rx="4.5" fill="#0C7564" />
      <rect x="33" y="30" width="16" height="16" rx="4.5" fill="#19222E" />
      <rect x="23" y="14" width="18" height="14" rx="4.5" fill="#E6B664" />
      <circle cx="23" cy="38" r="2.8" fill="#FFFDF9" />
      <rect x="38" y="36.8" width="6" height="2.4" rx="1.2" fill="#8BD9C7" />
      <circle cx="32" cy="21" r="2.5" fill="#19222E" />
    </svg>
  );
}

export function ReferencesCompassArt({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#EDE6D8" />
      <circle cx="32" cy="32" r="17" fill="#FFFDF9" stroke="#19222E" strokeWidth="2.5" />
      <path d="M39 25L34.5 34.5L25 39L29.5 29.5L39 25Z" fill="#0C7564" />
      <path d="M39 25L34.5 34.5L29.5 29.5L39 25Z" fill="#C1432A" />
      <circle cx="32" cy="32" r="2.5" fill="#FFFDF9" />
    </svg>
  );
}

/**
 * Compact geometric badge giving each CEFR stage its own recognizable warmth.
 */
export function StageCharm({ stageId, className = "w-7 h-7" }: { stageId: string; className?: string }) {
  if (stageId === "s1" || stageId === "foundations") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <rect width="28" height="28" rx="9" fill="#E5F1ED" />
        <circle cx="14" cy="14" r="5" fill="#0C7564" />
        <circle cx="14" cy="14" r="2" fill="#FFFDF9" />
      </svg>
    );
  }
  if (stageId === "s2" || stageId === "elementary") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <rect width="28" height="28" rx="9" fill="#FAF0DD" />
        <rect x="7" y="13" width="6" height="8" rx="2" fill="#A85E0B" />
        <rect x="15" y="8" width="6" height="13" rx="2" fill="#E6B664" />
      </svg>
    );
  }
  if (stageId === "s3" || stageId === "elementary-plus") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <rect width="28" height="28" rx="9" fill="#FCECE7" />
        <circle cx="10.5" cy="16.5" r="3.5" fill="#C1432A" />
        <circle cx="17.5" cy="11.5" r="4.5" fill="#E8846F" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect width="28" height="28" rx="9" fill="#E6E9EE" />
      <rect x="8" y="8" width="12" height="12" rx="4" fill="#19222E" />
      <circle cx="14" cy="14" r="2.6" fill="#8BD9C7" />
    </svg>
  );
}
