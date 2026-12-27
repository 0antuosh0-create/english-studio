import { jsPDF } from "jspdf";
// @ts-ignore - html2canvas is installed via html2pdf.js
import html2canvas from "html2canvas";
import { VOCAB, FIRST_LESSON, DIALOGUES } from "../data/content";
import {
  EXTRA_VOCAB,
  READINGS,
  SPEAKING_TASKS,
  WRITING_TASKS,
  HOMEWORK,
  STAGES,
} from "../data/curriculum";
import {
  ORDERED_GRAMMAR as ALL_G,
  STAGE_OF,
  GRAMMAR_DISPLAY_INDEX,
  TOTAL_LESSON_MINUTES,
} from "../data/helpers";
import { EXERCISE_BANK, READING_PASSAGE } from "../data/exercises";
import { PRACTICE_PACKS, PRACTICE_PACK_LIST } from "../data/practice";
import { SURVIVAL_PHRASES, GRAMMAR_TABLES, PRONUNCIATION_COACHING } from "../data/pedagogy";
import { bidiFaHTML, bidiEnHTML } from "../utils/bidi";
import vazirmatnVarUrl from "../assets/fonts/vazirmatn-arabic-var.woff2?inline";
import jakartaVarUrl from "../assets/fonts/plus-jakarta-sans-var.woff2?inline";
import frauncesVarUrl from "../assets/fonts/fraunces-var.woff2?inline";

const ALL_V = [...VOCAB, ...EXTRA_VOCAB];
const VER = "v5.0";
const TODAY = () =>
  new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/* Exact A4 dimensions at 96 CSS DPI — generous Butterick print margins */
const PAGE_W = 794;
const PAGE_H = 1122;
const HEADER_H = 56;
const FOOTER_H = 48;
const PAD_BOTTOM = 26;
const BODY_MAX_H = PAGE_H - HEADER_H - FOOTER_H - PAD_BOTTOM; // ~992px usable editorial body

export const PDF_FONTS_LINK =
  "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Vazirmatn:wght@400;500;600;700;800&display=swap";

export function pdfStyles(): string {
  return `<style>
    @page { size: A4 portrait; margin: 0; }
    /* 100% Offline-ready local variable fonts (English + Persian) */
    @font-face {
      font-family: 'Plus Jakarta Sans';
      font-style: normal;
      font-weight: 400 800;
      font-display: swap;
      src: url('${jakartaVarUrl}') format('woff2');
    }
    @font-face {
      font-family: 'Fraunces';
      font-style: normal;
      font-weight: 500 700;
      font-display: swap;
      src: url('${frauncesVarUrl}') format('woff2');
    }
    @font-face {
      font-family: 'Vazirmatn';
      font-style: normal;
      font-weight: 400 800;
      font-display: swap;
      src: url('${vazirmatnVarUrl}') format('woff2');
    }
    * {
      box-sizing: border-box; margin: 0; padding: 0;
      print-color-adjust: exact !important;
      -webkit-print-color-adjust: exact !important;
    }
    html, body {
      width: 100%;
      min-width: ${PAGE_W}px;
      background: #E8E2D5;
      color: #1B2430;
      font-family: 'Plus Jakarta Sans', 'Vazirmatn', system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
      font-size: 12px;
      line-height: 1.5;
    }
    @media print {
      html, body { background: #FFFDF9 !important; width: 210mm; min-width: 0; margin: 0 !important; padding: 0 !important; }
      .pdf-page, .pdf-cover { margin: 0 !important; box-shadow: none !important; page-break-after: always; break-after: page; }
      .pdf-page:last-child, .pdf-cover:last-child { page-break-after: auto; break-after: auto; }
    }

    /* Fonts & Bidi */
    .disp {
      font-family: 'Fraunces', 'Vazirmatn', Georgia, serif;
      font-variant-numeric: lining-nums tabular-nums;
      letter-spacing: -0.02em;
    }
    .fa {
      font-family: 'Vazirmatn', 'Plus Jakarta Sans', sans-serif;
      letter-spacing: 0 !important;
      text-transform: none !important;
      line-height: 1.8;
    }
    .rtl-block {
      direction: rtl;
      text-align: right;
      unicode-bidi: isolate;
      font-family: 'Vazirmatn', 'Plus Jakarta Sans', sans-serif;
      letter-spacing: 0 !important;
      text-transform: none !important;
      line-height: 1.85;
    }
    .fa-inline {
      direction: rtl;
      unicode-bidi: isolate;
      font-family: 'Vazirmatn', 'Plus Jakarta Sans', sans-serif;
      letter-spacing: 0 !important;
    }
    .ltr-run {
      direction: ltr;
      unicode-bidi: isolate;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-variant-numeric: lining-nums tabular-nums;
      display: inline;
      padding: 0 2px;
    }
    .ltr { direction: ltr; text-align: left; unicode-bidi: isolate; }
    .num { font-variant-numeric: lining-nums tabular-nums; }

    /* Real A4 Sheet */
    .pdf-page {
      width: ${PAGE_W}px;
      height: ${PAGE_H}px;
      background: #FFFDF9;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      margin: 0 auto 18px;
      box-shadow: 0 8px 28px rgba(27,36,48,0.16);
      page-break-after: always;
      break-after: page;
    }
    .pdf-page:last-child { page-break-after: auto; break-after: auto; }

    .pdf-header {
      height: ${HEADER_H}px;
      padding-block: 22px 9px;
      padding-inline: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid #19222E;
      margin-inline: 54px;
      flex-shrink: 0;
    }
    .pdf-header-brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #19222E;
    }
    .pdf-header-dot {
      width: 18px; height: 18px; border-radius: 2px;
      background: #19222E; color: #FBF8F1;
      display: inline-flex; align-items: center; justify-content: center;
      font-family: 'Fraunces', serif; font-size: 10.5px; font-weight: 700;
      line-height: 1; letter-spacing: 0; flex-shrink: 0;
    }
    .pdf-header-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 8.5px;
      font-weight: 700;
      color: #5C5549;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .pdf-body {
      flex: 1;
      padding-block: 22px 12px;
      padding-inline: 54px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .pdf-footer {
      height: ${FOOTER_H}px;
      margin-inline: 54px;
      padding-block: 9px 18px;
      padding-inline: 0;
      border-top: 0.75px solid #D8CFC0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 8.4px;
      letter-spacing: 0.03em;
      color: #6C6354;
      flex-shrink: 0;
    }

    /* Editorial Printed Book Cover — warm cotton paper, symmetric grid */
    .pdf-cover {
      width: ${PAGE_W}px;
      height: ${PAGE_H}px;
      background: #FBF8F1;
      color: #19222E;
      padding-block: 56px 50px;
      padding-inline: 64px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
      margin: 0 auto 18px;
      box-shadow: 0 8px 28px rgba(27,36,48,0.14);
      page-break-after: always;
      break-after: page;
    }
    .cover-accent-bar {
      width: 48px; height: 3px;
      margin-bottom: 18px;
    }

    /* Editorial Exercise Styles — open hairline rhythm, zero card soup */
    .ex-item {
      padding: 10px 0 11px;
      border-bottom: 0.75px solid #E5DDD0;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .ex-item:last-child { border-bottom: none; }
    .ex-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      margin-bottom: 4px;
    }
    .ex-num {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 12px;
      font-weight: 700;
      color: #19222E;
      font-variant-numeric: lining-nums tabular-nums;
      min-width: 22px;
      display: inline-block;
    }
    .ex-kicker {
      font-size: 7.4px;
      font-weight: 700;
      letter-spacing: 0.11em;
      text-transform: uppercase;
      color: #6C6354;
    }
    .ex-prompt {
      font-size: 11.4px;
      line-height: 1.52;
      color: #19222E;
      font-weight: 600;
      margin-bottom: 5px;
    }
    .ex-blank {
      display: inline-block;
      border-bottom: 1.2px solid #445162;
      min-width: 82px;
      height: 15px;
      vertical-align: -2px;
      margin: 0 3px;
    }
    .ex-write-rule {
      border-bottom: 0.9px solid #B5AA96;
      height: 28px;
      width: 100%;
    }
    .ex-write-rule-sm {
      border-bottom: 0.9px solid #C5BBA9;
      height: 23px;
      width: 100%;
    }
    .ex-circle {
      display: inline-block;
      width: 11px;
      height: 11px;
      border: 1.15px solid #445162;
      border-radius: 50%;
      flex-shrink: 0;
      vertical-align: -1.5px;
    }
    .ex-word-bank {
      font-size: 10.3px;
      color: #2A3441;
      padding: 5px 0 3px;
      letter-spacing: 0.01em;
    }
    .ex-sep {
      color: #9E9380;
      margin: 0 7px;
      font-weight: 400;
    }
    .ed-sec-rule {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 1.25px solid #19222E;
      padding: 10px 0 4px;
      margin: 8px 0 4px;
    }
    .ed-sec-title {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 14px;
      font-weight: 700;
      color: #19222E;
      letter-spacing: -0.01em;
    }
    .ed-sec-meta {
      font-size: 7.8px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #6C6354;
    }
    .ed-table {
      width: 100%;
      border-collapse: collapse;
    }
    .ed-table td {
      padding: 5.5px 6px;
      border-bottom: 0.75px solid #E5DDD0;
      vertical-align: top;
      line-height: 1.48;
      color: #19222E;
    }
    .ed-table tr:last-child td { border-bottom: none; }
    .stage-divider-page {
      height: 820px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 0 28px;
    }

    /* Headings & Sections */
    .sec-head {
      padding-top: 10px;
      padding-bottom: 10px;
      margin-bottom: 12px;
      border-bottom: 1.5px solid #19222E;
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .sec-head h2 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 19px;
      font-weight: 700;
      color: #19222E;
      line-height: 1.32;
      letter-spacing: -0.015em;
    }
    .sec-sub {
      font-size: 10.5px;
      color: #4B5868;
      margin-top: -4px;
      margin-bottom: 10px;
      line-height: 1.55;
    }
    .cat-head {
      font-size: 12px;
      font-weight: 800;
      color: #1B2430;
      padding: 6px 0 4px;
      margin-top: 6px;
      border-bottom: 1px solid #E4DCCB;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    /* Badges — flex-centered so Chromium vector & html2canvas match identically */
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #E7F2EF;
      color: #0A5E51;
      border-radius: 99px;
      padding: 3px 8px;
      line-height: 1.1;
      font-size: 8.5px;
      font-weight: 800;
      letter-spacing: 0.04em;
      white-space: nowrap;
      vertical-align: middle;
    }
    .badge-amber { background: #FBF1E1; color: #7A4608; }
    .badge-coral { background: #FCEEE9; color: #8E2E19; }
    .badge-ink { background: #1B2430; color: #FFFFFF; }
    .badge-sand { background: #F1ECE1; color: #4B5868; }

    /* Surfaces & Cards */
    .card {
      background: #FFFFFF;
      border: 1px solid #E4DCCB;
      border-radius: 10px;
      padding: 10px 13px;
      margin-bottom: 9px;
    }
    .card-soft {
      background: #F8F4EC;
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 9px;
    }
    .box-teal {
      background: #E7F2EF;
      border-left: 3px solid #0E7C6B;
      border-radius: 0 9px 9px 0;
      padding: 9px 13px;
      margin-bottom: 9px;
    }
    .box-amber {
      background: #FBF1E1;
      border-left: 3px solid #B86B11;
      border-radius: 0 9px 9px 0;
      padding: 9px 13px;
      margin-bottom: 9px;
    }
    .box-coral {
      background: #FCEEE9;
      border-left: 3px solid #C94A2F;
      border-radius: 0 9px 9px 0;
      padding: 9px 13px;
      margin-bottom: 9px;
    }
    .box-fa-rtl {
      background: #F8F4EC;
      border-right: 3px solid #0E7C6B;
      border-radius: 8px 0 0 8px;
      padding: 7px 11px;
      margin-top: 6px;
    }
    .box-fa-amber {
      background: #FBF1E1;
      border-right: 3px solid #B86B11;
      border-radius: 8px 0 0 8px;
      padding: 7px 11px;
      margin-top: 6px;
    }

    /* Typography Helpers */
    .title-en { font-size: 12.5px; font-weight: 800; color: #1B2430; line-height: 1.3; }
    .body-en { font-size: 11px; line-height: 1.55; color: #364150; }
    .body-fa { font-size: 10.5px; line-height: 1.85; color: #364150; }
    .small { font-size: 9.5px; color: #766D5E; line-height: 1.45; }
    .en-bold { font-weight: 700; color: #1B2430; }

    /* Step pill — flex-centered for pixel-exact parity across Chromium & html2canvas */
    .step-num {
      width: 22px; height: 22px; border-radius: 50%;
      background: #0E7C6B; color: #FFFFFF;
      display: inline-flex; align-items: center; justify-content: center;
      line-height: 1;
      font-weight: 800; font-size: 10px; flex-shrink: 0;
      font-variant-numeric: lining-nums tabular-nums;
    }
    .step-num-amber { background: #B86B11; }

    /* Handwriting lines */
    .write-line {
      border-bottom: 1px dashed #CFC4AE;
      height: 22px;
      width: 100%;
    }
    .write-line-solid {
      border-bottom: 1px solid #CFC4AE;
      height: 24px;
      width: 100%;
    }

    /* Grids */
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
    .grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }

    /* Dictionary-style Vocabulary 2-col row pair (hairline rules, no cramped boxes) */
    .vocab-pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0 22px;
      margin-bottom: 0;
    }
    .vocab-cell {
      border-bottom: 1px solid #E0D7C5;
      background: transparent;
      padding: 6.5px 2px;
      display: flex;
      flex-direction: column;
      gap: 1.5px;
    }
    .vocab-top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .vocab-check {
      display: inline-block;
      width: 9.5px; height: 9.5px;
      border: 1.2px solid #9E9380;
      border-radius: 2px;
      margin-right: 5px;
      vertical-align: -1px;
    }
    /* Pen-friendly multiple-choice bubble */
    .mc-opt {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .mc-bubble {
      display: inline-block;
      width: 9.5px; height: 9.5px;
      border: 1.2px solid #0C7564;
      border-radius: 50%;
      flex-shrink: 0;
      vertical-align: -1.5px;
      margin-top: 2px;
    }
    /* Inline mini grammar matrix inside grammar cards */
    table.g-mini {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.9px;
      margin: 5px 0 3px;
    }
    table.g-mini th {
      background: #19222E;
      color: #FFFFFF;
      padding: 3px 6px;
      text-align: left;
      font-size: 7.8px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    table.g-mini td {
      padding: 2.5px 6px;
      border-bottom: 1px solid #E0D7C5;
      color: #2A3441;
      line-height: 1.35;
    }
    table.g-mini tr:nth-child(even) td { background: #F7F3EB; }

    /* Example rows */
    .ex-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      padding: 3.5px 0;
      border-bottom: 1px dotted #D5CBB7;
    }
    .ex-row:last-child { border-bottom: none; }

    /* Tables */
    table.pdf-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 10.2px;
      margin-bottom: 0;
    }
    table.pdf-table th {
      background: #1B2430;
      color: #FFFFFF;
      padding: 6px 8px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      text-align: left;
    }
    table.pdf-table th.rtl-th {
      text-align: right;
      letter-spacing: 0;
      text-transform: none;
      font-family: 'Vazirmatn', sans-serif;
    }
    table.pdf-table td {
      padding: 6px 8px;
      border-bottom: 1px solid #E4DCCB;
      vertical-align: top;
      line-height: 1.5;
      color: #2A3441;
      word-wrap: break-word;
    }
    table.pdf-table tr.alt td { background: #F8F4EC; }
    table.pdf-table tr.table-row-wrap { background: #FFFFFF; }
  </style>`;
}

