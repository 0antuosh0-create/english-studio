export type PracticeDifficulty = "recognition" | "controlled" | "application";

export type PracticeExerciseType =
  | "mcq"
  | "fill"
  | "order"
  | "error"
  | "match"
  | "translate"
  | "context";

export type LessonSummary = {
  lessonId: string;
  rule: string;
  ruleFa: string;
  whenToUse: string;
  whenToUseFa: string;
  formula: string;
  exception?: string;
  exceptionFa?: string;
  examples: { en: string; fa: string }[];
  mistake: { wrong: string; right: string; noteFa: string };
  readMinutes: string;
};

export type PracticeItem = {
  id: string;
  lessonId: string;
  stage: PracticeDifficulty;
  type: PracticeExerciseType;
  objective: string;
  instruction: string;
  instructionFa: string;
  prompt: string;
  promptFa?: string;
  options?: string[];
  words?: string[];
  pairs?: { en: string; fa: string }[];
  answer: string;
  acceptable?: string[];
  feedbackCorrect: string;
  feedbackCorrectFa: string;
  feedbackWrong: string;
  feedbackWrongFa: string;
  isReview?: boolean;
};

export type LessonPracticePack = {
  lessonId: string;
  cefr: string;
  estimatedMinutes: string;
  summary: LessonSummary;
  exercises: PracticeItem[];
  review: PracticeItem[];
};

export type GradeStatus = "exact" | "review" | "wrong";

export type GradeResult = {
  status: GradeStatus;
  ok: boolean;
  reason?: "exact" | "contraction" | "alternative" | "close_match" | "wrong";
};

export type PracticeAttemptRecord = {
  lessonId: string;
  completedAt: string;
  correctCount: number;
  totalCount: number;
  missedIds: string[];
  answers: Record<string, { value: string; ok: boolean; status?: GradeStatus }>;
};

export type PracticeProgressMap = Record<string, PracticeAttemptRecord>;
