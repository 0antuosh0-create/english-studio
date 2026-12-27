import { useState, useEffect, useMemo } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  HelpCircle,
  Target,
} from "lucide-react";
import type { GrammarLesson } from "../data/content";
import { GRAMMAR_TABLES } from "../data/pedagogy";
import { PRACTICE_PACKS } from "../data/practice";
import { STAGE_OF, GRAMMAR_DISPLAY_INDEX as LESSON_NUM } from "../data/helpers";
import { AudioBtn } from "./Exercises";
import { CelebrationBadge } from "./StudioArt";
import { BidiEn, BidiFa, hasPersian } from "../utils/bidi";
import { cn } from "../utils/cn";

type SlideSpec = {
  id: string;
  label: string;
  labelFa: string;
};

/**
 * Interactive slide-based lesson deck for ALL 42 grammar lessons (g1..g42),
 * modeled directly on Lesson 1's calm, focused, step-by-step experience.
 * Preserves every existing lesson ID, educational item, and localStorage key.
 */
export function GrammarSlideDeck({
  lesson,
  totalLessons,
  prevLesson,
  nextLesson,
  done,
  onToggleDone,
  onBack,
  onSelectLesson,
  onPractice,
}: {
  lesson: GrammarLesson;
  totalLessons: number;
  prevLesson?: GrammarLesson;
  nextLesson?: GrammarLesson;
  done: boolean;
  onToggleDone: () => void;
  onBack: () => void;
  onSelectLesson: (id: string) => void;
  onPractice?: (id: string) => void;
}) {
  const st = STAGE_OF(lesson.id);
  const tbl = GRAMMAR_TABLES[lesson.id];
  const pk = PRACTICE_PACKS[lesson.id];
  const lessonNum = LESSON_NUM(lesson.id);

  const slides: SlideSpec[] = useMemo(() => {
    const list: SlideSpec[] = [
      { id: "concept", label: "Concept", labelFa: "مفهوم اصلی" },
    ];
    if (tbl || pk?.summary.formula) {
      list.push({ id: "pattern", label: "Pattern", labelFa: "الگو و جدول" });
    }
    list.push({ id: "examples", label: "Examples", labelFa: "مثال‌های کاربردی" });
    if (lesson.commonMistake || pk?.summary.mistake) {
      list.push({ id: "mistake", label: "Watch out", labelFa: "اشتباه رایج" });
    }
    list.push({ id: "try", label: "Try it", labelFa: "تمرین سریع" });
    list.push({ id: "finish", label: "Complete", labelFa: "جمع‌بندی" });
    return list;
  }, [lesson.id, lesson.commonMistake, tbl, pk]);

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [revealedFa, setRevealedFa] = useState<Record<number, boolean>>({});

  // Reset slide cleanly when switching between lessons
  useEffect(() => {
    setStep(0);
    setDir("next");
    setRevealedFa({});
    if (typeof window !== "undefined" && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [lesson.id]);

  const go = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, nextIdx));
    setDir(clamped >= step ? "next" : "prev");
    setStep(clamped);
  };

  // Keyboard arrow navigation (ignores inputs/textareas and browser modifier shortcuts)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) {
        return;
      }
      if (e.key === "ArrowRight") go(step + 1);
      if (e.key === "ArrowLeft") go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, slides.length]);

  const current = slides[step] ?? slides[0];
  const progressRatio = (step + 1) / slides.length;
  const animCls = dir === "prev" ? "animate-slidePrev" : "animate-slideNext";

  return (
    <div className="animate-fadeUp space-y-5 max-w-4xl">
      {/* Clean "You are here" Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="pressable min-h-[38px] inline-flex items-center gap-1 text-[13px] font-bold text-ink-2 hover:text-ink"
        >
          <ChevronLeft className="w-4 h-4" /> All {totalLessons} lessons
        </button>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-3 num-tabular">
          <span style={{ color: st.color }} className="font-bold">
            {st.cefr}
          </span>
          <span>·</span>
          <span>Lesson {lessonNum} of {totalLessons}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> {lesson.time}
          </span>
        </div>
      </div>

      {/* Slim GPU-Accelerated Progress Indicator (matches Lesson 1 rhythm) */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-sand rounded-full overflow-hidden">
          <div
            className="h-full w-full bg-teal origin-left rounded-full transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
        <span className="num-tabular text-xs font-bold text-ink-2 shrink-0">
          Slide {step + 1} of {slides.length}
        </span>
      </div>

      {/* ===== FOCUSED SINGLE-SLIDE FRAME (Lesson 1 design language) ===== */}
      <div
        key={`${lesson.id}-${current.id}`}
        className={cn(
          "min-h-[340px] sm:min-h-[370px] rounded-[22px] p-6 sm:p-9 flex flex-col justify-between relative overflow-hidden shadow-lift",
          current.id === "concept" || current.id === "finish"
            ? "bg-ink text-white"
            : "bg-cream text-ink border border-line/90",
          animCls
        )}
      >
        {/* Subtle decorative wash only on dark opener/finish slides */}
        {(current.id === "concept" || current.id === "finish") && (
          <div
            className="absolute -right-14 -bottom-14 w-52 h-52 rounded-full pointer-events-none"
            style={{ background: st.color + "30" }}
          />
        )}

        <div className="relative space-y-5 flex-1 flex flex-col">
          {/* Slide Kicker */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="num-tabular text-[11px] font-bold rounded-full px-3 py-1"
                style={
                  current.id === "concept" || current.id === "finish"
                    ? { background: st.color, color: "#FFFFFF" }
                    : { background: st.color + "18", color: st.color }
                }
              >
                Lesson {lessonNum} · {current.label}
              </span>
              {done && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-[11px] font-bold",
                    current.id === "concept" || current.id === "finish"
                      ? "text-[#8BD9C7]"
                      : "text-teal-dark"
                  )}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Done
                </span>
              )}
            </div>
            <BidiFa
              text={current.labelFa}
              className={cn(
                "text-[12.5px] font-semibold",
                current.id === "concept" || current.id === "finish"
                  ? "text-white/65"
                  : "text-ink-3"
              )}
            />
          </div>

          {/* SLIDE 1: Concept & Goal */}
          {current.id === "concept" && (
            <div className="space-y-5 flex-1 flex flex-col justify-center">
              <div className="space-y-1.5">
                <h2 className="font-display text-3xl sm:text-[38px] font-bold leading-[1.1] text-white">
                  {lesson.title}
                </h2>
                <BidiFa
                  as="p"
                  text={lesson.titleFa}
                  className="text-[16px] text-white/70 block text-right"
                />
              </div>

              <div className="space-y-2 border-t border-white/12 pt-4 max-w-[64ch]">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#73C7B5]">
                  Goal · {lesson.goal}
                </p>
                <p dir="ltr" className="text-[16px] sm:text-[17px] leading-[1.68] text-white/92">
                  {lesson.explain}
                </p>
              </div>

              <div className="border-r-2 border-[#73C7B5] pr-4 max-w-[64ch] ml-auto w-full">
                <BidiFa
                  as="p"
                  text={lesson.explainFa}
                  className="text-[14.5px] leading-[1.9] text-white/80 block text-right"
                />
              </div>
            </div>
          )}

          {/* SLIDE 2: Pattern / Comparison Table */}
          {current.id === "pattern" && (
            <div className="space-y-5 flex-1 flex flex-col justify-center">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-2xl sm:text-[26px] font-bold text-ink">
                  {tbl ? tbl.caption : "Core sentence pattern"}
                </h3>
                {tbl && <BidiFa text={tbl.captionFa} className="text-[13px] text-ink-3" />}
              </div>

              {pk?.summary.formula && (
                <div className="bg-ink text-white rounded-xl px-5 py-4 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#8BD9C7] block">
                    Pattern formula
                  </span>
                  <p dir="ltr" className="font-mono text-[14px] sm:text-[15px] font-semibold leading-relaxed">
                    {pk.summary.formula}
                  </p>
                </div>
              )}

              {tbl && (
                <div className="overflow-x-auto rounded-xl border border-line bg-paper/45">
                  <table className="w-full text-[13.5px] border-collapse">
                    <thead>
                      <tr className="border-b border-line-strong text-ink">
                        {tbl.headers.map((h, hi) => {
                          const colIsFa =
                            tbl.rows.length > 0 &&
                            tbl.rows.every((r) => hasPersian(r[hi] ?? "") && !/[A-Za-z]{2,}/.test(r[hi] ?? ""));
                          return (
                            <th
                              key={h}
                              scope="col"
                              className={cn(
                                "px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.07em]",
                                colIsFa ? "text-right" : "text-left"
                              )}
                            >
                              {h}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {tbl.rows.map((row, ri) => (
                        <tr key={ri} className={ri % 2 === 1 ? "bg-sand/35" : ""}>
                          {row.map((cell, ci) => {
                            const hasFa = hasPersian(cell);
                            const isFa = hasFa && !/[A-Za-z]{2,}/.test(cell);
                            return (
                              <td
                                key={ci}
                                className={cn(
                                  "px-4 py-2.5",
                                  isFa ? "text-right" : "text-left",
                                  ci === 0 ? "font-bold text-ink" : "text-ink-2"
                                )}
                              >
                                {hasFa ? (
                                  <BidiFa text={cell} className="text-[13px]" />
                                ) : (
                                  <span dir="ltr">{cell}</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {pk?.summary.whenToUse && (
                <p dir="ltr" className="text-[13.5px] text-ink-2 leading-relaxed max-w-[65ch]">
                  <strong className="text-ink">When to use:</strong> {pk.summary.whenToUse}
                </p>
              )}
            </div>
          )}

          {/* SLIDE 3: Natural Examples (clean hairline rows + audio + toggleable FA) */}
          {current.id === "examples" && (
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-2xl sm:text-[26px] font-bold text-ink">
                  Listen &amp; notice the pattern
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const allShown = lesson.examples.every((_, i) => revealedFa[i]);
                    const next: Record<number, boolean> = {};
                    lesson.examples.forEach((_, i) => (next[i] = !allShown));
                    setRevealedFa(next);
                  }}
                  className="pressable text-[12px] font-bold text-teal-dark hover:underline inline-flex items-center gap-1"
                >
                  {lesson.examples.every((_, i) => revealedFa[i]) ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hide Persian
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Show all Persian
                    </>
                  )}
                </button>
              </div>

              <div className="divide-y divide-line/80 border-t border-b border-line/80">
                {lesson.examples.map((ex, i) => {
                  const shown = Boolean(revealedFa[i]);
                  return (
                    <div
                      key={i}
                      className="py-3.5 flex items-center gap-3.5"
                    >
                      <span className="num-tabular text-[12px] font-bold text-ink-3 w-5 shrink-0">
                        {i + 1}.
                      </span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <BidiEn as="p" text={ex.en} className="text-[16px] font-semibold text-ink leading-snug" />
                          {ex.note && (
                            <BidiEn
                              as="span"
                              text={`· ${ex.note}`}
                              className="text-[12px] font-semibold text-amber-dark"
                            />
                          )}
                        </div>
                        {shown ? (
                          <BidiFa
                            as="p"
                            text={ex.fa}
                            className="text-[13px] text-teal-dark block text-right animate-reveal"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRevealedFa((p) => ({ ...p, [i]: true }))}
                            className="text-[11.5px] font-semibold text-ink-3 hover:text-teal-dark inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" /> Show meaning
                          </button>
                        )}
                      </div>
                      <AudioBtn text={ex.en} variant="light" size="sm" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SLIDE 4: Common Mistake Contrast */}
          {current.id === "mistake" && (
            <div className="space-y-5 flex-1 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-coral-dark">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-display text-2xl sm:text-[26px] font-bold text-ink">
                  One common mistake to avoid
                </h3>
              </div>

              {pk?.summary.mistake && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-coral/30 bg-coral-soft/65 p-5 space-y-1.5">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-coral-dark">
                      Avoid saying
                    </span>
                    <p dir="ltr" className="text-[16px] font-semibold text-coral-dark line-through decoration-coral/60 leading-snug">
                      {pk.summary.mistake.wrong}
                    </p>
                  </div>
                  <div className="rounded-xl border border-teal/30 bg-teal-soft/80 p-5 space-y-1.5">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-teal-dark">
                      Say instead
                    </span>
                    <p dir="ltr" className="text-[16px] font-bold text-teal-dark leading-snug">
                      {pk.summary.mistake.right}
                    </p>
                  </div>
                </div>
              )}

              <p dir="ltr" className="text-[14.5px] text-ink-2 leading-relaxed max-w-[65ch]">
                {lesson.commonMistake}
              </p>

              <div className="border-r-2 border-coral pr-4">
                <BidiFa
                  as="p"
                  text={pk?.summary.mistake.noteFa || lesson.commonMistakeFa}
                  className="text-[14px] text-ink block text-right"
                />
              </div>
            </div>
          )}

          {/* SLIDE 5: Try It Yourself */}
          {current.id === "try" && (
            <div className="space-y-5 flex-1 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-teal-dark">
                <HelpCircle className="w-5 h-5" />
                <h3 className="font-display text-2xl sm:text-[26px] font-bold text-ink">
                  Your turn — try it aloud
                </h3>
              </div>

              <div className="divide-y divide-line/80 border-t border-b border-line/80">
                {lesson.practice.map((p, i) => (
                  <div key={i} className="py-4 flex items-start gap-3">
                    <span className="num-tabular text-[13px] font-bold text-teal-dark w-6 shrink-0 pt-0.5">
                      {i + 1}.
                    </span>
                    {hasPersian(p) ? (
                      <BidiFa as="p" text={p} className="text-[15px] text-ink flex-1 text-right" />
                    ) : (
                      <p dir="ltr" className="text-[15.5px] font-medium text-ink leading-relaxed flex-1">
                        {p}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {onPractice && (
                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] text-ink-2">
                    Ready for instant feedback and a quick final review?
                  </p>
                  <button
                    type="button"
                    onClick={() => onPractice(lesson.id)}
                    className="pressable min-h-[44px] inline-flex items-center gap-2 rounded-full bg-teal hover:bg-teal-dark text-white px-5 py-2 text-[13.5px] font-bold"
                  >
                    <Target className="w-4 h-4" /> Open Practice Pack
                  </button>
                </div>
              )}
            </div>
          )}

          {/* SLIDE 6: Completion & Next Lesson */}
          {current.id === "finish" && (
            <div className="space-y-5 flex-1 flex flex-col justify-center">
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <CelebrationBadge className="w-11 h-11 shrink-0" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8BD9C7]">
                    Lesson {lessonNum} summary
                  </span>
                </div>
                <h3 className="font-display text-3xl sm:text-[34px] font-bold text-white leading-tight">
                  {done ? "Lesson completed." : "Ready to mark complete?"}
                </h3>
                <BidiFa
                  as="p"
                  text={
                    done
                      ? "این درس با موفقیت ثبت شد. می‌توانید تمرین را انجام دهید یا به درس بعدی بروید."
                      : "اگر مفهوم اصلی و مثال‌ها را مرور کردید، درس را تکمیل کنید و به تمرین یا درس بعدی بروید."
                  }
                  className="text-[14px] text-white/75 block text-right"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onToggleDone}
                  className={cn(
                    "pressable min-h-[46px] inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[13.5px] font-bold",
                    done
                      ? "bg-[#73C7B5]/20 text-[#9FE4D4] border border-[#73C7B5]/40"
                      : "bg-teal hover:bg-teal-dark text-white"
                  )}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                  {done ? "Marked complete" : "Mark lesson complete"}
                </button>
                {onPractice && (
                  <button
                    type="button"
                    onClick={() => onPractice(lesson.id)}
                    className="pressable min-h-[46px] inline-flex items-center gap-2 rounded-full bg-white/12 hover:bg-white/22 text-white px-5 py-2.5 text-[13.5px] font-bold"
                  >
                    <Target className="w-4 h-4" /> Practice this lesson
                  </button>
                )}
              </div>

              {nextLesson && (
                <button
                  type="button"
                  onClick={() => onSelectLesson(nextLesson.id)}
                  className="pressable mt-2 w-full text-left rounded-xl bg-white/8 hover:bg-white/14 border border-white/14 px-5 py-4 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#E6B664]">
                      Up next · Lesson {LESSON_NUM(nextLesson.id)}
                    </span>
                    <p className="font-display text-[18px] font-bold text-white truncate mt-0.5">
                      {nextLesson.title}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-white/75 shrink-0" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Previous / Next Controls + Slide Dots (mirrors Lesson 1) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => go(step - 1)}
          className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-line bg-cream hover:border-ink px-5 py-2 text-[13.5px] font-bold disabled:opacity-35"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>

        <div
          className="order-first sm:order-none w-full sm:w-auto flex items-center justify-center gap-1.5"
          role="tablist"
          aria-label="Lesson slides"
        >
          {slides.map((sl, i) => (
            <button
              key={sl.id}
              type="button"
              role="tab"
              aria-selected={i === step}
              aria-label={`Slide ${i + 1}: ${sl.label}`}
              title={sl.label}
              onClick={() => go(i)}
              className={cn(
                "h-2.5 rounded-full transition-all",
                i === step ? "w-8 bg-ink" : i < step ? "w-2.5 bg-teal" : "w-2.5 bg-line-strong hover:bg-ink-3"
              )}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={step === slides.length - 1}
          onClick={() => go(step + 1)}
          className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-ink hover:bg-teal text-white px-6 py-2 text-[13.5px] font-bold disabled:opacity-35"
        >
          Next slide <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Subtle Prev / Next Lesson Jump Bar */}
      <div className="pt-3 border-t border-line/70 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        {prevLesson ? (
          <button
            type="button"
            onClick={() => onSelectLesson(prevLesson.id)}
            className="pressable text-ink-2 hover:text-ink font-semibold inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> L{LESSON_NUM(prevLesson.id)}: {prevLesson.title}
          </button>
        ) : (
          <span />
        )}
        {nextLesson && (
          <button
            type="button"
            onClick={() => onSelectLesson(nextLesson.id)}
            className="pressable text-teal-dark hover:underline font-semibold inline-flex items-center gap-1"
          >
            L{LESSON_NUM(nextLesson.id)}: {nextLesson.title} <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