export type DocBlock = {
  html: string;
  keepWithNext?: boolean;
  /** Optional soft break: start a new page only if current page is > 65% full */
  softBreakBefore?: boolean;
  /** Hard break before block */
  breakBefore?: boolean;
  /** For repeating table headers across pages */
  tableId?: string;
  tableHeaderHtml?: string;
  colGroupHtml?: string;
  /** Zero vertical bottom gap handled internally */
  kind?: "normal" | "table-row";
  rowAlt?: boolean;
};

export type DocSpec = {
  docTitle: string;
  headerBadge: string;
  badgeVariant?: "teal" | "amber" | "coral" | "ink";
  isPrivate?: boolean;
  accentColor: string;
  coverKind: string;
  coverTitle: string;
  coverSubtitle: string;
  coverFa: string;
  coverMeta: { value: string; label: string }[];
  blocks: DocBlock[];
  filename: string;
};

function renderCoverHTML(spec: DocSpec): string {
  const isPrivate = Boolean(spec.isPrivate || spec.headerBadge.includes("PRIVATE"));
  const spineColor = isPrivate ? "#8C4B06" : spec.accentColor;
  const heroCode = spec.coverMeta[0]?.value ?? "A1";
  const showHeroGlyph = heroCode.length <= 6;

  const metaLedger = spec.coverMeta
    .map(
      (m, i) => `
      <div style="${i > 0 ? "border-left:0.75px solid #D5CBB7;padding-left:20px;" : ""}padding-right:12px;">
        <div class="num disp" style="font-size:21px;font-weight:700;color:#19222E;line-height:1.1;">${esc(m.value)}</div>
        <div style="font-size:8px;color:#6C6354;margin-top:5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">${esc(m.label)}</div>
      </div>`
    )
    .join("");

  return `
  <section class="pdf-cover">
    <div style="position:absolute;left:0;top:0;bottom:0;width:10px;background:${spineColor};"></div>
    <div style="position:absolute;left:22px;top:0;bottom:0;width:0.75px;background:#E5DDD0;"></div>

    <!-- Top Masthead -->
    <header style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1.25px solid #19222E;padding-bottom:14px;">
      <div style="display:flex;align-items:baseline;gap:10px;">
        <span class="disp" style="font-size:16px;font-weight:700;color:#19222E;letter-spacing:-0.01em;">English Studio</span>
        <span style="font-size:8.2px;letter-spacing:0.14em;color:#6C6354;font-weight:700;text-transform:uppercase;">Bilingual Series · EN / FA</span>
      </div>
      <span style="font-size:8.5px;font-weight:800;letter-spacing:0.13em;text-transform:uppercase;color:${spineColor};">${esc(spec.coverKind)}</span>
    </header>

    <!-- Main Sculptural Typographic Title Block -->
    <div style="margin:auto 0;padding:42px 0;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:28px;margin-bottom:26px;">
        <div>
          <div style="font-size:9px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${spineColor};margin-bottom:14px;">
            ${isPrivate ? "Confidential Instructor Edition" : "Student Study & Practice Edition"} · Pre-A1 to B1
          </div>
          <div class="cover-accent-bar" style="background:${spineColor};"></div>
        </div>
        ${showHeroGlyph ? `<div class="disp num" style="font-size:88px;font-weight:600;line-height:0.86;color:#E5DDD0;letter-spacing:-0.04em;user-select:none;">${esc(heroCode)}</div>` : ""}
      </div>

      <h1 class="disp" style="font-size:48px;font-weight:700;line-height:1.06;color:#19222E;letter-spacing:-0.025em;max-width:590px;">${esc(spec.coverTitle)}</h1>

      <div style="width:100%;border-top:0.75px solid #D5CBB7;margin:26px 0 22px;"></div>

      <p style="font-size:13.5px;line-height:1.68;color:#3E4856;max-width:560px;">${esc(spec.coverSubtitle)}</p>

      <p class="rtl-block" style="font-size:13px;line-height:1.95;color:#5C5549;margin-top:16px;width:100%;">${bidiFaHTML(spec.coverFa)}</p>
    </div>

    <!-- Bottom Hairline Ledger + Real Print Fill-In Line -->
    <div>
      ${
        isPrivate
          ? `<div style="border-top:1.5px solid #8C4B06;border-bottom:0.75px solid #D9C3A3;background:#FBF4E7;padding:10px 14px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:8.6px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#8C4B06;">Instructor Copy — Do Not Distribute to Students</span>
              <span class="rtl-block" style="font-size:9.5px;color:#8C4B06;line-height:1.3;">${bidiFaHTML("مخصوص مدرس")}</span>
            </div>`
          : `<div style="display:grid;grid-template-columns:1.5fr 1fr;gap:24px;margin-bottom:26px;font-size:9px;color:#6C6354;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;">
              <div style="border-bottom:0.85px solid #B5AA96;padding-bottom:6px;">Student Name</div>
              <div style="border-bottom:0.85px solid #B5AA96;padding-bottom:6px;">Date</div>
            </div>`
      }

      <div style="display:grid;grid-template-columns:repeat(3,1fr);border-top:1.25px solid #19222E;border-bottom:0.75px solid #D5CBB7;padding:16px 0;margin-bottom:22px;">
        ${metaLedger}
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;font-size:8.5px;letter-spacing:0.05em;color:#6C6354;">
        <span>English Studio Press · ${esc(spec.docTitle)}</span>
        <span class="num">${VER} · A4 Print Edition · ${TODAY()}</span>
      </div>
    </div>
  </section>`;
}

function stepBadgeSvg(label: string | number, bg = "#0E7C6B"): string {
  return `<svg width="22" height="22" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="${bg}"/><text x="11" y="14.6" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="10" font-weight="800" fill="#FFFFFF">${esc(String(label))}</text></svg>`;
}

function wrapPageHTML(spec: DocSpec, innerHtml: string, pageNum: number, totalPages: number): string {
  const isPrivate = Boolean(spec.isPrivate || spec.headerBadge.includes("PRIVATE"));
  const dotBg = isPrivate ? "#8C4B06" : "#19222E";
  const headerMark = `<svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;" aria-hidden="true"><rect width="18" height="18" rx="2" fill="${dotBg}"/><text x="9" y="12.6" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="11" font-weight="700" fill="#FBF8F1">E</text></svg>`;
  return `
  <section class="pdf-page">
    <header class="pdf-header">
      <div class="pdf-header-brand">
        ${headerMark}
        <span>English Studio</span>
        <span style="color:#C7BBA3;font-weight:400;">/</span>
        <span style="color:#5C5549;font-weight:600;letter-spacing:0.02em;text-transform:none;">${esc(spec.docTitle)}</span>
      </div>
      <div class="pdf-header-meta" style="${isPrivate ? "color:#8C4B06;" : ""}">
        <span>${esc(spec.headerBadge)}</span>
      </div>
    </header>
    <div class="pdf-body">${innerHtml}</div>
    <footer class="pdf-footer">
      <span>${esc(spec.docTitle)} · ${VER}</span>
      <span>${isPrivate ? '<strong style="color:#8C4B06;letter-spacing:0.06em;">PRIVATE — INSTRUCTOR COPY ONLY</strong>' : esc(TODAY())}</span>
      <span class="num" style="font-weight:700;color:#19222E;">${pageNum} / ${totalPages}</span>
    </footer>
  </section>`;
}

/* ---------- BLOCK BUILDERS ---------- */

function secHead(title: string, faSub?: string, tag?: string): DocBlock {
  return {
    keepWithNext: true,
    html: `<div class="sec-head">
      <div><h2>${esc(title)}</h2></div>
      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
        ${faSub ? `<span class="rtl-block" style="font-size:10.5px;color:#4B5868;line-height:1.4;">${bidiFaHTML(faSub)}</span>` : ""}
        ${tag ? `<span class="badge badge-sand">${esc(tag)}</span>` : ""}
      </div>
    </div>`,
  };
}

function vocabBlocks(items: typeof ALL_V, compact = true): DocBlock[] {
  const byCat: Record<string, typeof ALL_V> = {};
  items.forEach((v) => {
    (byCat[v.cat] = byCat[v.cat] || []).push(v);
  });
  const blocks: DocBlock[] = [];
  Object.entries(byCat).forEach(([cat, list]) => {
    blocks.push({
      keepWithNext: true,
      html: `<div class="cat-head"><span>${esc(cat)}</span><span class="badge badge-sand num">${list.length} words</span></div><div style="height:6px;"></div>`,
    });
    for (let i = 0; i < list.length; i += 2) {
      const pair = list.slice(i, i + 2);
      const cell = (v: (typeof ALL_V)[number]) => `
        <div class="vocab-cell">
          <div class="vocab-top">
            <div class="ltr" style="min-width:0;">
              ${compact ? "" : '<span class="vocab-check"></span>'}<span class="en-bold" style="font-size:11px;">${esc(v.en)}</span>
              <span class="small" style="margin-left:3px;font-size:8.8px;">${esc(v.ipa)}</span>
            </div>
            <div class="rtl-block" style="font-size:10.5px;font-weight:700;color:#0A5E51;line-height:1.45;flex-shrink:0;">${bidiFaHTML(v.fa)}</div>
          </div>
          <div class="ltr" style="font-size:9.3px;color:#4B5868;line-height:1.35;">“${esc(v.ex)}”</div>
          ${!compact ? `<div class="rtl-block" style="font-size:8.9px;color:#766D5E;line-height:1.5;">${bidiFaHTML(v.exFa)}</div>` : ""}
        </div>`;
      blocks.push({
        html: `<div class="vocab-pair">${cell(pair[0])}${pair[1] ? cell(pair[1]) : "<div></div>"}</div>`,
      });
    }
  });
  return blocks;
}

function studentLesson1Blocks(): DocBlock[] {
  return FIRST_LESSON.map((s) => ({
    html: `<div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:5px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          ${stepBadgeSvg(s.step)}
          <span class="title-en">${esc(s.title)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">
          <span class="rtl-block" style="font-size:9.5px;color:#766D5E;line-height:1.3;">${bidiFaHTML(s.titleFa)}</span>
          <span class="badge badge-sand num">${esc(s.time)}</span>
        </div>
      </div>
      <div class="ltr" style="display:flex;flex-wrap:wrap;gap:4px 10px;font-size:10.3px;color:#2A3441;background:#F8F4EC;border-radius:7px;padding:6px 10px;margin-bottom:4px;">
        ${s.show.map((x) => `<span>• ${bidiEnHTML(x)}</span>`).join("")}
      </div>
      <div class="small" style="margin-bottom:2px;"><b>Prompt:</b> ${esc(s.ask)}</div>
      <div class="write-line"></div>
    </div>`,
  }));
}

