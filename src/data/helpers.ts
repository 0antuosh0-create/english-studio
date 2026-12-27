import { GRAMMAR, FIRST_LESSON } from "./content";
import { EXTRA_GRAMMAR, STAGES } from "./curriculum";

export const ALL_GRAMMAR = [...GRAMMAR, ...EXTRA_GRAMMAR];

export const LESSON_NUM = (id: string) => parseInt(id.replace("g", ""), 10) || 1;

/**
 * Pedagogically accurate stage mapping (preserves all original g1..g42 IDs so
 * localStorage progress is never invalidated).
 * - Stage 1 (Foundations, Pre-A1–A1): Alphabet, Numbers/Time, Pronouns, TO BE, Articles, Plurals, Possessives, Demonstratives, Question Words
 * - Stage 2 (Elementary, A1): Present Simple, Prepositions, Frequency, Have, There is/are, Some/Any, Can, Imperatives, Object & Possessive Pronouns, Describing, Shopping
 * - Stage 3 (Elementary Plus, A2): Present Continuous, Past Simple (Intro/Regular/Irregular/TO BE), Going To, Will, Comparatives, Much/Many, Should, Must/Have To, Phrasal Verbs
 * - Stage 4 (Pre-Intermediate, B1): Present Perfect, PP vs Past Simple, Past Continuous, First Conditional, Passive, Relative Clauses, Opinions, Connecting Ideas
 */
const STAGE_MAP: Record<string, number> = {
  g13: 0, g14: 0, g1: 0, g2: 0, g3: 0, g4: 0, g5: 0, g6: 0, g7: 0, g9: 0,
  g8: 1, g10: 1, g15: 1, g16: 1, g17: 1, g18: 1, g19: 1, g20: 1, g21: 1, g22: 1, g23: 1, g24: 1,
  g11: 2, g12: 2, g25: 2, g26: 2, g27: 2, g28: 2, g29: 2, g30: 2, g31: 2, g32: 2, g33: 2, g34: 2,
  g35: 3, g36: 3, g37: 3, g38: 3, g39: 3, g40: 3, g41: 3, g42: 3,
};

export const STAGE_OF = (id: string) => STAGES[STAGE_MAP[id] ?? 0];

/** Ordered grammar sequence following genuine CEFR progression Pre-A1 → B1. */
export const ORDERED_GRAMMAR_IDS = [
  // Stage 1: Foundations (Pre-A1–A1)
  "g13", "g14", "g1", "g2", "g3", "g4", "g5", "g6", "g7", "g9",
  // Stage 2: Elementary (A1)
  "g8", "g10", "g15", "g16", "g17", "g18", "g19", "g20", "g21", "g22", "g23", "g24",
  // Stage 3: Elementary Plus (A2)
  "g11", "g12", "g25", "g26", "g27", "g28", "g29", "g30", "g31", "g32", "g33", "g34",
  // Stage 4: Pre-Intermediate (B1)
  "g35", "g36", "g37", "g38", "g39", "g40", "g41", "g42",
];

export const ORDERED_GRAMMAR = ORDERED_GRAMMAR_IDS.map((id) =>
  ALL_GRAMMAR.find((g) => g.id === id)!
).filter(Boolean);

export const GRAMMAR_DISPLAY_INDEX = (id: string) => {
  const idx = ORDERED_GRAMMAR_IDS.indexOf(id);
  return idx >= 0 ? idx + 1 : LESSON_NUM(id);
};

export const TOTAL_LESSON_MINUTES = FIRST_LESSON.reduce(
  (acc, s) => acc + (parseInt(s.time, 10) || 0),
  0
);
