import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  Mic,
  MonitorPlay,
  NotebookPen,
  PenLine,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { VOCAB, DIALOGUES } from "../data/content";
import {
  EXTRA_VOCAB,
  HOMEWORK,
  READINGS,
  SPEAKING_TASKS,
  STAGES,
  WRITING_TASKS,
} from "../data/curriculum";
import {
  ORDERED_GRAMMAR as ALL_GRAMMAR,
  GRAMMAR_DISPLAY_INDEX as LESSON_NUM,
  STAGE_OF,
} from "../data/helpers";
import { GRAMMAR_TABLES } from "../data/pedagogy";
import { PRACTICE_PACKS } from "../data/practice";
import { BidiEn, BidiFa, hasPersian } from "../utils/bidi";
import { cn } from "../utils/cn";
import { EmptyStateArt } from "./StudioArt";

const ALL_VOCAB = [...VOCAB, ...EXTRA_VOCAB];

type SkillKey = "vocab" | "reading" | "dialogues" | "speaking" | "writing";

/**
 * Full 42-lesson Teacher Guide grounded directly in the real English Studio
 * curriculum (src/data/*). Clearly separates existing curriculum fields from
 * supplementary British Council TeachingEnglish methodology tips.
 */
export function TeacherGrammarGuide({
  selectedId,
  onSelectLesson,
  notes,
  setNotes,
  practiceProgress,
  onOpenStudentLesson,
  onSyncToStudentScreen,
  onOpenLessonPractice,
  onExportPracticeKeyPdf,
  onOpenGuide,
}: {
  selectedId: string;
  onSelectLesson: (id: string) => void;
  notes: Record<string, string>;
  setNotes: (next: Record<string, string>) => void;
  practiceProgress?: Record<string, { correctCount: number; totalCount: number }>;
  onOpenStudentLesson: (id: string) => void;
  onSyncToStudentScreen: (id: string) => void;
  onOpenLessonPractice: (id: string) => void;
  onExportPracticeKeyPdf?: () => void;
  onOpenGuide?: () => void;
}) {
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [syncedFlash, setSyncedFlash] = useState(false);

  const safeIdx = Math.max(
    0,
    ALL_GRAMMAR.findIndex((g) => g.id === selectedId)
  );
  const lesson = ALL_GRAMMAR[safeIdx] ?? ALL_GRAMMAR[0];
  const prevLesson = safeIdx > 0 ? ALL_GRAMMAR[safeIdx - 1] : undefined;
  const nextLesson = safeIdx < ALL_GRAMMAR.length - 1 ? ALL_GRAMMAR[safeIdx + 1] : undefined;

  const st = STAGE_OF(lesson.id);
  const lessonNum = LESSON_NUM(lesson.id);
  const tbl = GRAMMAR_TABLES[lesson.id];
  const pack = PRACTICE_PACKS[lesson.id];
  const attempt = practiceProgress?.[lesson.id];

  const noteKey = `grammar-${lesson.id}`;
  const [noteDraft, setNoteDraft] = useState(notes[noteKey] ?? "");
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    setNoteDraft(notes[noteKey] ?? "");
    setNoteSaved(false);
    setSyncedFlash(false);
  }, [noteKey]); // eslint-disable-line

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_GRAMMAR.filter((g) => {
      const matchStage = stageFilter === "all" || STAGE_OF(g.id).id === stageFilter;
      const matchQ =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.titleFa.includes(query.trim()) ||
        g.goal.toLowerCase().includes(q) ||
        g.id.toLowerCase() === q;
      return matchStage && matchQ;
    });
  }, [stageFilter, query]);

  const hasExampleNotes = lesson.examples.some((e) => Boolean(e.note));

  const saveNote = () => {
    setNotes({ ...notes, [noteKey]: noteDraft });
    setNoteSaved(true);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left: Full 42-Lesson Curriculum Index */}
      <aside className="lg:col-span-4 bg-cream border border-line/85 rounded-2xl p-4 shadow-card space-y-3 lg:sticky lg:top-[84px]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[19px] font-bold text-ink leading-tight">
              All {ALL_GRAMMAR.length} Lessons
            </h2>
            <p className="text-[11.5px] text-ink-3">Select any unit to teach</p>
          </div>
          <span className="num-tabular text-[11px] font-bold bg-amber-soft text-amber-dark rounded-full px-2.5 py-0.5">
            {lessonNum}/{ALL_GRAMMAR.length}
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
          <input
            dir="auto"
            aria-label="Search all 42 teacher lessons"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find lesson (e.g. g25, Past)…"
            className="w-full min-h-[38px] rounded-full border border-line bg-paper pl-8 pr-8 py-1.5 text-[12.5px] text-ink placeholder:text-ink-3"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear lesson search"
              onClick={() => setQuery("")}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-sand flex items-center justify-center text-ink-3"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setStageFilter("all")}
            className={cn(
              "pressable rounded-full px-2.5 py-1 text-[11px] font-bold",
              stageFilter === "all" ? "bg-ink text-white" : "bg-sand text-ink-2 hover:text-ink"
            )}
          >
            All
          </button>
          {STAGES.map((stage) => (
            <button
              type="button"
              key={stage.id}
              onClick={() => setStageFilter(stage.id)}
              className={cn(
                "pressable rounded-full px-2.5 py-1 text-[11px] font-bold",
                stageFilter === stage.id
                  ? "bg-ink text-white"
                  : "bg-sand text-ink-2 hover:text-ink"
              )}
            >
              {stage.cefr}
            </button>
          ))}
        </div>

        {filteredList.length > 0 ? (
          <div className="max-h-[420px] lg:max-h-[540px] overflow-y-auto pr-1 space-y-1">
            {filteredList.map((g) => {
              const gst = STAGE_OF(g.id);
              const active = g.id === lesson.id;
              const num = LESSON_NUM(g.id);
              return (
                <button
                  type="button"
                  key={g.id}
                  aria-current={active ? "true" : undefined}
                  onClick={() => onSelectLesson(g.id)}
                  className={cn(
                    "pressable w-full text-left rounded-xl px-2.5 py-2 flex items-center gap-2.5 border transition-colors",
                    active
                      ? "bg-ink text-white border-ink"
                      : "bg-transparent hover:bg-sand/65 text-ink border-transparent"
                  )}
                >
                  <span
                    className={cn(
                      "num-tabular w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0",
                      active ? "bg-amber text-white" : "bg-sand text-ink-2"
                    )}
                  >
                    {num}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold leading-snug truncate">
                      {g.title}
                    </p>
                    <p
                      className={cn(
                        "text-[10.5px] font-semibold truncate",
                        active ? "text-white/70" : "text-ink-3"
                      )}
                    >
                      {g.id} · {gst.cefr} · {g.time}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center space-y-2">
            <EmptyStateArt className="w-12 h-12 mx-auto" />
            <p className="text-[12.5px] font-semibold text-ink-2">No lessons match that filter.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStageFilter("all");
              }}
              className="text-[12px] font-bold text-teal-dark hover:underline"
            >
              Reset filter
            </button>
          </div>
        )}
      </aside>

      {/* Right: Complete Teaching Plan for the Selected Lesson */}
      <div className="lg:col-span-8 space-y-4 min-w-0">
        {/* Lesson Hero + Prev/Next + Student Alignment Controls */}
        <div
          className="bg-cream border border-line/85 rounded-2xl p-5 sm:p-6 shadow-card space-y-4"
          style={{ borderTop: `4px solid ${st.color}` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="num-tabular text-[11px] font-bold rounded-full px-2.5 py-0.5"
                style={{ background: st.color + "1A", color: st.color }}
              >
                Lesson {lessonNum} of {ALL_GRAMMAR.length} · {lesson.id}
              </span>
              <span className="text-[11px] font-bold bg-sand text-ink-2 rounded-full px-2.5 py-0.5">
                {st.cefr} · {lesson.level}
              </span>
              <span className="num-tabular text-[11px] font-semibold text-ink-3 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> {lesson.time}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevLesson}
                aria-label="Previous lesson"
                onClick={() => prevLesson && onSelectLesson(prevLesson.id)}
                className="pressable min-h-[36px] inline-flex items-center gap-1 rounded-full border border-line bg-paper hover:border-ink px-3 py-1 text-[12px] font-bold disabled:opacity-35"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={!nextLesson}
                aria-label="Next lesson"
                onClick={() => nextLesson && onSelectLesson(nextLesson.id)}
                className="pressable min-h-[36px] inline-flex items-center gap-1 rounded-full bg-ink hover:bg-teal text-white px-3 py-1 text-[12px] font-bold disabled:opacity-35"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5">
            <h2 className="font-display text-2xl sm:text-[30px] font-bold text-ink leading-tight">
              {lesson.title}
            </h2>
            <BidiFa text={lesson.titleFa} className="text-[15px] font-semibold text-ink-2" />
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-line/70">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-teal-dark block mb-0.5">
                Curriculum Objective
              </span>
              <p dir="ltr" className="text-[13.5px] font-semibold text-ink">
                {lesson.goal}
              </p>
            </div>
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-3 block mb-0.5 sm:text-right">
                هدف درس
              </span>
              <BidiFa as="p" text={lesson.goalFa} className="text-[13px] text-ink-2 block text-right" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onSyncToStudentScreen(lesson.id);
                setSyncedFlash(true);
                window.setTimeout(() => setSyncedFlash(false), 1800);
              }}
              className="pressable min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-teal-dark text-white px-4 py-1.5 text-[12.5px] font-bold"
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              {syncedFlash ? "Sent to student screen" : "Show on student screen"}
            </button>
            <button
              type="button"
              onClick={() => onOpenStudentLesson(lesson.id)}
              className="pressable min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-line bg-paper hover:border-ink text-ink px-4 py-1.5 text-[12.5px] font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open student slides
            </button>
            <button
              type="button"
              onClick={() => onOpenLessonPractice(lesson.id)}
              className="pressable min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-line bg-paper hover:border-teal text-teal-dark px-4 py-1.5 text-[12.5px] font-bold"
            >
              <Target className="w-3.5 h-3.5" /> Practice pack
              {attempt && (
                <span className="num-tabular text-[11px] bg-teal-soft px-1.5 py-0.5 rounded-full">
                  {attempt.correctCount}/{attempt.totalCount}
                </span>
              )}
            </button>
            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="pressable min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-amber/30 bg-amber-soft/75 hover:bg-amber-soft text-amber-dark px-3.5 py-1.5 text-[12.5px] font-bold"
              >
                <Lightbulb className="w-3.5 h-3.5" /> Teacher Guide
              </button>
            )}
          </div>
        </div>

        {/* Slide-by-Slide Teaching Script (1:1 aligned with GrammarSlideDeck) */}
        <div className="bg-cream border border-line/85 rounded-2xl p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line/70">
            <h3 className="font-display text-[20px] font-bold text-ink flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-amber-dark" />
              6-Slide Delivery Guide
            </h3>
            <span className="text-[11px] font-semibold text-ink-3">
              Matches Student GrammarSlideDeck order
            </span>
          </div>

          {/* Slide 1: Concept & Existing Teacher Note */}
          <div className="space-y-3 pb-4 border-b border-line/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] bg-ink text-white rounded-full px-2.5 py-0.5">
                Slide 1 · Concept
              </span>
              <span className="text-[10.5px] font-bold bg-teal-soft text-teal-dark rounded-full px-2 py-0.5">
                Curriculum Content
              </span>
            </div>
            <p dir="ltr" className="text-[14px] text-ink leading-relaxed">
              {lesson.explain}
            </p>
            <div className="bg-amber-soft border-r-4 border-amber rounded-l-xl px-4 py-3 space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-amber-dark">
                How to deliver (Curriculum Teacher Note)
              </p>
              <p dir="ltr" className="text-[13.5px] text-ink leading-relaxed">
                {lesson.teacherNote}
              </p>
              <BidiFa as="p" text={lesson.teacherNoteFa} className="text-[13px] text-ink-2 block text-right pt-1" />
            </div>
          </div>

          {/* Slide 2: Pattern & Comparison Table (Honest gap reporting!) */}
          <div className="space-y-2.5 pb-4 border-b border-line/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] bg-sand text-ink rounded-full px-2.5 py-0.5">
                Slide 2 · Pattern &amp; Table
              </span>
              <span className="text-[10.5px] font-bold bg-teal-soft text-teal-dark rounded-full px-2 py-0.5">
                Curriculum Content
              </span>
            </div>
            {pack?.summary.formula && (
              <div className="bg-ink text-white rounded-xl px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-[#8BD9C7] block mb-0.5">
                  Pattern formula (from Practice Pack)
                </span>
                <p dir="ltr" className="font-mono text-[13.5px] font-semibold">
                  {pack.summary.formula}
                </p>
              </div>
            )}
            {tbl ? (
              <div className="overflow-x-auto rounded-xl border border-line bg-paper/45">
                <table className="w-full text-[13px] border-collapse">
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
                              "px-3.5 py-2 text-[10.5px] font-bold uppercase tracking-[0.07em]",
                              colIsFa ? "text-right" : "text-left"
                            )}
                          >
                            {h}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/65">
                    {tbl.rows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => {
                          const hasFa = hasPersian(cell);
                          return (
                            <td
                              key={ci}
                              className={cn(
                                "px-3.5 py-2",
                                hasFa && !/[A-Za-z]{2,}/.test(cell) ? "text-right" : "text-left",
                                ci === 0 ? "font-bold text-ink" : "text-ink-2"
                              )}
                            >
                              {hasFa ? <BidiFa text={cell} className="text-[12.5px]" /> : <span dir="ltr">{cell}</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-[12.5px] text-ink-3 bg-paper rounded-xl border border-dashed border-line-strong px-3.5 py-2.5">
                Gap note: No comparison table is defined in <code className="font-mono text-[11.5px]">GRAMMAR_TABLES</code> for <strong>{lesson.id}</strong> — use the formula box above and board examples.
              </p>
            )}
          </div>

          {/* Slide 3: Examples */}
          <div className="space-y-2.5 pb-4 border-b border-line/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] bg-sand text-ink rounded-full px-2.5 py-0.5">
                Slide 3 · Examples ({lesson.examples.length})
              </span>
              {!hasExampleNotes && (
                <span className="text-[10.5px] font-semibold text-ink-3 bg-paper border border-line rounded-full px-2 py-0.5">
                  No inline ex.note metadata
                </span>
              )}
            </div>
            <div className="divide-y divide-line/70 border-t border-b border-line/70">
              {lesson.examples.map((ex, i) => (
                <div key={i} className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="num-tabular text-[11.5px] font-bold text-ink-3">{i + 1}.</span>
                    <BidiEn as="span" text={ex.en} className="font-semibold text-[14px] text-ink" />
                    {ex.note && (
                      <BidiEn as="span" text={`· ${ex.note}`} className="text-[11.5px] font-semibold text-amber-dark" />
                    )}
                  </div>
                  <BidiFa as="span" text={ex.fa} className="text-[12.5px] text-ink-3 text-right" />
                </div>
              ))}
            </div>
          </div>

          {/* Slide 4: Common Mistake */}
          <div className="space-y-2.5 pb-4 border-b border-line/70">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] bg-coral-soft text-coral-dark rounded-full px-2.5 py-0.5 inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Slide 4 · Watch out
            </span>
            {pack?.summary.mistake && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-coral-soft/65 border border-coral/25 px-4 py-3">
                  <span className="text-[10px] font-bold uppercase text-coral-dark">Avoid</span>
                  <p dir="ltr" className="text-[13.5px] font-semibold text-coral-dark line-through mt-0.5">
                    {pack.summary.mistake.wrong}
                  </p>
                </div>
                <div className="rounded-xl bg-teal-soft/80 border border-teal/25 px-4 py-3">
                  <span className="text-[10px] font-bold uppercase text-teal-dark">Correct</span>
                  <p dir="ltr" className="text-[13.5px] font-bold text-teal-dark mt-0.5">
                    {pack.summary.mistake.right}
                  </p>
                </div>
              </div>
            )}
            <p dir="ltr" className="text-[13.5px] text-ink-2 leading-relaxed">
              {lesson.commonMistake}
            </p>
            <BidiFa as="p" text={lesson.commonMistakeFa} className="text-[13px] text-ink-3 block text-right" />
          </div>

          {/* Slide 5: Concept Checks (CCQs) & Practice Prompts */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-amber-dark inline-flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5" /> Ask the student (Curriculum CCQs)
              </span>
              {lesson.ask.length > 0 ? (
                <ul className="space-y-1.5 text-[13px] text-ink-2 pl-4 list-disc">
                  {lesson.ask.map((q, i) => (
                    <li key={i} dir="auto">{q}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] text-ink-3">No pre-written questions for this lesson.</p>
              )}
            </div>
            <div className="space-y-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-teal-dark inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Slide 5 · Try it aloud
              </span>
              <ul className="space-y-1.5 text-[13px] text-ink-2 pl-4 list-disc">
                {lesson.practice.map((p, i) => (
                  <li key={i} dir="auto">{p}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Clearly Labeled Supplementary Teaching Technique (British Council TeachingEnglish) */}
          <div className="rounded-xl bg-paper border border-line/80 px-4 py-3.5 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] bg-amber-soft text-amber-dark rounded-full px-2 py-0.5">
                Teaching Technique · Supplementary
              </span>
              <span className="text-[11px] text-ink-3">
                Adapted from British Council TeachingEnglish (PPP &amp; CCQs)
              </span>
            </div>
            <p className="text-[13px] text-ink-2 leading-relaxed">
              <strong>1. Guided noticing:</strong> Show 2 examples from Slide 3 first and ask what changes before reading the rule.{" "}
              <strong>2. Meaning check:</strong> Ask short Yes/No questions instead of &ldquo;Do you understand?&rdquo;{" "}
              <strong>3. Controlled → free:</strong> Complete the Practice V2 pack together for accuracy, then finish with one personal sentence aloud.
            </p>
          </div>
        </div>

        {/* Connected Practice V2 Answer Key for THIS Lesson */}
        {pack && (
          <div className="bg-cream border border-line/85 rounded-2xl p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line/70">
              <div>
                <h3 className="font-display text-[19px] font-bold text-ink flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-teal" />
                  Practice V2 Answer Key — Lesson {lessonNum}
                </h3>
                <p className="text-[12px] text-ink-3">
                  {pack.exercises.length} exercises + {pack.review.length} review items · Estimated {pack.estimatedMinutes}
                </p>
              </div>
              {onExportPracticeKeyPdf && (
                <button
                  type="button"
                  onClick={onExportPracticeKeyPdf}
                  className="pressable min-h-[36px] rounded-full border border-line bg-paper hover:border-ink px-3.5 py-1 text-[12px] font-bold text-ink"
                >
                  Full 42-Unit Key PDF
                </button>
              )}
            </div>

            <div className="divide-y divide-line/75">
              {[...pack.exercises, ...pack.review].map((item, idx) => (
                <div key={item.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-ink-3 num-tabular">
                      {item.isReview ? "Quick Review" : `Ex ${idx + 1}`} · {item.type.toUpperCase()} · {item.objective}
                    </span>
                    <span className="text-[12px] font-bold text-teal-dark bg-teal-soft rounded-full px-2.5 py-0.5" dir="ltr">
                      {item.answer}
                    </span>
                  </div>
                  <p dir="auto" className="text-[13.5px] font-medium text-ink">
                    {item.prompt}
                  </p>
                  {item.acceptable && item.acceptable.length > 0 && (
                    <p className="text-[11.5px] text-ink-3" dir="ltr">
                      Also accepted: {item.acceptable.join(" · ")}
                    </p>
                  )}
                  <BidiFa as="p" text={item.feedbackWrongFa} className="text-[12px] text-ink-2 block text-right" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Per-Lesson Private Teacher Notes (localStorage: es2-notes["grammar-<id>"]) */}
        <div className="bg-amber-soft/75 border border-amber/25 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`teacher-note-${lesson.id}`} className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-amber-dark inline-flex items-center gap-1.5">
              <NotebookPen className="w-4 h-4" /> My Teaching Notes — Lesson {lessonNum} ({lesson.id})
            </label>
            {noteSaved && (
              <span className="text-[11.5px] font-bold text-teal-dark inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved
              </span>
            )}
          </div>
          <textarea
            id={`teacher-note-${lesson.id}`}
            dir="auto"
            rows={3}
            value={noteDraft}
            onChange={(e) => {
              setNoteDraft(e.target.value);
              setNoteSaved(false);
            }}
            placeholder="Custom examples, student questions, or follow-up reminders for this lesson…"
            className="w-full rounded-xl border border-amber/25 bg-cream px-3.5 py-2.5 text-[13.5px] text-ink placeholder:text-ink-3 resize-y"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-ink-3">Stored locally in your browser. Never shown in Student Workspace.</span>
            <button
              type="button"
              onClick={saveNote}
              className="pressable min-h-[38px] rounded-full bg-amber hover:bg-amber-dark text-white px-4 py-1.5 text-[12.5px] font-bold"
            >
              Save note
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Connected Teacher Guide for Vocabulary (88), Reading (4), Dialogues (6),
 * Speaking (6), and Writing (5 + Homework) using the real curriculum arrays.
 */
export function TeacherSkillsGuide() {
  const [skill, setSkill] = useState<SkillKey>("vocab");

  const tabs: { id: SkillKey; label: string; count: number; icon: typeof BookOpen }[] = [
    { id: "vocab", label: "Vocabulary", count: ALL_VOCAB.length, icon: BookOpen },
    { id: "reading", label: "Reading", count: READINGS.length, icon: FileText },
    { id: "dialogues", label: "Dialogues", count: DIALOGUES.length, icon: MessageCircle },
    { id: "speaking", label: "Speaking", count: SPEAKING_TASKS.length, icon: Mic },
    { id: "writing", label: "Writing", count: WRITING_TASKS.length, icon: PenLine },
  ];

  const vocabByCat = useMemo(() => {
    const map = new Map<string, typeof ALL_VOCAB>();
    for (const v of ALL_VOCAB) {
      map.set(v.cat, [...(map.get(v.cat) ?? []), v]);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Ic = t.icon;
          const active = skill === t.id;
          return (
            <button
              type="button"
              key={t.id}
              onClick={() => setSkill(t.id)}
              className={cn(
                "pressable min-h-[40px] inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-bold border",
                active
                  ? "bg-ink text-white border-ink"
                  : "bg-cream border-line text-ink-2 hover:text-ink"
              )}
            >
              <Ic className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
              <span className={cn("num-tabular text-[11px]", active ? "text-[#E6B664]" : "text-ink-3")}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {skill === "vocab" && (
        <div className="space-y-4">
          <MethodBanner text="Teach 6–8 words at a time: show meaning in the example sentence first, drill pronunciation using the IPA mark, then ask the student to sort cards into Review vs. Known." />
          <div className="grid md:grid-cols-2 gap-4">
            {vocabByCat.map(([cat, words]) => (
              <div key={cat} className="bg-cream border border-line/80 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-line/70 pb-2">
                  <h3 className="font-bold text-[14.5px] text-ink">{cat}</h3>
                  <span className="num-tabular text-[11px] font-bold text-teal-dark">{words.length} words</span>
                </div>
                <div className="divide-y divide-line/60">
                  {words.map((w) => (
                    <div key={w.id} className="py-1.5 flex items-baseline justify-between gap-2 text-[13px]">
                      <span dir="ltr" className="font-semibold text-ink">
                        {w.en} <span className="font-normal text-ink-3 text-[11.5px]">{w.ipa}</span>
                      </span>
                      <BidiFa as="span" text={w.fa} className="text-[12.5px] text-ink-2 text-right" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {skill === "reading" && (
        <div className="space-y-4">
          <MethodBanner text="Use a 3-stage reading cycle: (1) Skim for main idea, (2) Read again for the comprehension questions below, (3) Check key vocabulary before revealing the Persian translation." />
          <div className="space-y-4">
            {READINGS.map((r) => (
              <div key={r.id} className="bg-cream border border-line/80 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-[20px] font-bold text-ink">{r.title}</h3>
                  <span className="num-tabular text-[11px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5">
                    {r.level} · {r.words} words
                  </span>
                </div>
                <p dir="ltr" className="text-[13.5px] text-ink-2 leading-relaxed">{r.text}</p>
                <div className="pt-2 border-t border-line/70 space-y-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-amber-dark">
                    Comprehension Answer Key
                  </p>
                  {r.questions.map((q, i) => (
                    <div key={i} className="text-[13px] flex flex-wrap items-baseline justify-between gap-2 bg-paper rounded-xl px-3.5 py-2">
                      <span dir="ltr" className="text-ink font-medium">{i + 1}. {q.q}</span>
                      <span dir="ltr" className="font-bold text-teal-dark">
                        Answer: {q.options[q.answer]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {skill === "dialogues" && (
        <div className="space-y-4">
          <MethodBanner text="Read the dialogue aloud once as a model, have the student complete the blank lines, then swap roles for natural rhythm and intonation." />
          <div className="grid md:grid-cols-2 gap-4">
            {DIALOGUES.map((dlg) => (
              <div key={dlg.id} className="bg-cream border border-line/80 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[15.5px] text-ink">{dlg.title}</h3>
                    <BidiFa as="p" text={dlg.titleFa} className="text-[12px] text-ink-3 text-right" />
                  </div>
                  <span className="text-[10.5px] font-bold bg-sand text-ink-2 rounded-full px-2.5 py-0.5">{dlg.level}</span>
                </div>
                <div className="divide-y divide-line/65 border-t border-b border-line/65">
                  {dlg.lines.map((ln, i) => (
                    <div key={i} className="py-2 text-[13px] flex gap-2">
                      <span className="font-bold text-amber-dark shrink-0">{ln.who}:</span>
                      <span dir="ltr" className={cn("text-ink", ln.blank && "font-bold text-teal-dark")}>
                        {ln.en} {ln.blank && <em className="not-italic text-[10.5px] bg-teal-soft px-1.5 py-0.5 rounded ml-1">Blank answer</em>}
                      </span>
                    </div>
                  ))}
                </div>
                <p dir="ltr" className="text-[12px] text-ink-2"><strong>Tip:</strong> {dlg.tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {skill === "speaking" && (
        <div className="space-y-4">
          <MethodBanner text="Let the student finish speaking without interruption (fluency first). Note 1–2 repeating mistakes and review them gently afterwards using the sentence starter." />
          <div className="grid md:grid-cols-2 gap-4">
            {SPEAKING_TASKS.map((t) => (
              <div key={t.id} className="bg-cream border border-line/80 rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[15.5px] text-ink">{t.title}</h3>
                  <span className="text-[10.5px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5">{t.level}</span>
                </div>
                <p dir="ltr" className="text-[13.5px] text-ink leading-relaxed">{t.prompt}</p>
                <div className="bg-teal-soft/70 rounded-xl px-3.5 py-2.5 text-[12.5px]">
                  <span className="font-bold text-teal-dark">Starter: </span>
                  <span dir="ltr" className="text-ink">{t.starter}</span>
                </div>
                <p dir="ltr" className="text-[12px] text-ink-3">{t.tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {skill === "writing" && (
        <div className="space-y-4">
          <MethodBanner text="Plan ideas orally for 1 minute before writing. Give feedback on 2 strengths first, then highlight only checklist items that need adjustment." />
          <div className="grid md:grid-cols-2 gap-4">
            {WRITING_TASKS.map((t) => (
              <div key={t.id} className="bg-cream border border-line/80 rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[15.5px] text-ink">{t.title}</h3>
                  <span className="num-tabular text-[10.5px] font-bold bg-amber-soft text-amber-dark rounded-full px-2.5 py-0.5">
                    {t.level} · {t.words}w
                  </span>
                </div>
                <p dir="ltr" className="text-[13.5px] text-ink-2 leading-relaxed">{t.prompt}</p>
                <div className="flex flex-wrap gap-1.5">
                  {t.checklist.map((c) => (
                    <span key={c} dir="ltr" className="text-[11.5px] font-semibold bg-sand text-ink rounded-full px-2.5 py-0.5">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-cream border border-line/80 rounded-2xl p-5 space-y-2.5">
            <h3 className="font-bold text-[14.5px] text-ink">Homework Prompts (Curriculum)</h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {HOMEWORK.map((h, i) => (
                <div key={h.id} className="rounded-xl bg-paper px-3.5 py-2.5 text-[12.5px]">
                  <p className="font-bold text-ink">{i + 1}. {h.title}</p>
                  <p dir="ltr" className="text-ink-2 mt-0.5">{h.task}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MethodBanner({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-paper border border-line/80 px-4 py-3 flex items-start gap-2.5 text-[13px] text-ink-2">
      <Lightbulb className="w-4 h-4 text-amber-dark shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        <strong className="text-amber-dark">Teaching Technique (Supplementary):</strong> {text}
      </p>
    </div>
  );
}