function studentGrammarBlocks(lessons: typeof ALL_G): DocBlock[] {
  const blocks: DocBlock[] = [];
  let prevStageId = "";

  lessons.forEach((g, idx) => {
    const st = STAGE_OF(g.id);
    if (st.id !== prevStageId) {
      prevStageId = st.id;
      blocks.push({
        keepWithNext: true,
        softBreakBefore: idx > 0,
        html: `<div style="background:${st.color};color:#FFFFFF;border-radius:9px;padding:7px 13px;margin:6px 0 8px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="background:rgba(255,255,255,0.2);border-radius:99px;padding:2px 8px;font-size:8.5px;font-weight:800;">${esc(st.cefr)}</span>
            <span style="font-weight:800;font-size:11.5px;">${esc(st.title)}</span>
          </div>
          <span class="rtl-block" style="font-size:10px;color:rgba(255,255,255,0.88);line-height:1.4;">${bidiFaHTML(st.titleFa)}</span>
        </div>`,
      });
    }

    const num = GRAMMAR_DISPLAY_INDEX(g.id);
    const tbl = GRAMMAR_TABLES[g.id];
    const pk = PRACTICE_PACKS[g.id];
    const formulaHtml = pk
      ? `<div style="background:#19222E;color:#FFFFFF;border-radius:6px;padding:4px 9px;margin:4px 0;font-size:8.9px;font-family:monospace;letter-spacing:0.01em;"><span style="color:#8BD9C7;font-weight:700;text-transform:uppercase;font-size:7.6px;margin-right:6px;">Pattern</span>${esc(pk.summary.formula)}</div>`
      : "";
    const mistakeHtml = pk
      ? `<div style="background:#FCECE7;border-left:2.5px solid #C1432A;border-radius:0 6px 6px 0;padding:3.5px 9px;margin-top:4px;font-size:8.8px;line-height:1.45;">
          <span style="text-decoration:line-through;color:#872A16;">${esc(pk.summary.mistake.wrong)}</span>
          <span style="color:#08574A;font-weight:700;margin-left:6px;">→ ${esc(pk.summary.mistake.right)}</span>
        </div>`
      : "";
    const miniTableHtml = tbl
      ? `<table class="g-mini"><thead><tr>${tbl.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${tbl.rows.slice(0, 4).map((r) => `<tr>${r.map((c, ci) => { const isFa = /[\u0600-\u06FF]/.test(c) && !/[A-Za-z]{2,}/.test(c); return `<td${isFa ? ' class="fa" style="text-align:left;"' : ci === 0 ? ' style="font-weight:700;color:#19222E;"' : ''}>${isFa ? `<bdi dir="rtl" lang="fa">${esc(c)}</bdi>` : esc(c)}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`
      : "";
    blocks.push({
      html: `<article class="card" style="padding:8px 12px;margin-bottom:7px;border-left:3px solid ${st.color};">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${stepBadgeSvg(num, st.color)}
            <h3 class="title-en" style="margin:0;font-size:12px;">${esc(g.title)}</h3>
          </div>
          <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">
            <span class="rtl-block" style="font-size:9.8px;font-weight:600;color:#445162;line-height:1.3;">${bidiFaHTML(g.titleFa)}</span>
            <span class="badge badge-sand num">${esc(g.level)} · ${esc(g.time)}</span>
          </div>
        </div>
        <div class="body-en ltr" style="margin-bottom:2px;font-size:10.4px;"><strong style="color:#08574A;">Goal:</strong> ${esc(g.goal)}</div>
        <div class="body-en ltr" style="margin-bottom:3px;font-size:10.1px;">${esc(g.explain)}</div>
        ${formulaHtml}
        <div class="box-fa-rtl" style="padding:5px 10px;margin-top:3px;"><div class="rtl-block body-fa" style="font-size:9.8px;line-height:1.72;">${bidiFaHTML(g.explainFa)}</div></div>
        ${miniTableHtml}
        <div class="box-teal" style="margin:5px 0 4px;padding:4px 10px;">
          ${g.examples.slice(0, tbl ? 3 : g.examples.length)
            .map(
              (ex) => `<div class="ex-row" style="padding:2.5px 0;">
                <span class="ltr" style="font-size:9.9px;font-weight:700;color:#19222E;">${esc(ex.en)}${ex.note ? ` <span style="font-weight:500;color:#754006;font-size:8.6px;">(${bidiEnHTML(ex.note)})</span>` : ""}</span>
                <span class="rtl-block" style="font-size:9.4px;color:#364150;line-height:1.45;flex-shrink:0;">${bidiFaHTML(ex.fa)}</span>
              </div>`
            )
            .join("")}
        </div>
        ${mistakeHtml}
        <div class="small ltr" style="font-size:8.9px;margin-top:3px;"><strong style="color:#19222E;">Practice:</strong> ${g.practice.map(esc).join(" &nbsp;·&nbsp; ")}</div>
      </article>`,
    });
  });

  return blocks;
}

function readingBlocks(withFa: boolean): DocBlock[] {
  return READINGS.map((r) => ({
    html: `<article style="border-left:3.5px solid #0C7564;padding:2px 0 8px 16px;margin-bottom:14px;border-bottom:1px solid #E0D7C5;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px;">
        <h3 class="disp" style="font-size:16px;font-weight:700;color:#19222E;margin:0;">${esc(r.title)}</h3>
        <div style="display:flex;align-items:center;gap:7px;">
          <span class="rtl-block" style="font-size:10px;color:#445162;line-height:1.3;">${bidiFaHTML(r.titleFa)}</span>
          <span class="badge num">${esc(r.level)} · ${r.words} words</span>
        </div>
      </div>
      <p class="ltr" style="font-size:11.2px;line-height:1.82;color:#19222E;margin-bottom:7px;">${esc(r.text)}</p>
      ${withFa ? `<div style="background:#F7F3EB;border-right:2.5px solid #0C7564;padding:6px 11px;margin-bottom:7px;border-radius:6px 0 0 6px;"><p class="rtl-block" style="font-size:9.8px;line-height:1.85;color:#2E4A44;">${bidiFaHTML(r.textFa)}</p></div>` : ""}
      <div style="display:flex;flex-wrap:wrap;gap:6px 14px;font-size:9px;color:#445162;">
        <strong style="color:#08574A;text-transform:uppercase;letter-spacing:0.05em;font-size:8px;">Glossary:</strong>
        ${r.vocab
          .map(
            (v) =>
              `<span><strong class="ltr" style="color:#19222E;">${esc(v.w)}</strong> <span style="color:#9E9380;">=</span> <bdi dir="rtl" class="fa-inline">${bidiFaHTML(v.fa)}</bdi></span>`
          )
          .join("")}
      </div>
    </article>`,
  }));
}

function speakingWritingBlocks(): DocBlock[] {
  const blocks: DocBlock[] = [secHead("Speaking Tasks", "تمرین‌های گفتاری", `${SPEAKING_TASKS.length} tasks`)];
  SPEAKING_TASKS.forEach((t, i) => {
    blocks.push({
      html: `<div class="card" style="padding:8px 12px;margin-bottom:7px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="display:flex;align-items:center;gap:7px;">${stepBadgeSvg(i + 1)}<span class="title-en" style="font-size:11.5px;">${esc(t.title)}</span></div>
          <div style="display:flex;align-items:center;gap:6px;"><span class="rtl-block" style="font-size:9.5px;color:#766D5E;line-height:1.3;">${bidiFaHTML(t.titleFa)}</span><span class="badge">${esc(t.level)}</span></div>
        </div>
        <div class="body-en ltr" style="margin-top:4px;">${esc(t.prompt)}</div>
        <div class="rtl-block" style="font-size:9.5px;color:#4B5868;line-height:1.7;">${bidiFaHTML(t.promptFa)}</div>
        <div class="card-soft" style="margin:4px 0 0;padding:5px 9px;font-size:9.8px;">
          <strong style="color:#0A5E51;">Starter:</strong> <span class="ltr">${esc(t.starter)}</span>
          <span style="color:#CFC4AE;"> &nbsp;|&nbsp; </span>
          <span class="small">${esc(t.tip)}</span>
        </div>
      </div>`,
    });
  });

  blocks.push({
    ...secHead("Writing Tasks", "تمرین‌های نوشتاری", `${WRITING_TASKS.length} tasks`),
    softBreakBefore: true,
  });
  WRITING_TASKS.forEach((t, i) => {
    blocks.push({
      html: `<div class="card" style="padding:9px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="display:flex;align-items:center;gap:7px;">${stepBadgeSvg(i + 1, "#B86B11")}<span class="title-en" style="font-size:11.5px;">${esc(t.title)}</span></div>
          <div style="display:flex;align-items:center;gap:6px;"><span class="rtl-block" style="font-size:9.5px;color:#766D5E;line-height:1.3;">${bidiFaHTML(t.titleFa)}</span><span class="badge badge-amber num">${esc(t.level)} · ${esc(t.words)} words</span></div>
        </div>
        <div class="body-en ltr" style="margin-top:4px;">${esc(t.prompt)}</div>
        <div class="small ltr" style="margin-top:3px;"><strong>Checklist:</strong> ${t.checklist.map(esc).join(" &nbsp;·&nbsp; ")}</div>
        <div class="write-line"></div>
        <div class="write-line"></div>
        <div class="write-line"></div>
      </div>`,
    });
  });

  blocks.push({
    ...secHead("Homework Checklist", "تکلیف جلسه‌ی بعد", `${HOMEWORK.length} items`),
    softBreakBefore: true,
  });
  HOMEWORK.forEach((h, i) => {
    blocks.push({
      html: `<div class="card" style="padding:8px 12px;margin-bottom:7px;display:flex;align-items:flex-start;gap:9px;">
        <span style="width:16px;height:16px;border:1.5px solid #0E7C6B;border-radius:4px;flex-shrink:0;margin-top:2px;"></span>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <span class="title-en" style="font-size:11px;">${i + 1}. ${esc(h.title)}</span>
            <span class="rtl-block" style="font-size:9.5px;color:#766D5E;line-height:1.3;">${bidiFaHTML(h.titleFa)}</span>
          </div>
          <div class="small ltr" style="color:#364150;margin-top:2px;">${esc(h.task)}</div>
          <div class="rtl-block" style="font-size:9.5px;color:#4B5868;line-height:1.65;">${bidiFaHTML(h.taskFa)}</div>
        </div>
      </div>`,
    });
  });

  // Deliberate closing summary + self-check + notes block so the final page feels balanced & useful
  blocks.push({
    html: `<div style="margin-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <div class="box-teal" style="margin-bottom:0;">
        <div class="en-bold" style="font-size:10.5px;color:#0A5E51;margin-bottom:5px;">Quick Grammar Cheat Sheet — TO BE</div>
        <div class="ltr" style="font-size:9.8px;line-height:1.65;color:#1B2430;">
          <strong>I</strong> am &nbsp;·&nbsp; <strong>He / She / It</strong> is &nbsp;·&nbsp; <strong>You / We / They</strong> are<br/>
          Negative: add <strong>not</strong> (isn&apos;t / aren&apos;t)<br/>
          Question: move verb to front (<strong>Are you…?</strong>)
        </div>
        <div class="rtl-block" style="font-size:9.2px;color:#2E4A44;margin-top:5px;">${bidiFaHTML("فاعل + am/is/are + بقیه‌ی جمله · برای سوال فعل به اول جمله می‌آید.")}</div>
      </div>
      <div class="card-soft" style="margin-bottom:0;">
        <div class="en-bold" style="font-size:10.5px;color:#1B2430;margin-bottom:6px;">Self-Check — Tick What You Can Do</div>
        <div style="font-size:9.6px;line-height:1.45;color:#364150;">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;"><span class="vocab-check" style="margin:0;flex-shrink:0;"></span><span>Greet someone and introduce myself</span></div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;"><span class="vocab-check" style="margin:0;flex-shrink:0;"></span><span>Use subject pronouns accurately</span></div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;"><span class="vocab-check" style="margin:0;flex-shrink:0;"></span><span>Make positive &amp; negative sentences</span></div>
          <div style="display:flex;align-items:center;gap:6px;"><span class="vocab-check" style="margin:0;flex-shrink:0;"></span><span>Ask and answer Are you…? questions</span></div>
        </div>
      </div>
    </div>
    <div class="card" style="margin-top:8px;padding:9px 14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
        <span class="en-bold" style="font-size:10.5px;">Lesson Notes &amp; New Words</span>
        <span class="rtl-block" style="font-size:9.2px;color:#766D5E;line-height:1.3;">${bidiFaHTML("یادداشت‌های جلسه و کلمات جدید")}</span>
      </div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
    </div>`,
  });

  return blocks;
}

/* ---------- DOC SPECS ---------- */

export function getStudentSpec(scope: "lesson1" | "grammar" | "vocab" | "all"): DocSpec {
  const introBlock: DocBlock = {
    html: `<div class="box-teal" style="margin-bottom:10px;">
      <div class="en-bold" style="font-size:11px;color:#0A5E51;margin-bottom:2px;">How to use this workbook</div>
      <div class="body-en ltr">Bring this handout to every lesson. Write answers directly on the lines, underline new words, and review the tables before class.</div>
      <div class="rtl-block" style="font-size:10px;color:#2E4A44;margin-top:4px;">${bidiFaHTML("این جزوه را به هر جلسه بیاورید. پاسخ‌ها را روی خط‌ها بنویسید و پیش از کلاس جدید، مثال‌ها را مرور کنید.")}</div>
    </div>`,
  };

  if (scope === "vocab") {
    return {
      docTitle: "Vocabulary Reference",
      headerBadge: "VOCABULARY · STUDENT",
      badgeVariant: "teal",
      accentColor: "#0E7C6B",
      coverKind: "Student Vocabulary Book",
      coverTitle: "Core Vocabulary Workbook",
      coverSubtitle:
        "88 high-frequency English words grouped by topic, with IPA pronunciation, Persian meaning, and natural example sentences.",
      coverFa: "کتاب واژگان پایه‌ی انگلیسی — ۸۸ کلمه‌ی پرکاربرد با تلفظ، معنی فارسی و جمله‌ی مثال.",
      coverMeta: [
        { value: String(ALL_V.length), label: "WORDS & PHRASES" },
        { value: String(new Set(ALL_V.map((v) => v.cat)).size), label: "THEMATIC GROUPS" },
        { value: "Pre-A1–A2", label: "CEFR RANGE" },
      ],
      filename: PDF_FILES.studentVocab,
      blocks: [
        introBlock,
        secHead("Complete Vocabulary List", "فهرست کامل واژگان", `${ALL_V.length} items`),
        ...vocabBlocks(ALL_V, false),
      ],
    };
  }

  if (scope === "grammar") {
    return {
      docTitle: "Grammar Fundamentals",
      headerBadge: "GRAMMAR · STUDENT",
      badgeVariant: "teal",
      accentColor: "#0E7C6B",
      coverKind: "Student Grammar Guide",
      coverTitle: "Grammar Fundamentals",
      coverSubtitle: `All ${ALL_G.length} grammar lessons across 4 progressive stages (Pre-A1 to B1), with bilingual explanations and practical examples.`,
      coverFa: `راهنمای کامل گرامر — ${ALL_G.length} درس مرحله‌به‌مرحله با توضیح دوزبانه و مثال‌های کاربردی.`,
      coverMeta: [
        { value: String(ALL_G.length), label: "GRAMMAR LESSONS" },
        { value: "4", label: "CEFR STAGES" },
        { value: "Pre-A1–B1", label: "PROGRESSION" },
      ],
      filename: PDF_FILES.studentGrammar,
      blocks: [
        introBlock,
        secHead(`Grammar Curriculum (${ALL_G.length} Lessons)`, "سرفصل‌های گرامر"),
        {
          html: `<div class="grid2" style="margin-bottom:8px;">
            ${STAGES.map(
              (st) => `<div class="card" style="margin-bottom:0;border-left:3px solid ${st.color};padding:8px 11px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:10.5px;color:#1B2430;">${esc(st.title)}</strong>
                  <span class="badge" style="background:${st.color}1C;color:${st.color};">${esc(st.cefr)}</span>
                </div>
                <div class="rtl-block" style="font-size:9.3px;color:#766D5E;line-height:1.5;margin-top:2px;">${bidiFaHTML(st.titleFa)}</div>
                <div class="small ltr" style="margin-top:2px;">${esc(st.desc)}</div>
              </div>`
            ).join("")}
          </div>`,
        },
        ...studentGrammarBlocks(ALL_G),
        {
          html: `<div class="card-soft" style="margin-top:8px;border-left:3px solid #0C7564;">
            <div class="en-bold" style="font-size:11px;color:#08574A;margin-bottom:4px;">Course Revision Checklist &amp; Key Patterns</div>
            <div class="grid2" style="gap:5px 18px;font-size:9.4px;color:#2A3441;line-height:1.6;">
              <div><strong>TO BE:</strong> I am · He/She/It is · You/We/They are</div>
              <div><strong>Present Simple:</strong> I work · She work<strong>s</strong> · doesn&apos;t work</div>
              <div><strong>Past Simple:</strong> worked / went / saw / had · didn&apos;t + base</div>
              <div><strong>Present Perfect:</strong> have/has + past participle (experience)</div>
              <div><strong>Time Preps:</strong> at 7 · on Monday · in May / Tehran</div>
              <div><strong>Conditionals:</strong> If + Present Simple, will + base verb</div>
            </div>
          </div>
          <div class="card" style="margin-top:8px;padding:10px 14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span class="en-bold" style="font-size:10.5px;">Personal Grammar Notes &amp; Questions for Teacher</span>
              <span class="rtl-block" style="font-size:9.2px;color:#6C6354;line-height:1.3;">${bidiFaHTML("یادداشت‌های گرامر و سوال‌ها برای مدرس")}</span>
            </div>
            <div class="write-line-solid"></div><div class="write-line-solid"></div><div class="write-line-solid"></div>
            <div class="write-line-solid"></div><div class="write-line-solid"></div><div class="write-line-solid"></div>
            <div class="write-line-solid"></div><div class="write-line-solid"></div><div class="write-line-solid"></div>
          </div>`,
        },
      ],
    };
  }

  const lessonHeader: DocBlock[] = [
    introBlock,
    {
      html: `<div class="card-soft">
        <div class="en-bold" style="font-size:11px;margin-bottom:4px;">Learning Objectives — Lesson 1 (${TOTAL_LESSON_MINUTES} min)</div>
        <div class="grid2" style="font-size:10.2px;color:#364150;gap:3px 16px;">
          <div>• Greet people and introduce yourself</div>
          <div>• Use subject pronouns (I / you / he / she / it / we / they)</div>
          <div>• Form sentences with TO BE (am / is / are)</div>
          <div>• Ask &amp; answer simple yes/no questions</div>
        </div>
      </div>`,
    },
    {
      keepWithNext: true,
      html: `<div class="cat-head" style="margin-bottom:6px;"><span>Classroom Survival Phrases (Day One)</span><span class="badge">CEFR Pre-A1</span></div>
        <div class="grid2" style="margin-bottom:10px;gap:5px 18px;">
          ${SURVIVAL_PHRASES.map(
            (sp) =>
              `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-bottom:1px dotted #D5CBB7;padding:3.5px 0;font-size:9.6px;">
                <strong class="ltr" style="color:#19222E;">${esc(sp.en)}</strong>
                <span class="rtl-block" style="font-size:9.2px;color:#08574A;line-height:1.4;flex-shrink:0;">${bidiFaHTML(sp.fa)}</span>
              </div>`
          ).join("")}
        </div>`,
    },
    secHead("Lesson 1 — Step by Step", "درس ۱ — قدم‌به‌قدم", "10 steps"),
    ...studentLesson1Blocks(),
  ];

  const yourTurnBlock: DocBlock = {
    html: `<div class="box-amber" style="margin-top:8px;">
      <div class="en-bold" style="font-size:11px;color:#7A4608;margin-bottom:2px;">Your Turn — Write 5 Sentences About Yourself</div>
      <div class="rtl-block" style="font-size:9.8px;color:#7A4608;margin-bottom:4px;">${bidiFaHTML("۱) نام من... ۲) اهل... ۳) شغل/تحصیل من... ۴) احساس امروز من... ۵) یکی از دوستان من...")}</div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
      <div class="write-line-solid"></div>
    </div>`,
  };

  if (scope === "lesson1") {
    return {
      docTitle: "Student Handout — Lesson 1",
      headerBadge: "STUDENT HANDOUT",
      badgeVariant: "teal",
      accentColor: "#0E7C6B",
      coverKind: "Student Handout",
      coverTitle: "Lesson 1 — First Steps",
      coverSubtitle:
        "Greetings, introductions, subject pronouns, the verb TO BE, core vocabulary, reading, speaking, and writing with space to practice.",
      coverFa: "جزوه‌ی دانش‌آموز — درس ۱: سلام و معرفی، فعل بودن، واژگان پایه و تمرین‌های نوشتاری.",
      coverMeta: [
        { value: "10", label: "LESSON STEPS" },
        { value: String(VOCAB.length), label: "CORE WORDS" },
        { value: `${TOTAL_LESSON_MINUTES} min`, label: "CLASS DURATION" },
      ],
      filename: PDF_FILES.studentLesson1,
      blocks: [
        ...lessonHeader,
        yourTurnBlock,
        { ...secHead("Core Vocabulary", "واژگان اصلی درس", `${VOCAB.length} words`), softBreakBefore: true },
        ...vocabBlocks(VOCAB, true),
        { ...secHead("Reading Texts", "متن‌های خواندنی", `${READINGS.length} texts`), softBreakBefore: true },
        ...readingBlocks(true),
        ...speakingWritingBlocks(),
      ],
    };
  }

  // Complete student course
  return {
    docTitle: "Complete Student Course",
    headerBadge: "STUDENT WORKBOOK",
    badgeVariant: "teal",
    accentColor: "#0E7C6B",
    coverKind: "Complete Student Workbook",
    coverTitle: "Complete Student Course",
    coverSubtitle: `Lesson 1, all ${ALL_V.length} vocabulary items, all ${ALL_G.length} grammar lessons, graded readings, speaking prompts, writing tasks, and homework.`,
    coverFa: `کتاب کار کامل دانش‌آموز — درس اول، ${ALL_V.length} واژه، ${ALL_G.length} درس گرامر، متن خواندنی و تکلیف.`,
    coverMeta: [
      { value: String(ALL_V.length), label: "WORDS & PHRASES" },
      { value: String(ALL_G.length), label: "GRAMMAR LESSONS" },
      { value: String(READINGS.length), label: "READING TEXTS" },
    ],
    filename: PDF_FILES.studentAll,
    blocks: [
      ...lessonHeader,
      yourTurnBlock,
      { ...secHead("Vocabulary Bank", "بانک واژگان", `${ALL_V.length} words`), softBreakBefore: true },
      ...vocabBlocks(ALL_V, true),
      { ...secHead(`Grammar Curriculum (${ALL_G.length} Lessons)`, "آموزش گرامر"), softBreakBefore: true },
      ...studentGrammarBlocks(ALL_G),
      { ...secHead("Reading Texts", "متن‌های خواندنی", `${READINGS.length} texts`), softBreakBefore: true },
      ...readingBlocks(true),
      ...speakingWritingBlocks(),
    ],
  };
}

export function getTeacherSpec(scope: "lesson1" | "grammar" | "all"): DocSpec {
  const privateWarn: DocBlock = {
    html: `<div class="box-amber">
      <div class="en-bold" style="font-size:10.8px;color:#7A4608;">Private Instructor Document</div>
      <div class="body-en ltr" style="color:#5C4A1F;margin-top:2px;">Contains pacing notes, Persian delivery scripts, expected student answers, and common mistakes. Never distribute to the student.</div>
      <div class="rtl-block" style="font-size:9.8px;color:#7A4608;margin-top:4px;">${bidiFaHTML("این سند خصوصی مدرس است و شامل پاسخ‌ها، توضیحات فارسی و اشتباه‌های رایج است. در فایل دانش‌آموز قرار ندهید.")}</div>
    </div>`,
  };

  const timingColGroup = `<colgroup><col style="width:44px;"/><col style="width:185px;"/><col style="width:68px;"/><col/></colgroup>`;
  const timingHeader = `<tr><th scope="col">Step</th><th scope="col">Section</th><th scope="col">Time</th><th scope="col">Student Action</th></tr>`;
  const timelineBarBlock: DocBlock = {
    html: `<div style="margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;font-size:8.6px;font-weight:700;color:#6C6354;margin-bottom:3px;letter-spacing:0.05em;">
        <span>VISUAL SESSION TIMELINE (PROPORTIONAL)</span>
        <span class="num">${TOTAL_LESSON_MINUTES} MIN TOTAL</span>
      </div>
      <div style="display:flex;gap:2px;height:20px;align-items:stretch;">
        ${FIRST_LESSON.map((s, idx) => {
          const mins = parseInt(s.time, 10) || 5;
          const bg = idx % 2 === 0 ? "#19222E" : "#0C7564";
          return `<div style="flex:${mins};background:${bg};color:#FFFFFF;border-radius:4px;font-size:8px;font-weight:700;text-align:center;line-height:20px;">${s.step} (${mins}m)</div>`;
        }).join("")}
      </div>
    </div>`,
  };
  const pronunciationBlock: DocBlock = {
    html: `<div class="card-soft" style="border-left:3px solid #0C7564;margin-top:8px;">
      <div class="en-bold" style="font-size:10.5px;color:#08574A;margin-bottom:4px;">Pronunciation Coaching — Persian-Speaker Traps</div>
      <div class="grid2" style="gap:5px 14px;font-size:9px;color:#364150;line-height:1.45;">
        ${PRONUNCIATION_COACHING.map(
          (pc) => `<div><strong style="color:#19222E;">${esc(pc.pair)}</strong> — ${esc(pc.tip)} <em style="color:#08574A;">(${esc(pc.examples)})</em></div>`
        ).join("")}
      </div>
    </div>`,
  };
  const timingBlocks: DocBlock[] = FIRST_LESSON.map((s, i) => ({
    kind: "table-row",
    tableId: "teacher-timing",
    colGroupHtml: timingColGroup,
    tableHeaderHtml: timingHeader,
    rowAlt: i % 2 === 1,
    html: `<td><strong class="num">${s.step}</strong></td>
      <td><div class="en-bold" style="font-size:10px;">${esc(s.title)}</div><div class="rtl-block" style="font-size:9px;color:#766D5E;line-height:1.45;">${bidiFaHTML(s.titleFa)}</div></td>
      <td class="num" style="font-weight:700;color:#7A4608;">${esc(s.time)}</td>
      <td style="font-size:9.6px;">${esc(s.ask)}</td>`,
  }));

  const lessonDetailBlocks: DocBlock[] = FIRST_LESSON.map((s) => ({
    html: `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px;">
        <div style="display:flex;align-items:center;gap:8px;">
          ${stepBadgeSvg(s.step, "#B86B11")}
          <span class="title-en">${esc(s.title)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:7px;">
          <span class="rtl-block" style="font-size:9.6px;color:#766D5E;line-height:1.3;">${bidiFaHTML(s.titleFa)}</span>
          <span class="badge badge-amber num">${esc(s.time)}</span>
        </div>
      </div>
      <div class="small ltr" style="margin-bottom:4px;"><strong>On screen:</strong> ${s.show.map(bidiEnHTML).join(" &nbsp;·&nbsp; ")}</div>
      <div class="body-en ltr" style="margin-bottom:4px;"><strong>Teach:</strong> ${esc(s.teacher)}</div>
      <div class="box-fa-amber"><div class="rtl-block body-fa" style="color:#5C4A1F;"><strong>اسکریپت فارسی:</strong> ${bidiFaHTML(s.teacherFa)}</div></div>
      <div class="grid2" style="margin-top:6px;">
        <div style="background:#F8F4EC;border-radius:7px;padding:6px 9px;font-size:9.8px;line-height:1.45;">
          <strong style="color:#8E2E19;">Ask:</strong> ${esc(s.ask)}
        </div>
        <div style="background:#E7F2EF;border-radius:7px;padding:6px 9px;font-size:9.8px;line-height:1.45;">
          <strong style="color:#0A5E51;">Expected:</strong> ${esc(s.answers)}
        </div>
      </div>
    </div>`,
  }));

  const grammarGuideBlocks: DocBlock[] = ALL_G.map((g) => {
    const st = STAGE_OF(g.id);
    const num = GRAMMAR_DISPLAY_INDEX(g.id);
    return {
      html: `<div class="card" style="border-left:3px solid ${st.color};padding:9px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <div class="title-en" style="font-size:11.5px;">${num}. ${esc(g.title)}</div>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="rtl-block" style="font-size:9.3px;color:#766D5E;line-height:1.3;">${bidiFaHTML(g.titleFa)}</span>
            <span class="badge num" style="background:${st.color}1C;color:${st.color};">${esc(g.level)} · ${esc(g.time)}</span>
          </div>
        </div>
        <div class="small ltr" style="color:#2A3441;margin-bottom:3px;"><strong>Objective:</strong> ${esc(g.goal)}</div>
        <div class="box-fa-amber" style="margin-top:3px;padding:5px 10px;">
          <div class="body-en ltr" style="font-size:9.8px;color:#5C4A1F;margin-bottom:2px;"><strong>Teach:</strong> ${esc(g.teacherNote)}</div>
          <div class="rtl-block" style="font-size:9.6px;color:#5C4A1F;line-height:1.75;">${bidiFaHTML(g.teacherNoteFa)}</div>
        </div>
        <div class="box-coral" style="margin:5px 0 4px;padding:5px 10px;">
          <div class="body-en ltr" style="font-size:9.8px;color:#8E2E19;margin-bottom:1px;"><strong>Common mistake:</strong> ${esc(g.commonMistake)}</div>
          <div class="rtl-block" style="font-size:9.5px;color:#8E2E19;line-height:1.7;">${bidiFaHTML(g.commonMistakeFa)}</div>
        </div>
        <div class="small ltr"><strong>Ask:</strong> ${g.ask.map(esc).join(" · ")}</div>
      </div>`,
    };
  });

  if (scope === "lesson1") {
    return {
      docTitle: "Teacher Guide — Lesson 1",
      headerBadge: "TEACHER · PRIVATE",
      badgeVariant: "amber",
      isPrivate: true,
      accentColor: "#B86B11",
      coverKind: "Teacher Guide · Private",
      coverTitle: "Lesson 1 — Teaching Guide",
      coverSubtitle:
        `Complete ${TOTAL_LESSON_MINUTES}-minute lesson plan with timings, English delivery notes, Persian explanation scripts, and expected answers.`,
      coverFa: "راهنمای خصوصی مدرس برای درس ۱ — زمان‌بندی، اسکریپت فارسی، پرسش‌ها و پاسخ‌های مورد انتظار.",
      coverMeta: [
        { value: `${TOTAL_LESSON_MINUTES} min`, label: "LESSON DURATION" },
        { value: "10", label: "TEACHING STEPS" },
        { value: "PRIVATE", label: "INSTRUCTOR ONLY" },
      ],
      filename: PDF_FILES.teacherLesson1,
      blocks: [
        privateWarn,
        secHead("Pacing Overview — Lesson 1", "برنامه‌ی زمانی"),
        timelineBarBlock,
        ...timingBlocks,
        pronunciationBlock,
        { ...secHead("Detailed Step-by-Step Script", "راهنمای کامل تدریس"), softBreakBefore: true },
        ...lessonDetailBlocks,
        {
          html: `<div class="box-amber" style="margin-top:8px;">
            <div class="en-bold" style="font-size:10.8px;color:#754006;margin-bottom:4px;">Post-Lesson Instructor Log (Private)</div>
            <div class="grid2" style="gap:10px;">
              <div>
                <div class="small" style="font-weight:700;color:#754006;">Student Strengths</div>
                <div class="write-line-solid"></div><div class="write-line-solid"></div><div class="write-line-solid"></div>
              </div>
              <div>
                <div class="small" style="font-weight:700;color:#872A16;">Needs Review Next Lesson</div>
                <div class="write-line-solid"></div><div class="write-line-solid"></div><div class="write-line-solid"></div>
              </div>
            </div>
            <div style="margin-top:8px;">
              <div class="small" style="font-weight:700;color:#19222E;">Homework Assigned &amp; Next Lesson Focus</div>
              <div class="write-line-solid"></div><div class="write-line-solid"></div><div class="write-line-solid"></div>
            </div>
          </div>
          <div class="card" style="margin-top:8px;padding:10px 14px;">
            <div class="en-bold" style="font-size:10.5px;margin-bottom:4px;">Date / Student / Additional Observations</div>
            <div class="write-line-solid"></div><div class="write-line-solid"></div><div class="write-line-solid"></div>
            <div class="write-line-solid"></div><div class="write-line-solid"></div>
          </div>`,
        },
      ],
    };
  }

  return {
    docTitle: "Complete Teacher Guide",
    headerBadge: "TEACHER · PRIVATE",
    badgeVariant: "amber",
    isPrivate: true,
    accentColor: "#B86B11",
    coverKind: "Teacher Guide · Private",
    coverTitle: "Complete Teacher Guide",
    coverSubtitle: `Lesson 1 pacing plan plus instructor guides, Persian delivery scripts, and common-mistake notes for all ${ALL_G.length} grammar lessons.`,
    coverFa: `راهنمای جامع مدرس — برنامه‌ی درس ۱ همراه با نکات تدریس و اشتباه‌های رایج تمام ${ALL_G.length} درس گرامر.`,
    coverMeta: [
      { value: "72 min", label: "LESSON 1 PLAN" },
      { value: String(ALL_G.length), label: "GRAMMAR GUIDES" },
      { value: "PRIVATE", label: "INSTRUCTOR ONLY" },
    ],
    filename: PDF_FILES.teacherAll,
    blocks: [
      privateWarn,
      secHead("Lesson 1 — Pacing Table", "زمان‌بندی درس ۱"),
      timelineBarBlock,
      ...timingBlocks,
      pronunciationBlock,
      ...(scope === "all"
        ? [
            { ...secHead("Lesson 1 — Delivery Script", "اسکریپت تدریس درس ۱"), softBreakBefore: true },
            ...lessonDetailBlocks,
          ]
        : []),
      {
        ...secHead(`Grammar Teaching Guide (${ALL_G.length} Lessons)`, "راهنمای تدریس گرامر"),
        softBreakBefore: true,
      },
      ...grammarGuideBlocks,
    ],
  };
}

export function getExercisesSpec(): DocSpec {
  const groups: Record<string, typeof EXERCISE_BANK> = {};
  EXERCISE_BANK.forEach((q) => {
    (groups[q.lesson] = groups[q.lesson] || []).push(q);
  });

  let n = 0;
  const exBlocks: DocBlock[] = [
    {
      html: `<div class="card-soft" style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <div class="en-bold" style="font-size:10.8px;">Instructions</div>
          <div class="small ltr" style="color:#364150;">Fill in the bubbles or write your answers on the lines. Answers are in the separate Answer Key PDF.</div>
          <div class="rtl-block" style="font-size:9.6px;color:#445162;line-height:1.6;">${bidiFaHTML("گزینه‌ی درست را پر کنید یا پاسخ را روی خط بنویسید. کلید پاسخ جداگانه است.")}</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
          <div style="border:1.5px solid #19222E;border-radius:8px;padding:4px 10px;background:#FFFFFF;font-size:9.5px;font-weight:800;color:#19222E;" class="num">
            SCORE: _____ / ${EXERCISE_BANK.length}
          </div>
          <div style="display:flex;gap:4px;">
            <span class="badge">Easy</span>
            <span class="badge badge-amber">Medium</span>
            <span class="badge badge-coral">Hard</span>
          </div>
        </div>
      </div>`,
    },
  ];

  Object.entries(groups).forEach(([lesson, qs]) => {
    exBlocks.push({
      keepWithNext: true,
      html: `<div class="cat-head" style="margin-bottom:6px;"><span>${esc(lesson)}</span><span class="badge badge-sand num">${qs.length} items</span></div>`,
    });
    qs.forEach((q) => {
      n++;
      const lvlCls = q.level === "Easy" ? "badge" : q.level === "Medium" ? "badge badge-amber" : "badge badge-coral";
      const isFaPrompt = /[\u0600-\u06FF]/.test(q.prompt);
      exBlocks.push({
        html: `<div class="card" style="padding:8px 12px;margin-bottom:7px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px;">
            <span class="en-bold num" style="font-size:10.5px;color:#1B2430;">${n}. ${esc(q.type)} <span class="small" style="font-weight:500;">· ${esc(q.topic)}</span></span>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="rtl-block" style="font-size:9px;color:#766D5E;line-height:1.3;">${bidiFaHTML(q.topicFa)}</span>
              <span class="${lvlCls}">${esc(q.level)}</span>
            </div>
          </div>
          ${
            isFaPrompt
              ? `<div class="rtl-block" style="font-size:11.5px;font-weight:700;color:#1B2430;margin:3px 0;">${bidiFaHTML(q.prompt)}</div>`
              : `<div class="ltr" style="font-size:11.2px;font-weight:700;color:#1B2430;margin:3px 0;">${bidiEnHTML(q.prompt)}</div>`
          }
          ${q.promptFa ? `<div class="rtl-block" style="font-size:9.8px;color:#4B5868;">${bidiFaHTML(q.promptFa)}</div>` : ""}
          ${
            q.options
              ? `<div class="ltr" style="display:flex;flex-wrap:wrap;gap:6px 18px;font-size:10.1px;color:#364150;margin-top:4px;">
                  ${q.options.map((o, i) => `<span class="mc-opt"><span class="mc-bubble"></span><strong style="color:#08574A;">${String.fromCharCode(65 + i)})</strong> ${esc(o)}</span>`).join("")}
                </div>`
              : ""
          }
          <div class="write-line"></div>
        </div>`,
      });
    });
  });

  // Reading Passage
  exBlocks.push({
    ...secHead("Reading Comprehension", "درک مطلب", "4 questions"),
    softBreakBefore: true,
  });
  exBlocks.push({
    html: `<div class="box-teal">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <strong class="title-en">${esc(READING_PASSAGE.title)}</strong>
        <span class="rtl-block" style="font-size:10px;color:#2E4A44;line-height:1.3;">${bidiFaHTML(READING_PASSAGE.titleFa)}</span>
      </div>
      <p class="ltr" style="font-size:11px;line-height:1.7;color:#1B2430;">${esc(READING_PASSAGE.text)}</p>
      <div style="border-top:1px solid rgba(14,124,107,0.2);margin-top:6px;padding-top:5px;">
        <p class="rtl-block" style="font-size:10px;line-height:1.85;color:#2E4A44;">${bidiFaHTML(READING_PASSAGE.textFa)}</p>
      </div>
    </div>`,
  });
  READING_PASSAGE.questions.forEach((q, i) => {
    exBlocks.push({
      html: `<div class="card" style="padding:7px 11px;margin-bottom:6px;">
        <div class="en-bold ltr" style="font-size:10.6px;">R${i + 1}. ${esc(q.q)}</div>
        <div class="ltr" style="display:flex;flex-wrap:wrap;gap:4px 16px;font-size:10px;color:#364150;margin-top:3px;">
          ${q.options.map((o, j) => `<span><strong>${String.fromCharCode(65 + j)})</strong> ${esc(o)}</span>`).join("")}
        </div>
        <div class="write-line" style="height:18px;"></div>
      </div>`,
    });
  });

  // Graded reading texts + questions
  exBlocks.push({
    ...secHead("Graded Reading Practice", "متن‌های طبقه‌بندی‌شده", `${READINGS.length} passages`),
    softBreakBefore: true,
  });
  READINGS.forEach((r) => {
    exBlocks.push({
      keepWithNext: true,
      html: `<div class="box-teal" style="margin-bottom:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
          <strong class="title-en" style="font-size:11.5px;">${esc(r.title)}</strong>
          <span class="badge num">${esc(r.level)} · ${r.words} words</span>
        </div>
        <p class="ltr" style="font-size:10.4px;line-height:1.65;color:#1B2430;">${esc(r.text)}</p>
      </div>`,
    });
    exBlocks.push({
      html: `<div class="grid2" style="margin-bottom:9px;">
        ${r.questions
          .map(
            (q, i) => `<div class="card" style="margin-bottom:0;padding:7px 10px;">
              <div class="en-bold ltr" style="font-size:9.9px;margin-bottom:2px;">${i + 1}. ${esc(q.q)}</div>
              <div class="small ltr" style="color:#364150;">${q.options.map((o, j) => `<strong>${String.fromCharCode(65 + j)})</strong> ${esc(o)}`).join(" &nbsp; ")}</div>
              <div class="write-line" style="height:18px;"></div>
            </div>`
          )
          .join("")}
      </div>`,
    });
  });

  // Append answer-free 42-Lesson Practice Pack Quick Review worksheets (single source of truth)
  const reviewPackBlocks: DocBlock[] = [
    { ...secHead("42-Lesson Quick Review Drills", "مرور سریع هر ۴۲ درس گرامر", `${PRACTICE_PACK_LIST.length} lessons`), softBreakBefore: true },
  ];
  PRACTICE_PACK_LIST.forEach((pk) => {
    const g = ALL_G.find((x) => x.id === pk.lessonId);
    const num = GRAMMAR_DISPLAY_INDEX(pk.lessonId);
    const st = STAGE_OF(pk.lessonId);
    const itemsHtml = pk.review
      .map((it, idx) => {
        const isFaPrompt = /[\u0600-\u06FF]/.test(it.prompt);
        const promptHtml = isFaPrompt
          ? `<span class="rtl-block" style="font-size:9.6px;font-weight:600;">${bidiFaHTML(it.prompt)}</span>`
          : `<span class="ltr" style="font-size:9.6px;font-weight:600;color:#19222E;">${esc(it.prompt)}</span>`;
        const bodyHtml = it.options
          ? `<div class="small ltr" style="margin-top:2px;color:#364150;">${it.options.map((o, j) => `<strong>${String.fromCharCode(65 + j)})</strong> ${esc(o)}`).join(" &nbsp; ")}</div>`
          : it.words
          ? `<div class="small ltr" style="margin-top:2px;color:#445162;">Words: ${it.words.map(esc).join(" / ")}</div>`
          : it.pairs
          ? `<div class="small ltr" style="margin-top:2px;color:#445162;">Match: ${it.pairs.map((p) => esc(p.en)).join(" · ")}</div>`
          : "";
        return `<div style="padding:3.5px 0;${idx > 0 ? "border-top:1px dotted #D5CBB7;" : ""}">
          <div style="display:flex;gap:6px;align-items:baseline;"><span class="num" style="font-size:8.6px;font-weight:800;color:${st.color};">R${idx + 1}.</span>${promptHtml}</div>
          ${bodyHtml}
          <div class="write-line" style="height:15px;"></div>
        </div>`;
      })
      .join("");
    reviewPackBlocks.push({
      html: `<div class="card" style="padding:7px 11px;margin-bottom:6px;border-left:3px solid ${st.color};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px;">
          <strong class="title-en" style="font-size:10.3px;">L${num} · ${esc(g?.title ?? pk.lessonId)}</strong>
          <span class="badge badge-sand num" style="font-size:7.6px;">${esc(pk.cefr)} · Quick Review</span>
        </div>
        ${itemsHtml}
      </div>`,
    });
  });

  const totalPackReviewItems = PRACTICE_PACK_LIST.reduce((acc, p) => acc + p.review.length, 0);

  return {
    docTitle: "Exercise Workbook",
    headerBadge: "EXERCISES · STUDENT",
    badgeVariant: "coral",
    accentColor: "#C94A2F",
    coverKind: "Exercise Workbook",
    coverTitle: "Practice Workbook",
    coverSubtitle:
      "Numbered exercises, 42-lesson Quick Review drills, handwriting lines, and graded reading comprehension. Answers are in a separate file.",
    coverFa: "کتاب تمرین دانش‌آموز — تمرین‌های شماره‌گذاری‌شده و مرور سریع هر ۴۲ درس با جای نوشتن پاسخ. کلید پاسخ جداگانه است.",
    coverMeta: [
      { value: String(EXERCISE_BANK.length), label: "BANK EXERCISES" },
      { value: String(totalPackReviewItems), label: "REVIEW DRILLS" },
      { value: "Pre-A1–B1", label: "LEVELS" },
    ],
    filename: PDF_FILES.exercises,
    blocks: [
      secHead("Numbered Exercises", "تمرین‌های شماره‌گذاری‌شده", `${EXERCISE_BANK.length} items`),
      ...exBlocks,
      ...reviewPackBlocks,
    ],
  };
}

export function getAnswerKeySpec(): DocSpec {
  const ansColGroup = `<colgroup><col style="width:32px;"/><col style="width:128px;"/><col style="width:160px;"/><col/></colgroup>`;
  const ansHeader = `<tr><th scope="col">#</th><th scope="col">Type / Topic</th><th scope="col">Correct Answer</th><th scope="col">Explanation (EN / FA)</th></tr>`;

  const bankRows: DocBlock[] = EXERCISE_BANK.map((q, i) => ({
    kind: "table-row",
    tableId: "ak-exercises",
    colGroupHtml: ansColGroup,
    tableHeaderHtml: ansHeader,
    rowAlt: i % 2 === 1,
    html: `<td class="num"><strong>${i + 1}</strong></td>
      <td><div style="font-weight:700;font-size:9.6px;">${esc(q.type)}</div><div class="small">${esc(q.topic)}</div></td>
      <td><div class="en-bold ltr" style="font-size:10px;color:#0A5E51;">${esc(q.answer)}</div>${q.alt ? `<div class="small ltr" style="margin-top:2px;">Alt: ${esc(q.alt)}</div>` : ""}</td>
      <td><div class="ltr" style="font-size:9.5px;">${esc(q.explain)}</div><div class="rtl-block" style="font-size:9.2px;color:#4B5868;line-height:1.65;margin-top:2px;">${bidiFaHTML(q.explainFa)}</div></td>`,
  }));

  const readColGroup = `<colgroup><col style="width:34px;"/><col style="width:165px;"/><col style="width:120px;"/><col/></colgroup>`;
  const readHeader = `<tr><th scope="col">Q</th><th scope="col">Question</th><th scope="col">Answer</th><th scope="col">Explanation</th></tr>`;
  const readRows: DocBlock[] = READING_PASSAGE.questions.map((q, i) => ({
    kind: "table-row",
    tableId: "ak-reading",
    colGroupHtml: readColGroup,
    tableHeaderHtml: readHeader,
    rowAlt: i % 2 === 1,
    html: `<td class="num"><strong>R${i + 1}</strong></td>
      <td class="ltr" style="font-size:9.6px;">${esc(q.q)}</td>
      <td class="en-bold ltr" style="color:#0A5E51;font-size:9.8px;">${esc(q.options[q.answer])}</td>
      <td><div class="ltr" style="font-size:9.4px;">${esc(q.explain)}</div><div class="rtl-block" style="font-size:9.1px;color:#4B5868;line-height:1.6;">${bidiFaHTML(q.explainFa)}</div></td>`,
  }));

  const gradedBlocks: DocBlock[] = READINGS.map((r) => ({
    html: `<div class="card" style="padding:8px 11px;margin-bottom:8px;">
      <div class="title-en" style="font-size:11px;margin-bottom:4px;">${esc(r.title)} <span class="badge num" style="margin-left:6px;">${esc(r.level)}</span></div>
      <table class="pdf-table">
        <colgroup><col style="width:28px;"/><col style="width:140px;"/><col/></colgroup>
        ${r.questions
          .map(
            (q, i) => `<tr class="${i % 2 === 1 ? "alt" : ""}">
              <td class="num"><strong>${i + 1}</strong></td>
              <td class="en-bold ltr" style="color:#0A5E51;font-size:9.7px;">${esc(q.options[q.answer])}</td>
              <td><span class="ltr" style="font-size:9.4px;">${esc(q.explain)}</span> · <bdi dir="rtl" class="fa-inline" style="font-size:9.2px;color:#4B5868;">${bidiFaHTML(q.explainFa)}</bdi></td>
            </tr>`
          )
          .join("")}
      </table>
    </div>`,
  }));

  const dialogueBlocks: DocBlock[] = DIALOGUES.map((d) => ({
    html: `<div class="card" style="padding:6px 10px;margin-bottom:5px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
        <strong class="title-en" style="font-size:10.2px;">${esc(d.title)}</strong>
        <span class="badge">${esc(d.level)}</span>
      </div>
      <div class="ltr" style="font-size:9.1px;line-height:1.42;color:#2A3441;">
        ${d.lines
          .map(
            (l) =>
              `<div><strong style="color:#0A5E51;">${esc(l.who)}:</strong> ${esc(l.en || l.options?.[0] || "")}</div>`
          )
          .join("")}
      </div>
    </div>`,
  }));

  return {
    docTitle: "Answer Key — Private",
    headerBadge: "ANSWER KEY · PRIVATE",
    badgeVariant: "ink",
    isPrivate: true,
    accentColor: "#B86B11",
    coverKind: "Answer Key · Private",
    coverTitle: "Answer Key & Explanations",
    coverSubtitle:
      "Correct answers, acceptable alternatives, bilingual explanations, and complete dialogue transcripts. Keep separate from student files.",
    coverFa: "کلید پاسخ و توضیحات — مخصوص مدرس. هرگز همراه کتاب تمرین برای دانش‌آموز ارسال نشود.",
    coverMeta: [
      { value: String(EXERCISE_BANK.length), label: "EXERCISE ANSWERS" },
      { value: String(READINGS.length * 4 + 4), label: "READING ANSWERS" },
      { value: "PRIVATE", label: "TEACHER ONLY" },
    ],
    filename: PDF_FILES.answerKey,
    blocks: [
      {
        html: `<div class="box-amber">
          <div class="en-bold" style="font-size:10.5px;color:#7A4608;">Do not distribute with student workbook</div>
          <div class="rtl-block" style="font-size:9.6px;color:#7A4608;margin-top:2px;">${bidiFaHTML("این کلید پاسخ را در فایل دانش‌آموز قرار ندهید.")}</div>
        </div>`,
      },
      secHead("Exercise Answers", "پاسخ تمرین‌ها", `${EXERCISE_BANK.length} items`),
      ...bankRows,
      { ...secHead("Reading Comprehension Answers", "پاسخ درک مطلب"), softBreakBefore: true },
      ...readRows,
      { ...secHead("Graded Reading Answers", "پاسخ متن‌های طبقه‌بندی‌شده"), softBreakBefore: true },
      ...gradedBlocks,
      { ...secHead("42-Lesson Practice Pack Answer Key", "کلید پاسخ بسته‌های تمرینی ۴۲ درس"), softBreakBefore: true },
      ...PRACTICE_PACK_LIST.flatMap((pk) => {
        const g = ALL_G.find((x) => x.id === pk.lessonId);
        const num = GRAMMAR_DISPLAY_INDEX(pk.lessonId);
        const items = [...pk.exercises, ...pk.review];
        const rowsHtml = items
          .map((it, idx) => {
            const label = it.isReview
              ? `R${idx - pk.exercises.length + 1}`
              : `E${idx + 1}`;
            const ansText =
              it.type === "match"
                ? (it.pairs ?? []).map((p) => `${p.en} = ${p.fa}`).join(" · ")
                : it.answer;
            const altText =
              it.acceptable && it.acceptable.length > 0
                ? `<div class="small ltr" style="margin-top:1px;">Alt: ${esc(it.acceptable.slice(0, 2).join(" / "))}</div>`
                : "";
            return `<tr class="${idx % 2 === 1 ? "alt" : ""}">
              <td class="num" style="width:36px;"><strong>${label}</strong></td>
              <td class="ltr" style="font-size:8.9px;width:36%;">${esc(it.prompt)}</td>
              <td style="width:24%;"><div class="en-bold ltr" style="font-size:9px;color:#0A5E51;">${esc(ansText)}</div>${altText}</td>
              <td><div class="ltr" style="font-size:8.7px;">${esc(it.feedbackCorrect)}</div><div class="rtl-block" style="font-size:8.5px;color:#4B5868;line-height:1.55;">${bidiFaHTML(it.feedbackWrongFa)}</div></td>
            </tr>`;
          })
          .join("");
        return [
          {
            html: `<div class="card" style="padding:6px 10px;margin-bottom:6px;border-left:3px solid ${STAGE_OF(pk.lessonId).color};">
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
                <strong style="font-size:9.8px;color:#19222E;">L${num} · ${esc(g?.title ?? pk.lessonId)}</strong>
                <span class="badge badge-sand num" style="font-size:7.6px;">${esc(pk.cefr)} · ${items.length} items</span>
              </div>
              <table class="pdf-table" style="margin-bottom:0;"><tbody>${rowsHtml}</tbody></table>
            </div>`,
          } as DocBlock,
        ];
      }),
      { ...secHead("Complete Dialogue Transcripts", "متن کامل گفتگوها"), softBreakBefore: true },
      ...dialogueBlocks,
      {
        html: `<div class="box-coral">
          <div class="en-bold" style="font-size:10.5px;color:#8E2E19;margin-bottom:3px;">Frequent Mistakes &amp; Corrections</div>
          <div class="ltr" style="font-size:9.9px;color:#5A2316;">
            <strong>She are</strong> → She is &nbsp;·&nbsp;
            <strong>I is</strong> → I am &nbsp;·&nbsp;
            <strong>He work</strong> → He works &nbsp;·&nbsp;
            <strong>I a student</strong> → I am a student &nbsp;·&nbsp;
            <strong>I didn't went</strong> → I didn't go
          </div>
          <div class="rtl-block" style="font-size:9.5px;color:#8E2E19;margin-top:4px;">${bidiFaHTML("اشتباه‌های پرتکرار فارسی‌زبان‌ها را با مثال‌های ساده و تکرار اصلاح کنید.")}</div>
        </div>`,
      },
    ],
  };
}

/* ---------- DOM-MEASURED PAGINATION ENGINE ---------- */

function packMeasuredPages(
  spec: DocSpec,
  blocks: DocBlock[],
  heights: number[]
): string {
  type PageItem =
    | { type: "raw"; html: string }
    | { type: "table"; tableId: string; colGroupHtml: string; tableHeaderHtml: string; rows: string[] };

  const pages: PageItem[][] = [[]];
  let curH = 0;

  const currentPage = () => pages[pages.length - 1];
  const pushNewPage = () => {
    pages.push([]);
    curH = 0;
  };

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const h = heights[i] || 20;

    if (b.breakBefore && curH > 0) {
      pushNewPage();
    } else if (b.softBreakBefore && curH > BODY_MAX_H * 0.62) {
      pushNewPage();
    }

    // Check if heading should stay with next block
    let neededH = h;
    if (b.keepWithNext && i + 1 < blocks.length) {
      neededH += heights[i + 1] || 0;
    }

    if (b.kind === "table-row" && b.tableId) {
      const pg = currentPage();
      const last = pg[pg.length - 1];
      const headerOverhead = 28;
      const fitsExisting = last && last.type === "table" && last.tableId === b.tableId && curH + h <= BODY_MAX_H;

      if (fitsExisting && last && last.type === "table") {
        last.rows.push(`<tr class="${b.rowAlt ? "alt" : ""}">${b.html}</tr>`);
        curH += h;
      } else {
        if (curH > 0 && curH + headerOverhead + h > BODY_MAX_H) {
          pushNewPage();
        }
        currentPage().push({
          type: "table",
          tableId: b.tableId,
          colGroupHtml: b.colGroupHtml || "",
          tableHeaderHtml: b.tableHeaderHtml || "",
          rows: [`<tr class="${b.rowAlt ? "alt" : ""}">${b.html}</tr>`],
        });
        curH += headerOverhead + h;
      }
      continue;
    }

    if (curH > 0 && curH + neededH > BODY_MAX_H) {
      pushNewPage();
    }

    currentPage().push({ type: "raw", html: b.html });
    curH += h;
  }

  const totalContentPages = pages.length;
  const cover = renderCoverHTML(spec);
  const contentPagesHtml = pages
    .map((items, idx) => {
      const inner = items
        .map((it) => {
          if (it.type === "raw") return it.html;
          return `<table class="pdf-table" style="margin-bottom:9px;">${it.colGroupHtml}<thead>${it.tableHeaderHtml}</thead><tbody>${it.rows.join("")}</tbody></table>`;
        })
        .join("");
      return wrapPageHTML(spec, inner, idx + 1, totalContentPages);
    })
    .join("");

  return cover + contentPagesHtml;
}

