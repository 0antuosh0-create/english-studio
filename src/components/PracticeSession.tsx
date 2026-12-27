import { useState, useEffect, useMemo } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileDown,
  Lock,
  MessageSquare,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  AlertTriangle,
  X,
} from "lucide-react";
import {
  PRACTICE_PACK_LIST,
  getPracticePack,
  gradePracticeAnswer,
  type GradeStatus,
  type LessonPracticePack,
  type PracticeItem,
  type PracticeProgressMap,
  type PracticeAttemptRecord,
} from "../data/practice";
import {
  ORDERED_GRAMMAR as ALL_GRAMMAR,
  STAGE_OF,
  GRAMMAR_DISPLAY_INDEX as LESSON_NUM,
} from "../data/helpers";
import { STAGES } from "../data/curriculum";
import { AudioBtn } from "./Exercises";
import { BidiFa } from "../utils/bidi";
import { cn } from "../utils/cn";

type Phase = "summary" | "exercises" | "review" | "done";

const STAGE_LABEL: Record<string, { en: string; fa: string; cls: string }> = {
  recognition: {
    en: "Recognition",
    fa: "تشخیص",
    cls: "bg-teal-soft text-teal-dark border-teal/20",
  },
  controlled: {
    en: "Controlled",
    fa: "تمرین هدایت‌شده",
    cls: "bg-amber-soft text-amber-dark border-amber/20",
  },
  application: {
    en: "Application",
    fa: "کاربرد واقعی",
    cls: "bg-ink/8 text-ink border-ink/15",
  },
};

const MATCH_PALETTE = [
  "bg-[#E5F1ED] border-[#0C7564]/50 text-[#08574A]",
  "bg-[#FAF0DD] border-[#A85E0B]/45 text-[#754006]",
  "bg-[#ECEFF5] border-[#445162]/40 text-[#19222E]",
  "bg-[#FCECE7] border-[#C1432A]/40 text-[#872A16]",
];

const LETTER = ["A", "B", "C", "D"];

