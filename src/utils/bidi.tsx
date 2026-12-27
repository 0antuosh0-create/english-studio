import React from "react";

const PERSIAN_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * Matches an embedded LTR run inside Persian text (GREEDY — never splits letters):
 * - IPA transcriptions like /kæt/, /ˈsɪt.i/, /ɡəʊ/
 * - Suffix tokens like -s, -es, -ed, -ing, -ies, -s/es
 * - Full English words/phrases including contractions, slashes, arrows,
 *   plus optional trailing ...? or ... when it belongs to an English prompt.
 */
const CLEAN_LTR_RE =
  /\/[A-Za-zˈˌæɑɒəɜɪʊʌɔθðʃʒŋɡːɾ.]+\/|(?<![A-Za-z0-9])-[A-Za-z]+(?:\/[A-Za-z]+)*|[A-Za-z][A-Za-z0-9'’-]*(?:\/[A-Za-z0-9'’-]+)*(?:(?:\s*(?:→|←|\+|&|\/)\s*|\s+,\s*|,\s+|\s+)[A-Za-z0-9'’-]+(?:\/[A-Za-z0-9'’-]+)*)*(?:\.\.\.\?|\.\.\.)?/g;

export type BidiSegment = { kind: "fa" | "ltr"; value: string };

export function hasPersian(text: string): boolean {
  return PERSIAN_RE.test(text);
}

/**
 * Split a predominantly Persian string into RTL Persian segments and isolated
 * LTR Latin/IPA/symbol runs so punctuation and word order never flip.
 */
export function splitBidiSegments(text: string): BidiSegment[] {
  if (!text) return [];
  const out: BidiSegment[] = [];
  let last = 0;

  CLEAN_LTR_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CLEAN_LTR_RE.exec(text)) !== null) {
    let raw = match[0];
    const start = match.index;

    // Trim any accidental trailing spaces/commas/hyphens outside the LTR token
    while (raw.length > 0 && /[\s,]$/.test(raw)) {
      raw = raw.slice(0, -1);
    }
    // Keep trailing "." out unless it's part of "..." or "...?"
    if (raw.endsWith(".") && !raw.endsWith("...") && !raw.endsWith("...?")) {
      raw = raw.slice(0, -1);
    }
    if (!raw || /^[+\-–—./=]+$/.test(raw)) continue;

    if (start > last) {
      out.push({ kind: "fa", value: text.slice(last, start) });
    }
    out.push({ kind: "ltr", value: raw });
    last = start + raw.length;
  }

  if (last < text.length) {
    out.push({ kind: "fa", value: text.slice(last) });
  }
  return out;
}

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * HTML string variant of BidiFa for PDF templates.
 * Wraps embedded English/IPA tokens in <bdi dir="ltr" class="ltr-run"> inside RTL Persian context.
 */
export function bidiFaHTML(text: string): string {
  if (!text) return "";
  return splitBidiSegments(text)
    .map((seg) =>
      seg.kind === "ltr"
        ? `<bdi dir="ltr" class="ltr-run">${escapeHtml(seg.value)}</bdi>`
        : escapeHtml(seg.value)
    )
    .join("");
}

/**
 * Render Persian text with automatic RTL context and isolated LTR runs for
 * embedded English words, grammar formulas, contractions, arrows, and IPA.
 */
export function BidiFa({
  text,
  className = "",
  as: Tag = "span",
}: {
  text: string;
  className?: string;
  as?: "span" | "p" | "div" | "h3" | "h4" | "li";
}) {
  const segments = splitBidiSegments(text);
  return (
    <Tag dir="rtl" lang="fa" className={`font-fa bidi-fa ${className}`.trim()}>
      {segments.map((seg, i) =>
        seg.kind === "ltr" ? (
          <bdi key={i} dir="ltr" lang="en" className="bidi-ltr-run">
            {seg.value}
          </bdi>
        ) : (
          <React.Fragment key={i}>{seg.value}</React.Fragment>
        )
      )}
    </Tag>
  );
}

/**
 * Render an English string that may contain small Persian glosses (e.g. "I = من").
 */
export function BidiEn({
  text,
  className = "",
  as: Tag = "span",
}: {
  text: string;
  className?: string;
  as?: "span" | "p" | "div";
}) {
  if (!hasPersian(text)) {
    return (
      <Tag dir="ltr" lang="en" className={className}>
        {text}
      </Tag>
    );
  }
  // Split out Persian runs (including ZWNJ and Persian punctuation inside them)
  const parts = text.split(/([\u0600-\u06FF\u200C]+(?:\s+[\u0600-\u06FF\u200C]+)*)/g);
  return (
    <Tag dir="ltr" lang="en" className={className}>
      {parts.map((part, i) =>
        hasPersian(part) ? (
          <bdi key={i} dir="rtl" lang="fa" className="font-fa bidi-fa-inline">
            {part}
          </bdi>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </Tag>
  );
}

/** HTML variant for English strings containing small Persian glosses in PDFs. */
export function bidiEnHTML(text: string): string {
  if (!text) return "";
  if (!hasPersian(text)) return escapeHtml(text);
  const parts = text.split(/([\u0600-\u06FF\u200C]+(?:\s+[\u0600-\u06FF\u200C]+)*)/g);
  return parts
    .map((part) =>
      hasPersian(part)
        ? `<bdi dir="rtl" lang="fa" class="fa fa-inline">${escapeHtml(part)}</bdi>`
        : escapeHtml(part)
    )
    .join("");
}

/**
 * Explicitly ensure required Google Font families & weights are loaded
 * before DOM measurement or html2canvas PDF rendering.
 */
export async function ensureStudioFontsLoaded(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  const specs = [
    '400 14px "Plus Jakarta Sans"',
    '500 14px "Plus Jakarta Sans"',
    '600 14px "Plus Jakarta Sans"',
    '700 14px "Plus Jakarta Sans"',
    '800 14px "Plus Jakarta Sans"',
    '600 28px "Fraunces"',
    '700 32px "Fraunces"',
    '400 14px "Vazirmatn"',
    '500 14px "Vazirmatn"',
    '600 14px "Vazirmatn"',
    '700 14px "Vazirmatn"',
    '800 14px "Vazirmatn"',
  ];
  await Promise.allSettled(specs.map((s) => document.fonts.load(s)));
  await document.fonts.ready;
}
