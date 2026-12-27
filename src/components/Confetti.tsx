import { useEffect, useState } from "react";

const COLORS = ["#0E7C6B", "#B86B11", "#C94A2F", "#E6B664", "#73C7B5"];

export function Confetti({ burst }: { burst: number }) {
  const [pieces, setPieces] = useState<
    { id: number; left: number; delay: number; color: string; size: number; round: boolean }[]
  >([]);

  useEffect(() => {
    if (!burst) return;
    const batch = Array.from({ length: 16 }, (_, i) => ({
      id: burst * 100 + i,
      left: 12 + Math.random() * 76,
      delay: Math.random() * 0.22,
      color: COLORS[i % COLORS.length],
      size: 6 + Math.random() * 6,
      round: Math.random() > 0.45,
    }));
    setPieces(batch);
    const t = setTimeout(() => setPieces([]), 1500);
    return () => clearTimeout(t);
  }, [burst]);

  if (!pieces.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece absolute top-0"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * (p.round ? 1 : 0.52),
            background: p.color,
            borderRadius: p.round ? "50%" : "2px",
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export const PRAISE = [
  "Spot on.",
  "Well done.",
  "Exactly right.",
  "Nice work.",
  "Great catch.",
  "You got it.",
];

export const ENCOURAGE = [
  "Close — check the explanation below.",
  "Good try. Let's look at the rule together.",
  "Almost there — review the pattern and try again.",
  "Not quite yet, keep practicing.",
];
