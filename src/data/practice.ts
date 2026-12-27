import { ORDERED_GRAMMAR_IDS } from "./helpers.ts";
import { PRACTICE_STAGE_1 } from "./practiceStage1.ts";
import { PRACTICE_STAGE_2 } from "./practiceStage2.ts";
import { PRACTICE_STAGE_3 } from "./practiceStage3.ts";
import { PRACTICE_STAGE_4 } from "./practiceStage4.ts";
import type { GradeResult, LessonPracticePack, PracticeItem } from "./practiceTypes.ts";

export * from "./practiceTypes.ts";

/**
 * Single source of truth for all 42 grammar Practice Packs (Pre-A1 → B1),
 * keyed by original lesson ID (g1..g42) so localStorage progress stays stable.
 */
export const PRACTICE_PACKS: Record<string, LessonPracticePack> = {
  ...PRACTICE_STAGE_1,
  ...PRACTICE_STAGE_2,
  ...PRACTICE_STAGE_3,
  ...PRACTICE_STAGE_4,
};

/** All 42 packs ordered along the true CEFR teaching sequence. */
export const PRACTICE_PACK_LIST: LessonPracticePack[] = ORDERED_GRAMMAR_IDS.map(
  (id) => PRACTICE_PACKS[id]
).filter((p): p is LessonPracticePack => Boolean(p));

export function getPracticePack(lessonId: string): LessonPracticePack | undefined {
  return PRACTICE_PACKS[lessonId];
}

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, "i am"],
  [/\byou're\b/g, "you are"],
  [/\bwe're\b/g, "we are"],
  [/\bthey're\b/g, "they are"],
  [/\bhe's\b/g, "he is"],
  [/\bshe's\b/g, "she is"],
  [/\bit's\b/g, "it is"],
  [/\bthat's\b/g, "that is"],
  [/\bthere's\b/g, "there is"],
  [/\bwhat's\b/g, "what is"],
  [/\bwhere's\b/g, "where is"],
  [/\bwho's\b/g, "who is"],
  [/\bisn't\b/g, "is not"],
  [/\baren't\b/g, "are not"],
  [/\bwasn't\b/g, "was not"],
  [/\bweren't\b/g, "were not"],
  [/\bdon't\b/g, "do not"],
  [/\bdoesn't\b/g, "does not"],
  [/\bdidn't\b/g, "did not"],
  [/\bwon't\b/g, "will not"],
  [/\bcan't\b/g, "cannot"],
  [/\bcan not\b/g, "cannot"],
  [/\bcouldn't\b/g, "could not"],
  [/\bshouldn't\b/g, "should not"],
  [/\bmustn't\b/g, "must not"],
  [/\bhaven't\b/g, "have not"],
  [/\bhasn't\b/g, "has not"],
  [/\bi'll\b/g, "i will"],
  [/\byou'll\b/g, "you will"],
  [/\bhe'll\b/g, "he will"],
  [/\bshe'll\b/g, "she will"],
  [/\bwe'll\b/g, "we will"],
  [/\bthey'll\b/g, "they will"],
  [/\bi'd\b/g, "i would"],
  [/\byou'd\b/g, "you would"],
  [/\bi've\b/g, "i have"],
  [/\byou've\b/g, "you have"],
  [/\bwe've\b/g, "we have"],
  [/\bthey've\b/g, "they have"],
];

const STOP_WORDS = new Set(["a", "an", "the", "to", "of", "please", "very"]);

/** Normalize learner input for forgiving, deterministic answer checking. */
export function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u2018\u2019\u2032`]/g, "'")
    .replace(/[.,!?;:"()[\]{}]+/g, " ")
    .replace(/\s*\/\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Expand common English contractions for equivalent comparison. */
export function expandContractions(input: string): string {
  let s = normalizeAnswer(input);
  for (const [re, rep] of CONTRACTIONS) {
    s = s.replace(re, rep);
  }
  return s.replace(/\s+/g, " ").trim();
}

/**
 * 3-tier deterministic grading:
 * - "exact": verified exact, contraction-equivalent, or curated acceptable match
 * - "review": potentially valid free-text alternative (never silently marked correct)
 * - "wrong": clearly incorrect
 */
export function gradePracticeAnswer(item: PracticeItem, userInput: string): GradeResult {
  if (item.type === "match") {
    return userInput === "matched"
      ? { status: "exact", ok: true, reason: "exact" }
      : { status: "wrong", ok: false, reason: "wrong" };
  }

  const rawUser = normalizeAnswer(userInput);
  if (!rawUser) return { status: "wrong", ok: false, reason: "wrong" };

  const primary = normalizeAnswer(item.answer);
  if (rawUser === primary) {
    return { status: "exact", ok: true, reason: "exact" };
  }

  const alts = (item.acceptable ?? []).map(normalizeAnswer);
  if (alts.includes(rawUser)) {
    return { status: "exact", ok: true, reason: "alternative" };
  }

  // Contraction-equivalent matching (e.g., "I'm not tired" == "I am not tired")
  const expUser = expandContractions(userInput);
  const expPrimary = expandContractions(item.answer);
  const expAlts = (item.acceptable ?? []).map(expandContractions);
  if (expUser === expPrimary || expAlts.includes(expUser)) {
    return { status: "exact", ok: true, reason: "contraction" };
  }

  // Free-text close match detection (NEVER auto-passes; flags manual review)
  if ((item.type === "translate" || (item.type === "fill" && !item.options)) && expUser.includes(" ")) {
    const userTokens = expUser.split(" ").filter((t) => !STOP_WORDS.has(t));
    if (userTokens.length >= 2) {
      for (const candidate of [expPrimary, ...expAlts]) {
        const candTokens = candidate.split(" ").filter((t) => !STOP_WORDS.has(t));
        if (candTokens.length === 0) continue;
        const candSet = new Set(candTokens);
        const hits = userTokens.filter((t) => candSet.has(t)).length;
        const recall = hits / candTokens.length;
        const precision = hits / userTokens.length;
        // Word-order variation or minor extra/missing polite word
        if (recall >= 0.7 && precision >= 0.65) {
          return { status: "review", ok: false, reason: "close_match" };
        }
      }
    }
  }

  return { status: "wrong", ok: false, reason: "wrong" };
}

export function checkPracticeAnswer(item: PracticeItem, userInput: string): boolean {
  return gradePracticeAnswer(item, userInput).ok;
}

/** Return flat items array (main focused exercises + quick review). */
export function getAllPackItems(pack: LessonPracticePack): PracticeItem[] {
  return [...pack.exercises, ...pack.review];
}