/** Wrap document HTML in a standalone full HTML page suitable for preview & print.
 *  Uses 100% inline embedded woff2 fonts so preview & download never race external font loads. */
export function wrapStandaloneHTML(title: string, bodyContent: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  ${pdfStyles()}
</head>
<body>${bodyContent}</body>
</html>`;
}

async function waitForIframeFonts(win: Window): Promise<void> {
  const fonts = win.document.fonts;
  if (!fonts) return;
  const specs = [
    '400 12px "Plus Jakarta Sans"',
    '500 12px "Plus Jakarta Sans"',
    '600 12px "Plus Jakarta Sans"',
    '700 12px "Plus Jakarta Sans"',
    '800 12px "Plus Jakarta Sans"',
    '600 22px "Fraunces"',
    '700 32px "Fraunces"',
    '400 12px "Vazirmatn"',
    '500 12px "Vazirmatn"',
    '600 12px "Vazirmatn"',
    '700 12px "Vazirmatn"',
    '800 12px "Vazirmatn"',
  ];
  await Promise.allSettled(specs.map((s) => fonts.load(s)));
  await fonts.ready;
  // Let browser layout settle one frame after font swap
  await new Promise((r) => win.requestAnimationFrame(() => win.requestAnimationFrame(r)));
}

/**
 * Create an isolated same-origin iframe, measure every block with real fonts,
 * and produce exact paginated A4 sheets free of Tailwind v4 oklch CSS.
 */
async function buildPaginatedInIframe(
  spec: DocSpec,
  visibleBackdrop: boolean
): Promise<{ iframe: HTMLIFrameElement; fullHTML: string; pageCount: number }> {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = visibleBackdrop
    ? `position:fixed;left:0;top:0;width:${PAGE_W}px;height:${PAGE_H}px;border:0;z-index:1;background:#FFFDF9;pointer-events:none;`
    : `position:fixed;left:0;top:0;width:${PAGE_W}px;height:${PAGE_H}px;border:0;opacity:0;pointer-events:none;z-index:-1;`;
  document.body.appendChild(iframe);

  const win = iframe.contentWindow!;
  const doc = win.document;

  // Stage blocks for real height measurement
  const measureHtml = spec.blocks
    .map((b, i) => {
      if (b.kind === "table-row") {
        return `<div data-idx="${i}" style="width:100%;"><table class="pdf-table">${b.colGroupHtml || ""}<tbody><tr class="${b.rowAlt ? "alt" : ""}">${b.html}</tr></tbody></table></div>`;
      }
      return `<div data-idx="${i}" style="width:100%;display:flow-root;">${b.html}</div>`;
    })
    .join("");

  doc.open();
  doc.write(
    wrapStandaloneHTML(
      spec.docTitle,
      `<div style="width:${PAGE_W}px;background:#FFFDF9;"><div class="pdf-body" style="overflow:visible;">${measureHtml}</div></div>`
    )
  );
  doc.close();

  await new Promise<void>((resolve) => {
    if (doc.readyState === "complete") resolve();
    else iframe.onload = () => resolve();
  });
  // Ensure stylesheet link finishes loading
  await new Promise((r) => setTimeout(r, 80));
  await waitForIframeFonts(win);

  const heights: number[] = [];
  spec.blocks.forEach((_, i) => {
    const node = doc.querySelector(`[data-idx="${i}"]`) as HTMLElement | null;
    if (!node) {
      heights.push(24);
      return;
    }
    const rect = node.getBoundingClientRect();
    heights.push(Math.ceil(rect.height));
  });

  const paginatedBody = packMeasuredPages(spec, spec.blocks, heights);
  const fullHTML = wrapStandaloneHTML(spec.docTitle, paginatedBody);

  // Swap iframe content to the paginated A4 sheets
  doc.open();
  doc.write(fullHTML);
  doc.close();
  await new Promise<void>((resolve) => {
    if (doc.readyState === "complete") resolve();
    else iframe.onload = () => resolve();
  });
  await new Promise((r) => setTimeout(r, 60));
  await waitForIframeFonts(win);

  const pageCount = doc.querySelectorAll(".pdf-cover, .pdf-page").length;
  return { iframe, fullHTML, pageCount };
}

