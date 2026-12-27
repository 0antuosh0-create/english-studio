import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  BookOpen,
  GraduationCap,
  MessageCircle,
  Layers,
  PenLine,
  Target,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Eye,
  EyeOff,
  Clock,
  Lightbulb,
  HelpCircle,
  Play,
  RotateCcw,
  Trophy,
  Search,
  Heart,
  Presentation,
  Home,
  MonitorPlay,
  ExternalLink,
  FileDown,
  Lock,
  Unlock,
  LogOut,
  KeyRound,
  Minimize2,
  Maximize,
  NotebookPen,
  Printer,
  Mic,
  FileText,
  CheckCircle2,
  AlertTriangle,
  LifeBuoy,
} from "lucide-react";
import { VOCAB, DIALOGUES, FIRST_LESSON, ASSESSMENTS } from "./data/content";
import {
  EXTRA_VOCAB,
  STAGES,
  READINGS,
  SPEAKING_TASKS,
  WRITING_TASKS,
  HOMEWORK,
} from "./data/curriculum";
import {
  ORDERED_GRAMMAR as ALL_GRAMMAR,
  STAGE_OF,
  GRAMMAR_DISPLAY_INDEX as LESSON_NUM,
  TOTAL_LESSON_MINUTES as TOTAL_MINUTES,
} from "./data/helpers";
import {
  SURVIVAL_PHRASES,
  GRAMMAR_TABLES,
  PRONUNCIATION_COACHING,
} from "./data/pedagogy";
import { EXERCISE_BANK, READING_PASSAGE } from "./data/exercises";
import type { PracticeProgressMap, PracticeAttemptRecord } from "./data/practice";
import { MCQ, FillBlank, Rearrange, MatchGame, Reveal, AudioBtn } from "./components/Exercises";
import {
  PracticeSession,
  LessonPracticePicker,
  TeacherPracticeInsights,
} from "./components/PracticeSession";
import { GrammarSlideDeck } from "./components/GrammarSlideDeck";
import {
  studentHTML,
  teacherHTML,
  exercisesHTML,
  answerKeyHTML,
  lessonPracticeHTML,
  practiceWorkbookHTML,
  practiceAnswerKeyHTML,
  downloadPDF,
  buildPreviewHTML,
  printVectorPDF,
  PDF_FILES,
  type DocSpec,
} from "./pdf/templates";
import { BidiFa, BidiEn, hasPersian, ensureStudioFontsLoaded } from "./utils/bidi";
import { cn } from "./utils/cn";

const ALL_VOCAB = [...VOCAB, ...EXTRA_VOCAB];