function deterministicShuffle<T>(arr: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) | 0;
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ================= INLINE BLANK RENDERER FOR FILL ================= */
function InlineBlankPrompt({
  prompt,
  filledValue,
  status,
}: {
  prompt: string;
  filledValue: string;
  status: GradeStatus | null;
}) {
  const parts = prompt.split(/(___+)/g);
  if (parts.length === 1) {
    return (
      <p dir="ltr" className="font-display text-[19px] sm:text-[21px] font-semibold text-ink leading-[1.5]">
        {prompt}
      </p>
    );
  }
  let blankSeen = false;
  return (
    <p dir="ltr" className="font-display text-[19px] sm:text-[21px] font-semibold text-ink leading-[1.75]">
      {parts.map((part, i) => {
        if (/^___+$/.test(part)) {
          const isFirst = !blankSeen;
          blankSeen = true;
          const display = isFirst && filledValue ? filledValue : "      ";
          return (
            <span
              key={i}
              className={cn(
                "inline-block align-baseline mx-1 px-2.5 py-0.5 rounded-lg border-b-2 text-[17px] sm:text-[18px] font-sans font-bold transition-colors min-w-[54px] text-center",
                status === "exact"
                  ? "bg-teal-soft border-teal text-teal-dark"
                  : status === "wrong"
                  ? "bg-coral-soft border-coral text-coral-dark"
                  : filledValue && isFirst
                  ? "bg-sand border-ink text-ink"
                  : "bg-cream border-dashed border-line-strong text-ink-3"
              )}
            >
              {display}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
}

/* ================= SINGLE INTERACTIVE EXERCISE CARD ================= */
function PracticeExerciseCard({
  item,
  stepNum,
  totalNum,
  isReviewPhase,
  showTeacherKey,
  studentLocked,
  onResult,
  onNext,
  isLast,
}: {
  item: PracticeItem;
  stepNum: number;
  totalNum: number;
  isReviewPhase: boolean;
  showTeacherKey: boolean;
  studentLocked: boolean;
  onResult: (itemId: string, value: string, ok: boolean, status: GradeStatus) => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const [selected, setSelected] = useState<string>("");
  const [typed, setTyped] = useState<string>("");
  const [pickedWords, setPickedWords] = useState<number[]>([]);
  const [matchLeft, setMatchLeft] = useState<number | null>(null);
  const [matchedMap, setMatchedMap] = useState<Record<number, number>>({});
  const [wrongFlash, setWrongFlash] = useState(false);
  const [checked, setChecked] = useState<{
    ok: boolean;
    status: GradeStatus;
    value: string;
    reason?: string;
    selfAccepted?: boolean;
  } | null>(null);

  useEffect(() => {
    setSelected("");
    setTyped("");
    setPickedWords([]);
    setMatchLeft(null);
    setMatchedMap({});
    setWrongFlash(false);
    setChecked(null);
  }, [item.id]);

  const wordTokens = useMemo(
    () => (item.words ? deterministicShuffle(item.words.map((w, i) => ({ w, i })), item.id) : []),
    [item.id, item.words]
  );

  const matchRightOrder = useMemo(
    () =>
      item.pairs
        ? deterministicShuffle(item.pairs.map((p, i) => ({ fa: p.fa, i })), item.id + "-fa")
        : [],
    [item.id, item.pairs]
  );

  const submitAnswer = (value: string) => {
    if (checked) return;
    const res = gradePracticeAnswer(item, value);
    setChecked({ ok: res.ok, status: res.status, value, reason: res.reason });
    onResult(item.id, value, res.ok, res.status);
  };

  const acceptSelfCheck = () => {
    if (!checked || checked.status !== "review") return;
    setChecked({ ...checked, ok: true, status: "exact", selfAccepted: true });
    onResult(item.id, checked.value, true, "review");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (checked && e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        onNext();
        return;
      }
      const opts = item.options;
      if (!inInput && !checked && opts && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (opts[idx]) {
          e.preventDefault();
          setSelected(opts[idx]);
          if (item.type !== "fill") {
            submitAnswer(opts[idx]);
          } else {
            setTyped(opts[idx]);
          }
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const handleMatchRight = (origIdx: number) => {
    if (checked || matchLeft === null) return;
    if (matchLeft === origIdx) {
      const slotColor = Object.keys(matchedMap).length;
      const next = { ...matchedMap, [origIdx]: slotColor };
      setMatchedMap(next);
      setMatchLeft(null);
      if (item.pairs && Object.keys(next).length === item.pairs.length) {
        submitAnswer("matched");
      }
    } else {
      setWrongFlash(true);
      window.setTimeout(() => setWrongFlash(false), 360);
      setMatchLeft(null);
    }
  };

  const stageMeta = STAGE_LABEL[item.stage] ?? STAGE_LABEL.recognition;
  const allowKey = !studentLocked && showTeacherKey;
  const isMcqLike = item.type === "mcq" || item.type === "error" || item.type === "context";
  const isFillWithChips = item.type === "fill" && Boolean(item.options?.length);
  const builtSentence = pickedWords.map((idx) => wordTokens[idx]?.w ?? "").join(" ");
  const hasPersianPrompt = /[\u0600-\u06FF]/.test(item.prompt);

  // Extract quoted faulty phrase for visual Error Correction highlight
  const errorQuoteMatch = item.type === "error" ? item.prompt.match(/'([^']+)'/) : null;
  const errorLead = errorQuoteMatch ? item.prompt.replace(errorQuoteMatch[0], "").trim().replace(/:$/, "") : "";

  return (
    <div
      key={item.id}
      className="bg-cream border border-line rounded-2xl p-5 sm:p-7 shadow-subtle animate-slideNext"
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line/70">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border",
              isReviewPhase
                ? "bg-amber-soft text-amber-dark border-amber/25"
                : stageMeta.cls
            )}
          >
            {isReviewPhase ? "Quick Review · مرور سریع" : `${stageMeta.en} · ${stageMeta.fa}`}
          </span>
          <span className="text-[11px] font-semibold text-ink-3">
            {item.type === "mcq"
              ? "Multiple choice"
              : item.type === "fill"
              ? isFillWithChips
                ? "Tap to complete"
                : "Fill in the blank"
              : item.type === "order"
              ? "Build the sentence"
              : item.type === "error"
              ? "Error correction"
              : item.type === "match"
              ? "Match pairs"
              : item.type === "translate"
              ? "Translation FA → EN"
              : "Real dialogue"}
          </span>
        </div>
        <span className="num-tabular text-[12px] font-bold text-ink-3">
          {stepNum} / {totalNum}
        </span>
      </div>

      {/* Instruction */}
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <p dir="ltr" className="text-[13px] font-semibold text-ink-2">
          {item.instruction}
        </p>
        <BidiFa text={item.instructionFa} className="text-[12.5px] text-ink-3" />
      </div>

      {/* ===== DISTINCT PROMPT PRESENTATION PER TYPE ===== */}
      {item.type === "error" && errorQuoteMatch ? (
        <div className="mt-4 rounded-xl border border-coral/25 bg-coral-soft/55 px-4 sm:px-5 py-4 space-y-1.5">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-coral-dark">
            <AlertTriangle className="w-3.5 h-3.5" /> {errorLead || "Find & fix the mistake"}
          </span>
          <p dir="ltr" className="font-display text-[19px] sm:text-[20px] font-semibold text-coral-dark line-through decoration-coral/60 decoration-2 leading-snug">
            {errorQuoteMatch[1]}
          </p>
        </div>
      ) : item.type === "context" ? (
        <div className="mt-4 rounded-xl border border-teal/20 bg-paper/90 px-4 sm:px-5 py-4 flex items-start gap-3">
          <span className="w-9 h-9 rounded-full bg-teal-soft text-teal-dark flex items-center justify-center shrink-0 mt-0.5">
            <MessageSquare className="w-4 h-4" />
          </span>
          <p dir="ltr" className="text-[16px] sm:text-[17px] font-semibold text-ink leading-[1.55] flex-1">
            {item.prompt}
          </p>
          <AudioBtn text={item.prompt} variant="light" size="sm" />
        </div>
      ) : item.type === "fill" ? (
        <div className="mt-4 bg-paper/75 border border-line/80 rounded-xl px-4 sm:px-5 py-4">
          <InlineBlankPrompt
            prompt={item.prompt}
            filledValue={typed || selected}
            status={checked ? checked.status : null}
          />
        </div>
      ) : (
        <div className="mt-4 bg-paper/75 border border-line/80 rounded-xl px-4 sm:px-5 py-4 flex items-start justify-between gap-3">
          {hasPersianPrompt ? (
            <BidiFa
              as="p"
              text={item.prompt}
              className="text-[18px] sm:text-[19px] font-bold text-ink flex-1 text-right leading-[1.75]"
            />
          ) : (
            <p dir="ltr" className="font-display text-[19px] sm:text-[21px] font-semibold text-ink leading-[1.45] flex-1">
              {item.prompt}
            </p>
          )}
          {!hasPersianPrompt && item.type !== "order" && item.type !== "match" && (
            <AudioBtn text={item.prompt} variant="light" size="sm" />
          )}
        </div>
      )}

      {/* ===== DISTINCT INPUT CONTROLS PER TYPE ===== */}
      <div className="mt-5">
        {/* MCQ / Error / Context */}
        {isMcqLike && item.options && (
          <div className="grid gap-2.5">
            {item.options.map((opt, idx) => {
              const isSelected = selected === opt;
              const isAnswerOpt = opt === item.answer;
              let cls = "bg-cream border-line text-ink hover:border-teal hover:bg-paper/70";
              if (checked) {
                if (isAnswerOpt) {
                  cls = "bg-teal-soft border-teal text-teal-dark font-semibold";
                } else if (isSelected && !checked.ok) {
                  cls = "bg-coral-soft border-coral text-coral-dark animate-shake";
                } else {
                  cls = "bg-paper/45 border-line/65 text-ink-3 opacity-65";
                }
              } else if (isSelected) {
                cls = "bg-teal-soft border-teal text-teal-dark";
              } else if (allowKey && isAnswerOpt) {
                cls = "bg-amber-soft border-amber/50 text-amber-dark";
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(checked)}
                  onClick={() => {
                    setSelected(opt);
                    submitAnswer(opt);
                  }}
                  className={cn(
                    "pressable min-h-[50px] w-full text-left rounded-xl border px-4 py-3 flex items-center gap-3 transition-colors",
                    cls
                  )}
                >
                  <span
                    className={cn(
                      "w-7 h-7 rounded-lg text-[12px] font-bold flex items-center justify-center shrink-0 transition-colors",
                      checked && isAnswerOpt
                        ? "bg-teal text-white"
                        : checked && isSelected && !checked.ok
                        ? "bg-coral text-white"
                        : "bg-sand/90 text-ink-2"
                    )}
                  >
                    {LETTER[idx] ?? idx + 1}
                  </span>
                  <span dir="ltr" className="text-[14.5px] leading-snug flex-1">
                    {opt}
                  </span>
                  {checked && isAnswerOpt && (
                    <CheckCircle2 className="w-4.5 h-4.5 text-teal shrink-0" />
                  )}
                  {checked && isSelected && !checked.ok && (
                    <X className="w-4.5 h-4.5 text-coral shrink-0" />
                  )}
                  {!checked && allowKey && isAnswerOpt && (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-amber text-white rounded-full px-2 py-0.5">
                      Key
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Fill with Tap-to-Slot Option Chips (fixes all 16 Stage 1 items!) */}
        {isFillWithChips && item.options && (
          <div className="space-y-3">
            <div dir="ltr" className="flex flex-wrap gap-2.5">
              {item.options.map((opt) => {
                const isSelected = selected === opt;
                const isAnswerOpt = opt === item.answer;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(checked)}
                    onClick={() => {
                      setSelected(opt);
                      setTyped(opt);
                      submitAnswer(opt);
                    }}
                    className={cn(
                      "pressable min-h-[46px] min-w-[74px] rounded-xl border px-5 py-2 text-[15px] font-bold transition-colors",
                      checked && isAnswerOpt
                        ? "bg-teal-soft border-teal text-teal-dark"
                        : checked && isSelected && !checked.ok
                        ? "bg-coral-soft border-coral text-coral-dark animate-shake"
                        : allowKey && isAnswerOpt && !checked
                        ? "bg-amber-soft border-amber text-amber-dark"
                        : isSelected
                        ? "bg-ink text-white border-ink"
                        : "bg-cream border-line-strong text-ink hover:border-teal hover:bg-paper"
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {!checked && (
              <p className="text-[11.5px] text-ink-3">
                Tap a chip to fill the blank · keys 1–{item.options.length} also work.
              </p>
            )}
          </div>
        )}

        {/* Open-Ended Fill (no options) */}
        {item.type === "fill" && !isFillWithChips && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) submitAnswer(typed);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              dir="ltr"
              lang="en"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={Boolean(checked)}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Type the missing word(s)..."
              className="w-full min-h-[50px] rounded-xl border border-line-strong bg-paper/50 px-4 py-2.5 text-[15.5px] text-ink placeholder:text-ink-3/70 focus:bg-cream focus:border-teal transition-colors"
            />
            {!checked && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={!typed.trim()}
                  className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-teal-dark disabled:opacity-40 text-white px-5 py-2 text-[13px] font-bold"
                >
                  <Check className="w-4 h-4" /> Check answer
                </button>
                <span className="text-[11.5px] text-ink-3">
                  Contractions accepted (e.g. isn&apos;t = is not)
                </span>
              </div>
            )}
            {!checked && allowKey && (
              <p dir="ltr" className="text-[12px] text-amber-dark bg-amber-soft border border-amber/20 rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 shrink-0" /> Teacher key: <strong>{item.answer}</strong>
              </p>
            )}
          </form>
        )}

        {/* Translation Comfortable Writing Canvas */}
        {item.type === "translate" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) submitAnswer(typed);
            }}
            className="space-y-3"
          >
            <textarea
              dir="ltr"
              lang="en"
              rows={2}
              autoComplete="off"
              autoCapitalize="sentences"
              disabled={Boolean(checked)}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (!checked && typed.trim()) submitAnswer(typed);
                }
              }}
              placeholder="Write your natural English sentence here…"
              className="w-full min-h-[78px] resize-none rounded-xl border border-line-strong bg-paper/45 px-4 py-3 text-[15.5px] leading-relaxed text-ink placeholder:text-ink-3/70 focus:bg-cream focus:border-teal transition-colors"
            />
            {!checked && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={!typed.trim()}
                  className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-teal-dark disabled:opacity-40 text-white px-5 py-2 text-[13px] font-bold"
                >
                  <Check className="w-4 h-4" /> Check translation
                </button>
                <span className="text-[11.5px] text-ink-3">
                  Contractions &amp; common variations are accepted.
                </span>
              </div>
            )}
            {!checked && allowKey && (
              <p dir="ltr" className="text-[12px] text-amber-dark bg-amber-soft border border-amber/20 rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 shrink-0" /> Teacher key: <strong>{item.answer}</strong>
              </p>
            )}
          </form>
        )}

        {/* Sentence Ordering Tiles */}
        {item.type === "order" && item.words && (
          <div className="space-y-3">
            <div
              dir="ltr"
              className="min-h-[60px] rounded-xl border border-dashed border-line-strong bg-paper/60 px-3 py-2.5 flex flex-wrap gap-2 items-center"
            >
              {pickedWords.length === 0 ? (
                <span className="text-[13px] text-ink-3 px-1">
                  Tap words below in order to build the sentence…
                </span>
              ) : (
                pickedWords.map((tokIdx, pos) => (
                  <button
                    key={`${tokIdx}-${pos}`}
                    type="button"
                    disabled={Boolean(checked)}
                    onClick={() =>
                      setPickedWords((prev) => prev.filter((_, i) => i !== pos))
                    }
                    className="pressable animate-popIn min-h-[38px] rounded-lg bg-ink text-white px-3 py-1 text-[13.5px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <span className="text-[10px] opacity-60 num-tabular">{pos + 1}</span>
                    {wordTokens[tokIdx]?.w}
                  </button>
                ))
              )}
            </div>

            <div dir="ltr" className="flex flex-wrap gap-2">
              {wordTokens.map((tok, tokIdx) => {
                const used = pickedWords.includes(tokIdx);
                return (
                  <button
                    key={tok.i}
                    type="button"
                    disabled={used || Boolean(checked)}
                    onClick={() => setPickedWords((prev) => [...prev, tokIdx])}
                    className={cn(
                      "pressable min-h-[44px] rounded-xl border px-3.5 py-1.5 text-[14px] font-semibold",
                      used
                        ? "bg-sand/40 border-dashed border-line/60 text-ink-3/40"
                        : "bg-cream border-line-strong text-ink hover:border-teal hover:bg-paper"
                    )}
                  >
                    {tok.w}
                  </button>
                );
              })}
            </div>

            {!checked && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={pickedWords.length === 0}
                  onClick={() => submitAnswer(builtSentence)}
                  className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-teal-dark disabled:opacity-40 text-white px-5 py-2 text-[13px] font-bold"
                >
                  <Check className="w-4 h-4" /> Check sentence
                </button>
                {pickedWords.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPickedWords((p) => p.slice(0, -1))}
                      className="pressable min-h-[44px] rounded-full bg-sand hover:bg-line text-ink px-4 py-2 text-[12.5px] font-semibold"
                    >
                      Undo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickedWords([])}
                      className="pressable min-h-[44px] inline-flex items-center gap-1 rounded-full bg-cream border border-line hover:border-ink text-ink-2 px-4 py-2 text-[12.5px] font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Clear
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Matching with Color-Coded Pair Badges */}
        {item.type === "match" && item.pairs && (
          <div className="space-y-2.5">
            <p className="text-[11.5px] text-ink-3">
              Tap an English phrase on the left, then its Persian meaning on the right.
            </p>
            <div className={cn("grid sm:grid-cols-2 gap-3", wrongFlash && "animate-shake")}>
              <div className="space-y-2">
                {item.pairs.map((p, i) => {
                  const colorIdx = matchedMap[i];
                  const done = colorIdx !== undefined;
                  const active = matchLeft === i;
                  return (
                    <button
                      key={p.en}
                      type="button"
                      disabled={done || Boolean(checked)}
                      onClick={() => setMatchLeft(active ? null : i)}
                      className={cn(
                        "pressable w-full min-h-[48px] rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] font-semibold flex items-center justify-between gap-2 transition-colors",
                        done
                          ? MATCH_PALETTE[colorIdx % MATCH_PALETTE.length]
                          : active
                          ? "bg-ink text-white border-ink"
                          : "bg-cream border-line text-ink hover:border-teal"
                      )}
                    >
                      <span dir="ltr" className="inline-flex items-center gap-2">
                        {done && (
                          <span className="num-tabular w-5 h-5 rounded-full bg-white/80 text-[10.5px] font-bold flex items-center justify-center">
                            {colorIdx + 1}
                          </span>
                        )}
                        {p.en}
                      </span>
                      {done && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                {matchRightOrder.map((r) => {
                  const colorIdx = matchedMap[r.i];
                  const done = colorIdx !== undefined;
                  return (
                    <button
                      key={r.fa}
                      type="button"
                      disabled={done || Boolean(checked) || matchLeft === null}
                      onClick={() => handleMatchRight(r.i)}
                      className={cn(
                        "pressable w-full min-h-[48px] rounded-xl border px-3.5 py-2.5 text-right flex items-center justify-between gap-2 transition-colors",
                        done
                          ? MATCH_PALETTE[colorIdx % MATCH_PALETTE.length]
                          : matchLeft !== null
                          ? "bg-cream border-teal/55 text-ink hover:bg-teal-soft/45"
                          : "bg-paper/65 border-line/70 text-ink-2"
                      )}
                    >
                      {done ? (
                        <span className="num-tabular w-5 h-5 rounded-full bg-white/80 text-[10.5px] font-bold flex items-center justify-center shrink-0">
                          {colorIdx + 1}
                        </span>
                      ) : (
                        <span />
                      )}
                      <BidiFa text={r.fa} className="text-[13.5px] font-medium" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===== 3-TIER DIAGNOSTIC FEEDBACK ===== */}
      {checked && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "mt-5 rounded-xl border px-4 sm:px-5 py-4 space-y-2.5 animate-reveal",
            checked.status === "exact"
              ? "bg-teal-soft border-teal/30 text-teal-dark"
              : checked.status === "review"
              ? "bg-amber-soft border-amber/35 text-amber-dark"
              : "bg-coral-soft border-coral/30 text-coral-dark"
          )}
        >
          <div className="flex items-start gap-2.5">
            {checked.status === "exact" ? (
              <CheckCircle2 className="w-5 h-5 text-teal shrink-0 mt-0.5" />
            ) : checked.status === "review" ? (
              <Sparkles className="w-5 h-5 text-amber shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-coral shrink-0 mt-0.5" />
            )}
            <div className="flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] opacity-80">
                  {checked.selfAccepted
                    ? "Accepted by review"
                    : checked.status === "exact"
                    ? checked.reason === "contraction"
                      ? "Automatically verified · Contraction accepted"
                      : checked.reason === "alternative"
                      ? "Automatically verified · Valid alternative"
                      : "Automatically verified"
                    : checked.status === "review"
                    ? "Potentially valid alternative · Manual review"
                    : "Not quite — review the pattern"}
                </span>
              </div>

              <p dir="ltr" className="text-[14px] font-bold leading-snug">
                {checked.status === "exact"
                  ? item.feedbackCorrect
                  : checked.status === "review"
                  ? "Your phrasing is very close to a valid answer. Compare it with the model below."
                  : item.feedbackWrong}
              </p>
              <BidiFa
                as="p"
                text={
                  checked.status === "exact"
                    ? item.feedbackCorrectFa
                    : checked.status === "review"
                    ? "پاسخ شما بسیار نزدیک است؛ آن را با جمله‌ی الگو مقایسه کنید."
                    : item.feedbackWrongFa
                }
                className="text-[13px] opacity-90 block text-right"
              />

              {checked.status !== "exact" && item.type !== "match" && (
                <div dir="ltr" className="pt-1.5 space-y-1 text-[12.5px] font-semibold text-ink">
                  <p>
                    Model answer:{" "}
                    <span className="bg-cream border border-line rounded px-2 py-0.5">
                      {item.answer}
                    </span>
                  </p>
                  {item.acceptable && item.acceptable.length > 0 && (
                    <p className="text-[11.5px] font-medium text-ink-2">
                      Also accepted: {item.acceptable.slice(0, 3).join(" · ")}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {checked.status === "review" && (
                <button
                  type="button"
                  onClick={acceptSelfCheck}
                  className="pressable min-h-[40px] rounded-full bg-cream border border-amber/40 hover:border-amber text-amber-dark px-4 py-1.5 text-[12px] font-bold"
                >
                  Mark as valid alternative
                </button>
              )}
              <span className="text-[11px] font-medium opacity-75">{item.objective}</span>
            </div>
            <button
              type="button"
              onClick={onNext}
              className="pressable min-h-[42px] inline-flex items-center gap-1.5 rounded-full bg-ink hover:bg-teal text-white px-5 py-2 text-[13px] font-bold"
            >
              <span>{isLast ? "See results" : "Next item"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= GUIDED 3-STEP PRACTICE SESSION ================= */
export function PracticeSession({
  lessonId,
  progress,
  onSaveAttempt,
  onBack,
  onOpenLesson,
  onExportLessonPdf,
  onSelectNextLesson,
  showTeacherKey = false,
  studentLocked = false,
}: {
  lessonId: string;
  progress: PracticeProgressMap;
  onSaveAttempt: (record: PracticeAttemptRecord) => void;
  onBack: () => void;
  onOpenLesson?: (id: string) => void;
  onExportLessonPdf?: (lessonId: string) => void;
  onSelectNextLesson: (id: string) => void;
  showTeacherKey?: boolean;
  studentLocked?: boolean;
}) {
  const pack: LessonPracticePack | undefined = getPracticePack(lessonId);
  const grammar = ALL_GRAMMAR.find((g) => g.id === lessonId);
  const stage = STAGE_OF(lessonId);
  const idx = ALL_GRAMMAR.findIndex((g) => g.id === lessonId);
  const nextGrammar = idx >= 0 ? ALL_GRAMMAR[idx + 1] : undefined;

  const [phase, setPhase] = useState<Phase>("summary");
  const [cursor, setCursor] = useState(0);
  const [retryIds, setRetryIds] = useState<string[] | null>(null);
  const [answers, setAnswers] = useState<
    Record<string, { value: string; ok: boolean; status?: GradeStatus }>
  >({});
  const [showKeyPreview, setShowKeyPreview] = useState(false);

  useEffect(() => {
    setPhase("summary");
    setCursor(0);
    setRetryIds(null);
    setAnswers({});
    setShowKeyPreview(false);
  }, [lessonId]);

  if (!pack || !grammar) {
    return (
      <div className="bg-cream border border-line rounded-2xl p-6 text-center">
        <p className="text-ink-2">Practice pack not found for this lesson.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 rounded-full bg-ink text-white px-4 py-2 text-sm font-bold"
        >
          Back to lessons
        </button>
      </div>
    );
  }

  const allItems = [...pack.exercises, ...pack.review];
  const activeList = retryIds
    ? allItems.filter((it) => retryIds.includes(it.id))
    : phase === "review"
    ? pack.review
    : pack.exercises;

  const totalRunCount = retryIds ? activeList.length : allItems.length;
  const globalStepNum = retryIds
    ? cursor + 1
    : phase === "review"
    ? pack.exercises.length + cursor + 1
    : cursor + 1;

  const currentItem = activeList[cursor];

  const handleItemResult = (
    itemId: string,
    value: string,
    ok: boolean,
    status: GradeStatus
  ) => {
    setAnswers((prev) => ({ ...prev, [itemId]: { value, ok, status } }));
  };

  const finalizeRun = (
    finalAnswers: Record<string, { value: string; ok: boolean; status?: GradeStatus }>
  ) => {
    const correctCount = allItems.filter((it) => finalAnswers[it.id]?.ok).length;
    const missedIds = allItems
      .filter((it) => !finalAnswers[it.id]?.ok)
      .map((it) => it.id);
    onSaveAttempt({
      lessonId,
      completedAt: new Date().toISOString(),
      correctCount,
      totalCount: allItems.length,
      missedIds,
      answers: finalAnswers,
    });
    setPhase("done");
  };

  const handleNext = () => {
    if (cursor + 1 < activeList.length) {
      setCursor((c) => c + 1);
      return;
    }
    if (retryIds) {
      setRetryIds(null);
      finalizeRun(answers);
      return;
    }
    if (phase === "exercises") {
      setPhase("review");
      setCursor(0);
    } else {
      finalizeRun(answers);
    }
  };

  const startRetryMissed = () => {
    const missed = allItems.filter((it) => !answers[it.id]?.ok).map((it) => it.id);
    if (missed.length === 0) return;
    setRetryIds(missed);
    setCursor(0);
    setPhase("exercises");
  };

  const restartAll = () => {
    setRetryIds(null);
    setAnswers({});
    setCursor(0);
    setPhase("summary");
  };

  const lastSaved = progress[lessonId];
  const scoredCorrect = allItems.filter((it) => answers[it.id]?.ok).length;
  const missedItems = allItems.filter((it) => answers[it.id] && !answers[it.id].ok);
  const progressRatio =
    phase === "summary"
      ? 0.08
      : phase === "done"
      ? 1
      : Math.max(0.12, globalStepNum / Math.max(totalRunCount, 1));

  return (
    <div className="space-y-5 max-w-3xl mx-auto animate-fadeUp">
      {/* Compact Session Breadcrumb + Export PDF Action */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="pressable min-h-[40px] inline-flex items-center gap-1 text-[13px] font-bold text-ink-2 hover:text-ink"
        >
          <ChevronLeft className="w-4 h-4" /> All 42 practice packs
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="text-[11px] font-bold rounded-full px-2.5 py-0.5"
            style={{ background: stage.color + "18", color: stage.color }}
          >
            {pack.cefr} · Lesson {LESSON_NUM(lessonId)}
          </span>
          <span className="num-tabular text-[11px] font-semibold text-ink-3 inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> {pack.estimatedMinutes}
          </span>
          {onExportLessonPdf && (
            <button
              type="button"
              onClick={() => onExportLessonPdf(lessonId)}
              className="pressable min-h-[36px] inline-flex items-center gap-1.5 rounded-full bg-cream border border-line hover:border-teal text-ink px-3 py-1 text-[11.5px] font-bold"
              title="Preview & download student-facing practice PDF (no answers)"
            >
              <FileDown className="w-3.5 h-3.5 text-teal" />
              <span>Practice PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Slim GPU-Accelerated Progress Track */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl sm:text-[26px] font-bold text-ink leading-tight">
            {grammar.title}
          </h2>
          <BidiFa text={grammar.titleFa} className="text-[14.5px] font-semibold text-ink-2" />
        </div>
        <div className="h-1.5 w-full rounded-full bg-sand overflow-hidden">
          <div
            className="h-full w-full bg-teal rounded-full origin-left transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-semibold text-ink-3">
          <span className={phase === "summary" ? "text-teal-dark font-bold" : ""}>
            1. Short Summary
          </span>
          <span className={phase === "exercises" ? "text-teal-dark font-bold" : ""}>
            2. Focused Practice ({pack.exercises.length})
          </span>
          <span className={phase === "review" ? "text-teal-dark font-bold" : ""}>
            3. Quick Review ({pack.review.length})
          </span>
        </div>
      </div>

      {/* ===== PHASE 1: SHORT LESSON SUMMARY ===== */}
      {phase === "summary" && (
        <div className="bg-cream border border-line rounded-2xl p-5 sm:p-7 shadow-subtle space-y-5 animate-fadeUp">
          <div className="space-y-1.5 border-b border-line/70 pb-4">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.08em] text-teal-dark">
              <BookOpen className="w-3.5 h-3.5" /> Short Lesson Summary · {pack.summary.readMinutes}
            </span>
            <p dir="ltr" className="text-[15.5px] font-semibold text-ink leading-relaxed">
              {pack.summary.rule}
            </p>
            <BidiFa as="p" text={pack.summary.ruleFa} className="text-[13.5px] text-ink-2 block text-right" />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-paper/75 border border-line/70 rounded-xl p-4 space-y-1">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-3">
                When &amp; why
              </span>
              <p dir="ltr" className="text-[13.5px] text-ink leading-snug">
                {pack.summary.whenToUse}
              </p>
              <BidiFa as="p" text={pack.summary.whenToUseFa} className="text-[12.5px] text-ink-2 block text-right" />
            </div>
            <div className="bg-ink text-white rounded-xl p-4 flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-[#8BD9C7] mb-1">
                Pattern
              </span>
              <p dir="ltr" className="font-mono text-[13px] sm:text-[13.5px] font-semibold leading-relaxed">
                {pack.summary.formula}
              </p>
            </div>
          </div>

          {pack.summary.exception && (
            <div className="bg-amber-soft border border-amber/20 rounded-xl px-4 py-3 space-y-0.5">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-amber-dark">
                Watch out · نکته مهم
              </span>
              <p dir="ltr" className="text-[13px] font-medium text-ink">
                {pack.summary.exception}
              </p>
              {pack.summary.exceptionFa && (
                <BidiFa as="p" text={pack.summary.exceptionFa} className="text-[12.5px] text-ink-2 block text-right" />
              )}
            </div>
          )}

          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3">
              Natural examples
            </span>
            <div className="divide-y divide-line/70 border border-line/80 rounded-xl overflow-hidden bg-paper/45">
              {pack.summary.examples.map((ex, i) => (
                <div key={i} className="px-4 py-3 flex items-center gap-3">
                  <AudioBtn text={ex.en} variant="light" size="sm" />
                  <div className="flex-1 min-w-0">
                    <p dir="ltr" className="text-[14px] font-semibold text-ink">
                      {ex.en}
                    </p>
                    <BidiFa as="p" text={ex.fa} className="text-[12.5px] text-ink-2 block text-right" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-coral-soft/65 border border-coral/20 rounded-xl px-4 py-3.5 space-y-1.5">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-coral-dark">
              Common mistake
            </span>
            <div dir="ltr" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span className="text-coral-dark line-through decoration-coral/70">
                {pack.summary.mistake.wrong}
              </span>
              <span className="text-teal-dark font-bold">
                → {pack.summary.mistake.right}
              </span>
            </div>
            <BidiFa as="p" text={pack.summary.mistake.noteFa} className="text-[12.5px] text-ink-2 block text-right" />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setPhase("exercises");
                setCursor(0);
              }}
              className="pressable min-h-[48px] inline-flex items-center gap-2 rounded-full bg-teal hover:bg-teal-dark text-white px-6 py-2.5 text-[14px] font-bold"
            >
              <span>Start focused practice</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPhase("review");
                setCursor(0);
              }}
              className="pressable min-h-[48px] inline-flex items-center gap-1.5 rounded-full bg-sand hover:bg-line text-ink px-4 py-2.5 text-[13px] font-bold"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber" />
              <span>Quick review ({pack.review.length})</span>
            </button>
            {onOpenLesson && (
              <button
                type="button"
                onClick={() => onOpenLesson(lessonId)}
                className="pressable min-h-[44px] text-[12.5px] font-semibold text-ink-2 hover:text-ink underline underline-offset-4 px-2"
              >
                Open full lesson
              </button>
            )}
          </div>

          {!studentLocked && showTeacherKey && (
            <div className="pt-3 border-t border-line/70">
              <button
                type="button"
                onClick={() => setShowKeyPreview((v) => !v)}
                className="pressable inline-flex items-center gap-1.5 text-[12px] font-bold text-amber-dark"
              >
                {showKeyPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showKeyPreview ? "Hide teacher answer key" : "Preview teacher answer key"}
              </button>
              {showKeyPreview && (
                <div className="mt-3 space-y-2 text-[12.5px]">
                  {allItems.map((it, i) => (
                    <div
                      key={it.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 bg-amber-soft/70 border border-amber/20 rounded-lg px-3 py-2"
                    >
                      <span dir="ltr" className="text-ink font-medium">
                        {i + 1}. {it.prompt}
                      </span>
                      <span dir="ltr" className="font-bold text-amber-dark">
                        {it.type === "match" ? "All pairs matched" : it.answer}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {lastSaved && (
            <p className="text-[11.5px] text-ink-3 pt-1">
              Last attempt: <strong className="num-tabular text-ink">{lastSaved.correctCount}/{lastSaved.totalCount}</strong>
              {lastSaved.missedIds.length > 0 && ` · ${lastSaved.missedIds.length} to revisit`}
            </p>
          )}
        </div>
      )}

      {/* ===== PHASE 2 & 3: EXERCISES & QUICK REVIEW ===== */}
      {(phase === "exercises" || phase === "review") && currentItem && (
        <PracticeExerciseCard
          item={currentItem}
          stepNum={globalStepNum}
          totalNum={totalRunCount}
          isReviewPhase={phase === "review"}
          showTeacherKey={showTeacherKey}
          studentLocked={studentLocked}
          onResult={handleItemResult}
          onNext={handleNext}
          isLast={
            Boolean(retryIds)
              ? cursor + 1 === activeList.length
              : phase === "review" && cursor + 1 === pack.review.length
          }
        />
      )}

      {/* ===== PHASE 4: MASTERY SUMMARY ===== */}
      {phase === "done" && (
        <div className="bg-cream border border-line rounded-2xl p-6 sm:p-8 shadow-subtle space-y-5 animate-popIn">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line/70 pb-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-teal-dark">
                Practice complete · پایان تمرین
              </span>
              <h3 className="font-display text-3xl font-bold text-ink mt-1">
                <span className="num-tabular">{scoredCorrect}</span> of{" "}
                <span className="num-tabular">{allItems.length}</span> correct
              </h3>
              <BidiFa
                as="p"
                text={
                  missedItems.length === 0
                    ? "عالی! همه‌ی تمرین‌ها و مرور سریع را کامل و درست انجام دادی."
                    : "خوب پیش رفتی! نگاهی به موارد از دست‌رفته بینداز و دوباره امتحان کن."
                }
                className="text-[13.5px] text-ink-2 mt-1 block text-right"
              />
            </div>
            <div className="w-20 h-20 rounded-full bg-teal-soft border-2 border-teal flex items-center justify-center">
              <span className="num-tabular font-display text-2xl font-bold text-teal-dark">
                {Math.round((scoredCorrect / Math.max(allItems.length, 1)) * 100)}%
              </span>
            </div>
          </div>

          {missedItems.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-coral-dark">
                Items to review ({missedItems.length})
              </h4>
              <div className="space-y-2">
                {missedItems.map((it) => (
                  <div
                    key={it.id}
                    className="rounded-xl border border-coral/25 bg-coral-soft/50 px-4 py-3 space-y-1"
                  >
                    <p dir="ltr" className="text-[13.5px] font-semibold text-ink">
                      {it.prompt}
                    </p>
                    <p dir="ltr" className="text-[12.5px] text-teal-dark font-bold">
                      Target: {it.type === "match" ? "Match all pairs" : it.answer}
                    </p>
                    <BidiFa as="p" text={it.feedbackWrongFa} className="text-[12px] text-ink-2 block text-right" />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {missedItems.length > 0 && (
              <button
                type="button"
                onClick={startRetryMissed}
                className="pressable min-h-[46px] inline-flex items-center gap-1.5 rounded-full bg-coral hover:bg-coral-dark text-white px-5 py-2 text-[13.5px] font-bold"
              >
                <RotateCcw className="w-4 h-4" /> Retry missed ({missedItems.length})
              </button>
            )}
            <button
              type="button"
              onClick={restartAll}
              className="pressable min-h-[46px] inline-flex items-center gap-1.5 rounded-full bg-sand hover:bg-line text-ink px-5 py-2 text-[13.5px] font-bold"
            >
              <BookOpen className="w-4 h-4" /> Review summary
            </button>
            {onExportLessonPdf && (
              <button
                type="button"
                onClick={() => onExportLessonPdf(lessonId)}
                className="pressable min-h-[46px] inline-flex items-center gap-1.5 rounded-full bg-cream border border-line hover:border-teal text-ink px-4 py-2 text-[13px] font-bold"
              >
                <FileDown className="w-4 h-4 text-teal" /> Print worksheet
              </button>
            )}
            {nextGrammar && (
              <button
                type="button"
                onClick={() => onSelectNextLesson(nextGrammar.id)}
                className="pressable min-h-[46px] inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-teal-dark text-white px-5 py-2 text-[13.5px] font-bold"
              >
                <span>Next: {nextGrammar.title}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= 42-LESSON PRACTICE PICKER ================= */
export function LessonPracticePicker({
  progress,
  onSelect,
  onExportWorkbookPdf,
  onExportLessonPdf,
}: {
  progress: PracticeProgressMap;
  onSelect: (lessonId: string) => void;
  onExportWorkbookPdf?: () => void;
  onExportLessonPdf?: (lessonId: string) => void;
}) {
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "todo" | "review" | "mastered">("all");
  const [query, setQuery] = useState("");

  const stats = useMemo(() => {
    let attempted = 0;
    let mastered = 0;
    let needsReview = 0;
    for (const p of PRACTICE_PACK_LIST) {
      const rec = progress[p.lessonId];
      if (!rec) continue;
      attempted++;
      const ratio = rec.totalCount > 0 ? rec.correctCount / rec.totalCount : 0;
      if (ratio >= 0.85 && rec.missedIds.length === 0) mastered++;
      else if (rec.missedIds.length > 0) needsReview++;
    }
    return { attempted, mastered, needsReview, total: PRACTICE_PACK_LIST.length };
  }, [progress]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_GRAMMAR.filter((g) => {
      const st = STAGE_OF(g.id);
      if (stageFilter !== "all" && st.id !== stageFilter) return false;
      const rec = progress[g.id];
      const isMastered = rec && rec.missedIds.length === 0 && rec.correctCount === rec.totalCount;
      const isReview = rec && rec.missedIds.length > 0;
      if (statusFilter === "todo" && rec) return false;
      if (statusFilter === "review" && !isReview) return false;
      if (statusFilter === "mastered" && !isMastered) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.titleFa.includes(query.trim()) ||
        g.goal.toLowerCase().includes(q)
      );
    });
  }, [stageFilter, statusFilter, query, progress]);

  const nextRecommended = useMemo(() => {
    const reviewOne = ALL_GRAMMAR.find((g) => (progress[g.id]?.missedIds.length ?? 0) > 0);
    if (reviewOne) return { g: reviewOne, reason: "Continue & review missed items" };
    const firstTodo = ALL_GRAMMAR.find((g) => !progress[g.id]);
    if (firstTodo) return { g: firstTodo, reason: "Recommended next lesson" };
    return { g: ALL_GRAMMAR[0], reason: "Refresh foundations" };
  }, [progress]);

  return (
    <div className="space-y-5">
      {/* Compact Continue Strip */}
      <div className="bg-cream border border-line rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-subtle">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-teal-dark">
            <Target className="w-3.5 h-3.5" />
            <span>{nextRecommended.reason}</span>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
              Lesson {LESSON_NUM(nextRecommended.g.id)} · {nextRecommended.g.title}
            </h2>
            <BidiFa text={nextRecommended.g.titleFa} className="text-[13.5px] text-ink-2" />
          </div>
          <p className="text-[12.5px] text-ink-3 num-tabular">
            {stats.attempted}/{stats.total} started · {stats.mastered} mastered
            {stats.needsReview > 0 ? ` · ${stats.needsReview} to review` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onExportWorkbookPdf && (
            <button
              type="button"
              onClick={onExportWorkbookPdf}
              className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-cream border border-line hover:border-teal text-ink px-4 py-2 text-[12.5px] font-bold"
            >
              <FileDown className="w-4 h-4 text-teal" />
              <span>Workbook PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelect(nextRecommended.g.id)}
            className="pressable min-h-[46px] inline-flex items-center gap-2 rounded-full bg-teal hover:bg-teal-dark text-white px-5 py-2.5 text-[13.5px] font-bold shrink-0"
          >
            <span>Open practice</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any of 42 lessons…"
            className="w-full min-h-[42px] rounded-full border border-line bg-cream pl-10 pr-4 text-[13px] text-ink placeholder:text-ink-3 focus:border-teal"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[{ id: "all", label: "All stages" }, ...STAGES.map((s) => ({ id: s.id, label: s.cefr }))].map(
            (st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStageFilter(st.id)}
                className={cn(
                  "pressable min-h-[36px] rounded-full px-3.5 py-1 text-[12px] font-bold whitespace-nowrap border",
                  stageFilter === st.id
                    ? "bg-ink text-white border-ink"
                    : "bg-cream border-line text-ink-2 hover:border-ink"
                )}
              >
                {st.label}
              </button>
            )
          )}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              ["all", "All"],
              ["todo", "Not started"],
              ["review", "Needs review"],
              ["mastered", "Mastered"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={cn(
                "pressable min-h-[34px] rounded-full px-3 py-1 text-[11.5px] font-semibold whitespace-nowrap",
                statusFilter === id
                  ? "bg-teal-soft text-teal-dark"
                  : "text-ink-3 hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Clean Hairline List of 42 Practice Packs */}
      <div className="bg-cream border border-line rounded-2xl overflow-hidden divide-y divide-line/70">
        {filtered.length === 0 ? (
          <div className="px-6 py-10 text-center text-[13.5px] text-ink-3">
            No matching lessons. Clear filters to view all 42 practice packs.
          </div>
        ) : (
          filtered.map((g) => {
            const st = STAGE_OF(g.id);
            const pk = getPracticePack(g.id);
            const rec = progress[g.id];
            const isMastered =
              rec && rec.missedIds.length === 0 && rec.correctCount === rec.totalCount;
            const hasMissed = rec && rec.missedIds.length > 0;
            return (
              <div
                key={g.id}
                className="flex items-center gap-2 px-3 sm:px-5 py-3 hover:bg-paper/75 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelect(g.id)}
                  className="pressable flex-1 min-w-0 text-left flex items-center gap-3 sm:gap-4"
                >
                  <span
                    className="num-tabular w-9 h-9 rounded-xl flex items-center justify-center text-[12px] font-bold shrink-0"
                    style={{ background: st.color + "14", color: st.color }}
                  >
                    {LESSON_NUM(g.id)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span dir="ltr" className="text-[14.5px] font-bold text-ink truncate">
                        {g.title}
                      </span>
                      <BidiFa text={g.titleFa} className="text-[12.5px] text-ink-3 truncate" />
                    </div>
                    <p className="text-[11.5px] text-ink-3 mt-0.5 num-tabular">
                      {st.cefr} · {pk?.exercises.length ?? 4} exercises + {pk?.review.length ?? 2} review · {pk?.estimatedMinutes ?? "5 min"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isMastered ? (
                      <span className="num-tabular text-[11px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-1 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {rec.correctCount}/{rec.totalCount}
                      </span>
                    ) : hasMissed ? (
                      <span className="num-tabular text-[11px] font-bold bg-coral-soft text-coral-dark rounded-full px-2.5 py-1">
                        {rec.correctCount}/{rec.totalCount} · Review
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-ink-3 hidden sm:inline">
                        Start
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-ink-3" />
                  </div>
                </button>
                {onExportLessonPdf && (
                  <button
                    type="button"
                    aria-label={`Export Lesson ${LESSON_NUM(g.id)} Practice PDF`}
                    title="Export student practice PDF"
                    onClick={() => onExportLessonPdf(g.id)}
                    className="pressable shrink-0 w-9 h-9 rounded-full border border-transparent hover:border-line hover:bg-cream flex items-center justify-center text-ink-3 hover:text-teal hidden sm:inline-flex"
                  >
                    <FileDown className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ================= TEACHER PRACTICE INSIGHTS & ANSWER REVIEW ================= */
export function TeacherPracticeInsights({
  progress,
  onOpenLessonPractice,
  onExportPracticeKeyPdf,
}: {
  progress: PracticeProgressMap;
  onOpenLessonPractice: (lessonId: string) => void;
  onExportPracticeKeyPdf?: () => void;
}) {
  const [inspectId, setInspectId] = useState<string | null>(null);

  const records = useMemo(
    () =>
      Object.values(progress).sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      ),
    [progress]
  );

  const summary = useMemo(() => {
    let totalRight = 0;
    let totalQ = 0;
    const weak: { lessonId: string; title: string; missed: number; total: number }[] = [];
    for (const r of records) {
      totalRight += r.correctCount;
      totalQ += r.totalCount;
      if (r.missedIds.length > 0) {
        const g = ALL_GRAMMAR.find((x) => x.id === r.lessonId);
        weak.push({
          lessonId: r.lessonId,
          title: g?.title ?? r.lessonId,
          missed: r.missedIds.length,
          total: r.totalCount,
        });
      }
    }
    return {
      attempted: records.length,
      accuracy: totalQ > 0 ? Math.round((totalRight / totalQ) * 100) : null,
      weak: weak.sort((a, b) => b.missed - a.missed).slice(0, 6),
    };
  }, [records]);

  const inspectedPack = inspectId ? getPracticePack(inspectId) : null;
  const inspectedGrammar = inspectId ? ALL_GRAMMAR.find((g) => g.id === inspectId) : null;

  return (
    <section className="bg-cream border border-line rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-amber-dark">
            <Lock className="w-3.5 h-3.5" /> Practice Insights &amp; Weak Concepts
          </span>
          <h3 className="font-display text-xl font-bold text-ink mt-0.5">
            42-Lesson Practice Tracker
          </h3>
          <p className="text-[12.5px] text-ink-2 mt-0.5">
            Track completed packs, pinpoint missed concepts, and export the private Practice Answer Key.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 num-tabular">
          {onExportPracticeKeyPdf && (
            <button
              type="button"
              onClick={onExportPracticeKeyPdf}
              className="pressable min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-amber-soft border border-amber/30 hover:border-amber text-amber-dark px-3.5 py-1.5 text-[12px] font-bold"
            >
              <FileDown className="w-3.5 h-3.5" /> Private Key PDF
            </button>
          )}
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-ink-3">
              Completed
            </span>
            <span className="text-[18px] font-bold text-ink">
              {summary.attempted} / {ALL_GRAMMAR.length}
            </span>
          </div>
          {summary.accuracy !== null && (
            <div className="text-right pl-3 border-l border-line">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-ink-3">
                Accuracy
              </span>
              <span className="text-[18px] font-bold text-teal-dark">
                {summary.accuracy}%
              </span>
            </div>
          )}
        </div>
      </div>

      {summary.weak.length > 0 ? (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-coral-dark">
            Weak concepts to revisit in class
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {summary.weak.map((w) => (
              <div
                key={w.lessonId}
                className="rounded-xl border border-coral/25 bg-coral-soft/45 px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p dir="ltr" className="text-[13.5px] font-bold text-ink truncate">
                    L{LESSON_NUM(w.lessonId)} · {w.title}
                  </p>
                  <p className="text-[11.5px] text-coral-dark num-tabular font-semibold">
                    {w.missed} of {w.total} missed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLessonPractice(w.lessonId)}
                  className="pressable shrink-0 rounded-full bg-cream border border-coral/30 hover:border-coral px-3 py-1.5 text-[11.5px] font-bold text-ink"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-paper/75 border border-line/70 px-4 py-3 text-[13px] text-ink-2">
          {records.length === 0
            ? "No practice attempts recorded yet. Assign any of the 42 lessons to track weak spots automatically."
            : "Every attempted lesson is currently mastered with zero missed items."}
        </div>
      )}

      <div className="pt-2 border-t border-line/70 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="teacher-pack-select" className="text-[11.5px] font-bold text-ink-2">
            Inspect answer key:
          </label>
          <select
            id="teacher-pack-select"
            value={inspectId ?? ""}
            onChange={(e) => setInspectId(e.target.value || null)}
            className="min-h-[38px] rounded-full border border-line bg-paper px-3.5 text-[12.5px] text-ink"
          >
            <option value="">Choose a lesson…</option>
            {ALL_GRAMMAR.map((g) => (
              <option key={g.id} value={g.id}>
                L{LESSON_NUM(g.id)} — {g.title} ({STAGE_OF(g.id).cefr})
              </option>
            ))}
          </select>
          {inspectId && (
            <button
              type="button"
              onClick={() => onOpenLessonPractice(inspectId)}
              className="pressable text-[12px] font-bold text-teal-dark hover:underline"
            >
              Launch in Practice →
            </button>
          )}
        </div>

        {inspectedPack && inspectedGrammar && (
          <div className="rounded-xl bg-amber-soft/55 border border-amber/25 p-4 space-y-2 text-[12.5px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-amber/20">
              <span className="font-bold text-ink">
                {inspectedGrammar.title} — Answer Key
              </span>
              <BidiFa text={inspectedGrammar.titleFa} className="text-ink-2" />
            </div>
            {[...inspectedPack.exercises, ...inspectedPack.review].map((it, i) => (
              <div key={it.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <span dir="ltr" className="text-ink-2">
                  {i + 1}. {it.isReview ? "[Review] " : ""}
                  {it.prompt}
                </span>
                <span dir="ltr" className="font-bold text-amber-dark">
                  {it.type === "match" ? "All pairs matched" : it.answer}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
