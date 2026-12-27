import { useState, useEffect, useMemo } from "react";
import { Check, X, Lightbulb, RotateCcw, Volume2, Eye, EyeOff } from "lucide-react";
import { cn } from "../utils/cn";
import { BidiFa, BidiEn, hasPersian } from "../utils/bidi";
import { Confetti, PRAISE, ENCOURAGE } from "./Confetti";

export function speak(text: string, onEnd?: () => void) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onEnd?.();
      return;
    }
    const clean = text.replace(/\(.*?\)/g, "").replace(/[→←]/g, " to ").replace(/—/g, ".").trim();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "en-US";
    u.rate = 0.86;
    u.onend = () => onEnd?.();
    u.onerror = () => onEnd?.();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    onEnd?.();
  }
}

export function AudioBtn({
  text,
  className,
  variant = "dark",
  size = "md",
}: {
  text: string;
  className?: string;
  variant?: "dark" | "light" | "teal" | "glass";
  size?: "sm" | "md" | "lg";
}) {
  const [playing, setPlaying] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPlaying(true);
    speak(text, () => setPlaying(false));
    window.setTimeout(() => setPlaying(false), 3600);
  };

  const sizeCls = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-12 h-12" : "w-9 h-9";
  const variantCls =
    variant === "teal"
      ? "bg-teal text-white hover:bg-teal-dark"
      : variant === "light"
      ? "bg-sand text-ink hover:bg-teal hover:text-white"
      : variant === "glass"
      ? "bg-white/12 text-white border border-white/15 hover:bg-teal hover:border-teal"
      : "bg-ink text-white hover:bg-teal";

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "pressable inline-flex items-center justify-center rounded-full shrink-0",
        sizeCls,
        variantCls,
        playing && "bg-teal text-white border-teal",
        className
      )}
      aria-label={playing ? `Playing: ${text}` : `Listen to: ${text}`}
      aria-pressed={playing}
      title="Listen"
    >
      {playing ? (
        <span className="audio-bars inline-flex items-center gap-[2px]" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      ) : (
        <Volume2 className={size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-5 h-5" : "w-4 h-4"} />
      )}
    </button>
  );
}

export function Feedback({ ok, text, fa }: { ok: boolean; text: string; fa?: string }) {
  const [burst, setBurst] = useState(0);
  const headline = useMemo(() => {
    const pool = ok ? PRAISE : ENCOURAGE;
    return pool[Math.abs(text.length + (fa?.length ?? 0)) % pool.length];
  }, [ok, text, fa]);

  useEffect(() => {
    if (ok) setBurst((b) => b + 1);
  }, [ok]);

  return (
    <>
      <Confetti burst={burst} />
      <div
        className={cn(
          "mt-3.5 rounded-xl px-4 py-3 text-[13.5px] flex gap-3 animate-popIn",
          ok ? "bg-teal-soft text-teal-dark" : "bg-coral-soft text-coral-dark"
        )}
        role="status"
        aria-live="polite"
      >
        <span
          className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5",
            ok ? "bg-teal text-white" : "bg-coral text-white"
          )}
        >
          {ok ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-bold leading-snug">{headline}</p>
          <p dir="ltr" className="leading-snug opacity-90">
            {text}
          </p>
          {fa && (
            <BidiFa
              as="p"
              text={fa}
              className="block text-[13px] opacity-85 pt-0.5 text-right"
            />
          )}
        </div>
      </div>
    </>
  );
}