/** Build full paginated standalone HTML for the interactive Preview Modal or printing. */
export async function buildPreviewHTML(spec: DocSpec): Promise<{ html: string; pageCount: number }> {
  const { iframe, fullHTML, pageCount } = await buildPaginatedInIframe(spec, false);
  iframe.remove();
  return { html: fullHTML, pageCount };
}

/**
 * Render each exact pre-paginated A4 sheet from the SAME fullHTML as Preview
 * inside a zero-scroll isolated single-sheet capture viewport (exact 794×1122,
 * inline embedded woff2 fonts settled, lossless PNG into jsPDF).
 */
export async function downloadPDF(
  spec: DocSpec,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const { iframe, pageCount } = await buildPaginatedInIframe(spec, false);
  try {
    const srcDoc = iframe.contentWindow!.document;
    const sheets = Array.from(srcDoc.querySelectorAll(".pdf-cover, .pdf-page")) as HTMLElement[];
    const sheetOuterList = sheets.map((s) => s.outerHTML);

    // Prepare a dedicated zero-scroll single-sheet iframe so html2canvas NEVER shifts horizontally
    const cap = document.createElement("iframe");
    cap.setAttribute("aria-hidden", "true");
    cap.style.cssText = `position:fixed;left:0;top:0;width:${PAGE_W}px;height:${PAGE_H}px;border:0;opacity:1;pointer-events:none;z-index:-2;background:#FFFDF9;`;
    document.body.appendChild(cap);

    try {
      const cwin = cap.contentWindow!;
      const cdoc = cwin.document;
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
        compress: true,
      });

      for (let i = 0; i < sheetOuterList.length; i++) {
        onProgress?.(i + 1, pageCount);
        cdoc.open();
        cdoc.write(
          wrapStandaloneHTML(
            spec.docTitle,
            sheetOuterList[i]
          ).replace(
            "</style>",
            `html, body { width:${PAGE_W}px !important; height:${PAGE_H}px !important; min-width:0 !important; margin:0 !important; padding:0 !important; overflow:hidden !important; background:${i === 0 ? "#FBF8F1" : "#FFFDF9"} !important; }
             .pdf-cover, .pdf-page { margin:0 !important; box-shadow:none !important; }
             </style>`
          )
        );
        cdoc.close();

        await new Promise<void>((resolve) => {
          if (cdoc.readyState === "complete") resolve();
          else cap.onload = () => resolve();
        });
        await waitForIframeFonts(cwin);

        const target = cdoc.querySelector(".pdf-cover, .pdf-page") as HTMLElement;
        const canvas = await html2canvas(target, {
          scale: 2,
          x: 0,
          y: 0,
          scrollX: 0,
          scrollY: 0,
          width: PAGE_W,
          height: PAGE_H,
          windowWidth: PAGE_W,
          windowHeight: PAGE_H,
          backgroundColor: i === 0 ? "#FBF8F1" : "#FFFDF9",
          useCORS: false,
          logging: false,
        });

        const imgData = canvas.toDataURL("image/png");
        if (i > 0) pdf.addPage("a4", "portrait");
        pdf.addImage(imgData, "PNG", 0, 0, 210, 297, undefined, "FAST");
      }

      pdf.save(spec.filename);
    } finally {
      cap.remove();
    }
  } finally {
    iframe.remove();
  }
}