function useLS<T>(key: string, init: T) {
  const [val, setVal] = useState<T>(() => {
    try {
      const r = localStorage.getItem(key);
      return r ? JSON.parse(r) : init;
    } catch {
      return init;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }, [key, val]);
  return [val, setVal] as const;
}

type Workspace = "student" | "teacher" | "practice";
type StudentSub =
  | "home"
  | "lesson"
  | "vocab"
  | "grammar"
  | "builder"
  | "dialogues"
  | "reading"
  | "speaking"
  | "writing";

const isStudentWindow =
  typeof window !== "undefined" &&
  (new URLSearchParams(window.location.search).get("role") === "student" ||
    window.location.hash.includes("student"));

type PdfDocItem = {
  title: string;
  desc: string;
  fa: string;
  badge: string;
  color: string;
  spec: () => DocSpec;
  file: string;
};

type AuthMode = "checking" | "server_required" | "authenticated" | "offline_local";

export default function App() {
  const [ws, setWs] = useState<Workspace>(() => {
    if (isStudentWindow) return "student";
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("auth") === "required") return "teacher";
    }
    return "student";
  });
  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    if (typeof window === "undefined") return "checking";
    return window.location.protocol === "file:" ? "offline_local" : "checking";
  });
  const [authConfigured, setAuthConfigured] = useState<boolean>(true);
  const [authReachable, setAuthReachable] = useState<boolean>(true);
  const [sub, setSub] = useState<StudentSub>(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("lesson")) return "grammar";
      const s = sp.get("sub") as StudentSub | null;
      if (s && ["home", "lesson", "vocab", "grammar", "builder", "dialogues", "reading", "speaking", "writing"].includes(s)) {
        return s;
      }
    }
    return "home";
  });
  const [lessonStep, setLessonStep] = useState(0);
  const [stepDir, setStepDir] = useState<"next" | "prev">("next");
  const [grammarId, setGrammarId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const l = new URLSearchParams(window.location.search).get("lesson");
      if (l && ALL_GRAMMAR.some((g) => g.id === l)) return l;
    }
    return null;
  });
  const [grammarStagePreset, setGrammarStagePreset] = useState<string>("all");
  const [practiceLessonId, setPracticeLessonId] = useState<string | null>(null);
  const [dialogueId, setDialogueId] = useState<string | null>(null);
  const [present, setPresent] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  // Sync body attribute so Student vs Teacher workspace palette is unmistakable
  useEffect(() => {
    document.body.dataset.workspace = ws;
  }, [ws]);

  // Keep shareable direct-lesson URLs in sync (read-only, never leaks teacher state)
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (ws === "student" && sub === "grammar" && grammarId) {
        url.searchParams.set("lesson", grammarId);
      } else {
        url.searchParams.delete("lesson");
      }
      window.history.replaceState(null, "", url.toString());
    } catch {}
  }, [ws, sub, grammarId]);

  // Direction-aware step navigation helper
  const goToStep = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(FIRST_LESSON.length - 1, nextIdx));
    setStepDir((_) => (clamped >= lessonStep ? "next" : "prev"));
    setLessonStep(clamped);
  }, [lessonStep]);
  const [preview, setPreview] = useState<{
    title: string;
    html: string;
    filename: string;
    pageCount: number;
    spec: DocSpec;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState("");
  const [generating, setGenerating] = useState<{
    filename: string;
    title: string;
    current: number;
    total: number;
  } | null>(null);
  const [pdfError, setPdfError] = useState("");
  const [syncOk, setSyncOk] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const [completedSteps, setCompletedSteps] = useLS<number[]>("es2-steps", []);
  const [knownVocab, setKnownVocab] = useLS<string[]>("es2-vocab", []);
  const [grammarDone, setGrammarDone] = useLS<string[]>("es2-grammar", []);
  const [speakingDone, setSpeakingDone] = useLS<string[]>("es2-speaking", []);
  const [writingDrafts, setWritingDrafts] = useLS<Record<string, string>>("es2-writing", {});
  const [scores, setScores] = useLS<Record<string, number>>("es2-scores", {});
  const [practiceProgress, setPracticeProgress] = useLS<PracticeProgressMap>("es2-practice-v2", {});
  const [notes, setNotes] = useLS<Record<string, string>>("es2-notes", {});
  const [observations, setObservations] = useLS("es2-obs", "");
  const [enabled, setEnabled] = useLS<Record<string, boolean>>("es2-enabled", {
    mcq: true,
    fill: true,
    match: true,
    error: true,
    translate: true,
    dialogue: true,
    reading: true,
    builder: true,
  });

  // Preload all required English + Persian font weights on startup
  useEffect(() => {
    void ensureStudioFontsLoaded();
  }, []);

  // Verify Teacher authentication session against the backend (fails closed over HTTP/HTTPS)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.protocol === "file:") {
      setAuthMode("offline_local");
      return;
    }
    let cancelled = false;
    fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { authenticated?: boolean; configured?: boolean };
        if (cancelled) return;
        setAuthReachable(true);
        setAuthConfigured(data.configured !== false);
        setAuthMode(data.authenticated ? "authenticated" : "server_required");
      })
      .catch(() => {
        if (cancelled) return;
        setAuthReachable(false);
        setAuthConfigured(false);
        setAuthMode("server_required");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTeacherLogout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {}
    if (typeof window !== "undefined" && window.location.protocol !== "file:") {
      setAuthMode("server_required");
      setWs("student");
    }
  }, []);

  // BroadcastChannel setup
  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const ch = new BroadcastChannel("english-studio-sync");
    channelRef.current = ch;
    setSyncOk(true);
    ch.onmessage = (e) => {
      const d = e.data;
      if (!d || d.type !== "state") return;
      if (d.lessonStep !== undefined) setLessonStep(d.lessonStep);
      if (d.sub) setSub(d.sub);
      if (d.ws === "student") setWs("student");
      if ("grammarId" in d) setGrammarId(d.grammarId);
      if ("dialogueId" in d) setDialogueId(d.dialogueId);
      if ("showAnswers" in d) setShowAnswers(!!d.showAnswers);
      if (d.enabled) setEnabled(d.enabled);
    };
    if (isStudentWindow) {
      // Cold-load safe state from last teacher sync (NEVER loads private notes or observations)
      try {
        const raw = localStorage.getItem("es2-sync-state");
        if (raw) {
          const d = JSON.parse(raw);
          if (d && d.type === "state") {
            if (typeof d.lessonStep === "number") setLessonStep(d.lessonStep);
            if (d.sub) setSub(d.sub);
            if ("grammarId" in d) setGrammarId(d.grammarId);
            if ("dialogueId" in d) setDialogueId(d.dialogueId);
            if ("showAnswers" in d) setShowAnswers(!!d.showAnswers);
            if (d.enabled) setEnabled(d.enabled);
          }
        }
      } catch {}
      ch.postMessage({ type: "ready" });
      setWs("student");
      setPresent(true);
    }
    return () => ch.close();
  }, []); // eslint-disable-line

  const broadcast = useCallback(
    (patch: Record<string, unknown> = {}) => {
      const payload = {
        type: "state",
        ws: "student",
        lessonStep,
        sub,
        grammarId,
        dialogueId,
        showAnswers,
        enabled,
        ...patch,
      };
      try {
        channelRef.current?.postMessage(payload);
      } catch {}
      try {
        localStorage.setItem("es2-sync-state", JSON.stringify(payload));
      } catch {}
    },
    [lessonStep, sub, grammarId, dialogueId, showAnswers, enabled]
  );

  useEffect(() => {
    if (!isStudentWindow) broadcast();
  }, [lessonStep, sub, grammarId, dialogueId, showAnswers, enabled]); // eslint-disable-line

  // Keyboard navigation in presentation and Escape for modals
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (preview) {
          setPreview(null);
          return;
        }
        if (pdfOpen) {
          setPdfOpen(false);
          return;
        }
        if (present) setPresent(false);
      }
      if (!present || preview || pdfOpen) return;
      if (e.key === "ArrowRight") {
        setLessonStep((s) => Math.min(FIRST_LESSON.length - 1, s + 1));
      }
      if (e.key === "ArrowLeft") {
        setLessonStep((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [present, preview, pdfOpen]);

  const openStudentWindow = () => {
    const url = `${window.location.pathname}?role=student#student`;
    window.open(url, "english-studio-student", "width=1400,height=900");
    setTimeout(() => broadcast(), 600);
  };
  const enterPresent = () => {
    setWs("student");
    setPresent(true);
    setTimeout(() => document.documentElement.requestFullscreen?.().catch(() => {}), 80);
  };
  const exitPresent = () => {
    setPresent(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  // Unified Vector PDF save: runs the EXACT same buildPreviewHTML -> printVectorPDF
  // Chromium vector engine as Preview so layout, fonts, RTL, and pagination match 100%.
  const saveVector = async (spec: DocSpec) => {
    setPdfError("");
    setPreviewLoading(spec.filename);
    try {
      const { html } = await buildPreviewHTML(spec);
      printVectorPDF(html);
    } catch (err) {
      setPdfError("Could not open the vector PDF print dialog. Try Preview first.");
      console.error("Vector PDF save failed:", err);
    } finally {
      setPreviewLoading("");
    }
  };

  const gen = async (spec: DocSpec, title: string, filename: string) => {
    setPdfError("");
    setGenerating({ filename, title, current: 0, total: 1 });
    try {
      await downloadPDF(spec, (current, total) => {
        setGenerating({ filename, title, current, total });
      });
    } catch (err) {
      setPdfError("Could not build the raster PDF automatically. Use Vector PDF (recommended).");
      console.error("PDF generation failed:", err);
    } finally {
      setGenerating(null);
    }
  };

  const openPreview = async (d: PdfDocItem) => {
    setPdfError("");
    setPreviewLoading(d.file);
    try {
      const spec = d.spec();
      const { html, pageCount } = await buildPreviewHTML(spec);
      setPreview({ title: d.title, html, filename: d.file, pageCount, spec });
    } catch (err) {
      setPdfError("Failed to prepare preview. Please try again.");
      console.error(err);
    } finally {
      setPreviewLoading("");
    }
  };

  const totalProgress = Math.round(
    (completedSteps.length / FIRST_LESSON.length) * 40 +
      (knownVocab.length / ALL_VOCAB.length) * 30 +
      (grammarDone.length / ALL_GRAMMAR.length) * 30
  );

  const pdfDocs: PdfDocItem[] = useMemo(
    () => [
      {
        title: "Student Handout — Lesson 1",
        desc: "Objectives, useful expressions, 10 lesson steps with writing lines, core vocabulary, reading, speaking & writing.",
        fa: "جزوه دانش‌آموز — درس ۱",
        badge: "STUDENT",
        color: "#0E7C6B",
        spec: () => studentHTML("lesson1"),
        file: PDF_FILES.studentLesson1,
      },
      {
        title: `Student Grammar — ${ALL_GRAMMAR.length} Lessons`,
        desc: `All ${ALL_GRAMMAR.length} grammar lessons across 4 CEFR stages with bilingual EN + FA explanations and examples.`,
        fa: `راهنمای کامل گرامر — ${ALL_GRAMMAR.length} درس`,
        badge: "STUDENT",
        color: "#0E7C6B",
        spec: () => studentHTML("grammar"),
        file: PDF_FILES.studentGrammar,
      },
      {
        title: `Vocabulary Workbook — ${ALL_VOCAB.length} Words`,
        desc: "Thematic vocabulary book with IPA pronunciation, Persian meaning, example sentences, and review checkboxes.",
        fa: `کتاب واژگان — ${ALL_VOCAB.length} کلمه`,
        badge: "STUDENT",
        color: "#0E7C6B",
        spec: () => studentHTML("vocab"),
        file: PDF_FILES.studentVocab,
      },
      {
        title: "Complete Student Course",
        desc: `Lesson 1 + all ${ALL_VOCAB.length} words + all ${ALL_GRAMMAR.length} grammar lessons + readings, speaking & writing.`,
        fa: "دوره کامل دانش‌آموز",
        badge: "STUDENT",
        color: "#0E7C6B",
        spec: () => studentHTML("all"),
        file: PDF_FILES.studentAll,
      },
      {
        title: "Teacher Guide — Lesson 1",
        desc: "72-minute pacing table, delivery notes, Persian explanation scripts, and expected answers. Private.",
        fa: "راهنمای مدرس — درس ۱ (خصوصی)",
        badge: "TEACHER · PRIVATE",
        color: "#B86B11",
        spec: () => teacherHTML("lesson1"),
        file: PDF_FILES.teacherLesson1,
      },
      {
        title: "Complete Teacher Guide",
        desc: `Lesson 1 guide plus teaching notes and common mistakes for all ${ALL_GRAMMAR.length} grammar lessons. Private.`,
        fa: "راهنمای کامل مدرس (خصوصی)",
        badge: "TEACHER · PRIVATE",
        color: "#B86B11",
        spec: () => teacherHTML("all"),
        file: PDF_FILES.teacherAll,
      },
      {
        title: "Exercise Workbook",
        desc: `${EXERCISE_BANK.length} numbered exercises + reading passages & questions with handwriting space. No answers inside.`,
        fa: "کتاب تمرین دانش‌آموز",
        badge: "EXERCISES",
        color: "#C94A2F",
        spec: () => exercisesHTML(),
        file: PDF_FILES.exercises,
      },
      {
        title: "Complete Practice Workbook — 42 Lessons",
        desc: "All 42 lesson summaries, patterns, focused exercises, Quick Review drills, and writing lines grouped by CEFR (no answers).",
        fa: "کتاب کار کامل تمرین‌های ۴۲ درس — بدون کلید پاسخ",
        badge: "STUDENT",
        color: "#0C7564",
        spec: () => practiceWorkbookHTML(),
        file: PDF_FILES.practiceWorkbook,
      },
      {
        title: "Practice Answer Key — 42 Lessons",
        desc: "Complete Practice Pack answers, acceptable alternatives, objectives, misconceptions, and EN/FA explanations. Private.",
        fa: "کلید پاسخ بسته‌های تمرینی ۴۲ درس — خصوصی مدرس",
        badge: "ANSWER KEY · PRIVATE",
        color: "#A85E0B",
        spec: () => practiceAnswerKeyHTML(),
        file: PDF_FILES.practiceAnswerKey,
      },
      {
        title: "Answer Key & Explanations",
        desc: "Complete answer tables, acceptable alternatives, bilingual explanations, and dialogue transcripts. Private.",
        fa: "کلید پاسخ — خصوصی مدرس",
        badge: "ANSWER KEY · PRIVATE",
        color: "#1B2430",
        spec: () => answerKeyHTML(),
        file: PDF_FILES.answerKey,
      },
    ],
    []
  );

  // P0 PRIVACY: Student window / Student workspace / unauthenticated sessions only ever see student-safe PDFs
  const canSeeTeacherPdfs =
    !isStudentWindow &&
    ws === "teacher" &&
    (authMode === "authenticated" || authMode === "offline_local");
  const visiblePdfDocs = useMemo(
    () =>
      canSeeTeacherPdfs
        ? pdfDocs
        : pdfDocs.filter((d) => d.badge === "STUDENT" || d.badge === "EXERCISES"),
    [pdfDocs, canSeeTeacherPdfs]
  );

  const studentNavProps = {
    sub,
    setSub,
    lessonStep,
    setLessonStep: goToStep,
    stepDir,
    grammarId,
    setGrammarId,
    dialogueId,
    setDialogueId,
    knownVocab,
    setKnownVocab,
    grammarDone,
    setGrammarDone,
    grammarStagePreset,
    setGrammarStagePreset,
    practiceProgress,
    completedSteps,
    setCompletedSteps,
    speakingDone,
    setSpeakingDone,
    writingDrafts,
    setWritingDrafts,
    totalProgress,
    onPresent: enterPresent,
    onOpenWindow: openStudentWindow,
    enabled,
    goPractice: (lessonId?: string) => {
      setPracticeLessonId(lessonId ?? null);
      setWs("practice");
    },
  };

  if (present) {
    return (
      <div className="fixed inset-0 z-50 bg-paper overflow-y-auto">
        <PresentationView
          step={lessonStep}
          setStep={goToStep}
          stepDir={stepDir}
          sub={sub}
          setSub={setSub}
          grammarId={grammarId}
          setGrammarId={setGrammarId}
          dialogueId={dialogueId}
          setDialogueId={setDialogueId}
          onExit={exitPresent}
          knownVocab={knownVocab}
          setKnownVocab={setKnownVocab}
          speakingDone={speakingDone}
          setSpeakingDone={setSpeakingDone}
          writingDrafts={writingDrafts}
          setWritingDrafts={setWritingDrafts}
          enabled={enabled}
        />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-paper text-ink flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Compact, Focused Single-Row Header */}
      <header className="sticky top-0 z-40 bg-cream/92 backdrop-blur-xl border-b border-line/80">
        <div className="max-w-[1360px] mx-auto px-3 sm:px-6 h-16 flex items-center gap-2 sm:gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => {
              if (!isStudentWindow) setWs("student");
              setSub("home");
            }}
            className="flex items-center gap-2.5 shrink-0 text-left pressable"
          >
            <span className="w-9 h-9 rounded-xl bg-ink text-[#73C7B5] flex items-center justify-center font-display font-bold text-lg shadow-sm">
              E
            </span>
            <span className="leading-tight hidden sm:block">
              <span className="block font-display font-bold text-[15.5px] text-ink">
                English Studio
              </span>
              <span className="block text-[10px] text-ink-3 font-semibold tracking-[0.08em] uppercase">
                Tutor Workspace
              </span>
            </span>
          </button>

          {/* Workspace Switcher */}
          {!isStudentWindow ? (
            <nav
              aria-label="Workspaces"
              className="flex items-center bg-sand/85 border border-line/70 rounded-full p-0.5 sm:p-1 mx-auto min-w-0"
            >
              {(
                [
                  { id: "student", label: "Student", fa: "دانش‌آموز", icon: MonitorPlay, dot: "bg-teal" },
                  { id: "teacher", label: "Teacher", fa: "مدرس", icon: GraduationCap, dot: "bg-amber" },
                  { id: "practice", label: "Practice", fa: "تمرین", icon: Target, dot: "bg-ink" },
                ] as const
              ).map((w) => {
                const Ic = w.icon;
                const active = ws === w.id;
                return (
                  <button
                    type="button"
                    key={w.id}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setWs(w.id)}
                    className={cn(
                      "pressable min-h-[36px] inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-4 py-1.5 text-[12px] sm:text-[12.5px] font-bold whitespace-nowrap",
                      active
                        ? "bg-cream text-ink shadow-card"
                        : "text-ink-2 hover:text-ink"
                    )}
                  >
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full shrink-0 transition-opacity hidden sm:inline-block",
                        w.dot,
                        active ? "opacity-100" : "opacity-30"
                      )}
                    />
                    <Ic className="w-3.5 h-3.5 hidden sm:block shrink-0" />
                    <span>{w.label}</span>
                    <bdi
                      dir="rtl"
                      lang="fa"
                      className="font-fa text-[10.5px] font-medium text-ink-3 hidden lg:inline"
                    >
                      {w.fa}
                    </bdi>
                  </button>
                );
              })}
            </nav>
          ) : (
            <span className="mx-auto inline-flex items-center gap-1.5 bg-teal-soft text-teal-dark rounded-full px-3 sm:px-3.5 py-1 text-[11.5px] sm:text-xs font-bold truncate">
              <span className="w-2 h-2 rounded-full bg-teal shrink-0" />
              Student Screen
            </span>
          )}

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-3 px-2"
              title="Live BroadcastChannel sync with student window"
            >
              <span className={cn("w-2 h-2 rounded-full", syncOk ? "bg-teal" : "bg-line-strong")} />
              {syncOk ? "Sync ready" : "Offline"}
            </span>
            <button
              type="button"
              onClick={() => setPdfOpen(true)}
              aria-label="Export PDFs"
              className="pressable min-h-[38px] min-w-[38px] inline-flex items-center justify-center gap-1.5 bg-cream border border-line hover:border-ink text-ink rounded-full px-2.5 sm:px-3.5 py-1.5 text-[12.5px] font-bold"
            >
              <FileDown className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-teal" />
              <span className="hidden sm:inline">PDFs</span>
            </button>
            {ws === "student" && !isStudentWindow && (
              <button
                type="button"
                onClick={enterPresent}
                className="pressable hidden sm:inline-flex items-center gap-1.5 bg-teal hover:bg-teal-dark text-white rounded-full px-3.5 py-1.5 text-[12.5px] font-bold"
              >
                <Maximize className="w-3.5 h-3.5" />
                <span>Present</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Subtle Workspace Context Strip */}
      {ws === "teacher" && (authMode === "authenticated" || authMode === "offline_local") && (
        <div className="bg-amber-soft border-b border-amber/20">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3 text-[11.5px] text-amber-dark font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {authMode === "offline_local"
                  ? "Local offline preview (file://) — run node server/authServer.mjs to enforce teacher authentication"
                  : "Private instructor dashboard — authenticated session, hidden from the student screen"}
              </span>
            </span>
            {showAnswers && (
              <span className="inline-flex items-center gap-1 bg-amber text-white rounded-full px-2.5 py-0.5 text-[10.5px] font-bold">
                <Unlock className="w-3 h-3" /> Student answers visible
              </span>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-6 sm:py-7">
        {ws === "student" && <StudentWorkspace {...studentNavProps} />}
        {ws === "teacher" && authMode === "checking" && (
          <div className="max-w-md mx-auto py-16 text-center text-ink-2 text-sm font-semibold">
            Checking teacher session…
          </div>
        )}
        {ws === "teacher" && authMode === "server_required" && (
          <TeacherLoginGate
            configured={authConfigured}
            reachable={authReachable}
            onAuthenticated={() => {
              setAuthMode("authenticated");
              try {
                const u = new URL(window.location.href);
                u.searchParams.delete("auth");
                window.history.replaceState(null, "", u.toString());
              } catch {}
            }}
            onBackToStudent={() => setWs("student")}
          />
        )}
        {ws === "teacher" && (authMode === "authenticated" || authMode === "offline_local") && (
          <TeacherWorkspace
            lessonStep={lessonStep}
            setLessonStep={goToStep}
            showAnswers={showAnswers}
            setShowAnswers={setShowAnswers}
            notes={notes}
            setNotes={setNotes}
            observations={observations}
            setObservations={setObservations}
            enabled={enabled}
            setEnabled={setEnabled}
            onPresent={enterPresent}
            onOpenWindow={openStudentWindow}
            onPdf={() => setPdfOpen(true)}
            scores={scores}
            completedSteps={completedSteps}
            practiceProgress={practiceProgress}
            authMode={authMode}
            onLogout={handleTeacherLogout}
            onOpenLessonPractice={(id: string) => {
              setPracticeLessonId(id);
              setWs("practice");
            }}
            onExportPracticeKeyPdf={() =>
              void openPreview({
                title: "Practice Answer Key — 42 Lessons (PRIVATE)",
                desc: "Teacher-only answer key with objectives and misconceptions.",
                fa: "کلید پاسخ خصوصی تمرین‌های ۴۲ درس",
                badge: "ANSWER KEY · PRIVATE",
                color: "#A85E0B",
                spec: () => practiceAnswerKeyHTML(),
                file: PDF_FILES.practiceAnswerKey,
              })
            }
          />
        )}
        {ws === "practice" && (
          <PracticeWorkspace
            scores={scores}
            setScores={setScores}
            showAnswers={showAnswers}
            setShowAnswers={setShowAnswers}
            enabled={enabled}
            studentLocked={
              isStudentWindow ||
              (authMode !== "authenticated" && authMode !== "offline_local")
            }
            practiceProgress={practiceProgress}
            onSavePracticeAttempt={(rec: PracticeAttemptRecord) =>
              setPracticeProgress((prev) => ({ ...prev, [rec.lessonId]: rec }))
            }
            activeLessonId={practiceLessonId}
            setActiveLessonId={setPracticeLessonId}
            onOpenLesson={(id: string) => {
              setGrammarId(id);
              setSub("grammar");
              setWs("student");
            }}
            onExportLessonPdf={(id: string) => {
              const g = ALL_GRAMMAR.find((x) => x.id === id);
              void openPreview({
                title: `Practice Worksheet — ${g?.title ?? id}`,
                desc: "Student-facing printable practice sheet (zero answers).",
                fa: "برگه تمرین قابل چاپ دانش‌آموز",
                badge: "STUDENT",
                color: "#0C7564",
                spec: () => lessonPracticeHTML(id),
                file: `English-Studio_Practice_L${LESSON_NUM(id)}_${id}.pdf`,
              });
            }}
            onExportWorkbookPdf={() =>
              void openPreview({
                title: "Complete Practice Workbook — 42 Lessons",
                desc: "All 42 lessons grouped by CEFR (zero answers).",
                fa: "کتاب کار کامل تمرین‌های ۴۲ درس",
                badge: "STUDENT",
                color: "#0C7564",
                spec: () => practiceWorkbookHTML(),
                file: PDF_FILES.practiceWorkbook,
              })
            }
          />
        )}
      </main>

      <footer className="border-t border-line/80 bg-cream/60">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap gap-2 items-center justify-between text-[12px] text-ink-3">
          <span>
            <strong className="text-ink font-semibold">English Studio</strong> · Student, Teacher &amp; Practice workspaces in sync
          </span>
          <BidiFa text="انگلیسی را قدم‌به‌قدم، با اعتماد یاد بگیر." className="text-[12.5px] text-ink-2" />
        </div>
      </footer>

      {pdfOpen && (
        <PdfModal
          docs={visiblePdfDocs}
          isStudentScope={isStudentWindow || ws === "student"}
          onClose={() => setPdfOpen(false)}
          onPreview={openPreview}
          onGen={(d) => void saveVector(d.spec())}
          generating={generating}
          previewLoading={previewLoading}
          error={pdfError}
        />
      )}

      {preview && (
        <PdfPreviewModal
          title={preview.title}
          html={preview.html}
          filename={preview.filename}
          pageCount={preview.pageCount}
          onClose={() => setPreview(null)}
          onDownload={() => gen(preview.spec, preview.title, preview.filename)}
          onPrint={() => printVectorPDF(preview.html)}
          generating={generating}
        />
      )}

      {/* PDF Build Progress Overlay (keeps staging iframe alive underneath while showing crisp feedback) */}
      {generating && (
        <div
          className="fixed inset-0 z-[100] bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Generating PDF"
        >
          <div className="bg-cream rounded-2xl shadow-popover p-6 max-w-sm w-full text-center animate-popIn border border-line">
            <div className="w-12 h-12 rounded-2xl bg-teal-soft text-teal mx-auto flex items-center justify-center mb-3.5">
              <FileDown className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-ink">Building your PDF</h3>
            <p className="text-[13px] text-ink-2 mt-1 truncate">{generating.title}</p>
            <div className="mt-4 h-2 bg-sand rounded-full overflow-hidden">
              <div
                className="h-full bg-teal rounded-full transition-all duration-300"
                style={{
                  width: `${generating.total > 0 ? Math.max(8, (generating.current / generating.total) * 100) : 12}%`,
                }}
              />
            </div>
            <p className="num-tabular text-[12px] font-semibold text-ink-3 mt-2">
              {generating.current === 0
                ? "Loading fonts & paginating A4 sheets…"
                : `Rendering page ${generating.current} of ${generating.total}`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============ PROGRESS RING ============ */
function ProgressRing({ value, size = 44 }: { value: number; size?: number }) {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, value)) / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="ring-track" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="ring-fill"
        />
      </svg>
      <span className="num-tabular absolute text-[11px] font-extrabold text-ink">{value}%</span>
    </div>
  );
}

/* ============ PRESENTATION (fullscreen student) ============ */
function PresentationView({
  step,
  setStep,
  stepDir,
  sub,
  setSub,
  grammarId,
  setGrammarId,
  dialogueId,
  setDialogueId,
  onExit,
  knownVocab,
  setKnownVocab,
  speakingDone,
  setSpeakingDone,
  writingDrafts,
  setWritingDrafts,
  enabled,
}: any) {
  const s = FIRST_LESSON[step];
  return (
    <div className="min-h-dvh flex flex-col bg-paper">
      <div className="sticky top-0 z-10 bg-ink text-white">
        <div className="max-w-5xl mx-auto px-5 py-3 flex items-center gap-3">
          <span className="font-display font-bold text-[16px]">English Studio</span>
          <span className="text-white/45 text-xs hidden sm:inline">
            ← → keys to step · Esc to exit
          </span>
          <div className="ml-auto flex gap-1.5">
            {(
              [
                ["lesson", "Lesson"],
                ["grammar", "Grammar"],
                ["vocab", "Words"],
                ["dialogues", "Talk"],
              ] as const
            ).map(([id, l]) => (
              <button
                type="button"
                key={id}
                onClick={() => {
                  setSub(id);
                  setGrammarId(null);
                  if (id !== "dialogues") setDialogueId(null);
                }}
                className={cn(
                  "pressable rounded-full px-3 py-1.5 text-xs font-bold",
                  sub === id ? "bg-teal text-white" : "bg-white/10 hover:bg-white/20 text-white/85"
                )}
              >
                {l}
              </button>
            ))}
            <button
              type="button"
              onClick={onExit}
              className="pressable inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold"
            >
              <Minimize2 className="w-3.5 h-3.5" /> Exit
            </button>
          </div>
        </div>
        <div className="h-1 bg-white/10">
          <div
            className="h-full bg-teal transition-all duration-300"
            style={{ width: `${((step + 1) / FIRST_LESSON.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex-1 max-w-5xl w-full mx-auto px-5 py-8 flex flex-col">
        {sub === "lesson" && !grammarId ? (
          <div
            className={cn(
              "space-y-6",
              stepDir === "prev" ? "animate-slidePrev" : "animate-slideNext"
            )}
            key={step}
          >
            <div className="bg-ink text-white rounded-[22px] p-8 sm:p-12 relative overflow-hidden shadow-lift">
              <div className="absolute -right-12 -bottom-12 w-56 h-56 rounded-full bg-teal/25 pointer-events-none" />
              <div className="relative">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num-tabular bg-teal text-white text-[11px] font-bold rounded-full px-3 py-1">
                    STEP {s.step} OF {FIRST_LESSON.length}
                  </span>
                  <span className="num-tabular bg-white/10 text-white/85 text-[11px] font-semibold rounded-full px-3 py-1 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {s.time}
                  </span>
                </div>
                <h2 className="font-display text-4xl sm:text-5xl font-bold leading-[1.08] mt-5">
                  {s.title}
                </h2>
                <BidiFa as="p" text={s.titleFa} className="text-white/65 text-lg mt-2 text-right block" />
                <div className="mt-8 space-y-3">
                  {s.show.map((line: string, i: number) => (
                    <div
                      key={i}
                      className="flex items-center gap-4 bg-white/6 border border-white/12 rounded-2xl px-5 py-4"
                    >
                      <span className="num-tabular w-8 h-8 rounded-full bg-amber text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <BidiEn as="p" text={line} className="text-xl sm:text-2xl font-semibold flex-1" />
                      <AudioBtn text={line} variant="glass" size="md" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-cream border border-line rounded-2xl p-6 sm:p-8 shadow-card">
              <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-coral mb-2">
                Your turn
              </p>
              <p dir="ltr" className="text-xl font-semibold leading-relaxed text-ink">
                {s.ask}
              </p>
              <BidiFa
                as="p"
                text="پاسخ را با صدای بلند بگویید. اشتباه کردن اشکالی ندارد."
                className="text-sm text-ink-2 mt-2 text-right block"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep(step - 1)}
                className="pressable inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-6 py-3 font-bold disabled:opacity-35"
              >
                <ChevronLeft className="w-5 h-5" /> Back
              </button>
              <div className="flex gap-1.5">
                {FIRST_LESSON.map((x, i) => (
                  <button
                    type="button"
                    key={x.step}
                    onClick={() => setStep(i)}
                    aria-label={`Go to step ${x.step}`}
                    className={cn(
                      "h-2.5 rounded-full transition-all",
                      i === step ? "w-9 bg-ink" : "w-2.5 bg-line-strong hover:bg-ink-3"
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                disabled={step === FIRST_LESSON.length - 1}
                onClick={() => setStep(step + 1)}
                className="pressable inline-flex items-center gap-1.5 rounded-full bg-teal text-white px-6 py-3 font-bold disabled:opacity-35"
              >
                Next <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full [&>div]:mx-auto">
            <StudentSubContent
            sub={sub}
            grammarId={grammarId}
            setGrammarId={setGrammarId}
            dialogueId={dialogueId}
            setDialogueId={setDialogueId}
            knownVocab={knownVocab}
            setKnownVocab={setKnownVocab}
            speakingDone={speakingDone}
            setSpeakingDone={setSpeakingDone}
            writingDrafts={writingDrafts}
            setWritingDrafts={setWritingDrafts}
            enabled={enabled}
            big
          />
          </div>
        )}
      </div>
    </div>
  );
}

/* ============ STUDENT WORKSPACE WITH SIDEBAR ============ */
const NAV_GROUPS: {
  title: string;
  items: { id: StudentSub; label: string; fa: string; icon: any; count?: number }[];
}[] = [
  {
    title: "Course",
    items: [
      { id: "home", label: "Course Home", fa: "صفحه اصلی", icon: Home },
      { id: "grammar", label: "All Lessons", fa: "همه درس‌ها", icon: Layers, count: ALL_GRAMMAR.length },
      { id: "lesson", label: "Day-1 Intro", fa: "شروع روز اول", icon: Presentation },
    ],
  },
  {
    title: "Study Tools",
    items: [
      { id: "vocab", label: "Vocabulary", fa: "واژگان", icon: BookOpen, count: ALL_VOCAB.length },
      { id: "builder", label: "Sentence Builder", fa: "جمله‌سازی", icon: PenLine },
    ],
  },
  {
    title: "Skills",
    items: [
      { id: "dialogues", label: "Dialogues", fa: "گفتگو", icon: MessageCircle, count: DIALOGUES.length },
      { id: "reading", label: "Reading", fa: "خواندن", icon: FileText, count: READINGS.length },
      { id: "speaking", label: "Speaking", fa: "گفتار", icon: Mic, count: SPEAKING_TASKS.length },
      { id: "writing", label: "Writing", fa: "نوشتن", icon: PenLine, count: WRITING_TASKS.length },
    ],
  },
];

function StudentWorkspace(props: any) {
  const { sub, setSub, setGrammarId, setDialogueId, setGrammarStagePreset, completedSteps, knownVocab, grammarDone, totalProgress } = props;

  const goNav = (id: StudentSub) => {
    setSub(id);
    setGrammarId(null);
    setDialogueId(null);
    if (id !== "grammar" && setGrammarStagePreset) setGrammarStagePreset("all");
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-7 items-start">
      {/* Mobile / Tablet horizontal nav */}
      <nav
        aria-label="Student sections"
        className="lg:hidden w-full flex gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {NAV_GROUPS.flatMap((g) => g.items).map((item) => {
          const Icon = item.icon;
          const active = sub === item.id;
          return (
            <button
              type="button"
              key={item.id}
              aria-current={active ? "page" : undefined}
              onClick={() => goNav(item.id)}
              className={cn(
                "pressable min-h-[40px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold border",
                active
                  ? "bg-teal text-white border-teal"
                  : "bg-cream border-line text-ink-2 hover:text-ink"
              )}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Desktop editorial sidebar */}
      <aside className="hidden lg:flex flex-col w-[238px] shrink-0 sticky top-[84px] gap-4">
        <div className="bg-cream rounded-2xl border border-line/80 shadow-card p-4">
          <div className="flex items-center gap-3 pb-3.5 mb-3 border-b border-line/70">
            <ProgressRing value={totalProgress} size={46} />
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink leading-tight">Course progress</p>
              <p className="num-tabular text-[11px] text-ink-3 mt-0.5">
                {completedSteps.length}/{FIRST_LESSON.length} steps · {knownVocab.length} words
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-ink-3">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = sub === item.id;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        aria-current={active ? "page" : undefined}
                        onClick={() => goNav(item.id)}
                        className={cn(
                          "pressable w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-semibold transition-colors",
                          active
                            ? "bg-teal-soft text-teal-dark"
                            : "text-ink-2 hover:bg-sand/70 hover:text-ink"
                        )}
                      >
                        <Icon
                          className={cn(
                            "w-4 h-4 shrink-0",
                            active ? "text-teal" : "text-ink-3"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                        <span className="ml-auto flex items-center gap-1.5 shrink-0">
                          {item.id === "grammar" && grammarDone.length > 0 ? (
                            <span className="num-tabular text-[10.5px] font-bold text-teal">
                              {grammarDone.length}/{ALL_GRAMMAR.length}
                            </span>
                          ) : item.count !== undefined ? (
                            <span
                              className={cn(
                                "num-tabular text-[10.5px] font-semibold",
                                active ? "text-teal-dark/75" : "text-ink-3"
                              )}
                            >
                              {item.count}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-sand/75 border border-line/60 px-3.5 py-3 text-[11px] text-ink-2 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-ink">
            <Lock className="w-3.5 h-3.5 text-teal shrink-0" />
            <span>Safe to share</span>
          </div>
          <BidiFa
            as="p"
            text="یادداشت‌های خصوصی مدرس در این صفحه نمایش داده نمی‌شوند."
            className="text-[11px] text-ink-3 leading-relaxed block text-right"
          />
        </div>
      </aside>

      {/* Main Student Panel */}
      <div className="flex-1 min-w-0 w-full">
        {sub === "home" ? (
          <StudentHome {...props} />
        ) : (
          <StudentSubContent {...props} />
        )}
      </div>
    </div>
  );
}

function StudentHome({
  setSub,
  setLessonStep,
  setGrammarId,
  setGrammarStagePreset,
  completedSteps,
  knownVocab,
  grammarDone,
  practiceProgress,
  totalProgress,
  onPresent,
  onOpenWindow,
  goPractice,
}: any) {
  const nextStepIdx = FIRST_LESSON.findIndex((s) => !completedSteps.includes(s.step));
  const resumeIdx = nextStepIdx >= 0 ? nextStepIdx : 0;
  const nextLesson = ALL_GRAMMAR.find((g) => !grammarDone.includes(g.id)) ?? ALL_GRAMMAR[0];
  const practicedCount = Object.keys(practiceProgress ?? {}).length;

  return (
    <div className="animate-fadeUp space-y-8">
      {/* Warm Editorial Course Hub Opener */}
      <section className="grid xl:grid-cols-12 gap-7 items-start pb-8 border-b border-line">
        <div className="xl:col-span-7 space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-teal-dark">
            Complete Course · 42 Lessons · Pre-A1 to B1
          </p>
          <h1 className="font-display text-4xl sm:text-[46px] font-bold leading-[1.06] text-ink">
            Your English path,<br />
            <span className="text-teal">step by steady step</span>.
          </h1>
          <p className="text-[15.5px] text-ink-2 leading-[1.7] max-w-[56ch]">
            Designed for adult beginners — start with the Day-1 kickoff or jump directly into any of the 42 lessons across four CEFR stages, with natural Persian support whenever you need it.
          </p>
          <BidiFa
            as="p"
            text="دوره‌ی کامل ۴۲ درس از صفر تا B1 — در هر زمان به هر درسی بروید و پیشرفتتان را ببینید."
            className="text-[14px] text-ink-3 block text-right max-w-[56ch]"
          />

          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setGrammarId(nextLesson.id);
                setSub("grammar");
              }}
              className="pressable min-h-[46px] inline-flex items-center gap-2 bg-teal hover:bg-teal-dark text-white rounded-full px-6 py-2.5 text-[13.5px] font-bold"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {grammarDone.length > 0
                ? `Continue Lesson ${LESSON_NUM(nextLesson.id)}`
                : `Start Lesson ${LESSON_NUM(nextLesson.id)}: ${nextLesson.title}`}
            </button>
            <button
              type="button"
              onClick={() => {
                setGrammarStagePreset("all");
                setGrammarId(null);
                setSub("grammar");
              }}
              className="pressable min-h-[46px] inline-flex items-center gap-2 bg-cream border border-line hover:border-ink text-ink rounded-full px-5 py-2.5 text-[13.5px] font-semibold"
            >
              <Layers className="w-4 h-4 text-teal" /> All 42 lessons
            </button>
            <button
              type="button"
              onClick={() => goPractice(nextLesson.id)}
              className="pressable min-h-[46px] inline-flex items-center gap-2 text-ink-2 hover:text-ink rounded-full px-3 py-2.5 text-[13px] font-semibold"
            >
              <Target className="w-4 h-4" /> Practice
            </button>
          </div>

          {/* Hairline progress summary */}
          <div className="pt-5 mt-2 border-t border-line/80 grid grid-cols-2 sm:grid-cols-4 gap-5">
            <div>
              <p className="num-tabular font-display text-[24px] font-bold text-ink leading-none">
                {grammarDone.length}/{ALL_GRAMMAR.length}
              </p>
              <p className="text-[11.5px] text-ink-3 mt-1">Lessons completed</p>
            </div>
            <div>
              <p className="num-tabular font-display text-[24px] font-bold text-ink leading-none">
                {practicedCount}/{ALL_GRAMMAR.length}
              </p>
              <p className="text-[11.5px] text-ink-3 mt-1">Practice packs done</p>
            </div>
            <div>
              <p className="num-tabular font-display text-[24px] font-bold text-ink leading-none">
                {knownVocab.length}/{ALL_VOCAB.length}
              </p>
              <p className="text-[11.5px] text-ink-3 mt-1">Words mastered</p>
            </div>
            <div>
              <p className="num-tabular font-display text-[24px] font-bold text-teal leading-none">{totalProgress}%</p>
              <p className="text-[11.5px] text-ink-3 mt-1">Overall progress</p>
            </div>
          </div>
        </div>

        {/* Right Column: Day-1 Kickoff Card (compact, never blocks the 42-lesson course) */}
        <div className="xl:col-span-5 bg-cream border border-line rounded-2xl p-5 shadow-subtle space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-amber-dark">
                First-time here?
              </span>
              <h2 className="font-display text-[20px] font-bold text-ink mt-0.5">
                Day-1 Intro Lesson
              </h2>
              <BidiFa text="درس آشنایی روز اول (۱۰ قدم کوتاه)" className="text-[12px] text-ink-3 block text-right mt-0.5" />
            </div>
            <span className="num-tabular text-[11px] font-bold bg-amber-soft text-amber-dark rounded-full px-2.5 py-1 shrink-0">
              {completedSteps.length}/{FIRST_LESSON.length}
            </span>
          </div>
          <p className="text-[13px] text-ink-2 leading-relaxed">
            A calm 72-minute warmup covering greetings, pronouns, and your first TO BE sentences.
          </p>
          <div className="h-1.5 w-full bg-sand rounded-full overflow-hidden">
            <div
              className="h-full w-full bg-amber origin-left rounded-full transition-transform duration-300"
              style={{ transform: `scaleX(${Math.max(0.04, completedSteps.length / FIRST_LESSON.length)})` }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setLessonStep(resumeIdx);
                setSub("lesson");
              }}
              className="pressable min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-ink hover:bg-teal text-white px-4 py-2 text-[12.5px] font-bold"
            >
              {completedSteps.length > 0 ? `Resume Step ${FIRST_LESSON[resumeIdx].step}` : "Open Day-1 Intro"}
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPresent}
              title="Fullscreen presentation"
              className="pressable min-h-[42px] rounded-full bg-sand hover:bg-line text-ink px-3.5 py-2 text-[12.5px] font-bold inline-flex items-center gap-1.5"
            >
              <Presentation className="w-3.5 h-3.5" /> Present
            </button>
            <button
              type="button"
              onClick={onOpenWindow}
              title="Open synced student window"
              className="pressable min-h-[42px] rounded-full border border-line hover:border-ink text-ink-2 px-3 py-2 text-[12px] font-semibold inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Complete 4-Stage CEFR Course Map (ALL 42 lessons discoverable immediately!) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Course roadmap — 4 CEFR stages
            </h2>
            <p className="text-[13.5px] text-ink-2 mt-0.5">
              Choose any stage to explore its lessons, or move straight through from Lesson 1 to 42.
            </p>
          </div>
          <BidiFa text="مسیر کامل از سطح Pre-A1 تا B1" className="text-[12.5px] text-ink-3" />
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {STAGES.map((st, idx) => {
            const stageLessons = ALL_GRAMMAR.filter((g) => STAGE_OF(g.id).id === st.id);
            const doneCount = stageLessons.filter((g) => grammarDone.includes(g.id)).length;
            const ratio = stageLessons.length ? doneCount / stageLessons.length : 0;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setGrammarStagePreset(st.id);
                  setGrammarId(null);
                  setSub("grammar");
                }}
                className="pressable text-left bg-cream border border-line hover:border-line-strong rounded-2xl p-5 flex flex-col h-full shadow-subtle hover:-translate-y-0.5 transition-transform"
                style={{ borderTop: `3px solid ${st.color}` }}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="text-[10.5px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: st.color }}
                  >
                    Part {["I", "II", "III", "IV"][idx]} · {st.cefr}
                  </span>
                  <span className="num-tabular text-[11px] font-bold text-ink-3">
                    {doneCount}/{stageLessons.length}
                  </span>
                </div>
                <h3 className="font-display text-[17.5px] font-bold text-ink leading-snug">
                  {st.title.replace(/^Stage \d+ — /, "")}
                </h3>
                <BidiFa as="p" text={st.titleFa} className="text-[12px] text-ink-3 block text-right mt-0.5" />
                <p className="text-[12.5px] text-ink-2 leading-relaxed mt-2 flex-1">
                  {st.desc}
                </p>
                <div className="mt-4 pt-3 border-t border-line/70 space-y-1.5">
                  <div className="h-1.5 w-full bg-sand rounded-full overflow-hidden">
                    <div
                      className="h-full w-full origin-left rounded-full transition-transform duration-300"
                      style={{ background: st.color, transform: `scaleX(${Math.max(0.02, ratio)})` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-ink-3 num-tabular">{stageLessons.length} lessons</span>
                    <span style={{ color: st.color }} className="inline-flex items-center gap-0.5 font-bold">
                      Open <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Classroom Survival Phrases (CEFR Pre-A1 adult absolute beginner essentials) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-teal" /> Survival phrases for day one
            </h2>
            <p className="text-[13.5px] text-ink-2 mt-0.5">
              Keep these handy whenever English feels fast — asking clearly is a real speaking skill.
            </p>
          </div>
          <BidiFa text="عبارت‌های نجات‌بخش کلاس" className="text-[12.5px] text-ink-3" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-0 border-t border-line">
          {SURVIVAL_PHRASES.map((sp) => (
            <div
              key={sp.en}
              className="py-3.5 border-b border-line/75 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p dir="ltr" className="font-bold text-[14.5px] text-ink leading-snug">
                  {sp.en}
                </p>
                <BidiFa as="p" text={sp.fa} className="text-[12.5px] text-teal-dark block text-right mt-0.5" />
                <p className="text-[11px] text-ink-3 mt-0.5">{sp.when}</p>
              </div>
              <AudioBtn text={sp.en} variant="light" size="sm" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StudentSubContent({
  sub,
  lessonStep,
  setLessonStep,
  stepDir,
  grammarId,
  setGrammarId,
  dialogueId,
  setDialogueId,
  knownVocab,
  setKnownVocab,
  grammarDone,
  setGrammarDone,
  completedSteps,
  setCompletedSteps,
  speakingDone,
  setSpeakingDone,
  writingDrafts,
  setWritingDrafts,
  enabled,
  big,
  goPractice,
  setSub,
  grammarStagePreset,
  practiceProgress,
}: any) {
  if (sub === "lesson") {
    const s = FIRST_LESSON[lessonStep];
    const done = completedSteps?.includes(s.step);
    return (
      <div className="animate-fadeUp space-y-5 max-w-4xl">
        {/* Progress bar */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-sand rounded-full overflow-hidden">
            <div
              className="h-full bg-teal rounded-full transition-all duration-300"
              style={{ width: `${((lessonStep + 1) / FIRST_LESSON.length) * 100}%` }}
            />
          </div>
          <span className="num-tabular text-xs font-bold text-ink-2 shrink-0">
            Step {lessonStep + 1} of {FIRST_LESSON.length}
          </span>
        </div>

        {/* Focused Lesson Slide with directional motion */}
        <div
          key={lessonStep}
          className={cn(
            "bg-ink text-white rounded-[20px] p-6 sm:p-9 relative overflow-hidden shadow-lift",
            stepDir === "prev" ? "animate-slidePrev" : "animate-slideNext"
          )}
        >
          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-teal/22 pointer-events-none" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="num-tabular bg-teal text-white text-[11px] font-bold rounded-full px-3 py-1">
                  STEP {s.step}
                </span>
                <span className="num-tabular bg-white/12 text-white/85 text-[11px] font-semibold rounded-full px-3 py-1 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {s.time}
                </span>
              </div>
              <BidiFa text={s.titleFa} className="text-white/65 text-[13px] font-medium" />
            </div>

            <h2 className={cn("font-display font-bold leading-tight mt-4", big ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl")}>
              {s.title}
            </h2>

            <div className="mt-6 space-y-2.5">
              {s.show.map((line: string, i: number) => (
                <div
                  key={i}
                  className="flex items-center gap-3.5 bg-white/7 border border-white/12 rounded-xl px-4 py-3.5"
                >
                  <span className="num-tabular w-7 h-7 rounded-full bg-amber text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <BidiEn
                    as="p"
                    text={line}
                    className={cn("font-semibold flex-1 leading-snug", big ? "text-2xl" : "text-[16px] sm:text-[17.5px]")}
                  />
                  <AudioBtn text={line} variant="glass" size="sm" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Prompt Card */}
        <div className="bg-cream border border-line/80 rounded-2xl p-6 shadow-card">
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-coral mb-2 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" /> Your turn
          </p>
          <p dir="ltr" className="text-[16.5px] font-semibold leading-relaxed text-ink">
            {s.ask}
          </p>
          <BidiFa
            as="p"
            text="پاسخ را با صدای بلند بگویید. اشتباه کردن اشکالی ندارد."
            className="text-[13.5px] text-ink-2 mt-2 block text-right"
          />
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={lessonStep === 0}
            onClick={() => setLessonStep(lessonStep - 1)}
            className="pressable inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-5 py-2.5 text-[13.5px] font-bold disabled:opacity-35 hover:border-ink"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          {setCompletedSteps && (
            <button
              type="button"
              onClick={() =>
                setCompletedSteps(
                  done
                    ? completedSteps.filter((x: number) => x !== s.step)
                    : [...completedSteps, s.step]
                )
              }
              className={cn(
                "pressable inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13.5px] font-bold border",
                done
                  ? "bg-teal-soft text-teal-dark border-teal/30"
                  : "bg-cream border-line text-ink hover:border-teal"
              )}
            >
              {done ? <CheckCircle2 className="w-4 h-4 text-teal" /> : <Check className="w-4 h-4" />}
              {done ? "Completed" : "Mark complete"}
            </button>
          )}
          <button
            type="button"
            disabled={lessonStep === FIRST_LESSON.length - 1}
            onClick={() => setLessonStep(lessonStep + 1)}
            className="pressable ml-auto inline-flex items-center gap-1.5 rounded-full bg-ink hover:bg-teal text-white px-6 py-2.5 text-[13.5px] font-bold disabled:opacity-35"
          >
            Next step <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Never trap the student on Step 10 — link directly to the full 42-lesson course! */}
        {lessonStep === FIRST_LESSON.length - 1 && setSub && (
          <div className="bg-teal-soft border border-teal/25 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 animate-fadeUp">
            <div>
              <p className="font-display text-[19px] font-bold text-teal-dark">
                Day-1 Intro complete — ready for the full course?
              </p>
              <BidiFa
                as="p"
                text="شروع عالی بود! حالا می‌توانید تمام ۴۲ درس دوره را از Pre-A1 تا B1 ادامه دهید."
                className="text-[13px] text-teal-dark/85 block text-right mt-0.5"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setGrammarId(null);
                  setSub("grammar");
                }}
                className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-teal-dark text-white px-5 py-2 text-[13px] font-bold"
              >
                Explore all 42 lessons <ChevronRight className="w-4 h-4" />
              </button>
              {goPractice && (
                <button
                  type="button"
                  onClick={() => goPractice("g13")}
                  className="pressable min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-cream border border-teal/30 hover:border-teal text-ink px-4 py-2 text-[13px] font-bold"
                >
                  Practice Lesson 1
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step dots */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {FIRST_LESSON.map((x, i) => (
            <button
              type="button"
              key={x.step}
              onClick={() => setLessonStep(i)}
              title={`Step ${x.step}: ${x.title}`}
              aria-label={`Step ${x.step}: ${x.title}`}
              className={cn(
                "h-2.5 rounded-full transition-all",
                i === lessonStep
                  ? "w-8 bg-ink"
                  : completedSteps?.includes(x.step)
                  ? "w-2.5 bg-teal"
                  : "w-2.5 bg-line-strong hover:bg-ink-3"
              )}
            />
          ))}
        </div>
      </div>
    );
  }

  if (sub === "grammar")
    return (
      <StudentGrammar
        grammarId={grammarId}
        setGrammarId={setGrammarId}
        grammarDone={grammarDone}
        setGrammarDone={setGrammarDone}
        goPractice={goPractice}
        initialStage={grammarStagePreset}
        practiceProgress={practiceProgress}
      />
    );
  if (sub === "vocab")
    return <StudentVocab knownVocab={knownVocab} setKnownVocab={setKnownVocab} />;
  if (sub === "builder")
    return enabled?.builder === false ? (
      <LockedCard title="Sentence Builder is paused by your teacher" />
    ) : (
      <BuilderInner />
    );
  if (sub === "dialogues")
    return <StudentDialogues dialogueId={dialogueId} setDialogueId={setDialogueId} />;
  if (sub === "reading") return <StudentReading />;
  if (sub === "speaking")
    return <StudentSpeaking speakingDone={speakingDone} setSpeakingDone={setSpeakingDone} />;
  if (sub === "writing")
    return <StudentWriting writingDrafts={writingDrafts} setWritingDrafts={setWritingDrafts} />;
  return null;
}

function LockedCard({ title }: { title: string }) {
  return (
    <div className="max-w-md mx-auto text-center bg-cream border border-line rounded-2xl p-10 shadow-card animate-fadeUp">
      <div className="w-12 h-12 rounded-2xl bg-amber-soft text-amber mx-auto flex items-center justify-center mb-3">
        <Lock className="w-6 h-6" />
      </div>
      <p className="font-bold text-ink">{title}</p>
      <BidiFa
        as="p"
        text="معلم شما این بخش را موقتاً متوقف کرده است."
        className="text-sm text-ink-2 mt-1.5 block text-center"
      />
    </div>
  );
}

/* ============ GRAMMAR ============ */
function StudentGrammar({
  grammarId,
  setGrammarId,
  grammarDone,
  setGrammarDone,
  goPractice,
  initialStage = "all",
  practiceProgress = {},
}: any) {
  const [stageFilter, setStageFilter] = useState(initialStage || "all");
  const [statusFilter, setStatusFilter] = useState<"all" | "todo" | "progress" | "done">("all");
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (initialStage) setStageFilter(initialStage);
  }, [initialStage]);
  const g = ALL_GRAMMAR.find((x) => x.id === grammarId);

  if (g) {
    const done = grammarDone?.includes(g.id);
    const idx = ALL_GRAMMAR.findIndex((x) => x.id === g.id);
    const prev = ALL_GRAMMAR[idx - 1];
    const next = ALL_GRAMMAR[idx + 1];

    return (
      <GrammarSlideDeck
        lesson={g}
        totalLessons={ALL_GRAMMAR.length}
        prevLesson={prev}
        nextLesson={next}
        done={Boolean(done)}
        onToggleDone={() => {
          if (!setGrammarDone) return;
          setGrammarDone(
            done
              ? grammarDone.filter((x: string) => x !== g.id)
              : [...grammarDone, g.id]
          );
        }}
        onBack={() => setGrammarId(null)}
        onSelectLesson={(id) => setGrammarId(id)}
        onPractice={goPractice}
      />
    );
  }

  const list = ALL_GRAMMAR.filter((x) => {
    const matchStage = stageFilter === "all" || STAGE_OF(x.id).id === stageFilter;
    const isDone = grammarDone?.includes(x.id);
    const isInProgress = !isDone && Boolean(practiceProgress?.[x.id]);
    const matchStatus =
      statusFilter === "all" ||
      (statusFilter === "done"
        ? isDone
        : statusFilter === "progress"
        ? isInProgress
        : !isDone && !isInProgress);
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      x.title.toLowerCase().includes(q) ||
      x.titleFa.includes(query.trim()) ||
      x.goal.toLowerCase().includes(q);
    return matchStage && matchStatus && matchQ;
  });

  return (
    <div className="animate-fadeUp space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h2 className="font-display text-3xl font-bold text-ink">
            All Lessons — {ALL_GRAMMAR.length} units
          </h2>
          <p className="text-[14px] text-ink-2 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>Four CEFR stages, Pre-A1 to B1.</span>
            <BidiFa text="هر درس یک مفهوم، قدم‌به‌قدم." className="text-[13.5px] text-ink-3" />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-sand/80 rounded-full p-0.5 text-[11.5px] font-bold">
            {(
              [
                ["all", "All"],
                ["todo", "Not started"],
                ["progress", "In progress"],
                ["done", "Done"],
              ] as const
            ).map(([id, label]) => (
              <button
                type="button"
                key={id}
                onClick={() => setStatusFilter(id)}
                className={cn(
                  "pressable rounded-full px-3 py-1",
                  statusFilter === id ? "bg-cream text-ink shadow-subtle" : "text-ink-2 hover:text-ink"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
            <input
              dir="auto"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search grammar topics…"
              className="w-full rounded-full border border-line bg-cream pl-9 pr-8 py-1.5 text-[13px] text-ink placeholder:text-ink-3"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full hover:bg-sand flex items-center justify-center text-ink-3"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Clean Editorial Stage Tabs (replaces 4 heavy boxed cards) */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {STAGES.map((st) => {
          const count = ALL_GRAMMAR.filter((x) => STAGE_OF(x.id).id === st.id).length;
          const doneN = ALL_GRAMMAR.filter(
            (x) => STAGE_OF(x.id).id === st.id && grammarDone?.includes(x.id)
          ).length;
          const active = stageFilter === st.id;
          return (
            <button
              type="button"
              key={st.id}
              onClick={() => setStageFilter(active ? "all" : st.id)}
              className={cn(
                "pressable text-left px-4 py-3.5 rounded-xl flex flex-col h-full border-b-[3px] transition-colors",
                active ? "bg-ink text-white border-amber" : "bg-cream/65 hover:bg-cream text-ink border-line"
              )}
              style={active ? undefined : { borderBottomColor: st.color + "88" }}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className="text-[10.5px] font-bold tracking-wide"
                  style={{ color: active ? "#E6B664" : st.color }}
                >
                  {st.cefr}
                </span>
                <span className={cn("num-tabular text-[11px] font-bold", active ? "text-[#73C7B5]" : "text-teal")}>
                  {doneN}/{count} done
                </span>
              </div>
              <p className="font-bold text-[14px] leading-snug">{st.title}</p>
              <BidiFa
                as="p"
                text={st.titleFa}
                className={cn("text-[11.5px] block text-right mt-0.5", active ? "text-white/65" : "text-ink-3")}
              />
            </button>
          );
        })}
      </div>

      {/* Editorial Hairline 2-Column Lesson Index (far calmer than 42 identical boxed cards) */}
      {list.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-x-8 border-t border-line stagger">
          {list.map((x) => {
            const done = grammarDone?.includes(x.id);
            const inProg = !done && Boolean(practiceProgress?.[x.id]);
            const st = STAGE_OF(x.id);
            const lessonNumber = LESSON_NUM(x.id);
            const hasTable = !!GRAMMAR_TABLES[x.id];
            return (
              <button
                type="button"
                key={x.id}
                onClick={() => setGrammarId(x.id)}
                className="pressable text-left py-4 px-2 -mx-2 border-b border-line/75 hover:bg-sand/45 rounded-lg group flex items-start gap-3.5"
              >
                <span
                  className={cn(
                    "num-tabular w-8 h-8 rounded-full flex items-center justify-center font-bold text-[12.5px] shrink-0 mt-0.5",
                    done ? "bg-teal text-white" : inProg ? "bg-amber-soft text-amber-dark border border-amber/30" : "bg-sand text-ink"
                  )}
                >
                  {done ? <Check className="w-4 h-4" /> : lessonNumber}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-[15px] text-ink leading-snug truncate">{x.title}</h3>
                    <span className="num-tabular text-[10.5px] font-bold shrink-0" style={{ color: st.color }}>
                      {x.level} · {x.time}
                    </span>
                  </div>
                  <BidiFa as="p" text={x.titleFa} className="text-[12.5px] text-ink-3 block text-right mt-0.5" />
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <p className="text-[12.5px] text-ink-2 truncate">{x.goal}</p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {inProg && (
                        <span className="text-[10px] font-bold text-amber-dark bg-amber-soft rounded-full px-2 py-0.5">
                          In progress
                        </span>
                      )}
                      {hasTable && (
                        <span className="text-[10px] font-bold text-teal-dark bg-teal-soft rounded-full px-2 py-0.5">
                          Table
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-3 group-hover:text-teal group-hover:translate-x-0.5 transition-all shrink-0 mt-2" />
              </button>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No grammar lessons match your filter"
          fa="درسی با این جستجو پیدا نشد."
          onReset={() => {
            setQuery("");
            setStageFilter("all");
            setStatusFilter("all");
          }}
        />
      )}
    </div>
  );
}

/* ============ VOCABULARY ============ */
function StudentVocab({ knownVocab, setKnownVocab }: any) {
  const cats = useMemo(() => ["All", ...Array.from(new Set(ALL_VOCAB.map((v) => v.cat)))], []);
  const [cat, setCat] = useState("All");
  const [reviewMode, setReviewMode] = useState<"all" | "learning" | "known">("all");
  const [q, setQ] = useState("");
  const [flipped, setFlipped] = useState<string | null>(null);

  const filtered = ALL_VOCAB.filter((v) => {
    const isKnown = knownVocab.includes(v.id);
    const matchMode = reviewMode === "all" || (reviewMode === "known" ? isKnown : !isKnown);
    return (
      matchMode &&
      (cat === "All" || v.cat === cat) &&
      (v.en.toLowerCase().includes(q.toLowerCase()) ||
        v.fa.includes(q) ||
        v.ex.toLowerCase().includes(q.toLowerCase()))
    );
  });

  const toggle = (id: string) =>
    setKnownVocab(
      knownVocab.includes(id) ? knownVocab.filter((x: string) => x !== id) : [...knownVocab, id]
    );

  const pct = Math.round((knownVocab.length / ALL_VOCAB.length) * 100);

  return (
    <div className="animate-fadeUp space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-ink">
            Vocabulary — {ALL_VOCAB.length} words
          </h2>
          <p className="text-[14px] text-ink-2 mt-1 flex flex-wrap items-center gap-x-2">
            <span>Tap a card to flip and hear it.</span>
            <BidiFa text="برای دیدن معنی روی کارت بزنید." className="text-[13.5px] text-ink-3" />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex bg-sand/85 rounded-full p-0.5 text-[11.5px] font-bold">
            {(
              [
                ["all", "All"],
                ["learning", "Review"],
                ["known", "Known"],
              ] as const
            ).map(([id, label]) => (
              <button
                type="button"
                key={id}
                onClick={() => setReviewMode(id)}
                className={cn(
                  "pressable rounded-full px-3 py-1",
                  reviewMode === id ? "bg-cream text-ink shadow-subtle" : "text-ink-2 hover:text-ink"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2.5 bg-cream border border-line/80 rounded-full px-3.5 py-1.5">
            <div className="w-20 h-1.5 bg-sand rounded-full overflow-hidden">
              <div className="h-full bg-teal rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
            <span className="num-tabular text-[11.5px] font-bold text-ink">
              {knownVocab.length}/{ALL_VOCAB.length}
            </span>
          </div>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-wrap gap-1.5 items-center">
        {cats.map((c) => {
          const count = c === "All" ? ALL_VOCAB.length : ALL_VOCAB.filter((v) => v.cat === c).length;
          return (
            <button
              type="button"
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "pressable rounded-full px-3 py-1.5 text-[12px] font-bold border inline-flex items-center gap-1.5",
                cat === c
                  ? "bg-ink text-white border-ink"
                  : "bg-cream border-line text-ink-2 hover:border-ink-3 hover:text-ink"
              )}
            >
              <span>{c}</span>
              <span className={cn("num-tabular text-[10.5px]", cat === c ? "text-white/60" : "text-ink-3")}>
                {count}
              </span>
            </button>
          );
        })}
        <div className="relative ml-auto w-full sm:w-52 mt-1 sm:mt-0">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
          <input
            dir="auto"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search words…"
            className="w-full rounded-full border border-line bg-cream pl-9 pr-8 py-1.5 text-[13px] text-ink placeholder:text-ink-3"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Flip Card Grid (taller min-h so Persian meaning + example never clip) */}
      {filtered.length > 0 ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 stagger">
          {filtered.map((v) => {
            const isKnown = knownVocab.includes(v.id);
            const f = flipped === v.id;
            return (
              <div key={v.id} className="flip-scene h-[232px]">
                <div className={cn("flip-inner relative w-full h-full", f && "flipped")}>
                  {/* Front */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setFlipped(f ? null : v.id)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setFlipped(f ? null : v.id))}
                    className={cn(
                      "flip-face absolute inset-0 bg-cream border rounded-2xl p-5 flex flex-col cursor-pointer shadow-card hover:shadow-lift transition-all",
                      isKnown ? "border-teal/45" : "border-line/80 hover:border-teal/40"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[28px] leading-none" aria-hidden="true">
                        {v.emoji}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-ink-3 bg-sand rounded-full px-2.5 py-0.5 h-fit">
                        {v.cat}
                      </span>
                    </div>
                    <p dir="ltr" className="font-display text-[23px] font-bold text-ink mt-3 leading-tight">
                      {v.en}
                    </p>
                    <p dir="ltr" className="text-[12.5px] text-ink-3 font-medium mt-0.5">
                      {v.ipa}
                    </p>
                    <div className="mt-auto flex justify-between items-center pt-2">
                      <span className="text-[11.5px] font-semibold text-teal inline-flex items-center gap-1">
                        {isKnown && <Check className="w-3.5 h-3.5" />}
                        {isKnown ? "Known · Tap to flip" : "Tap to flip ↻"}
                      </span>
                      <AudioBtn text={v.en} variant="light" size="sm" />
                    </div>
                  </div>

                  {/* Back */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setFlipped(null)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setFlipped(null))}
                    className="flip-face flip-back absolute inset-0 bg-ink text-white rounded-2xl p-5 flex flex-col cursor-pointer shadow-lift"
                  >
                    <BidiFa
                      as="p"
                      text={v.fa}
                      className="text-[20px] font-bold text-[#E6B664] leading-snug text-right block"
                    />
                    <p dir="ltr" className="text-[13px] text-white/88 mt-2.5 leading-snug">
                      &ldquo;{v.ex}&rdquo;
                    </p>
                    <BidiFa
                      as="p"
                      text={v.exFa}
                      className="text-[12px] text-white/62 mt-1 leading-relaxed text-right block"
                    />
                    <div className="mt-auto flex justify-between items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(v.id);
                        }}
                        className={cn(
                          "pressable inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold",
                          isKnown
                            ? "bg-teal text-white"
                            : "bg-white/12 text-white hover:bg-white/22"
                        )}
                      >
                        <Heart className={cn("w-3 h-3", isKnown && "fill-current")} />
                        {isKnown ? "Known" : "I know this"}
                      </button>
                      <AudioBtn text={v.ex} variant="glass" size="sm" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No vocabulary words match"
          fa="واژه‌ای با این فیلتر پیدا نشد."
          onReset={() => {
            setCat("All");
            setQ("");
          }}
        />
      )}
    </div>
  );
}

/* ============ DIALOGUES ============ */
function StudentDialogues({ dialogueId, setDialogueId }: any) {
  const d = DIALOGUES.find((x) => x.id === dialogueId);
  const [ans, setAns] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);

  // Reset answers whenever dialogue changes
  useEffect(() => {
    setAns({});
    setChecked(false);
  }, [dialogueId]);

  if (d) {
    const blanks = d.lines.map((l, i) => ({ ...l, i })).filter((l) => l.blank);
    const allFilled = blanks.every((b) => !!ans[b.i]);
    const correct = blanks.every((b) => ans[b.i] === b.options?.[0]);

    return (
      <div className="animate-fadeUp space-y-5 max-w-3xl">
        <button
          type="button"
          onClick={() => setDialogueId(null)}
          className="pressable inline-flex items-center gap-1 text-[13px] font-bold text-ink-2 hover:text-ink"
        >
          <ChevronLeft className="w-4 h-4" /> All dialogues
        </button>

        <div className="bg-cream border border-line/80 rounded-2xl p-6 shadow-card">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[10.5px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5">
              {d.level}
            </span>
            <span className="num-tabular text-[11px] font-semibold text-ink-3">
              {d.lines.length} lines · {blanks.length} prompts
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">{d.title}</h2>
            <BidiFa text={d.titleFa} className="text-[15px] text-ink-2 font-medium" />
          </div>
          <div className="mt-3 pt-3 border-t border-line/70 grid sm:grid-cols-2 gap-2 text-[13px]">
            <p dir="ltr" className="text-ink-2">{d.tip}</p>
            <BidiFa as="p" text={d.tipFa} className="text-[12.5px] text-ink-3 block text-right" />
          </div>
        </div>

        <div className="bg-cream border border-line/80 rounded-2xl p-5 sm:p-7 space-y-4 shadow-card">
          {d.lines.map((line, i) => {
            const isA = line.who === "A" || line.who === "You" || line.who === "Customer";
            return (
              <div key={i} className={cn("flex gap-3 items-start", !isA && "flex-row-reverse")}>
                <span
                  className={cn(
                    "w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 tracking-wide",
                    isA ? "bg-teal text-white" : "bg-ink text-white"
                  )}
                >
                  {line.who.slice(0, 2).toUpperCase()}
                </span>
                <div
                  className={cn(
                    "max-w-[84%] rounded-2xl px-4 py-3",
                    isA ? "bg-teal-soft rounded-tl-md" : "bg-sand rounded-tr-md"
                  )}
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-3 mb-1">
                    {line.who}
                  </p>
                  {line.blank ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {line.options?.map((o) => (
                          <button
                            type="button"
                            key={o}
                            onClick={() => {
                              setAns({ ...ans, [i]: o });
                              setChecked(false);
                            }}
                            dir="ltr"
                            className={cn(
                              "pressable rounded-full border px-3 py-1.5 text-[12.5px] font-semibold",
                              ans[i] === o
                                ? "bg-ink text-white border-ink"
                                : "bg-cream border-line hover:border-teal text-ink"
                            )}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                      {checked && ans[i] && (
                        <p
                          dir="ltr"
                          className={cn(
                            "text-xs font-bold",
                            ans[i] === line.options?.[0] ? "text-teal-dark" : "text-coral-dark"
                          )}
                        >
                          {ans[i] === line.options?.[0]
                            ? "Correct response."
                            : `Suggested: "${line.options?.[0]}"`}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p dir="ltr" className="text-[14.5px] font-semibold leading-relaxed text-ink">
                      {line.en}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <Reveal>
                        <BidiFa as="p" text={line.fa} className="text-[12.5px] text-ink-2 mt-1 block text-right" />
                      </Reveal>
                    </div>
                    {!line.blank && <AudioBtn text={line.en} variant="light" size="sm" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {blanks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-cream border border-line/70 rounded-2xl px-5 py-4 shadow-card">
            <div className="text-[13.5px]">
              {checked ? (
                <span className={cn("font-bold", correct ? "text-teal-dark" : "text-coral-dark")}>
                  {correct ? "All lines match naturally. Try reading it aloud." : "Review the highlighted suggestions above."}
                </span>
              ) : (
                <span className="text-ink-2">
                  Pick the best reply for each missing line ({Object.keys(ans).length}/{blanks.length} chosen).
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {checked && (
                <button
                  type="button"
                  onClick={() => {
                    setAns({});
                    setChecked(false);
                  }}
                  className="pressable inline-flex items-center gap-1 text-xs font-bold text-ink-2 hover:text-ink px-3 py-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              )}
              <button
                type="button"
                disabled={!allFilled}
                onClick={() => setChecked(true)}
                className="pressable rounded-full bg-teal hover:bg-teal-dark text-white px-5 py-2 text-[13.5px] font-bold disabled:opacity-40"
              >
                Check dialogue
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="animate-fadeUp space-y-5">
      <div>
        <h2 className="font-display text-3xl font-bold text-ink">Dialogues</h2>
        <p className="text-[14px] text-ink-2 mt-1">
          Read aloud together, fill the missing replies, then swap roles.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
        {DIALOGUES.map((dlg) => (
          <button
            type="button"
            key={dlg.id}
            onClick={() => setDialogueId(dlg.id)}
            className="pressable text-left bg-cream border border-line/70 rounded-2xl p-5 shadow-card hover:shadow-lift group flex flex-col h-full"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="w-9 h-9 rounded-xl bg-teal-soft text-teal flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
              <span className="text-[10.5px] font-bold bg-sand text-ink-2 rounded-full px-2.5 py-0.5">
                {dlg.level}
              </span>
            </div>
            <h3 className="font-bold text-[15.5px] text-ink">{dlg.title}</h3>
            <BidiFa as="p" text={dlg.titleFa} className="text-[12.5px] text-ink-3 block text-right mt-0.5" />
            <p className="text-[12.5px] text-ink-2 mt-2 line-clamp-2 leading-relaxed">{dlg.tip}</p>
            <span className="mt-auto pt-3.5 inline-flex items-center gap-1 text-[12px] font-bold text-teal">
              Open dialogue <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============ READING ============ */
function StudentReading() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [largeText, setLargeText] = useState(false);
  const r = READINGS.find((x) => x.id === openId);
  if (r) {
    return (
      <div className="animate-fadeUp space-y-5 max-w-3xl">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOpenId(null)}
            className="pressable inline-flex items-center gap-1 text-[13px] font-bold text-ink-2 hover:text-ink"
          >
            <ChevronLeft className="w-4 h-4" /> All reading texts
          </button>
          <button
            type="button"
            onClick={() => setLargeText(!largeText)}
            className="pressable text-[11.5px] font-bold rounded-full border border-line bg-cream px-3 py-1 text-ink-2 hover:text-ink"
          >
            Text: {largeText ? "Large" : "Comfort"}
          </button>
        </div>

        <article className="bg-cream border border-line/80 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="num-tabular text-[11px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5">
              {r.level} · {r.words} words
            </span>
            <AudioBtn text={r.text} variant="light" size="sm" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">{r.title}</h2>
            <BidiFa text={r.titleFa} className="text-[15px] text-ink-2 font-medium" />
          </div>
          <p
            dir="ltr"
            className={cn(
              "leading-[1.9] text-ink max-w-[64ch] transition-all",
              largeText ? "text-[19px]" : "text-[15.5px]"
            )}
          >
            {r.text}
          </p>
          <Reveal>
            <div className="mt-4 bg-paper border-r-4 border-teal rounded-l-xl px-5 py-4">
              <BidiFa as="p" text={r.textFa} className="text-[14px] text-ink-2 block text-right" />
            </div>
          </Reveal>
          <div className="mt-5 pt-4 border-t border-line/70 flex flex-wrap gap-2">
            {r.vocab.map((v) => (
              <span
                key={v.w}
                className="inline-flex items-center gap-1.5 bg-sand/80 rounded-full px-3 py-1 text-[12px]"
              >
                <strong dir="ltr" className="text-ink">{v.w}</strong>
                <span className="text-ink-3">—</span>
                <bdi dir="rtl" lang="fa" className="font-fa text-ink-2">
                  {v.fa}
                </bdi>
              </span>
            ))}
          </div>
        </article>

        <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-3">
          Comprehension check
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          {r.questions.map((q, i) => (
            <MCQ
              key={i}
              question={q.q}
              options={q.options}
              answer={q.answer}
              explain={q.explain}
              explainFa={q.explainFa}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fadeUp space-y-5">
      <div>
        <h2 className="font-display text-3xl font-bold text-ink">Reading</h2>
        <p className="text-[14px] text-ink-2 mt-1">
          Graded short texts with key vocabulary and comprehension checks.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4 stagger">
        {READINGS.map((x) => (
          <button
            type="button"
            key={x.id}
            onClick={() => setOpenId(x.id)}
            className="pressable text-left bg-cream border border-line/70 rounded-2xl p-6 shadow-card hover:shadow-lift group flex flex-col h-full"
          >
            <span className="num-tabular text-[10.5px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5 self-start">
              {x.level} · {x.words} words
            </span>
            <h3 className="font-display text-xl font-bold text-ink mt-3">{x.title}</h3>
            <BidiFa as="p" text={x.titleFa} className="text-[13px] text-ink-3 block text-right mt-0.5" />
            <p dir="ltr" className="text-[13.5px] text-ink-2 mt-2.5 leading-relaxed line-clamp-3">
              {x.text}
            </p>
            <span className="mt-auto pt-4 inline-flex items-center gap-1 text-[12px] font-bold text-teal">
              Read &amp; answer <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============ SPEAKING ============ */
function StudentSpeaking({ speakingDone, setSpeakingDone }: any) {
  const [active, setActive] = useState<string | null>(null);
  const t = SPEAKING_TASKS.find((x) => x.id === active);

  if (t) {
    const isDone = speakingDone.includes(t.id);
    return (
      <div className="animate-fadeUp space-y-5 max-w-3xl">
        <button
          type="button"
          onClick={() => setActive(null)}
          className="pressable inline-flex items-center gap-1 text-[13px] font-bold text-ink-2 hover:text-ink"
        >
          <ChevronLeft className="w-4 h-4" /> All speaking tasks
        </button>

        <div className="bg-cream border border-line/80 rounded-2xl p-6 sm:p-8 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5">
              {t.level}
            </span>
            {isDone && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-dark">
                <CheckCircle2 className="w-4 h-4" /> Practiced
              </span>
            )}
          </div>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">{t.title}</h2>
            <BidiFa as="p" text={t.titleFa} className="text-[14.5px] text-ink-3 block text-right mt-0.5" />
          </div>
          <p dir="ltr" className="text-[16px] text-ink font-medium leading-relaxed">
            {t.prompt}
          </p>
          <div className="bg-paper border-r-4 border-teal rounded-l-xl px-4 py-3">
            <BidiFa as="p" text={t.promptFa} className="text-[14px] text-ink-2 block text-right" />
          </div>
          <div className="bg-teal-soft/75 border border-teal/15 rounded-xl p-4 space-y-1.5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-teal-dark">
              Sentence starter
            </p>
            <p dir="ltr" className="font-semibold text-[15px] text-ink">
              {t.starter}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12.5px] text-ink-2">
              <span dir="ltr">{t.tip}</span>
              <BidiFa text={t.tipFa} className="text-[12px] text-ink-3" />
            </div>
          </div>
        </div>

        <div className="bg-cream border border-line/80 rounded-2xl p-6 shadow-card">
          <p className="font-bold text-ink mb-1.5">Speak aloud three times</p>
          <p className="text-[13.5px] text-ink-2 leading-relaxed">
            Focus on clear verbs, natural word order, and using the starter sentence without reading every word.
          </p>
          <button
            type="button"
            onClick={() =>
              setSpeakingDone(
                isDone ? speakingDone.filter((x: string) => x !== t.id) : [...speakingDone, t.id]
              )
            }
            className={cn(
              "pressable mt-4 rounded-full px-5 py-2.5 text-[13.5px] font-bold inline-flex items-center gap-1.5",
              isDone
                ? "bg-teal-soft text-teal-dark border border-teal/30"
                : "bg-teal text-white hover:bg-teal-dark"
            )}
          >
            {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            {isDone ? "Practiced" : "Mark as practiced"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fadeUp space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-ink">Speaking</h2>
          <p className="text-[14px] text-ink-2 mt-1">
            Guided prompts with sentence starters to build speaking confidence.
          </p>
        </div>
        <span className="num-tabular text-xs font-bold text-teal bg-teal-soft rounded-full px-3 py-1">
          {speakingDone.length}/{SPEAKING_TASKS.length} practiced
        </span>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
        {SPEAKING_TASKS.map((x) => {
          const isDone = speakingDone.includes(x.id);
          return (
            <button
              type="button"
              key={x.id}
              onClick={() => setActive(x.id)}
              className="pressable text-left bg-cream border border-line/70 rounded-2xl p-5 shadow-card hover:shadow-lift group flex flex-col h-full"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10.5px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5">
                  {x.level}
                </span>
                {isDone && (
                  <span className="w-6 h-6 rounded-full bg-teal text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
              <h3 className="font-bold text-[15.5px] text-ink">{x.title}</h3>
              <BidiFa as="p" text={x.titleFa} className="text-[12.5px] text-ink-3 block text-right mt-0.5" />
              <p className="text-[12.5px] text-ink-2 mt-2 leading-relaxed line-clamp-2">{x.prompt}</p>
              <span className="mt-auto pt-3.5 inline-flex items-center gap-1 text-[12px] font-bold text-teal">
                Start speaking <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============ WRITING (persisted per task) ============ */
function StudentWriting({ writingDrafts, setWritingDrafts }: any) {
  const [active, setActive] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const t = WRITING_TASKS.find((x) => x.id === active);

  if (t) {
    const text = writingDrafts[t.id] ?? "";
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return (
      <div className="animate-fadeUp space-y-5 max-w-3xl">
        <button
          type="button"
          onClick={() => {
            setActive(null);
            setSavedNotice(false);
          }}
          className="pressable inline-flex items-center gap-1 text-[13px] font-bold text-ink-2 hover:text-ink"
        >
          <ChevronLeft className="w-4 h-4" /> All writing tasks
        </button>

        <div className="bg-cream border border-line/80 rounded-2xl p-6 shadow-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="num-tabular text-[10.5px] font-bold bg-amber-soft text-amber-dark rounded-full px-2.5 py-0.5">
              {t.level} · {t.words} words
            </span>
            {text.trim() && (
              <span className="text-[11px] font-bold text-teal-dark inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Draft saved locally
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">{t.title}</h2>
          <BidiFa as="p" text={t.titleFa} className="text-[14.5px] text-ink-3 block text-right" />
          <p dir="ltr" className="text-[15px] text-ink-2 leading-relaxed">{t.prompt}</p>
          <BidiFa as="p" text={t.promptFa} className="text-[13.5px] text-ink-3 block text-right" />
        </div>

        <div className="bg-cream border border-line/80 rounded-2xl p-6 shadow-card">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3 mb-2.5">
            Include in your paragraph
          </p>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {t.checklist.map((c) => (
              <span
                key={c}
                dir="ltr"
                className="bg-sand/80 text-ink rounded-full px-3 py-1 text-[12px] font-semibold"
              >
                {c}
              </span>
            ))}
          </div>
          <textarea
            dir="ltr"
            value={text}
            onChange={(e) => {
              setWritingDrafts({ ...writingDrafts, [t.id]: e.target.value });
              setSavedNotice(false);
            }}
            rows={8}
            placeholder="Write your answer in English here…"
            className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-[15px] leading-[1.7] text-ink placeholder:text-ink-3 resize-y"
          />
          <div className="flex items-center gap-3 mt-3">
            <span className="num-tabular text-xs font-bold text-ink-3">
              {words} {words === 1 ? "word" : "words"}
            </span>
            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => setSavedNotice(true)}
              className="pressable ml-auto rounded-full bg-teal hover:bg-teal-dark text-white px-5 py-2 text-[13px] font-bold disabled:opacity-40"
            >
              {savedNotice ? "Saved" : "Save draft"}
            </button>
          </div>
          {savedNotice && (
            <p className="text-[13px] text-teal-dark font-semibold mt-2 animate-popIn">
              Draft stored on this device. Review it together in your next lesson.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fadeUp space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-ink">Writing</h2>
        <p className="text-[14px] text-ink-2 mt-1">
          Short writing prompts with checklists. Drafts save automatically on this device.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
        {WRITING_TASKS.map((x) => {
          const hasDraft = !!(writingDrafts[x.id] ?? "").trim();
          return (
            <button
              type="button"
              key={x.id}
              onClick={() => setActive(x.id)}
              className="pressable text-left bg-cream border border-line/70 rounded-2xl p-5 shadow-card hover:shadow-lift group flex flex-col h-full"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="num-tabular text-[10.5px] font-bold bg-amber-soft text-amber-dark rounded-full px-2.5 py-0.5">
                  {x.level} · {x.words} words
                </span>
                {hasDraft && (
                  <span className="text-[10.5px] font-bold text-teal-dark">Draft saved</span>
                )}
              </div>
              <h3 className="font-bold text-[15.5px] text-ink">{x.title}</h3>
              <BidiFa as="p" text={x.titleFa} className="text-[12.5px] text-ink-3 block text-right mt-0.5" />
              <p className="text-[12.5px] text-ink-2 mt-2 leading-relaxed line-clamp-2">{x.prompt}</p>
              <span className="mt-auto pt-3.5 inline-flex items-center gap-1 text-[12px] font-bold text-teal">
                {hasDraft ? "Continue draft" : "Start writing"}{" "}
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          );
        })}
      </div>

      <section className="bg-teal-soft/65 border border-teal/15 rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-[15px] text-ink">Homework for next lesson</h3>
          <BidiFa text="تکلیف جلسه‌ی بعد" className="text-[12.5px] text-teal-dark font-semibold" />
        </div>
        <div className="grid md:grid-cols-2 gap-2.5">
          {HOMEWORK.map((h, i) => (
            <div key={h.id} className="bg-cream rounded-xl px-4 py-3 flex gap-3 items-start border border-line/60">
              <span className="num-tabular w-6 h-6 rounded-full bg-teal text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-ink leading-snug">{h.title}</p>
                <p dir="ltr" className="text-[12.5px] text-ink-2 mt-0.5 leading-snug">{h.task}</p>
                <BidiFa as="p" text={h.taskFa} className="text-[12px] text-ink-3 mt-1 block text-right" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ============ SENTENCE BUILDER ============ */
function BuilderInner() {
  const [idx, setIdx] = useState(0);
  const S = [
    { words: ["I", "am", "a", "student."], answer: "I am a student.", fa: "من دانشجو هستم.", explain: "Subject (I) + am + a + noun." },
    { words: ["She", "is", "from", "Iran."], answer: "She is from Iran.", fa: "او اهل ایران است.", explain: "She goes with is. 'from + place' shows origin." },
    { words: ["They", "are", "friends."], answer: "They are friends.", fa: "آن‌ها دوست هستند.", explain: "They goes with are." },
    { words: ["I", "work", "every", "day."], answer: "I work every day.", fa: "من هر روز کار می‌کنم.", explain: "Present Simple: I + base verb + time expression." },
    { words: ["He", "doesn't", "like", "coffee."], answer: "He doesn't like coffee.", fa: "او قهوه دوست ندارد.", explain: "He + doesn't + base verb (no -s after doesn't)." },
    { words: ["We", "are", "not", "tired."], answer: "We are not tired.", fa: "ما خسته نیستیم.", explain: "Negative: are + not." },
    { words: ["Are", "you", "ready?"], answer: "Are you ready?", fa: "آماده‌ای؟", explain: "Question: move are to the front." },
    { words: ["She", "works", "in", "an", "office."], answer: "She works in an office.", fa: "او در یک دفتر کار می‌کند.", explain: "She + works (verb-s) + in + an + place." },
  ];
  const cur = S[idx];

  return (
    <div className="animate-fadeUp space-y-5 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-3xl font-bold text-ink">Sentence Builder</h2>
          <p className="text-[14px] text-ink-2 mt-1 flex flex-wrap items-center gap-x-2">
            <span>Tap the word tiles in order.</span>
            <BidiFa text="کلمات را به ترتیب درست بچینید." className="text-[13.5px] text-ink-3" />
          </p>
        </div>
        <span className="num-tabular text-xs font-bold text-ink-3">
          {idx + 1} / {S.length}
        </span>
      </div>

      <div className="flex gap-1.5">
        {S.map((_, i) => (
          <button
            type="button"
            key={i}
            onClick={() => setIdx(i)}
            aria-label={`Sentence ${i + 1}`}
            className={cn(
              "h-2 rounded-full transition-all",
              i === idx ? "w-10 bg-teal" : "w-3 bg-line-strong hover:bg-ink-3"
            )}
          />
        ))}
      </div>

      <Rearrange
        key={idx}
        words={cur.words}
        answer={cur.answer}
        explain={cur.explain}
        explainFa={cur.fa}
      />

      <div className="flex justify-between items-center">
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => setIdx(idx - 1)}
          className="pressable inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-5 py-2 text-[13px] font-bold disabled:opacity-35"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>
        <button
          type="button"
          disabled={idx === S.length - 1}
          onClick={() => setIdx(idx + 1)}
          className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-5 py-2 text-[13px] font-bold disabled:opacity-35 hover:bg-teal"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 pt-2">
        <FillBlank
          sentence="She ___ from Iran."
          blank="___"
          options={["am", "is", "are"]}
          answer="is"
          explain="She goes with is."
          explainFa="She با is می‌آید."
        />
        <FillBlank
          sentence="They ___ friends."
          blank="___"
          options={["am", "is", "are"]}
          answer="are"
          explain="They goes with are."
          explainFa="They با are می‌آید."
        />
      </div>
    </div>
  );
}

/* ============ REUSABLE ACCESSIBLE PASSWORD FIELD ============ */
function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled = false,
  invalid = false,
  describedBy,
  autoFocus = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  autoComplete: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[12px] font-bold text-ink-2">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          required
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "w-full min-h-[44px] rounded-xl border bg-paper pl-3.5 pr-12 py-2.5 text-[14.5px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-teal disabled:opacity-60 disabled:cursor-not-allowed transition-colors",
            invalid ? "border-[#C94A2F]" : "border-line"
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          disabled={disabled}
          className="absolute right-0 top-0 h-full min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-r-xl text-ink-3 hover:text-ink focus-visible:outline-2 focus-visible:outline-teal disabled:opacity-50"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

/* ============ TEACHER WORKSPACE ============ */
function TeacherLoginGate({
  configured,
  reachable,
  onAuthenticated,
  onBackToStudent,
}: {
  configured: boolean;
  reachable: boolean;
  onAuthenticated: () => void;
  onBackToStudent: () => void;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!password) {
      setError("Please enter the teacher password.");
      return;
    }
    if (!reachable) {
      setError(
        "Auth server is unreachable. Start node server/authServer.mjs to verify your password."
      );
      return;
    }
    if (!configured) {
      setError(
        "No teacher password is set on the server yet. Run node server/setup-password.mjs and set TEACHER_PASSWORD_HASH."
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        setPassword("");
        onAuthenticated();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || `Sign-in failed (HTTP ${res.status}).`);
    } catch {
      setError("Authentication server is unreachable. Start node server/authServer.mjs.");
    } finally {
      setBusy(false);
    }
  };

  const statusId = !reachable || !configured ? "teacher-auth-status" : undefined;
  const errorId = error ? "teacher-login-error" : undefined;
  const describedBy = [statusId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="max-w-md mx-auto py-8 sm:py-14 animate-fadeUp">
      <div className="bg-cream border border-line/90 rounded-[22px] p-6 sm:p-8 shadow-lift space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-soft text-amber-dark flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink leading-tight">
              Teacher Sign In
            </h1>
            <BidiFa text="ورود به پنل مدرس" className="text-[12.5px] text-ink-3 block text-right" />
          </div>
        </div>

        <p className="text-[13.5px] text-ink-2 leading-relaxed">
          Student lessons, vocabulary, practice packs, and student PDFs are always public. Enter your teacher password to open the instructor workspace.
        </p>

        {!reachable && (
          <div
            id="teacher-auth-status"
            className="rounded-xl bg-amber-soft border border-amber/30 px-4 py-3 text-[12.5px] text-amber-dark leading-relaxed"
          >
            <strong>Auth server offline.</strong> You can still type below, but sign-in requires{" "}
            <code className="font-mono text-[11.5px] bg-cream px-1.5 py-0.5 rounded">
              node server/authServer.mjs
            </code>{" "}
            to be running.
          </div>
        )}

        {reachable && !configured && (
          <div
            id="teacher-auth-status"
            className="rounded-xl bg-amber-soft border border-amber/30 px-4 py-3 text-[12.5px] text-amber-dark leading-relaxed"
          >
            <strong>No teacher password set on server.</strong> Generate a hash with{" "}
            <code className="font-mono text-[11.5px] bg-cream px-1.5 py-0.5 rounded">
              node server/setup-password.mjs
            </code>{" "}
            and set{" "}
            <code className="font-mono text-[11.5px] bg-cream px-1.5 py-0.5 rounded">
              TEACHER_PASSWORD_HASH
            </code>
            .
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <PasswordField
            id="teacher-password"
            label="Teacher password"
            value={password}
            onChange={(next) => {
              setPassword(next);
              if (error) setError("");
            }}
            placeholder="Enter password"
            autoComplete="current-password"
            disabled={busy}
            invalid={Boolean(error)}
            describedBy={describedBy}
          />

          {error && (
            <div
              id="teacher-login-error"
              role="alert"
              className="rounded-xl bg-[#FDF2EE] border border-[#E6B8A8] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#9C331B]"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="pressable flex-1 min-h-[46px] rounded-full bg-ink hover:bg-teal text-white px-5 py-2.5 text-[13.5px] font-bold disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Unlock Teacher Workspace"}
            </button>
          </div>
        </form>

        <div className="pt-3 border-t border-line/70 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToStudent}
            className="pressable min-h-[40px] inline-flex items-center gap-1 text-[12.5px] font-bold text-teal-dark hover:underline whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" /> Back to Student Course
          </button>
          <span className="text-[11px] font-semibold text-ink-3 whitespace-nowrap">Argon2id</span>
        </div>
      </div>
    </div>
  );
}

/* ============ TEACHER PASSWORD MANAGEMENT ============ */
function TeacherPasswordManager({ authMode }: { authMode: AuthMode }) {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState<"current" | "new" | "confirm" | "pair" | null>(null);
  const [success, setSuccess] = useState("");

  const clearErr = () => {
    if (error) {
      setError("");
      setErrorField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setErrorField(null);
    setSuccess("");

    if (!currentPassword) {
      setError("Enter your current password.");
      setErrorField("current");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      setErrorField("new");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      setErrorField("pair");
      return;
    }
    if (newPassword === currentPassword) {
      setError("New password must be different from your current password.");
      setErrorField("new");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/teacher/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        const msg = data.error || `Could not change password (HTTP ${res.status}).`;
        setError(msg);
        if (res.status === 403) setErrorField("current");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(
        data.message || "Password updated. Your new password is active immediately."
      );
    } catch {
      setError("Could not reach the authentication server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-cream border border-line/80 rounded-2xl p-5 sm:p-6 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-soft text-amber-dark flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold text-ink leading-tight">
              Teacher password
            </p>
            <BidiFa
              text="تغییر رمز عبور مدرس"
              className="text-[11.5px] text-ink-3 block text-right"
            />
          </div>
        </div>

        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen((v) => !v);
            setError("");
            setErrorField(null);
            setSuccess("");
          }}
          className="pressable min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-line bg-paper hover:border-ink px-4 py-1.5 text-[12.5px] font-bold text-ink"
        >
          {open ? "Close" : "Change password"}
        </button>
      </div>

      {success && (
        <div
          role="status"
          className="rounded-xl bg-teal-soft border border-teal/25 px-4 py-3 text-[12.5px] font-semibold text-teal-dark flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {open &&
        (authMode !== "authenticated" ? (
          <div className="rounded-xl bg-amber-soft border border-amber/30 px-4 py-3 text-[12.5px] text-amber-dark leading-relaxed">
            Changing the teacher password requires an active server session. Run{" "}
            <code className="font-mono text-[11.5px] bg-cream px-1.5 py-0.5 rounded">
              node server/authServer.mjs
            </code>{" "}
            and sign in first.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-line/70" noValidate>
            <p className="text-[12.5px] text-ink-2 leading-relaxed">
              The new password takes effect immediately, invalidates your previous password, and signs out any other open teacher sessions.
            </p>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <PasswordField
                id="change-current-password"
                label="Current password"
                value={currentPassword}
                onChange={(v) => {
                  setCurrentPassword(v);
                  clearErr();
                }}
                autoComplete="current-password"
                placeholder="Current password"
                disabled={busy}
                invalid={errorField === "current"}
                describedBy={error ? "change-password-error" : undefined}
              />
              <PasswordField
                id="change-new-password"
                label="New password"
                value={newPassword}
                onChange={(v) => {
                  setNewPassword(v);
                  clearErr();
                }}
                autoComplete="new-password"
                placeholder="Min 8 characters"
                disabled={busy}
                invalid={errorField === "new" || errorField === "pair"}
                describedBy={error ? "change-password-error" : "new-password-hint"}
              />
              <PasswordField
                id="change-confirm-password"
                label="Confirm new password"
                value={confirmPassword}
                onChange={(v) => {
                  setConfirmPassword(v);
                  clearErr();
                }}
                autoComplete="new-password"
                placeholder="Repeat new password"
                disabled={busy}
                invalid={errorField === "confirm" || errorField === "pair"}
                describedBy={error ? "change-password-error" : undefined}
              />
            </div>

            <p id="new-password-hint" className="text-[11.5px] text-ink-3">
              Use at least 8 characters. Your current password is never displayed or logged.
            </p>

            {error && (
              <div
                id="change-password-error"
                role="alert"
                className="rounded-xl bg-[#FDF2EE] border border-[#E6B8A8] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#9C331B]"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={busy}
                className="pressable min-h-[44px] rounded-full bg-ink hover:bg-teal text-white px-5 py-2 text-[13px] font-bold disabled:opacity-50"
              >
                {busy ? "Updating…" : "Update password"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setError("");
                  setErrorField(null);
                  setOpen(false);
                }}
                className="pressable min-h-[44px] rounded-full border border-line bg-cream hover:border-ink text-ink-2 px-4 py-2 text-[13px] font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        ))}
    </div>
  );
}

function TeacherWorkspace({
  lessonStep,
  setLessonStep,
  showAnswers,
  setShowAnswers,
  notes,
  setNotes,
  observations,
  setObservations,
  enabled,
  setEnabled,
  onPresent,
  onOpenWindow,
  onPdf,
  scores,
  completedSteps,
  practiceProgress,
  authMode,
  onLogout,
  onOpenLessonPractice,
  onExportPracticeKeyPdf,
}: any) {
  const s = FIRST_LESSON[lessonStep];
  const noteKey = `lesson-${s.step}`;
  const [noteDraft, setNoteDraft] = useState(notes[noteKey] ?? "");
  const [noteSaved, setNoteSaved] = useState(false);
  const [gSearch, setGSearch] = useState("");
  const [gStage, setGStage] = useState("all");

  useEffect(() => {
    setNoteDraft(notes[noteKey] ?? "");
    setNoteSaved(false);
  }, [lessonStep]); // eslint-disable-line

  const saveNote = () => {
    setNotes({ ...notes, [noteKey]: noteDraft });
    setNoteSaved(true);
  };

  const exKeys: [string, string][] = [
    ["mcq", "Multiple Choice"],
    ["fill", "Fill in the Blank"],
    ["match", "Matching"],
    ["error", "Find the Mistake"],
    ["translate", "Translation"],
    ["dialogue", "Dialogue Completion"],
    ["reading", "Reading Comprehension"],
    ["builder", "Sentence Builder"],
  ];

  const refGrammar = ALL_GRAMMAR.filter((g) => {
    const matchSt = gStage === "all" || STAGE_OF(g.id).id === gStage;
    const q = gSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.titleFa.includes(gSearch.trim()) ||
      g.commonMistake.toLowerCase().includes(q);
    return matchSt && matchQ;
  });

  return (
    <div className="animate-fadeUp space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.09em] text-amber-dark mb-1">
            <GraduationCap className="w-4 h-4" /> Private Instructor Console
          </div>
          <h1 className="font-display text-3xl sm:text-[34px] font-bold text-ink leading-tight">
            Teacher Workspace
          </h1>
          <p className="text-[14px] text-ink-2 mt-1 max-w-2xl">
            Drive the shared student screen, toggle exercises, and read private Persian scripts and answer keys without exposing them.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenWindow}
            className="pressable min-h-[40px] inline-flex items-center gap-1.5 bg-cream border border-line hover:border-ink text-ink rounded-full px-4 py-2 text-[12.5px] font-bold"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open student window
          </button>
          <button
            type="button"
            onClick={onPresent}
            className="pressable min-h-[40px] inline-flex items-center gap-1.5 bg-teal hover:bg-teal-dark text-white rounded-full px-4 py-2 text-[12.5px] font-bold"
          >
            <Presentation className="w-3.5 h-3.5" /> Present now
          </button>
          <button
            type="button"
            onClick={onPdf}
            className="pressable min-h-[40px] inline-flex items-center gap-1.5 bg-ink hover:bg-teal text-white rounded-full px-4 py-2 text-[12.5px] font-bold"
          >
            <FileDown className="w-3.5 h-3.5" /> Export PDFs
          </button>
          {authMode === "authenticated" && onLogout && (
            <button
              type="button"
              onClick={() => void onLogout()}
              className="pressable min-h-[40px] inline-flex items-center gap-1.5 bg-cream border border-line hover:border-[#C94A2F] hover:text-[#C94A2F] text-ink-2 rounded-full px-4 py-2 text-[12.5px] font-bold"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          )}
        </div>
      </div>

      {/* Proportional 72-Minute Session Timeline Bar (click any segment to jump) */}
      <div className="bg-cream border border-line/80 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-amber-dark">
            Lesson 1 pacing timeline
          </p>
          <span className="num-tabular text-[11.5px] font-semibold text-ink-3">
            Step {s.step} active ({s.time}) · Total {TOTAL_MINUTES} min
          </span>
        </div>
        <div className="flex gap-1 h-9 items-stretch" role="tablist" aria-label="Lesson 1 timeline">
          {FIRST_LESSON.map((st, i) => {
            const mins = parseInt(st.time, 10) || 5;
            const active = i === lessonStep;
            const done = completedSteps.includes(st.step);
            return (
              <button
                type="button"
                key={st.step}
                role="tab"
                aria-selected={active}
                title={`Step ${st.step}: ${st.title} (${st.time})`}
                onClick={() => setLessonStep(i)}
                style={{ flexGrow: mins }}
                className={cn(
                  "pressable rounded-lg text-[11px] font-bold num-tabular flex flex-col items-center justify-center min-w-[26px] transition-colors",
                  active
                    ? "bg-amber text-white"
                    : done
                    ? "bg-teal text-white/95"
                    : "bg-sand hover:bg-line text-ink-2"
                )}
              >
                <span>{st.step}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-column Deck */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Column */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-[112px]">
          <div className="bg-ink text-white rounded-[20px] p-5 shadow-lift">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#E6B664] inline-flex items-center gap-1.5">
                <MonitorPlay className="w-3.5 h-3.5" /> Live on student screen
              </span>
              <span className="num-tabular text-[11px] font-bold bg-white/12 rounded-full px-2.5 py-0.5">
                {s.time}
              </span>
            </div>

            <p className="num-tabular text-[11px] text-white/55 font-semibold">
              Step {s.step} of {FIRST_LESSON.length}
            </p>
            <h2 className="font-display text-[24px] font-bold leading-tight mt-0.5">
              {s.title}
            </h2>
            <BidiFa
              as="p"
              text={s.titleFa}
              className="text-white/70 text-[13.5px] mt-1 block text-right"
            />

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                disabled={lessonStep === 0}
                onClick={() => setLessonStep(lessonStep - 1)}
                className="pressable rounded-full bg-white/12 hover:bg-white/22 px-4 py-2 text-[13px] font-bold disabled:opacity-35 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                type="button"
                disabled={lessonStep === FIRST_LESSON.length - 1}
                onClick={() => setLessonStep(lessonStep + 1)}
                className="pressable flex-1 justify-center rounded-full bg-teal hover:bg-teal-dark px-4 py-2 text-[13px] font-bold disabled:opacity-35 inline-flex items-center gap-1"
              >
                Next step <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Step Selector Pills */}
            <div className="grid grid-cols-5 gap-1.5 mt-4">
              {FIRST_LESSON.map((x, i) => (
                <button
                  type="button"
                  key={x.step}
                  onClick={() => setLessonStep(i)}
                  title={`${x.step}. ${x.title} (${x.time})`}
                  className={cn(
                    "pressable num-tabular h-8 rounded-lg text-[12px] font-bold transition-colors",
                    i === lessonStep
                      ? "bg-amber text-white"
                      : completedSteps.includes(x.step)
                      ? "bg-teal/85 text-white"
                      : "bg-white/10 text-white/70 hover:bg-white/20"
                  )}
                >
                  {x.step}
                </button>
              ))}
            </div>

            {/* Answer Reveal Switch */}
            <div className="mt-4 pt-4 border-t border-white/12 flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold">Show answers to student</p>
                <p className="text-[11px] text-white/50">Syncs immediately to shared view</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showAnswers}
                aria-label="Toggle student answer visibility"
                onClick={() => setShowAnswers(!showAnswers)}
                className={cn(
                  "w-12 h-7 rounded-full transition-colors relative shrink-0",
                  showAnswers ? "bg-amber" : "bg-white/20"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all",
                    showAnswers ? "left-6" : "left-1"
                  )}
                />
              </button>
            </div>
          </div>

          {/* Exercise Toggles */}
          <div className="bg-cream border border-line/80 rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3 inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-teal" /> Exercise switches
              </p>
              <span className="num-tabular text-[11px] font-bold text-teal">
                {exKeys.filter(([k]) => enabled[k]).length}/{exKeys.length} active
              </span>
            </div>
            <div className="divide-y divide-line/50">
              {exKeys.map(([k, label]) => (
                <div key={k} className="flex items-center justify-between py-2">
                  <span
                    className={cn(
                      "text-[13px] font-semibold",
                      enabled[k] ? "text-ink" : "text-ink-3"
                    )}
                  >
                    {label}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!enabled[k]}
                    aria-label={`Toggle ${label}`}
                    onClick={() => setEnabled({ ...enabled, [k]: !enabled[k] })}
                    className={cn(
                      "w-10 h-6 rounded-full relative transition-colors shrink-0",
                      enabled[k] ? "bg-teal" : "bg-line-strong"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all",
                        enabled[k] ? "left-[18px]" : "left-0.5"
                      )}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Step Notes */}
          <div className="bg-amber-soft/75 border border-amber/25 rounded-2xl p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber-dark mb-2 inline-flex items-center gap-1.5">
              <NotebookPen className="w-3.5 h-3.5" /> Private notes — Step {s.step}
            </p>
            <textarea
              dir="auto"
              value={noteDraft}
              onChange={(e) => {
                setNoteDraft(e.target.value);
                setNoteSaved(false);
              }}
              rows={3}
              placeholder="Timing adjustments, custom examples, follow-ups…"
              className="w-full rounded-xl border border-amber/25 bg-cream px-3 py-2 text-[13.5px] text-ink placeholder:text-ink-3 resize-y"
            />
            <div className="flex items-center gap-2.5 mt-2.5">
              <button
                type="button"
                onClick={saveNote}
                className="pressable rounded-full bg-amber hover:bg-amber-dark text-white px-4 py-1.5 text-xs font-bold"
              >
                Save note
              </button>
              {noteSaved && (
                <span className="text-[11.5px] font-bold text-teal-dark animate-popIn">
                  Saved locally
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Teaching Guide Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {/* Teaching Script */}
          <div className="bg-cream border border-amber/30 rounded-2xl p-6 shadow-card border-t-4 border-t-amber">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber-dark inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" /> Step {s.step} teaching guide
              </p>
              <span className="num-tabular text-[11px] font-bold text-ink-3">
                Recommended: {s.time} · Full lesson ≈ {TOTAL_MINUTES} min
              </span>
            </div>
            <p dir="ltr" className="text-[15px] leading-[1.7] text-ink max-w-[68ch]">
              {s.teacher}
            </p>
            <div className="mt-4 bg-amber-soft/80 border-r-4 border-amber rounded-l-xl px-5 py-4">
              <p className="text-[10.5px] font-bold text-amber-dark mb-1 text-right font-fa">
                توضیح پیشنهادی به فارسی
              </p>
              <BidiFa as="p" text={s.teacherFa} className="text-[14.5px] text-[#5C4A1F] block text-right" />
            </div>
          </div>

          {/* Prompt & Expected Answer */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-cream border border-line/80 rounded-2xl p-5 shadow-card">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-coral mb-2 inline-flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> Ask the student
              </p>
              <p dir="ltr" className="text-[14.5px] font-semibold leading-relaxed text-ink">
                {s.ask}
              </p>
            </div>
            <div className="bg-teal-soft/85 border border-teal/20 rounded-2xl p-5 shadow-card">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-teal-dark mb-2 inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Expected answer (private)
              </p>
              <p dir="ltr" className="text-[14.5px] font-semibold leading-relaxed text-ink">
                {s.answers}
              </p>
            </div>
          </div>

          {/* Student-safe Preview */}
          <div className="bg-cream border border-line/80 rounded-2xl p-5 sm:p-6 shadow-card">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3 mb-3">
              On student screen now (safe preview)
            </p>
            <div className="space-y-2">
              {s.show.map((line: string, i: number) => (
                <div
                  key={i}
                  className="flex items-center gap-3 bg-paper border border-line/60 rounded-xl px-4 py-2.5"
                >
                  <span className="num-tabular w-6 h-6 rounded-full bg-ink text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <BidiEn as="p" text={line} className="font-semibold text-[14.5px] text-ink flex-1" />
                  <AudioBtn text={line} variant="light" size="sm" />
                </div>
              ))}
            </div>
          </div>

          {/* Student Observations + Quiz Snapshot */}
          <div className="grid md:grid-cols-12 gap-4">
            <div className="md:col-span-7 bg-cream border border-line/80 rounded-2xl p-5 shadow-card">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3 mb-2">
                Student observations &amp; review points
              </p>
              <textarea
                dir="auto"
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                rows={4}
                placeholder="e.g. Confuses he/she · Strong listening · Needs verb-s drills…"
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[13.5px] text-ink placeholder:text-ink-3 resize-y"
              />
              <BidiFa
                as="p"
                text="در این مرورگر ذخیره می‌شود و جلسه‌ی بعد در دسترس است."
                className="text-[11.5px] text-ink-3 mt-1.5 block text-right"
              />
            </div>

            <div className="md:col-span-5 bg-cream border border-line/80 rounded-2xl p-5 shadow-card flex flex-col">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3 mb-3">
                Quiz scores
              </p>
              <div className="space-y-2.5 flex-1">
                {Object.entries(ASSESSMENTS).map(([id, a]) => {
                  const sc = scores[id];
                  const pct = sc !== undefined ? Math.round((sc / a.questions.length) * 100) : 0;
                  return (
                    <div key={id} className="space-y-1">
                      <div className="flex justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-ink truncate">
                          {a.title.replace("Assessment — ", "· ")}
                        </span>
                        <span className="num-tabular font-bold text-ink shrink-0">
                          {sc !== undefined ? `${sc}/${a.questions.length}` : "—"}
                        </span>
                      </div>
                      <div className="h-1.5 bg-sand rounded-full overflow-hidden">
                        <div
                          className="h-full bg-teal rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pronunciation Coaching for Persian Speakers (Adult ESL) */}
          <div className="bg-cream border border-line/80 rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-teal-dark">
                Pronunciation coaching — Persian speakers
              </p>
              <span className="text-[10.5px] font-semibold text-ink-3">Adult focus</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-0 border-t border-line/70">
              {PRONUNCIATION_COACHING.map((pc) => (
                <div key={pc.pair} className="py-3 border-b border-line/60">
                  <p dir="ltr" className="font-bold text-[13.5px] text-ink">{pc.pair}</p>
                  <p dir="ltr" className="text-[12px] text-ink-2 leading-snug mt-0.5">{pc.tip}</p>
                  <p dir="ltr" className="text-[11.5px] font-semibold text-teal-dark mt-1">{pc.examples}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Searchable Grammar Common-Mistakes Reference (replaces cramped scroll box) */}
          <div className="bg-cream border border-line/80 rounded-2xl p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber-dark inline-flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" /> Grammar mistakes reference ({refGrammar.length})
                </p>
                <p className="text-[12.5px] text-ink-2 mt-0.5">
                  Quick private lookup for common Persian-speaker errors.
                </p>
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
                <input
                  dir="auto"
                  aria-label="Filter grammar mistakes"
                  value={gSearch}
                  onChange={(e) => setGSearch(e.target.value)}
                  placeholder="Filter grammar notes…"
                  className="w-full min-h-[38px] rounded-full border border-line bg-paper pl-8 pr-8 py-1.5 text-[12.5px]"
                />
                {gSearch && (
                  <button
                    type="button"
                    aria-label="Clear grammar notes filter"
                    onClick={() => setGSearch("")}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-sand flex items-center justify-center text-ink-3"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setGStage("all")}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-bold",
                  gStage === "all" ? "bg-ink text-white" : "bg-sand text-ink-2 hover:text-ink"
                )}
              >
                All ({ALL_GRAMMAR.length})
              </button>
              {STAGES.map((st) => (
                <button
                  type="button"
                  key={st.id}
                  onClick={() => setGStage(st.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-bold",
                    gStage === st.id ? "bg-ink text-white" : "bg-sand text-ink-2 hover:text-ink"
                  )}
                >
                  {st.cefr}
                </button>
              ))}
            </div>

            {refGrammar.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {refGrammar.map((g) => {
                  const st = STAGE_OF(g.id);
                  return (
                    <div
                      key={g.id}
                      className="rounded-xl bg-paper/85 border border-line/60 px-3.5 py-2.5"
                      style={{ borderLeft: `3px solid ${st.color}` }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-bold text-ink truncate">
                          {LESSON_NUM(g.id)}. {g.title}
                        </p>
                        <span className="text-[10px] font-bold shrink-0" style={{ color: st.color }}>
                          {g.level}
                        </span>
                      </div>
                      <p dir="ltr" className="text-[11.5px] text-coral-dark leading-snug mt-1">
                        {g.commonMistake}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-line/60 bg-paper/50 py-6 text-center space-y-2">
                <p className="text-[13px] font-semibold text-ink-2">No grammar notes match your filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setGSearch("");
                    setGStage("all");
                  }}
                  className="pressable text-[12px] font-bold text-teal-dark hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {/* Teacher Password Management */}
          <TeacherPasswordManager authMode={authMode} />
        </div>
      </div>

      {/* Private 42-Lesson Practice Insights & Answer Keys */}
      {practiceProgress && onOpenLessonPractice && (
        <TeacherPracticeInsights
          progress={practiceProgress}
          onOpenLessonPractice={onOpenLessonPractice}
          onExportPracticeKeyPdf={onExportPracticeKeyPdf}
        />
      )}
    </div>
  );
}

/* ============ PRACTICE WORKSPACE ============ */
function PracticeWorkspace({
  scores,
  setScores,
  showAnswers,
  setShowAnswers,
  enabled,
  studentLocked = false,
  practiceProgress,
  onSavePracticeAttempt,
  activeLessonId,
  setActiveLessonId,
  onOpenLesson,
  onExportLessonPdf,
  onExportWorkbookPdf,
}: any) {
  const [viewMode, setViewMode] = useState<"packs" | "classic">("packs");
  const [tab, setTab] = useState<string>("mcq");
  const [quizId, setQuizId] = useState<string | null>(null);
  const [levelFilter, setLevelFilter] = useState("All");
  const [topicFilter, setTopicFilter] = useState("All");
  const [readingTab, setReadingTab] = useState("sara");

  const tabs = [
    { id: "mcq", label: "Multiple Choice", enKey: "mcq" },
    { id: "fill", label: "Fill in the Blank", enKey: "fill" },
    { id: "match", label: "Matching", enKey: "match" },
    { id: "error", label: "Find the Mistake", enKey: "error" },
    { id: "translate", label: "Translate FA → EN", enKey: "translate" },
    { id: "dialogue", label: "Complete Dialogue", enKey: "dialogue" },
    { id: "reading", label: "Reading", enKey: "reading" },
    { id: "bank", label: "Exercise Bank", enKey: null },
  ] as const;

  const isLocked = (k: string | null) => k && enabled?.[k] === false;

  if (quizId) {
    const quiz = ASSESSMENTS[quizId];
    return (
      <QuizRunner
        quiz={quiz}
        onExit={() => setQuizId(null)}
        onScore={(s: number) =>
          setScores({ ...scores, [quizId]: Math.max(scores[quizId] ?? 0, s) })
        }
      />
    );
  }

  const bankTopics = ["All", ...Array.from(new Set(EXERCISE_BANK.map((q) => q.topic)))];
  const bank = EXERCISE_BANK.filter(
    (q) =>
      (levelFilter === "All" || q.level === levelFilter) &&
      (topicFilter === "All" || q.topic === topicFilter)
  );

  const selectedReading =
    readingTab === "sara"
      ? {
          title: READING_PASSAGE.title,
          titleFa: READING_PASSAGE.titleFa,
          level: "A1",
          text: READING_PASSAGE.text,
          textFa: READING_PASSAGE.textFa,
          questions: READING_PASSAGE.questions,
        }
      : READINGS.find((r) => r.id === readingTab) ?? READINGS[0];

  return (
    <div className="animate-fadeUp space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-[34px] font-bold text-ink">
            Practice &amp; Assessment
          </h1>
          <p className="text-[14px] text-ink-2 mt-1">
            Short lesson summaries, focused exercises with instant feedback, and quick review for all 42 lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!activeLessonId && (
            <div className="inline-flex items-center bg-sand/85 border border-line rounded-full p-1">
              <button
                type="button"
                onClick={() => setViewMode("packs")}
                className={cn(
                  "pressable min-h-[34px] rounded-full px-3.5 py-1 text-[12px] font-bold whitespace-nowrap",
                  viewMode === "packs" ? "bg-cream text-ink shadow-card" : "text-ink-2 hover:text-ink"
                )}
              >
                42 Lesson Packs
              </button>
              <button
                type="button"
                onClick={() => setViewMode("classic")}
                className={cn(
                  "pressable min-h-[34px] rounded-full px-3.5 py-1 text-[12px] font-bold whitespace-nowrap",
                  viewMode === "classic" ? "bg-cream text-ink shadow-card" : "text-ink-2 hover:text-ink"
                )}
              >
                Quizzes &amp; Bank
              </button>
            </div>
          )}

          {!studentLocked && (
            <button
              type="button"
              onClick={() => setShowAnswers(!showAnswers)}
              className={cn(
                "pressable min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-bold border",
                showAnswers
                  ? "bg-amber text-white border-amber"
                  : "bg-cream border-line text-ink hover:border-amber"
              )}
            >
              {showAnswers ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>Key: {showAnswers ? "Shown" : "Hidden"}</span>
            </button>
          )}
          {studentLocked && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-2">
              <Lock className="w-3.5 h-3.5 text-teal" />
              Answers controlled by your teacher
            </span>
          )}
        </div>
      </div>

      {/* Primary Guided Practice Packs (Summary → Focused Exercises → Quick Review) */}
      {activeLessonId && onSavePracticeAttempt && setActiveLessonId ? (
        <PracticeSession
          lessonId={activeLessonId}
          progress={practiceProgress ?? {}}
          onSaveAttempt={onSavePracticeAttempt}
          onBack={() => setActiveLessonId(null)}
          onOpenLesson={onOpenLesson}
          onExportLessonPdf={onExportLessonPdf}
          onSelectNextLesson={(id: string) => setActiveLessonId(id)}
          showTeacherKey={showAnswers}
          studentLocked={studentLocked}
        />
      ) : viewMode === "packs" && setActiveLessonId ? (
        <LessonPracticePicker
          progress={practiceProgress ?? {}}
          onSelect={(id: string) => setActiveLessonId(id)}
          onExportWorkbookPdf={onExportWorkbookPdf}
          onExportLessonPdf={onExportLessonPdf}
        />
      ) : (
        <>
      {/* Assessment Launch Row (editorial cream cards with crisp teal accent instead of heavy black wall) */}
      <div className="grid sm:grid-cols-3 gap-4">
        {Object.entries(ASSESSMENTS).map(([id, a]) => {
          const best = scores[id];
          return (
            <div
              key={id}
              className="bg-cream border border-line/80 border-t-4 border-t-teal rounded-2xl p-5 shadow-card flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-soft text-amber flex items-center justify-center">
                  <Trophy className="w-4 h-4" />
                </span>
                {best !== undefined ? (
                  <span className="num-tabular text-[11px] font-bold bg-teal-soft text-teal-dark rounded-full px-2.5 py-0.5">
                    Best: {best}/{a.questions.length}
                  </span>
                ) : (
                  <span className="num-tabular text-[11px] font-semibold text-ink-3">
                    {a.questions.length} questions
                  </span>
                )}
              </div>
              <h3 className="font-bold text-[15px] text-ink leading-snug">{a.title}</h3>
              <button
                type="button"
                onClick={() => setQuizId(id)}
                className="pressable mt-auto pt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-teal hover:text-teal-dark self-start"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Start quiz
              </button>
            </div>
          );
        })}
      </div>

      {/* Practice Tabs */}
      <div className="space-y-1.5">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((t) => {
            const locked = isLocked(t.enKey);
            return (
              <button
                type="button"
                key={t.id}
                disabled={!!locked}
                onClick={() => !locked && setTab(t.id)}
                className={cn(
                  "pressable whitespace-nowrap rounded-full px-3.5 py-2 text-[12.5px] font-bold border inline-flex items-center gap-1.5",
                  tab === t.id
                    ? "bg-ink text-white border-ink"
                    : "bg-cream border-line text-ink-2 hover:text-ink hover:border-ink-3",
                  locked && "opacity-45 cursor-not-allowed"
                )}
              >
                {locked && <Lock className="w-3 h-3" />}
                {t.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11.5px] text-ink-3">
          Disabled tabs are paused in Teacher Workspace → Exercise switches.
        </p>
      </div>

      {/* Tab Content */}
      {tab === "mcq" && !isLocked("mcq") && (
        <div className="grid md:grid-cols-2 gap-4">
          <MCQ question="I ___ a student." options={["am", "is", "are"]} answer={0} explain="I always goes with am." explainFa="I همیشه با am می‌آید." />
          <MCQ question="She ___ from Iran." options={["am", "is", "are"]} answer={1} explain="She goes with is." explainFa="She با is می‌آید." />
          <MCQ question="They ___ friends." options={["am", "is", "are"]} answer={2} explain="They goes with are." explainFa="They با are می‌آید." />
          <MCQ question="___ you ready?" options={["Am", "Is", "Are"]} answer={2} explain="You goes with are, first in questions." explainFa="You با are می‌آید." />
        </div>
      )}

      {tab === "fill" && !isLocked("fill") && (
        <div className="grid md:grid-cols-2 gap-4">
          <FillBlank sentence="I am ___ student." blank="___" options={["a", "an", "the"]} answer="a" explain="'Student' starts with a consonant sound → a." explainFa="Student با صدای همخوان شروع می‌شود." />
          <FillBlank sentence="She is ___ engineer." blank="___" options={["a", "an", "the"]} answer="an" explain="'Engineer' starts with a vowel sound → an." explainFa="Engineer با صدای مصوت شروع می‌شود." />
          <FillBlank sentence="He ___ in an office." blank="___" options={["work", "works", "working"]} answer="works" explain="He/she/it + verb-s." explainFa="He به فعل + s نیاز دارد." />
          <FillBlank sentence="I wake up ___ 7 o'clock." blank="___" options={["in", "on", "at"]} answer="at" explain="At + clock time." explainFa="At + ساعت." />
        </div>
      )}

      {tab === "match" && !isLocked("match") && (
        <MatchGame
          pairs={[
            { en: "friend", fa: "دوست" },
            { en: "coffee", fa: "قهوه" },
            { en: "hospital", fa: "بیمارستان" },
            { en: "tired", fa: "خسته" },
            { en: "teacher", fa: "معلم" },
            { en: "key", fa: "کلید" },
          ]}
        />
      )}

      {tab === "error" && !isLocked("error") && (
        <div className="grid md:grid-cols-2 gap-4">
          <MCQ question={'Find the mistake: "She are a teacher."'} options={["She", "are", "a teacher"]} answer={1} explain="'She' goes with 'is'. Correct: She is a teacher." explainFa="She با is می‌آید." />
          <MCQ question={'Find the mistake: "I is a student."'} options={["I", "is", "a student"]} answer={1} explain="'I' goes with 'am'." explainFa="I با am می‌آید." />
          <MCQ question={'Find the mistake: "He work in an office."'} options={["He", "work", "in an office"]} answer={1} explain="He needs verb-s: He works." explainFa="He به فعل + s نیاز دارد." />
          <MCQ question={'Find the mistake: "They is friends."'} options={["They", "is", "friends"]} answer={1} explain="'They' goes with 'are'." explainFa="They با are می‌آید." />
        </div>
      )}

      {tab === "translate" && !isLocked("translate") && (
        <div className="grid md:grid-cols-2 gap-4">
          <TranslateCard fa="من دانشجو هستم." answer="I am a student." hint="I + am + a + student" forcedReveal={showAnswers} />
          <TranslateCard fa="او اهل ایران است." answer="She is from Iran." hint="She + is + from + Iran" forcedReveal={showAnswers} />
          <TranslateCard fa="آن‌ها دوست هستند." answer="They are friends." hint="They + are + friends" forcedReveal={showAnswers} />
          <TranslateCard fa="من هر روز کار می‌کنم." answer="I work every day." hint="I + work + every day" forcedReveal={showAnswers} />
        </div>
      )}

      {tab === "dialogue" && !isLocked("dialogue") && (
        <div className="grid md:grid-cols-2 gap-4">
          <MCQ question={"A: Hello! What's your name? B: ___"} options={["I'm Ali.", "I'm from Tehran.", "I'm fine."]} answer={0} explain="Answer the name question with your name." explainFa="به سوال اسم با اسم جواب بدهید." />
          <MCQ question={"A: Where are you from? B: ___"} options={["I'm a student.", "I'm from Isfahan.", "I'm happy."]} answer={1} explain="Origin → I'm from + place." explainFa="سوال مبدأ با I'm from + مکان جواب داده می‌شود." />
          <MCQ question={"A: How are you? B: ___"} options={["I'm fine, thank you.", "I'm a teacher.", "I'm from Iran."]} answer={0} explain="How are you? asks about feelings." explainFa="سوال چطوری؟ درباره‌ی احساس است." />
          <MCQ question={"A: What do you do? B: ___"} options={["I'm fine.", "I'm from Tehran.", "I'm a student."]} answer={2} explain="What do you do? asks about job/study." explainFa="سوال چه کار می‌کنی؟ درباره‌ی شغل یا تحصیل است." />
        </div>
      )}

      {tab === "reading" && !isLocked("reading") && (
        <div className="space-y-5 max-w-4xl">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setReadingTab("sara")}
              className={cn(
                "pressable rounded-full px-3.5 py-1.5 text-xs font-bold border",
                readingTab === "sara"
                  ? "bg-teal text-white border-teal"
                  : "bg-cream border-line text-ink-2 hover:text-ink"
              )}
            >
              {READING_PASSAGE.title}
            </button>
            {READINGS.map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => setReadingTab(r.id)}
                className={cn(
                  "pressable rounded-full px-3.5 py-1.5 text-xs font-bold border",
                  readingTab === r.id
                    ? "bg-teal text-white border-teal"
                    : "bg-cream border-line text-ink-2 hover:text-ink"
                )}
              >
                {r.title} <span className="opacity-70">({r.level})</span>
              </button>
            ))}
          </div>

          <article className="bg-cream border border-line/80 rounded-2xl p-6 sm:p-8 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="font-display text-2xl font-bold text-ink">
                  {selectedReading.title}
                </h3>
                <BidiFa text={selectedReading.titleFa} className="text-[14px] text-ink-3" />
              </div>
              <AudioBtn text={selectedReading.text} variant="light" size="sm" />
            </div>
            <p dir="ltr" className="text-[15.5px] leading-[1.85] text-ink max-w-[68ch]">
              {selectedReading.text}
            </p>
            <Reveal>
              <div className="mt-4 bg-paper border-r-4 border-teal rounded-l-xl px-4 py-3">
                <BidiFa as="p" text={selectedReading.textFa} className="text-[14px] text-ink-2 block text-right" />
              </div>
            </Reveal>
          </article>

          <div className="grid md:grid-cols-2 gap-4">
            {selectedReading.questions.map((q, i) => (
              <MCQ
                key={`${readingTab}-${i}`}
                question={q.q}
                options={q.options}
                answer={q.answer}
                explain={q.explain}
                explainFa={q.explainFa}
              />
            ))}
          </div>
        </div>
      )}

      {tab === "bank" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="flex gap-1.5 items-center">
              <span className="text-xs font-bold text-ink-3 mr-1">Level:</span>
              {["All", "Easy", "Medium", "Hard"].map((l) => (
                <button
                  type="button"
                  key={l}
                  onClick={() => setLevelFilter(l)}
                  className={cn(
                    "pressable rounded-full px-3 py-1 text-xs font-bold border",
                    levelFilter === l
                      ? "bg-ink text-white border-ink"
                      : "bg-cream border-line text-ink-2"
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="Filter by topic"
              className="rounded-full border border-line bg-cream px-3.5 py-1 text-xs font-bold text-ink"
            >
              {bankTopics.map((tp) => (
                <option key={tp} value={tp}>
                  Topic: {tp}
                </option>
              ))}
            </select>
            <span className="num-tabular text-xs font-semibold text-ink-3 ml-auto">
              {bank.length} of {EXERCISE_BANK.length} exercises
            </span>
          </div>

          {bank.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {bank.map((q) => (
                <div key={q.id} className="bg-cream border border-line/70 rounded-2xl p-5 shadow-card space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold bg-teal-soft text-teal-dark rounded-full px-2 py-0.5">
                      {q.type}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold rounded-full px-2 py-0.5",
                        q.level === "Easy"
                          ? "bg-teal-soft text-teal-dark"
                          : q.level === "Medium"
                          ? "bg-amber-soft text-amber-dark"
                          : "bg-coral-soft text-coral-dark"
                      )}
                    >
                      {q.level}
                    </span>
                    <span className="text-[10.5px] font-semibold text-ink-3 ml-auto inline-flex items-center gap-1.5">
                      <span>{q.topic}</span>
                      <span>·</span>
                      <bdi dir="rtl" lang="fa" className="font-fa">{q.topicFa}</bdi>
                    </span>
                  </div>

                  {q.options ? (
                    <MCQ
                      question={q.prompt}
                      options={q.options}
                      answer={q.options.indexOf(q.answer)}
                      explain={q.explain}
                      explainFa={q.explainFa}
                    />
                  ) : (
                    <div>
                      {hasPersian(q.prompt) ? (
                        <BidiFa as="p" text={q.prompt} className="font-bold text-[16px] text-ink block text-right mb-2.5" />
                      ) : (
                        <p dir="ltr" className="font-bold text-[15px] text-ink mb-2.5">{q.prompt}</p>
                      )}
                      {showAnswers ? (
                        <div className="bg-teal-soft rounded-xl px-4 py-3 text-[13.5px] space-y-1">
                          <p dir="ltr"><strong className="text-teal-dark">Answer:</strong> {q.answer}</p>
                          <p dir="ltr" className="text-[12.5px] text-ink-2">{q.explain}</p>
                          <BidiFa as="p" text={q.explainFa} className="text-[12px] text-teal-dark block text-right" />
                        </div>
                      ) : (
                        <p className="text-[12px] text-ink-3 inline-flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" /> Answer hidden — toggle Answer key above.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No exercises match these filters"
              fa="تمرینی با این فیلتر پیدا نشد."
              onReset={() => {
                setLevelFilter("All");
                setTopicFilter("All");
              }}
            />
          )}
        </div>
      )}

      {!studentLocked && showAnswers && (
        <div className="bg-amber-soft border border-amber/30 rounded-2xl p-5 animate-popIn">
          <p className="font-bold flex items-center gap-2 text-amber-dark text-[14px]">
            <Unlock className="w-4 h-4" /> Teacher Answer Key active
          </p>
          <p dir="ltr" className="text-[13px] text-[#5C4A1F] mt-1.5 leading-relaxed">
            For the full structured key with explanations and acceptable alternatives, export the separate <strong>Answer Key PDF</strong>.
          </p>
          <BidiFa
            as="p"
            text="کلید پاسخ کامل در فایل جداگانه‌ی Answer Key PDF قرار دارد."
            className="text-[12.5px] text-amber-dark mt-1 block text-right"
          />
        </div>
      )}
        </>
      )}
    </div>
  );
}

function TranslateCard({ fa, answer, hint, forcedReveal }: any) {
  const [show, setShow] = useState(false);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState(false);
  const revealed = show || forcedReveal;
  const ok = typed.trim().toLowerCase().replace(/\.$/, "") === answer.toLowerCase().replace(/\.$/, "");

  return (
    <div className="bg-cream rounded-2xl border border-line/80 p-5 shadow-card">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-amber-dark mb-1.5">
        Translate Persian → English
      </p>
      <BidiFa as="p" text={fa} className="text-[18px] font-bold text-ink mb-3 block text-right" />
      <input
        dir="ltr"
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value);
          setChecked(false);
        }}
        placeholder="Type your English sentence…"
        className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-[14px] text-ink placeholder:text-ink-3 mb-3"
      />
      <div className="flex items-center gap-2.5 flex-wrap">
        <button
          type="button"
          onClick={() => setChecked(true)}
          disabled={!typed.trim()}
          className="pressable rounded-full bg-teal hover:bg-teal-dark text-white px-4 py-1.5 text-xs font-bold disabled:opacity-40"
        >
          Check
        </button>
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="text-xs font-semibold text-ink-2 hover:text-ink inline-flex items-center gap-1"
        >
          {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {revealed ? "Hide" : "Reveal"}
        </button>
        <span dir="ltr" className="text-[11px] text-ink-3 ml-auto">
          Hint: {hint}
        </span>
      </div>
      {checked && (
        <div
          dir="ltr"
          className={cn(
            "mt-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold animate-popIn",
            ok ? "bg-teal-soft text-teal-dark" : "bg-coral-soft text-coral-dark"
          )}
        >
          {ok ? "Correct translation." : `Expected: "${answer}"`}
        </div>
      )}
      {revealed && (
        <div dir="ltr" className="mt-3 text-[13.5px] font-bold bg-paper border border-line/70 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span>&ldquo;{answer}&rdquo;</span>
          <AudioBtn text={answer} variant="light" size="sm" />
        </div>
      )}
    </div>
  );
}

function QuizRunner({ quiz, onExit, onScore }: any) {
  const [idx, setIdx] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const q = quiz.questions[idx];

  const choose = (i: number) => {
    if (sel !== null) return;
    setSel(i);
    if (i === q.answer) setScore(score + 1);
  };
  const next = () => {
    if (idx === quiz.questions.length - 1) {
      setFinished(true);
      onScore(score);
    } else {
      setIdx(idx + 1);
      setSel(null);
    }
  };

  if (finished) {
    const pct = Math.round((score / quiz.questions.length) * 100);
    return (
      <div className="max-w-lg mx-auto text-center animate-fadeUp py-10 bg-cream border border-line rounded-2xl p-8 shadow-card">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-soft flex items-center justify-center mb-4">
          <Trophy className="w-8 h-8 text-teal" />
        </div>
        <h2 className="font-display text-3xl font-bold text-ink">
          {pct >= 80 ? "Strong result." : pct >= 50 ? "Solid effort." : "Keep practicing."}
        </h2>
        <p className="num-tabular text-ink-2 mt-2">
          Score: <strong className="text-ink">{score} / {quiz.questions.length}</strong> ({pct}%)
        </p>
        <BidiFa
          as="p"
          text="برای تثبیت یادگیری، سوال‌هایی را که اشتباه زدید دوباره مرور کنید."
          className="text-sm text-ink-3 mt-1.5 block text-center"
        />
        <div className="mt-6 flex justify-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onExit}
            className="pressable rounded-full bg-ink text-white px-6 py-2.5 text-[13.5px] font-bold hover:bg-teal"
          >
            Back to practice
          </button>
          <button
            type="button"
            onClick={() => {
              setIdx(0);
              setSel(null);
              setScore(0);
              setFinished(false);
            }}
            className="pressable rounded-full border border-line bg-cream px-5 py-2.5 text-[13.5px] font-bold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-fadeUp space-y-4">
      <div className="flex justify-between items-center">
        <button
          type="button"
          onClick={onExit}
          className="text-[13px] font-bold text-ink-2 hover:text-ink inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" /> Exit quiz
        </button>
        <span className="num-tabular text-xs font-bold text-ink-3">
          Q {idx + 1} / {quiz.questions.length} · Score {score}
        </span>
      </div>
      <div className="h-2 bg-sand rounded-full overflow-hidden">
        <div
          className="h-full bg-teal rounded-full transition-all duration-300"
          style={{ width: `${((idx + 1) / quiz.questions.length) * 100}%` }}
        />
      </div>
      <div className="bg-cream rounded-2xl border border-line/80 p-6 sm:p-8 shadow-card">
        <BidiEn as="p" text={q.q} className="text-[18px] font-bold text-ink mb-5 block" />
        <div className="space-y-2">
          {q.options.map((o: string, i: number) => {
            const isAns = i === q.answer;
            const isSel = i === sel;
            return (
              <button
                type="button"
                key={i}
                disabled={sel !== null}
                onClick={() => choose(i)}
                dir="ltr"
                className={cn(
                  "pressable w-full text-left rounded-xl border px-4 py-3 text-[14px] font-semibold flex justify-between items-center",
                  sel !== null && isAns
                    ? "bg-teal text-white border-teal"
                    : sel !== null && isSel
                    ? "bg-coral text-white border-coral"
                    : sel === null
                    ? "border-line bg-paper hover:border-teal"
                    : "border-transparent opacity-45"
                )}
              >
                <span>{o}</span>
                {sel !== null && isAns && <Check className="w-4 h-4" />}
                {sel !== null && isSel && !isAns && <X className="w-4 h-4" />}
              </button>
            );
          })}
        </div>
        {sel !== null && (
          <div className="mt-4 pt-4 border-t border-line/70 animate-popIn">
            <p dir="ltr" className="text-[13.5px] font-medium text-ink-2 flex gap-2 items-start">
              <Lightbulb className="w-4 h-4 text-amber shrink-0 mt-0.5" />
              <span>{q.explain}</span>
            </p>
            <button
              type="button"
              onClick={next}
              className="pressable mt-4 rounded-full bg-ink hover:bg-teal text-white px-6 py-2.5 text-[13.5px] font-bold"
            >
              {idx === quiz.questions.length - 1 ? "See result" : "Next question"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============ EMPTY STATE ============ */
function EmptyState({ title, fa, onReset }: { title: string; fa: string; onReset?: () => void }) {
  return (
    <div className="bg-cream border border-dashed border-line-strong rounded-2xl py-12 px-6 text-center">
      <div className="w-11 h-11 rounded-2xl bg-sand text-ink-3 mx-auto flex items-center justify-center mb-3">
        <Search className="w-5 h-5" />
      </div>
      <p className="font-bold text-ink">{title}</p>
      <BidiFa as="p" text={fa} className="text-[13px] text-ink-3 mt-1 block text-center" />
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="pressable mt-4 rounded-full bg-ink text-white px-4 py-2 text-xs font-bold hover:bg-teal"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

/* ============ PDF STUDIO MODALS ============ */
function PdfModal({
  docs,
  isStudentScope,
  onClose,
  onPreview,
  onGen,
  generating,
  previewLoading,
  error,
}: {
  docs: PdfDocItem[];
  isStudentScope: boolean;
  onClose: () => void;
  onPreview: (d: PdfDocItem) => void;
  onGen: (d: PdfDocItem) => void;
  generating: { filename: string } | null;
  previewLoading: string;
  error: string;
}) {
  const [scope, setScope] = useState("all");
  const filtered = docs.filter((d) =>
    scope === "all"
      ? true
      : scope === "student"
      ? d.badge === "STUDENT"
      : scope === "teacher"
      ? d.badge.includes("TEACHER")
      : scope === "exercises"
      ? d.badge === "EXERCISES"
      : d.badge.includes("ANSWER")
  );

  return (
    <div
      className="fixed inset-0 z-[60] bg-ink/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6 animate-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="PDF Export Studio"
        className="bg-cream w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] p-6 sm:p-7 shadow-popover animate-modal border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
              <FileDown className="w-5 h-5 text-teal" /> PDF Export Studio
            </h2>
            <p className="text-[13.5px] text-ink-2 mt-1">
              Balanced, pre-paginated A4 documents with proper Persian RTL shaping &amp; repeating table headers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PDF studio"
            className="pressable w-9 h-9 rounded-full bg-sand hover:bg-line flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 bg-coral-soft border border-coral/25 text-coral-dark rounded-xl px-4 py-2.5 text-[13px] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 my-4">
          {(isStudentScope
            ? ([
                ["all", `All student files (${docs.length})`],
                ["student", "Handouts & guides"],
                ["exercises", "Workbook"],
              ] as const)
            : ([
                ["all", `All (${docs.length})`],
                ["student", "Student handouts"],
                ["teacher", "Teacher guides (private)"],
                ["exercises", "Workbook"],
                ["answer", "Answer key (private)"],
              ] as const)
          ).map(([id, l]) => (
            <button
              type="button"
              key={id}
              onClick={() => setScope(id)}
              className={cn(
                "pressable rounded-full px-3.5 py-1.5 text-xs font-bold border",
                scope === id
                  ? "bg-ink text-white border-ink"
                  : "bg-paper border-line text-ink-2 hover:text-ink"
              )}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {filtered.map((d) => (
            <div
              key={d.file}
              className="border border-line/80 rounded-2xl p-4.5 bg-white hover:border-line-strong transition-colors flex flex-col"
            >
              <span
                className="text-[9.5px] font-bold rounded-full px-2.5 py-0.5 text-white self-start tracking-wide"
                style={{ background: d.color }}
              >
                {d.badge}
              </span>
              <h3 className="font-bold mt-2.5 text-[14.5px] text-ink leading-snug">{d.title}</h3>
              <p className="text-[12.5px] text-ink-2 mt-1 leading-relaxed">{d.desc}</p>
              <BidiFa as="p" text={d.fa} className="text-[12px] text-ink-3 mt-1 block text-right" />
              <div className="flex gap-2 mt-auto pt-3.5">
                <button
                  type="button"
                  disabled={previewLoading === d.file}
                  onClick={() => onPreview(d)}
                  className="pressable inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-bold text-ink hover:border-ink disabled:opacity-50"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {previewLoading === d.file ? "Preparing…" : "Preview"}
                </button>
                <button
                  type="button"
                  disabled={previewLoading === d.file}
                  onClick={() => onGen(d)}
                  className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-4 py-1.5 text-xs font-bold hover:bg-teal disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" /> Save Vector PDF
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 bg-amber-soft/75 border border-amber/20 rounded-xl px-4 py-3 text-[12.5px] text-[#5C4A1F] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            {isStudentScope ? (
              <><strong>Student view:</strong> Private teacher guides and Answer Keys are hidden on student screens.</>
            ) : (
              <><strong>Strict separation:</strong> Teacher guides and Answer Keys are always exported separately from student files.</>
            )}
          </span>
          <BidiFa text="فایل مدرس و کلید پاسخ همیشه جداگانه صادر می‌شوند." className="text-[12px] text-amber-dark shrink-0" />
        </div>
      </div>
    </div>
  );
}

function PdfPreviewModal({
  title,
  html,
  filename,
  pageCount,
  onClose,
  onDownload,
  onPrint,
  generating,
}: any) {
  return (
    <div className="fixed inset-0 z-[70] bg-ink/80 backdrop-blur-xs flex flex-col animate-backdrop" onClick={onClose}>
      <div
        className="bg-ink text-white px-4 sm:px-5 py-3 flex flex-wrap items-center gap-3 border-b border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex-1">
          <p className="font-bold text-sm truncate">{title}</p>
          <p className="num-tabular text-[11px] text-white/60 truncate">
            {pageCount} A4 pages · Choose &ldquo;Save as PDF&rdquo; for selectable vector output matching Preview
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrint}
            className="pressable inline-flex items-center gap-1.5 bg-teal hover:bg-teal-dark text-white rounded-full px-4 py-2 text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" /> Save Vector PDF
          </button>
          <button
            type="button"
            disabled={!!generating}
            onClick={onDownload}
            title="Raster PNG fallback if print dialog is blocked"
            className="pressable inline-flex items-center gap-1.5 bg-white/12 hover:bg-white/22 text-white rounded-full px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5" /> PNG fallback
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="pressable w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Exact isolated iframe showing true A4 paginated pages */}
      <div className="flex-1 overflow-hidden p-3 sm:p-5 flex justify-center" onClick={(e) => e.stopPropagation()}>
        <iframe
          title={`Preview: ${title}`}
          srcDoc={html}
          className="w-full max-w-[860px] h-full rounded-xl shadow-popover bg-[#E8E2D5] border border-white/15"
        />
      </div>
    </div>
  );
}