export function MCQ({
  question,
  promptFa,
  options,
  answer,
  explain,
  explainFa,
  onDone,
}: {
  question: string;
  promptFa?: string;
  options: string[];
  answer: number;
  explain: string;
  explainFa?: string;
  onDone?: (ok: boolean) => void;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const done = sel !== null;
  const ok = sel === answer;
  const qIsFa = hasPersian(question) && !/[A-Za-z]{4,}/.test(question);

  return (
    <div className="bg-cream rounded-xl p-5 border border-line/80 flex flex-col">
      {qIsFa ? (
        <BidiFa as="p" text={question} className="font-semibold text-[15.5px] mb-3.5 text-right" />
      ) : (
        <BidiEn
          as="p"
          text={question}
          className="font-semibold text-[15px] leading-relaxed mb-3.5 text-ink"
        />
      )}
      {promptFa && (
        <BidiFa
          as="p"
          text={promptFa}
          className="text-[13.5px] text-ink-2 -mt-2 mb-3.5 text-right"
        />
      )}

      <div className="grid gap-2">
        {options.map((o, i) => {
          const isAns = i === answer;
          const isSel = i === sel;
          const optIsFa = hasPersian(o) && !/[A-Za-z]{2,}/.test(o);
          return (
            <button
              type="button"
              key={i}
              disabled={done}
              onClick={() => {
                setSel(i);
                onDone?.(i === answer);
              }}
              dir={optIsFa ? "rtl" : "ltr"}
              className={cn(
                "pressable w-full rounded-xl border px-4 py-2.5 text-[13.5px] font-medium flex items-center justify-between gap-2",
                optIsFa ? "text-right font-fa" : "text-left",
                done && isAns
                  ? "bg-teal text-white border-teal"
                  : done && isSel && !isAns
                  ? "bg-coral text-white border-coral"
                  : !done
                  ? "bg-paper/90 border-line hover:bg-teal-soft hover:border-teal/40 text-ink"
                  : "bg-paper/50 border-transparent opacity-45 text-ink-2"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className={cn(
                    "w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 num-tabular",
                    done && (isAns || isSel)
                      ? "bg-white/20 text-white"
                      : "bg-sand text-ink-3"
                  )}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="truncate whitespace-normal">{o}</span>
              </span>
              {done && isAns && <Check className="w-4 h-4 shrink-0" />}
              {done && isSel && !isAns && <X className="w-4 h-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {done && (
        <>
          <Feedback
            ok={ok}
            text={ok ? "Correct answer selected." : `Correct answer: "${options[answer]}"`}
            fa={explainFa}
          />
          <p
            dir="ltr"
            className="mt-2.5 text-[12.5px] text-ink-2 leading-relaxed flex gap-1.5 items-start"
          >
            <Lightbulb className="w-4 h-4 shrink-0 text-amber mt-0.5" />
            <span>{explain}</span>
          </p>
          <button
            type="button"
            onClick={() => setSel(null)}
            className="mt-3 self-start text-xs font-semibold text-teal hover:text-teal-dark inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try again
          </button>
        </>
      )}
    </div>
  );
}

export function FillBlank({
  sentence,
  blank,
  options,
  answer,
  explain,
  explainFa,
  onDone,
}: {
  sentence: string;
  blank: string;
  options: string[];
  answer: string;
  explain: string;
  explainFa?: string;
  onDone?: (ok: boolean) => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const done = sel !== null;
  const ok = sel === answer;
  const parts = sentence.split(blank);

  return (
    <div className="bg-cream rounded-xl p-5 border border-line/80">
      <p dir="ltr" className="text-[15.5px] leading-relaxed mb-4 font-semibold text-ink">
        {parts[0]}
        <span
          className={cn(
            "inline-flex items-center justify-center min-w-[68px] rounded-lg border-b-2 px-2.5 py-0.5 mx-1 font-bold transition-colors",
            done
              ? ok
                ? "bg-teal text-white border-teal"
                : "bg-coral text-white border-coral"
              : "bg-amber-soft text-amber-dark border-amber border-dashed"
          )}
        >
          {sel ?? "…"}
        </span>
        {parts[1]}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            type="button"
            key={o}
            disabled={done}
            onClick={() => {
              setSel(o);
              onDone?.(o === answer);
            }}
            dir="ltr"
            className={cn(
              "pressable rounded-full border px-4 py-1.5 text-[13.5px] font-semibold",
              done && o === answer
                ? "bg-teal text-white border-teal"
                : done && o === sel
                ? "bg-coral text-white border-coral"
                : !done
                ? "border-line bg-paper hover:border-teal/50 hover:bg-teal-soft text-ink"
                : "opacity-40 border-line/50 text-ink-3"
            )}
          >
            {o}
          </button>
        ))}
      </div>
      {done && (
        <>
          <Feedback
            ok={ok}
            text={ok ? `"${sentence.replace(blank, answer)}"` : `Expected "${answer}".`}
            fa={explainFa}
          />
          <p
            dir="ltr"
            className="mt-2.5 text-[12.5px] text-ink-2 leading-relaxed flex gap-1.5 items-start"
          >
            <Lightbulb className="w-4 h-4 shrink-0 text-amber mt-0.5" />
            <span>{explain}</span>
          </p>
          <button
            type="button"
            onClick={() => setSel(null)}
            className="mt-3 text-xs font-semibold text-teal hover:text-teal-dark inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try again
          </button>
        </>
      )}
    </div>
  );
}

export function Rearrange({
  words,
  answer,
  explain,
  explainFa,
  onDone,
}: {
  words: string[];
  answer: string;
  explain: string;
  explainFa?: string;
  onDone?: (ok: boolean) => void;
}) {
  const initialPool = useMemo(() => {
    // Deterministic gentle shuffle so words aren't already in order
    if (words.length <= 2) return [...words].reverse();
    const copy = [...words];
    const rotated = [...copy.slice(Math.ceil(copy.length / 2)), ...copy.slice(0, Math.ceil(copy.length / 2))];
    return rotated.join(" ") === answer ? [...copy].reverse() : rotated;
  }, [words, answer]);

  const [pool, setPool] = useState<string[]>(initialPool);
  const [built, setBuilt] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  const builtStr = built.join(" ");
  const ok = builtStr === answer;

  const pick = (w: string, idx: number) => {
    setBuilt([...built, w]);
    setPool(pool.filter((_, i) => i !== idx));
    setChecked(false);
  };
  const unpick = (idx: number) => {
    setPool([...pool, built[idx]]);
    setBuilt(built.filter((_, i) => i !== idx));
    setChecked(false);
  };
  const reset = () => {
    setPool(initialPool);
    setBuilt([]);
    setChecked(false);
  };

  return (
    <div className="bg-cream rounded-xl p-6 border border-line/80">
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-amber-dark">
          Build the sentence
        </p>
        <AudioBtn text={answer} variant="light" size="sm" />
      </div>

      <div
        dir="ltr"
        className={cn(
          "min-h-[58px] rounded-xl bg-paper border-2 border-dashed p-3 flex flex-wrap gap-2 items-center mb-3.5 transition-colors",
          checked ? (ok ? "border-teal/50 bg-teal-soft/50" : "border-coral/50 bg-coral-soft/50") : "border-line-strong"
        )}
      >
        {built.length === 0 && (
          <span className="text-[13.5px] text-ink-3">Tap word tiles below in order…</span>
        )}
        {built.map((w, i) => (
          <button
            type="button"
            key={`${w}-${i}`}
            onClick={() => unpick(i)}
            className="pressable rounded-lg bg-ink text-white px-3.5 py-1.5 text-[14px] font-semibold animate-popIn hover:bg-coral"
            title="Click to remove"
          >
            {w}
          </button>
        ))}
      </div>

      <div dir="ltr" className="flex flex-wrap gap-2 mb-5 min-h-[38px]">
        {pool.map((w, i) => (
          <button
            type="button"
            key={`${w}-${i}`}
            onClick={() => pick(w, i)}
            className="pressable rounded-lg bg-sand/70 border border-line px-3.5 py-1.5 text-[14px] font-semibold text-ink hover:border-teal hover:bg-teal-soft"
          >
            {w}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={built.length === 0}
          onClick={() => {
            setChecked(true);
            onDone?.(ok);
          }}
          className="pressable rounded-full bg-teal text-white px-5 py-2 text-[13.5px] font-bold disabled:opacity-40 hover:bg-teal-dark"
        >
          Check sentence
        </button>
        <button
          type="button"
          onClick={reset}
          className="text-xs font-semibold text-ink-2 hover:text-ink inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {checked && (
        <>
          <Feedback
            ok={ok}
            text={ok ? `"${answer}"` : `Correct order: "${answer}"`}
            fa={explainFa}
          />
          <p
            dir="ltr"
            className="mt-2.5 text-[12.5px] text-ink-2 leading-relaxed flex gap-1.5 items-start"
          >
            <Lightbulb className="w-4 h-4 shrink-0 text-amber mt-0.5" />
            <span>{explain}</span>
          </p>
        </>
      )}
    </div>
  );
}

export function MatchGame({
  pairs,
  onDone,
}: {
  pairs: { en: string; fa: string }[];
  onDone?: (ok: boolean) => void;
}) {
  const [leftSel, setLeftSel] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrongRi, setWrongRi] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "err" | "info" } | null>(null);

  // Memoize shuffled Persian column so it NEVER jumps on re-render
  const shuffled = useMemo(
    () =>
      pairs
        .map((p, origIdx) => ({ ...p, origIdx }))
        .sort((a, b) => a.fa.localeCompare(b.fa, "fa")),
    [pairs]
  );

  const handleRight = (item: { en: string; fa: string; origIdx: number }, ri: number) => {
    if (matched.has(item.origIdx)) return;
    if (leftSel === null) {
      setMsg({ text: "Select an English word on the left first.", tone: "info" });
      return;
    }
    if (pairs[leftSel].fa === item.fa) {
      const next = new Set(matched);
      next.add(leftSel);
      setMatched(next);
      setLeftSel(null);
      setWrongRi(null);
      if (next.size === pairs.length) {
        setMsg({ text: "All pairs matched. Nice work.", tone: "ok" });
        onDone?.(true);
      } else {
        setMsg({ text: `Matched "${pairs[leftSel].en}".`, tone: "ok" });
      }
    } else {
      setWrongRi(ri);
      setMsg({ text: "Not a match — check the meaning and try again.", tone: "err" });
      window.setTimeout(() => setWrongRi((cur) => (cur === ri ? null : cur)), 650);
    }
  };

  const reset = () => {
    setMatched(new Set());
    setLeftSel(null);
    setWrongRi(null);
    setMsg(null);
  };

  return (
    <div className="bg-cream rounded-xl p-6 border border-line/80">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-amber-dark">
            Match English to Persian
          </p>
          <p className="text-[13px] text-ink-2 mt-0.5">
            Tap an English word, then its matching Persian meaning.
          </p>
        </div>
        <span className="num-tabular text-xs font-bold bg-teal-soft text-teal-dark rounded-full px-3 py-1">
          {matched.size} / {pairs.length} matched
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-6">
        <div dir="ltr" className="space-y-2">
          {pairs.map((p, i) => {
            const isMatched = matched.has(i);
            const isSelected = leftSel === i;
            return (
              <button
                type="button"
                key={p.en}
                disabled={isMatched}
                onClick={() => {
                  setLeftSel(i);
                  setMsg(null);
                }}
                className={cn(
                  "pressable w-full text-left rounded-xl border px-3.5 py-2.5 text-[14px] font-semibold flex justify-between items-center gap-2",
                  isMatched
                    ? "bg-teal text-white border-teal opacity-85"
                    : isSelected
                    ? "border-teal bg-teal-soft text-teal-dark ring-2 ring-teal/20"
                    : "border-line bg-paper hover:border-teal/40 text-ink"
                )}
              >
                <span>{p.en}</span>
                {isMatched && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div dir="rtl" lang="fa" className="space-y-2">
          {shuffled.map((p, ri) => {
            const isMatched = matched.has(p.origIdx);
            const isWrong = wrongRi === ri;
            return (
              <button
                type="button"
                key={p.fa}
                disabled={isMatched}
                onClick={() => handleRight(p, ri)}
                className={cn(
                  "pressable w-full text-right rounded-xl border px-3.5 py-2.5 text-[14.5px] font-fa font-medium flex justify-between items-center gap-2",
                  isMatched
                    ? "bg-teal text-white border-teal opacity-85"
                    : isWrong
                    ? "bg-coral text-white border-coral animate-shake"
                    : "border-line bg-paper hover:border-teal/40 text-ink"
                )}
              >
                <span>{p.fa}</span>
                {isMatched && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 min-h-[24px]">
        {msg ? (
          <p
            className={cn(
              "text-[13px] font-semibold",
              msg.tone === "ok"
                ? "text-teal-dark"
                : msg.tone === "err"
                ? "text-coral-dark"
                : "text-ink-2"
            )}
          >
            {msg.text}
          </p>
        ) : (
          <span />
        )}
        {matched.size > 0 && (
          <button
            type="button"
            onClick={reset}
            className="text-xs font-semibold text-teal hover:text-teal-dark inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>
    </div>
  );
}

export function Reveal({
  children,
  label = "Show translation",
  faLabel = "نمایش ترجمه",
  tone = "light",
}: {
  children: React.ReactNode;
  label?: string;
  faLabel?: string;
  tone?: "light" | "dark";
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="mt-1.5">
      {!show ? (
        <button
          type="button"
          onClick={() => setShow(true)}
          className={cn(
            "pressable inline-flex items-center gap-2 text-[12px] font-semibold rounded-full px-3 py-1.5",
            tone === "dark"
              ? "text-[#A7E3D4] bg-white/10 hover:bg-white/16"
              : "text-teal-dark bg-teal-soft hover:bg-[#d7ebe5]"
          )}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
          <span aria-hidden="true" className="opacity-40">
            |
          </span>
          <bdi dir="rtl" lang="fa" className="font-fa font-medium opacity-85">
            {faLabel}
          </bdi>
        </button>
      ) : (
        <div className="animate-reveal">
          {children}
          <button
            type="button"
            onClick={() => setShow(false)}
            className={cn(
              "mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-semibold",
              tone === "dark" ? "text-white/55 hover:text-white/80" : "text-ink-3 hover:text-ink"
            )}
          >
            <EyeOff className="w-3 h-3" /> Hide translation
          </button>
        </div>
      )}
    </div>
  );
}