/* Open a clean print window for native browser vector PDF export (awaits fonts!) */
export function printVectorPDF(fullHTML: string): void {
  const win = window.open("", "_blank", "width=920,height=1000");
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(fullHTML);
  win.document.close();
  win.addEventListener("load", () => {
    void waitForIframeFonts(win).finally(() => {
      win.focus();
      win.print();
    });
  });
}

/* ---------- DEDICATED PRACTICE EDITORIAL TEXTBOOK PDF SYSTEM (V5.0) ---------- */

function worksheetSeedShuffle<T>(arr: T[], seed: string): T[] {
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

/** Render a blank slot inside a printed Fill-in-the-Blank sentence */
function renderPrintBlanks(prompt: string): string {
  return esc(prompt).replace(/___+/g, '<span class="ex-blank"></span>');
}

/** Textbook-grade open exercise item (zero rounded card soup, generous writing space) */
function renderPracticeWorksheetItem(
  it: (typeof PRACTICE_PACK_LIST)[number]["exercises"][number],
  label: string,
  accent: string
): string {
  const isFaPrompt = /[\u0600-\u06FF]/.test(it.prompt);
  const typeLabel =
    it.type === "mcq"
      ? "Multiple Choice"
      : it.type === "error"
      ? "Error Correction"
      : it.type === "fill"
      ? "Complete the Sentence"
      : it.type === "order"
      ? "Word Order"
      : it.type === "match"
      ? "Matching"
      : it.type === "translate"
      ? "Translation · FA → EN"
      : "Dialogue Response";

  let promptBlock = "";
  let responseBlock = "";

  if (it.type === "fill") {
    promptBlock = `<div class="ex-prompt ltr" style="font-size:11.6px;line-height:1.85;">${renderPrintBlanks(it.prompt)}</div>`;
    if (it.options && it.options.length > 0) {
      responseBlock = `<div class="ex-word-bank ltr">
        <span class="ex-kicker" style="margin-right:8px;">Word bank</span>
        ${it.options.map((o) => `<strong style="color:#19222E;font-weight:700;">${esc(o)}</strong>`).join('<span class="ex-sep">·</span>')}
      </div>
      <div class="ex-write-rule-sm" style="margin-top:2px;"></div>`;
    } else {
      responseBlock = `<div class="ex-write-rule"></div>`;
    }
  } else if (it.type === "mcq") {
    promptBlock = `<div class="ex-prompt ltr">${renderPrintBlanks(it.prompt)}</div>`;
    const opts = it.options ?? [];
    const useGrid = opts.every((o) => o.length <= 28) && opts.length >= 3;
    responseBlock = `<div style="display:${useGrid ? "grid;grid-template-columns:repeat(2,1fr);gap:6px 26px;" : "flex;flex-direction:column;gap:6px;"}margin-top:6px;">
      ${opts
        .map(
          (o, j) =>
            `<div class="ltr" style="display:flex;align-items:baseline;gap:7px;font-size:10.4px;color:#2A3441;line-height:1.45;">
              <span class="ex-circle"></span>
              <span><strong style="color:#19222E;font-size:9.3px;margin-right:3px;">${String.fromCharCode(65 + j)}.</strong>${esc(o)}</span>
            </div>`
        )
        .join("")}
    </div>`;
  } else if (it.type === "error") {
    const qm = it.prompt.match(/['"“]([^'"”]+)['"”]/);
    const lead = qm ? it.prompt.replace(qm[0], "").trim().replace(/:$/, "") : "Find and correct the mistake";
    promptBlock = `<div style="border-left:2px solid #C1432A;padding:2px 0 2px 11px;margin:2px 0 6px;">
      <div class="ex-kicker" style="color:#9A3420;margin-bottom:2px;">${esc(lead)}</div>
      <div class="ltr" style="font-size:11.6px;font-weight:600;color:#19222E;">${qm ? esc(qm[1]) : esc(it.prompt)}</div>
    </div>`;
    const opts = it.options ?? [];
    responseBlock = opts.length
      ? `<div style="display:flex;flex-direction:column;gap:5px;margin:4px 0 6px;">
          ${opts
            .map(
              (o, j) =>
                `<div class="ltr" style="display:flex;align-items:baseline;gap:7px;font-size:10.3px;color:#2A3441;">
                  <span class="ex-circle"></span>
                  <span><strong style="color:#19222E;font-size:9.2px;margin-right:3px;">${String.fromCharCode(65 + j)}.</strong>${esc(o)}</span>
                </div>`
            )
            .join("")}
        </div>
        <div style="display:flex;align-items:flex-end;gap:8px;margin-top:2px;">
          <span class="ex-kicker" style="white-space:nowrap;padding-bottom:3px;">Rewrite:</span>
          <div class="ex-write-rule-sm"></div>
        </div>`
      : `<div class="ex-write-rule"></div>`;
  } else if (it.type === "context") {
    const splitIdx = it.prompt.indexOf(":");
    const speaker = splitIdx > 0 && splitIdx < 28 ? it.prompt.slice(0, splitIdx).trim() : "";
    const speech = speaker ? it.prompt.slice(splitIdx + 1).trim() : it.prompt;
    promptBlock = `<div style="border-left:2px solid #0C7564;padding:2px 0 2px 11px;margin:2px 0 7px;">
      ${speaker ? `<div class="ex-kicker" style="color:#08574A;margin-bottom:2px;">${esc(speaker)}</div>` : ""}
      <div class="ltr" style="font-size:11.2px;font-style:italic;color:#19222E;line-height:1.5;">${esc(speech)}</div>
    </div>`;
    responseBlock = `<div style="display:flex;flex-direction:column;gap:5.5px;margin-top:4px;">
      ${(it.options ?? [])
        .map(
          (o, j) =>
            `<div class="ltr" style="display:flex;align-items:baseline;gap:7px;font-size:10.3px;color:#2A3441;line-height:1.45;">
              <span class="ex-circle"></span>
              <span><strong style="color:#19222E;font-size:9.2px;margin-right:3px;">${String.fromCharCode(65 + j)}.</strong>${esc(o)}</span>
            </div>`
        )
        .join("")}
    </div>`;
  } else if (it.type === "order") {
    const shuffled = worksheetSeedShuffle(it.words ?? [], it.id);
    promptBlock = `<div class="ex-prompt ltr" style="font-size:10.8px;">${esc(it.prompt)}</div>
      <div class="ex-word-bank ltr" style="background:#F5F1E8;padding:6px 10px;border-left:2px solid ${accent};margin:3px 0 4px;">
        ${shuffled.map((w) => `<strong style="font-weight:700;color:#19222E;">${esc(w)}</strong>`).join('<span class="ex-sep">/</span>')}
      </div>`;
    responseBlock = `<div class="ex-write-rule"></div>`;
  } else if (it.type === "match" && it.pairs) {
    const rightCol = worksheetSeedShuffle(
      it.pairs.map((p, i) => ({ fa: p.fa, idx: i })),
      it.id + "-fa"
    );
    promptBlock = `<div class="ex-prompt ltr" style="font-size:10.6px;">${esc(it.prompt)}</div>`;
    responseBlock = `<table class="ed-table" style="margin-top:4px;">
      <tbody>
        ${it.pairs
          .map(
            (p, i) => `<tr>
              <td class="ltr" style="width:45%;font-size:10.1px;font-weight:600;padding:6px 4px;"><span style="color:#6C6354;margin-right:6px;">${i + 1}.</span>${esc(p.en)}</td>
              <td style="width:12%;text-align:center;font-size:9.5px;color:#6C6354;padding:6px 2px;">[ &nbsp;&nbsp;&nbsp; ]</td>
              <td class="rtl-block" style="width:43%;font-size:10px;padding:6px 4px;line-height:1.55;"><strong style="color:#6C6354;margin-left:5px;font-size:9.2px;">${String.fromCharCode(97 + i)})</strong>${bidiFaHTML(rightCol[i]?.fa ?? "")}</td>
            </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
  } else {
    // Translation FA -> EN: generous double ruled lines
    promptBlock = isFaPrompt
      ? `<div class="rtl-block" style="font-size:12px;font-weight:700;color:#19222E;line-height:1.85;margin:3px 0 6px;">${bidiFaHTML(it.prompt)}</div>`
      : `<div class="ex-prompt ltr">${esc(it.prompt)}</div>`;
    responseBlock = `<div class="ex-write-rule"></div><div class="ex-write-rule"></div>`;
  }

  return `<article class="ex-item">
    <div class="ex-head">
      <div style="display:flex;align-items:baseline;gap:6px;">
        <span class="ex-num" style="color:${accent};">${label}</span>
        <span class="ex-kicker">${typeLabel}</span>
      </div>
      <span class="rtl-block" style="font-size:8.6px;color:#6C6354;line-height:1.35;">${bidiFaHTML(it.instructionFa)}</span>
    </div>
    ${promptBlock}
    ${responseBlock}
  </article>`;
}

