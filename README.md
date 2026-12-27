# English Studio (`v5.2.0`)

A calm, textbook-inspired bilingual English learning application and tutor workspace built for **Persian-speaking adult beginners** (CEFR **Pre-A1 → B1**).

- **Live Website (GitHub Pages):** [https://0antuosh0-create.github.io/english-studio/](https://0antuosh0-create.github.io/english-studio/)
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
| `docs/` | Public product landing page with real screenshots & local setup instructions | Static (GitHub Pages) |
| `src/` | Complete React 19 + TypeScript + Tailwind CSS v4 frontend (Student, Practice, Teacher UIs, curriculum, teacher notes & answer keys) | Public source / Local build (`npm run build`) |
| `server/` | Zero-dependency Node.js HTTP server (`authServer.mjs`) using native `crypto.argon2Sync` Argon2id hashing, `HttpOnly`/`SameSite=Strict` cookies, rate limiting, and password rotation | Local (`npm start`; `server/.teacher-hash` is git-ignored) |

**Security note:** Actual credentials (`server/.teacher-hash`, real passwords, `.env*`, API keys, and tokens) are never committed to this repository. Note that the included Teacher Sign In gate is intended as a basic local access barrier when running `npm start`—not cryptographic confidentiality against someone reading this public repository.

## Quick Start (Local)

Requires **Node.js v26+** (built-in `crypto.argon2Sync`, no extra auth dependencies).

```powershell
# 1. Install & build
npm install
npm run build

# 2. Set your own teacher password (first time only) and start
$env:TEACHER_PASSWORD="YourChosenPassword"
npm start
```

Open **`http://localhost:8787`**:
- Students land directly on **Course Home** (no password required).
- Click **Teacher** to sign in. Once authenticated, open **Teacher password → Change password** to update your password anytime; the new Argon2id hash persists atomically to `server/.teacher-hash` (git-ignored).

To avoid putting a plaintext password in your shell history, generate a hash first:

```powershell
node server/setup-password.mjs
$env:TEACHER_PASSWORD_HASH="argon2id$..."
npm start
```

### Development Mode

Run `npm start` in one terminal and `npm run dev` in a second terminal. `vite.config.ts` proxies `/api/*` automatically to `http://127.0.0.1:8787`.

### Running Tests

```powershell
node --test tests/practice.test.ts tests/auth.test.mjs
```

## Release Notes

See [RELEASE_NOTES_V5.2.md](./RELEASE_NOTES_V5.2.md) for the full `v5.2.0` changelog, startup guide, and known limitations.

## Known Limitations

- Static hosting (GitHub Pages) serves only the public `docs/` landing page — it cannot run `server/authServer.mjs`.
- Sessions and login rate-limit counters are stored in memory and reset on server restart (`server/.teacher-hash` persists).
- `tsc` is not bundled in `node_modules/.bin`; validation uses Vite builds, `node --test`, and Playwright runtime checks.
- No open-source license has been selected yet; add a `LICENSE` file before allowing third-party redistribution.
