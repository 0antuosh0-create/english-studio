import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { PRACTICE_STAGE_1 } from "../src/data/practiceStage1.ts";
import { PRACTICE_STAGE_2 } from "../src/data/practiceStage2.ts";
import { PRACTICE_STAGE_3 } from "../src/data/practiceStage3.ts";
import { PRACTICE_STAGE_4 } from "../src/data/practiceStage4.ts";
import type { GradeResult, LessonPracticePack, PracticeItem } from "../src/data/practiceTypes.ts";

const ALL_PACKS: Record<string, LessonPracticePack> = {
  ...PRACTICE_STAGE_1,
  ...PRACTICE_STAGE_2,
  ...PRACTICE_STAGE_3,
  ...PRACTICE_STAGE_4,
};

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, "i am"], [/\byou're\b/g, "you are"], [/\bwe're\b/g, "we are"],
  [/\bthey're\b/g, "they are"], [/\bhe's\b/g, "he is"], [/\bshe's\b/g, "she is"],
  [/\bit's\b/g, "it is"], [/\bisn't\b/g, "is not"], [/\baren't\b/g, "are not"],
  [/\bdon't\b/g, "do not"], [/\bdoesn't\b/g, "does not"], [/\bdidn't\b/g, "did not"],
  [/\bwon't\b/g, "will not"], [/\bcan't\b/g, "cannot"], [/\bcan not\b/g, "cannot"],
  [/\bi'll\b/g, "i will"], [/\bi'd\b/g, "i would"], [/\bwasn't\b/g, "was not"],
];
const STOP = new Set(["a", "an", "the", "to", "of", "please", "very"]);

function norm(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u2018\u2019\u2032`]/g, "'")
    .replace(/[.,!?;:"()[\]{}]+/g, " ")
    .replace(/\s*\/\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function expand(input: string): string {
  let s = norm(input);
  for (const [re, rep] of CONTRACTIONS) s = s.replace(re, rep);
  return s.replace(/\s+/g, " ").trim();
}
function grade(item: PracticeItem, userInput: string): GradeResult {
  if (item.type === "match") {
    return userInput === "matched"
      ? { status: "exact", ok: true, reason: "exact" }
      : { status: "wrong", ok: false, reason: "wrong" };
  }
  const ru = norm(userInput);
  if (!ru) return { status: "wrong", ok: false, reason: "wrong" };
  if (ru === norm(item.answer)) return { status: "exact", ok: true, reason: "exact" };
  if ((item.acceptable ?? []).map(norm).includes(ru)) return { status: "exact", ok: true, reason: "alternative" };
  const eu = expand(userInput);
  if (eu === expand(item.answer) || (item.acceptable ?? []).map(expand).includes(eu)) {
    return { status: "exact", ok: true, reason: "contraction" };
  }
  if ((item.type === "translate" || (item.type === "fill" && !item.options)) && eu.includes(" ")) {
    const ut = eu.split(" ").filter((t) => !STOP.has(t));
    if (ut.length >= 2) {
      for (const c of [expand(item.answer), ...(item.acceptable ?? []).map(expand)]) {
        const ct = c.split(" ").filter((t) => !STOP.has(t));
        const cs = new Set(ct);
        const hits = ut.filter((t) => cs.has(t)).length;
        if (ct.length > 0 && hits / ct.length >= 0.7 && hits / ut.length >= 0.65) {
          return { status: "review", ok: false, reason: "close_match" };
        }
      }
    }
  }
  return { status: "wrong", ok: false, reason: "wrong" };
}

describe("English Studio — Practice V2 Integrity & Grading", () => {
  it("contains exactly all 42 grammar lessons (g1..g42)", () => {
    assert.equal(Object.keys(ALL_PACKS).length, 42);
    for (let i = 1; i <= 42; i++) assert.ok(ALL_PACKS[`g${i}`], `Missing g${i}`);
  });

  it("validates concise summaries, 4–6 exercises, and 2–3 review items", () => {
    for (const [id, pack] of Object.entries(ALL_PACKS)) {
      assert.ok(pack.summary.rule.length >= 20 && pack.summary.rule.length <= 165, `${id}: rule length ${pack.summary.rule.length}`);
      assert.ok(pack.summary.ruleFa.length >= 15, `${id}: ruleFa too short`);
      assert.ok(pack.summary.formula.length >= 4, `${id}: formula empty`);
      assert.ok(pack.exercises.length >= 4 && pack.exercises.length <= 6, `${id}: exercises count`);
      assert.ok(pack.review.length >= 2 && pack.review.length <= 3, `${id}: review count`);
    }
  });

  it("has globally unique item IDs, no duplicate prompts, and substantive feedback", () => {
    const seen = new Set<string>();
    for (const [id, pack] of Object.entries(ALL_PACKS)) {
      const prompts = new Set<string>();
      for (const it of [...pack.exercises, ...pack.review]) {
        assert.ok(!seen.has(it.id), `Duplicate ID ${it.id}`);
        seen.add(it.id);
        const p = norm(it.prompt);
        assert.ok(!prompts.has(p), `${id}: duplicate prompt "${it.prompt}"`);
        prompts.add(p);
        assert.ok(it.feedbackWrong.length >= 28, `${id}/${it.id}: feedbackWrong too short: "${it.feedbackWrong}"`);
      }
    }
    assert.equal(seen.size, 255);
  });

  it("passes 3-tier grading regression checks (contractions, alternatives, close match never auto-passes)", () => {
    const g3r1 = ALL_PACKS.g3.review.find((x) => x.id === "g3-r1")!;
    assert.equal(grade(g3r1, "is not").ok, true);
    assert.equal(grade(g3r1, "isn't").ok, true);
    assert.equal(grade(g3r1, "aren't").ok, false);

    const g19r2 = ALL_PACKS.g19.review.find((x) => x.id === "g19-r2")!;
    assert.equal(grade(g19r2, "May I sit here?").ok, true);
    assert.equal(grade(g19r2, "Could I sit here?").ok, true);

    const g2e5 = ALL_PACKS.g2.exercises.find((x) => x.id === "g2-e5")!;
    assert.equal(grade(g2e5, "I'm a student.").ok, true);
    assert.equal(grade(g2e5, "i am student").status, "review");
    assert.equal(grade(g2e5, "i am student").ok, false, "Close match must NOT silently auto-pass!");

    const g8r2 = ALL_PACKS.g8.review.find((x) => x.id === "g8-r2")!;
    assert.equal(grade(g8r2, "She works in hospital").status, "review");
    assert.equal(grade(g8r2, "She works in hospital").ok, false);
  });

  it("validates every answer key matches its control across all 255 items", () => {
    for (const [id, pack] of Object.entries(ALL_PACKS)) {
      for (const it of [...pack.exercises, ...pack.review]) {
        if (it.type === "mcq" || it.type === "error" || it.type === "context" || (it.type === "fill" && it.options)) {
          assert.ok(it.options && it.options.length >= 2, `${id}/${it.id}: missing options`);
          assert.ok(it.options.includes(it.answer), `${id}/${it.id}: answer not in options`);
          assert.equal(grade(it, it.answer).ok, true);
        } else if (it.type === "order") {
          assert.equal(norm(it.words!.join(" ")), norm(it.answer), `${id}/${it.id}: order mismatch`);
        } else if (it.type === "match") {
          assert.equal(it.answer, "matched");
          assert.equal(grade(it, "matched").ok, true);
        } else {
          assert.equal(grade(it, it.answer).ok, true);
        }
      }
    }
  });

  it("has zero duplicate English terms across all 88 vocabulary entries", () => {
    const content = readFileSync(join(process.cwd(), "src/data/content.ts"), "utf8");
    const curriculum = readFileSync(join(process.cwd(), "src/data/curriculum.ts"), "utf8");
    const extract = (src: string, prefix: string) => {
      const re = new RegExp(`id:"${prefix}\\d+",\\s*en:"([^"]+)"`, "g");
      const out: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = re.exec(src)) !== null) out.push(m[1].trim().toLowerCase());
      return out;
    };
    const words = [...extract(content, "v"), ...extract(curriculum, "x")];
    assert.equal(words.length, 88);
    assert.equal(new Set(words).size, 88);
  });
});