/** Build open, textbook-style editorial blocks for one lesson (flows naturally across pages!) */
function buildSingleLessonPracticeBlocks(lessonId: string): DocBlock[] {
  const pk = PRACTICE_PACKS[lessonId];
  const g = ALL_G.find((x) => x.id === lessonId);
  if (!pk || !g) return [];
  const num = GRAMMAR_DISPLAY_INDEX(lessonId);
  const st = STAGE_OF(lessonId);

  const headerAndSummary: DocBlock = {
    html: `<div style="margin-bottom:8px;">
      <!-- Textbook Unit Opener (zero box!) -->
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:2px solid #19222E;padding-bottom:10px;margin-bottom:14px;">
        <div style="display:flex;align-items:baseline;gap:12px;">
          <span class="disp num" style="font-size:32px;font-weight:700;line-height:0.95;color:${st.color};">${String(num).padStart(2, "0")}</span>
          <div>
            <div style="font-size:8px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#6C6354;margin-bottom:2px;">Unit ${num} · ${esc(pk.cefr)} · ${esc(pk.estimatedMinutes)}</div>
            <h2 class="disp" style="font-size:21px;font-weight:700;color:#19222E;line-height:1.15;letter-spacing:-0.015em;">${esc(g.title)}</h2>
          </div>
        </div>
        <span class="rtl-block" style="font-size:12.5px;font-weight:600;color:#445162;line-height:1.4;flex-shrink:0;">${bidiFaHTML(g.titleFa)}</span>
      </div>

      <!-- Concise Summary Spread (borderless 2-col rule + Persian) -->
      <div style="display:grid;grid-template-columns:1.15fr 0.85fr;gap:22px;align-items:start;margin-bottom:12px;">
        <div>
          <div class="ex-kicker" style="color:${st.color};margin-bottom:4px;">Core Rule</div>
          <p class="ltr" style="font-size:10.7px;line-height:1.58;color:#19222E;margin-bottom:6px;">${esc(pk.summary.rule)}</p>
          <p class="ltr" style="font-size:9.6px;line-height:1.52;color:#5C5549;"><strong>When to use:</strong> ${esc(pk.summary.whenToUse)}</p>
        </div>
        <div style="border-right:2px solid ${st.color};padding-right:11px;">
          <div class="rtl-block" style="font-size:9.8px;color:#2A3441;line-height:1.88;">${bidiFaHTML(pk.summary.ruleFa)}</div>
        </div>
      </div>

      <!-- Flat Formula Strip (ink on warm stone, zero SaaS dark pill) -->
      <div style="background:#F3EFE6;border-left:3px solid #19222E;padding:8px 13px;margin-bottom:12px;display:flex;align-items:baseline;gap:12px;">
        <span class="ex-kicker" style="color:#19222E;white-space:nowrap;">Pattern</span>
        <span class="ltr" style="font-family:monospace;font-size:10.2px;font-weight:700;color:#19222E;line-height:1.45;">${esc(pk.summary.formula)}</span>
      </div>

      <!-- Hairline Bilingual Examples -->
      <div class="ex-kicker" style="margin-bottom:3px;">Examples</div>
      <div style="border-top:0.75px solid #D8CFC0;border-bottom:0.75px solid #D8CFC0;margin-bottom:12px;">
        ${pk.summary.examples
          .map(
            (ex, idx) => `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:6px 2px;${idx > 0 ? "border-top:0.6px solid #EBE4D8;" : ""}">
              <span class="ltr" style="font-size:10.4px;font-weight:600;color:#19222E;">${esc(ex.en)}</span>
              <span class="rtl-block" style="font-size:9.6px;color:#445162;line-height:1.5;flex-shrink:0;">${bidiFaHTML(ex.fa)}</span>
            </div>`
          )
          .join("")}
      </div>

      <!-- Understated Common Mistake Line -->
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px 18px;border-left:2px solid #C1432A;padding:4px 0 4px 11px;margin-bottom:6px;">
        <div class="ltr" style="font-size:9.8px;line-height:1.5;">
          <span class="ex-kicker" style="color:#9A3420;margin-right:8px;">Common Error</span>
          <span style="text-decoration:line-through;color:#9A3420;">${esc(pk.summary.mistake.wrong)}</span>
          <span style="color:#08574A;font-weight:700;margin-left:8px;">→ ${esc(pk.summary.mistake.right)}</span>
        </div>
        <span class="rtl-block" style="font-size:9px;color:#5C5549;line-height:1.55;">${bidiFaHTML(pk.summary.mistake.noteFa)}</span>
      </div>
    </div>`,
  };

  const blocks: DocBlock[] = [
    headerAndSummary,
    {
      keepWithNext: true,
      html: `<div class="ed-sec-rule">
        <span class="ed-sec-title">Focused Exercises</span>
        <span class="ed-sec-meta">${pk.exercises.length} items · تمرین‌های متمرکز</span>
      </div>`,
    },
    ...pk.exercises.map((it, i) => ({
      html: renderPracticeWorksheetItem(it, `${i + 1}.`, st.color),
    })),
    {
      keepWithNext: true,
      html: `<div class="ed-sec-rule" style="border-bottom-color:#8C4B06;margin-top:14px;">
        <span class="ed-sec-title" style="color:#6E3B05;">Quick Final Review</span>
        <span class="ed-sec-meta" style="color:#8C4B06;">${pk.review.length} items · مرور سریع</span>
      </div>`,
    },
    ...pk.review.map((it, i) => ({
      html: renderPracticeWorksheetItem(it, `R${i + 1}.`, "#8C4B06"),
    })),
    {
      html: `<div style="margin-top:14px;padding-top:10px;border-top:0.75px solid #D8CFC0;display:flex;justify-content:space-between;align-items:baseline;gap:16px;">
        <div style="flex:1;font-size:8.6px;color:#6C6354;font-weight:600;letter-spacing:0.04em;">
          <span style="text-transform:uppercase;letter-spacing:0.08em;margin-right:8px;">Notes / Questions:</span>
          <span style="display:inline-block;border-bottom:0.8px solid #C5BBA9;width:68%;"></span>
        </div>
        <span class="num" style="font-size:9px;font-weight:700;letter-spacing:0.08em;color:#19222E;white-space:nowrap;">SCORE &nbsp;_____ / ${pk.exercises.length + pk.review.length}</span>
      </div>`,
    },
  ];

  return blocks;
}

