# English Studio (`v5.2.0`)

A calm, textbook-inspired bilingual English learning application and tutor workspace built for **Persian-speaking adult beginners** (CEFR **Pre-A1 → B1**).

- **Live App (No Login Required):** [https://0antuosh0-create.github.io/english-studio/app/](https://0antuosh0-create.github.io/english-studio/app/)
- **Landing Page (GitHub Pages):** [https://0antuosh0-create.github.io/english-studio/](https://0antuosh0-create.github.io/english-studio/)
- **Release (`v5.2.0`):** [https://github.com/0antuosh0-create/english-studio/releases/tag/v5.2.0](https://github.com/0antuosh0-create/english-studio/releases/tag/v5.2.0)

<p align="center">
  <img src="./docs/assets/screenshots/student-home-desktop.png" alt="English Studio Student Course Home" width="880" />
</p>

## Overview

English Studio pairs a distraction-free **Student Workspace** with a local **Teacher Workspace** and printable **editorial A4 PDFs**. All interface copy stays readable in both English (`LTR`) and Persian (`RTL` with **Vazirmatn**), with proper bidirectional isolation.

- **42 slide-based grammar lessons (`g1`–`g42`)** across 4 CEFR stages — each follows a consistent 6-slide rhythm: *Concept → Pattern & Table → Examples → Watch out → Try it → Complete*.
- **88 vocabulary flashcards** with IPA pronunciation, Persian meaning, example sentences, speech audio, and *Review / Known* filtering.
- **42 guided Practice V2 packs (255 items)** featuring concise lesson summaries, targeted exercises, 3-tier grading (contractions and alternatives accepted; near misses never auto-passed), and quick final review.
- **Skills workspaces:** 6 interactive dialogues, 4 graded readings, 6 speaking prompts, 5 locally saved writing tasks, and a Sentence Builder.
- **Vector PDF publishing (V5):** Warm cotton-paper student handouts, individual practice sheets, and a complete 42-unit workbook with handwriting space.
- **Day-1 Intro Lesson:** A 72-minute, 10-step onboarding lesson with optional dual-window `BroadcastChannel` synchronization.

## Screenshots

| Concept Slide (Desktop) | Pattern & Table (Desktop) |
| --- | --- |
| ![Lesson 25 Concept](./docs/assets/screenshots/lesson-slide-concept.png) | ![Lesson 3 Pattern Table](./docs/assets/screenshots/lesson-slide-pattern.png) |

| Teacher Sign In (Local Gate) | Student Home (Mobile `390×844`) |
| --- | --- |
| ![Teacher Sign In](./docs/assets/screenshots/teacher-login-desktop.png) | <img src="./docs/assets/screenshots/student-home-mobile.png" width="260" alt="Mobile Student Home" /> |

## Architecture & Security Note

| Component | Purpose | Hosting |
| --- | --- | --- |
| `docs/` | Public GitHub Pages landing page (`./`) + live static application (`./app/`) | Public static (GitHub Pages) |
| `src/` | Complete React 19 + TypeScript + Tailwind CSS v4 frontend (Student, Practice V2, and Teacher Workspaces — no authentication required) | Public source / Static build |

**Open access:** All authentication, login screens, passwords, and backend server requirements have been removed. Both **Student Workspace** and **Teacher Workspace** open immediately in the browser for anyone visiting the live site. Progress, notes, and writing drafts are saved locally in each visitor's browser `localStorage`.

## Quick Start (Local)

```powershell
# Install & run locally with hot reload
npm install
npm run dev

# Or build the self-contained single-file production app (dist/index.html)
npm run build
```

### Running Tests

```powershell
node --test tests/practice.test.ts
```

## Release Notes

See [RELEASE_NOTES_V5.2.md](./RELEASE_NOTES_V5.2.md) for the full `v5.2.0` changelog, startup guide, and known limitations.

## Known Limitations

- Progress, quiz scores, writing drafts, and teacher notes are stored per-browser in `localStorage` (no cloud sync database).
- BroadcastChannel dual-window sync works across tabs/windows in the same browser profile on the same origin.
- `tsc` is not bundled in `node_modules/.bin`; validation uses Vite builds, `node --test`, and Playwright runtime checks.
- No open-source license has been selected yet; add a `LICENSE` file before allowing third-party redistribution.