/** A. Individual Lesson Practice PDF (Student-facing, flows naturally, zero answers) */
export function getLessonPracticeSpec(lessonId: string): DocSpec {
  const pk = PRACTICE_PACKS[lessonId] ?? PRACTICE_PACK_LIST[0];
  const g = ALL_G.find((x) => x.id === pk.lessonId) ?? ALL_G[0];
  const num = GRAMMAR_DISPLAY_INDEX(pk.lessonId);
  const st = STAGE_OF(pk.lessonId);
  const totalQ = pk.exercises.length + pk.review.length;
  return {
    docTitle: `Practice Unit ${num} — ${g.title}`,
    headerBadge: `UNIT ${num} · ${pk.cefr}`,
    accentColor: st.color,
    coverKind: `Practice Workbook · Unit ${num}`,
    coverTitle: g.title,
    coverSubtitle: `A focused print worksheet covering the essential rule, pattern, natural bilingual examples, ${pk.exercises.length} graded exercises, and ${pk.review.length} retrieval review questions.`,
    coverFa: `${g.titleFa} — خلاصه درس، الگو، اشتباه‌های رایج و تمرین‌های نوشتاری دانش‌آموز بدون کلید پاسخ.`,
    coverMeta: [
      { value: String(num).padStart(2, "0"), label: "UNIT NUMBER" },
      { value: pk.cefr, label: "CEFR LEVEL" },
      { value: `${totalQ} Items`, label: pk.estimatedMinutes.toUpperCase() },
    ],
    filename: `English-Studio_Practice_L${num}_${pk.lessonId}_${VER}.pdf`,
    blocks: buildSingleLessonPracticeBlocks(pk.lessonId),
  };
}

/** B. Complete 42-Lesson Practice Workbook PDF organized by CEFR stage with TOC & dividers */
export function getPracticeWorkbookSpec(): DocSpec {
  const totalEx = PRACTICE_PACK_LIST.reduce(
    (sum, p) => sum + p.exercises.length + p.review.length,
    0
  );

  // Clean 4-stage editorial Table of Contents with dotted leaders
  const tocSections = STAGES.map((st, si) => {
    const items = PRACTICE_PACK_LIST.filter((p) => STAGE_OF(p.lessonId).id === st.id);
    if (!items.length) return "";
    const partRoman = ["I", "II", "III", "IV"][si] ?? String(si + 1);
    return `<div style="margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #19222E;padding-bottom:3px;margin-bottom:5px;">
        <span style="font-size:8.6px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${st.color};">Part ${partRoman} · ${esc(st.title.replace(/^Stage \d+ — /, ""))}</span>
        <span style="font-size:8px;font-weight:700;color:#6C6354;letter-spacing:0.08em;">${esc(st.cefr)} · ${items.length} UNITS</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 26px;">
        ${items
          .map((p) => {
            const g = ALL_G.find((x) => x.id === p.lessonId)!;
            const num = GRAMMAR_DISPLAY_INDEX(p.lessonId);
            return `<div style="display:flex;align-items:baseline;gap:6px;font-size:9.3px;padding:2.5px 0;border-bottom:0.6px dotted #CFC4AE;">
              <span class="num" style="font-weight:700;color:${st.color};min-width:20px;">${String(num).padStart(2, "0")}</span>
              <span style="color:#19222E;font-weight:600;flex:1;">${esc(g.title)}</span>
              <span class="rtl-block" style="font-size:8.4px;color:#6C6354;line-height:1.25;">${bidiFaHTML(g.titleFa)}</span>
            </div>`;
          })
          .join("")}
      </div>
    </div>`;
  }).join("");

  const blocks: DocBlock[] = [
    {
      html: `<div style="margin-bottom:8px;">
        <div style="border-bottom:2px solid #19222E;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:baseline;">
          <h2 class="disp" style="font-size:24px;font-weight:700;color:#19222E;">Contents</h2>
          <span class="rtl-block" style="font-size:12px;color:#5C5549;">${bidiFaHTML("فهرست ۴۲ درس")}</span>
        </div>
        ${tocSections}
        <div style="margin-top:16px;border-top:0.75px solid #D8CFC0;padding-top:10px;display:flex;justify-content:space-between;gap:20px;font-size:9px;color:#5C5549;line-height:1.6;">
          <span style="max-width:54%;"><strong>How to study:</strong> Read each unit summary first, complete the numbered exercises directly in this workbook, and finish with the Quick Final Review. Answers are published in the separate Teacher Answer Key.</span>
          <span class="rtl-block" style="max-width:44%;font-size:9px;line-height:1.75;">${bidiFaHTML("ابتدا خلاصه هر درس را بخوانید، تمرین‌ها را روی خط‌ها بنویسید و در پایان بخش مرور سریع را حل کنید.")}</span>
        </div>
      </div>`,
    },
  ];

  // 4 CEFR Parts with dedicated full-height typographic Divider pages
  STAGES.forEach((st, si) => {
    const stagePacks = PRACTICE_PACK_LIST.filter((p) => STAGE_OF(p.lessonId).id === st.id);
    if (!stagePacks.length) return;
    const partRoman = ["I", "II", "III", "IV"][si] ?? String(si + 1);
    const cleanTitle = st.title.replace(/^Stage \d+ — /, "");

    blocks.push({
      breakBefore: true,
      html: `<div class="stage-divider-page">
        <div style="width:52px;height:3px;background:${st.color};margin-bottom:22px;"></div>
        <div style="font-size:9.5px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:${st.color};margin-bottom:10px;">Part ${partRoman} &nbsp;·&nbsp; ${esc(st.cefr)} &nbsp;·&nbsp; ${stagePacks.length} Units</div>
        <h2 class="disp" style="font-size:44px;font-weight:700;color:#19222E;line-height:1.08;letter-spacing:-0.02em;">${esc(cleanTitle)}</h2>
        <div class="rtl-block" style="font-size:17px;font-weight:600;color:#5C5549;margin-top:12px;line-height:1.6;">${bidiFaHTML(st.titleFa)}</div>
        <div style="width:100%;border-top:0.75px solid #D8CFC0;margin:24px 0 18px;"></div>
        <p class="ltr" style="font-size:12.5px;line-height:1.65;color:#445162;max-width:460px;">${esc(st.desc)}</p>
        <div style="margin-top:26px;display:grid;grid-template-columns:1fr 1fr;gap:5px 28px;font-size:9.3px;color:#5C5549;line-height:1.5;max-width:560px;">
          ${stagePacks
            .map((p) => {
              const g = ALL_G.find((x) => x.id === p.lessonId)!;
              return `<div style="display:flex;align-items:baseline;gap:7px;border-bottom:0.6px dotted #D5CBB7;padding-bottom:2px;">
                <strong class="num" style="color:${st.color};font-size:8.8px;min-width:16px;">${String(GRAMMAR_DISPLAY_INDEX(p.lessonId)).padStart(2, "0")}</strong>
                <span style="color:#19222E;">${esc(g.title)}</span>
              </div>`;
            })
            .join("")}
        </div>
      </div>`,
    });

    stagePacks.forEach((p) => {
      const unitBlocks = buildSingleLessonPracticeBlocks(p.lessonId);
      if (unitBlocks.length > 0) {
        unitBlocks[0] = { ...unitBlocks[0], breakBefore: true };
        blocks.push(...unitBlocks);
      }
    });
  });

  return {
    docTitle: "Practice Workbook (42 Units)",
    headerBadge: "PRE-A1 → B1",
    accentColor: "#0C7564",
    coverKind: "Complete Practice Workbook",
    coverTitle: "42-Unit Practice Workbook",
    coverSubtitle: `A complete printed study companion organized across Pre-A1, A1, A2, and B1. Every unit pairs a concise rule summary with varied exercises, generous writing lines, and retrieval review.`,
    coverFa: `کتاب کار کامل تمرینی ۴۲ درس — دسته‌بندی‌شده از سطح Pre-A1 تا B1 بدون کلید پاسخ.`,
    coverMeta: [
      { value: "42", label: "UNITS" },
      { value: String(totalEx), label: "EXERCISES" },
      { value: "Pre-A1–B1", label: "CEFR RANGE" },
    ],
    filename: PDF_FILES.practiceWorkbook,
    blocks,
  };
}

/** C. Private Teacher Practice Answer Key PDF (distinct ochre identity, hairline ledger) */
export function getPracticeAnswerKeySpec(): DocSpec {
  const totalAns = PRACTICE_PACK_LIST.reduce(
    (s, p) => s + p.exercises.length + p.review.length,
    0
  );

  const blocks: DocBlock[] = [
    {
      html: `<div style="border-bottom:2px solid #8C4B06;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:baseline;">
        <div>
          <div class="ex-kicker" style="color:#8C4B06;margin-bottom:2px;">Confidential · Instructor Edition</div>
          <h2 class="disp" style="font-size:21px;font-weight:700;color:#19222E;">Practice Answer Key</h2>
        </div>
        <span class="rtl-block" style="font-size:11px;color:#8C4B06;">${bidiFaHTML("کلید پاسخ خصوصی مدرس")}</span>
      </div>`,
    },
  ];

  PRACTICE_PACK_LIST.forEach((pk) => {
    const g = ALL_G.find((x) => x.id === pk.lessonId)!;
    const num = GRAMMAR_DISPLAY_INDEX(pk.lessonId);
    const items = [...pk.exercises, ...pk.review];

    const rowsHtml = items
      .map((it, idx) => {
        const label = it.isReview ? `R${idx - pk.exercises.length + 1}` : `${idx + 1}.`;
        const ansText =
          it.type === "match"
            ? (it.pairs ?? []).map((p) => `${p.en} = ${p.fa}`).join(" · ")
            : it.answer;
        const altText =
          it.acceptable && it.acceptable.length > 0
            ? `<div style="font-size:8px;font-style:italic;color:#5C5549;margin-top:1px;">Alt: ${esc(it.acceptable.join(" / "))}</div>`
            : "";
        return `<tr>
          <td class="num" style="width:28px;font-size:8.9px;font-weight:700;color:#8C4B06;">${label}</td>
          <td style="width:30%;">
            <div class="ltr" style="font-size:8.7px;font-weight:600;color:#19222E;">${esc(it.prompt)}</div>
            <div style="font-size:7.6px;color:#6C6354;margin-top:1px;">Objective: ${esc(it.objective)}</div>
          </td>
          <td style="width:24%;">
            <div class="ltr" style="font-size:9px;font-weight:700;color:#08574A;">${esc(ansText)}</div>
            ${altText}
          </td>
          <td>
            <div class="ltr" style="font-size:8.5px;color:#2A3441;">${esc(it.feedbackWrong)}</div>
            <div class="rtl-block" style="font-size:8.3px;color:#5C5549;line-height:1.52;margin-top:1px;">${bidiFaHTML(it.feedbackWrongFa)}</div>
          </td>
        </tr>`;
      })
      .join("");

    blocks.push({
      html: `<section style="margin-bottom:15px;break-inside:avoid;page-break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1.1px solid #19222E;padding-bottom:3px;margin-bottom:4px;">
          <strong style="font-size:10.8px;color:#19222E;font-family:'Fraunces',serif;">${String(num).padStart(2, "0")} &nbsp; ${esc(g.title)}</strong>
          <span class="ex-kicker" style="color:#8C4B06;">${esc(pk.cefr)} · ${items.length} Answers</span>
        </div>
        <div style="font-size:8.3px;color:#5C5549;padding:2px 0 5px;border-bottom:0.6px solid #EBE4D8;margin-bottom:2px;">
          <strong style="color:#9A3420;text-transform:uppercase;letter-spacing:0.06em;font-size:7.4px;margin-right:6px;">Key Misconception</strong>
          <span style="text-decoration:line-through;color:#9A3420;">${esc(pk.summary.mistake.wrong)}</span>
          <span style="color:#08574A;font-weight:700;margin-left:6px;">→ ${esc(pk.summary.mistake.right)}</span>
        </div>
        <table class="ed-table"><tbody>${rowsHtml}</tbody></table>
      </section>`,
    });
  });

  return {
    docTitle: "Practice Answer Key (42 Units)",
    headerBadge: "PRIVATE · TEACHER KEY",
    isPrivate: true,
    accentColor: "#8C4B06",
    coverKind: "Private Answer Key",
    coverTitle: "42-Unit Practice Answer Key",
    coverSubtitle: "Verified answers, acceptable alternatives, learning objectives, bilingual diagnostic explanations, and common misconceptions for every unit in the Practice Workbook.",
    coverFa: "کلید پاسخ خصوصی مدرس — شامل پاسخ‌های درست، جایگزین‌های قابل‌قبول، اهداف آموزشی و توضیحات دوزبانه.",
    coverMeta: [
      { value: "KEY", label: "TEACHER EDITION" },
      { value: "42", label: "UNITS COVERED" },
      { value: String(totalAns), label: "ANSWERS" },
    ],
    filename: PDF_FILES.practiceAnswerKey,
    blocks,
  };
}

/* Backward-friendly wrapper builders */
export const studentHTML = (scope: "lesson1" | "grammar" | "vocab" | "all") => getStudentSpec(scope);
export const teacherHTML = (scope: "lesson1" | "grammar" | "all") => getTeacherSpec(scope);
export const exercisesHTML = () => getExercisesSpec();
export const answerKeyHTML = () => getAnswerKeySpec();
export const lessonPracticeHTML = (lessonId: string) => getLessonPracticeSpec(lessonId);
export const practiceWorkbookHTML = () => getPracticeWorkbookSpec();
export const practiceAnswerKeyHTML = () => getPracticeAnswerKeySpec();

export const PDF_FILES = {
  studentLesson1: `English-Studio_Student_Lesson1_${VER}.pdf`,
  studentGrammar: `English-Studio_Student_Grammar_${VER}.pdf`,
  studentVocab: `English-Studio_Student_Vocabulary_${VER}.pdf`,
  studentAll: `English-Studio_Student_All_Materials_${VER}.pdf`,
  teacherLesson1: `English-Studio_TeacherGuide_Lesson1_PRIVATE_${VER}.pdf`,
  teacherAll: `English-Studio_TeacherGuide_All_PRIVATE_${VER}.pdf`,
  exercises: `English-Studio_Exercises_Workbook_${VER}.pdf`,
  answerKey: `English-Studio_AnswerKey_PRIVATE_${VER}.pdf`,
  practiceWorkbook: `English-Studio_Practice_Workbook_42Lessons_${VER}.pdf`,
  practiceAnswerKey: `English-Studio_Practice_AnswerKey_PRIVATE_${VER}.pdf`,
};
