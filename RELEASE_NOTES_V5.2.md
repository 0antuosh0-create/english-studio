# English Studio — v5.2.0 Release Candidate

**Status:** Stable Release Candidate (RC) — Feature & UI Freeze  
**Date:** 2026-12-27

---

## Changelog (V5.0 → V5.2.0)

### V5.2.0 — Final Release Candidate & Startup Reliability
- Fixed `server/authServer.mjs` startup warning check so it recognizes a saved `server/.teacher-hash` file instead of printing a false `503` warning on restart.
- Added clean `EADDRINUSE` port-conflict error reporting (exits cleanly with a clear message instead of a stack trace).
- Updated `package.json` metadata (`english-studio` `5.2.0`) and added `npm start` script (`node server/authServer.mjs`).
- Verified full regression suite (unit tests, auth/password-change tests, Vite production build, and live Playwright end-to-end check across desktop & mobile).

### V5.1.0 — Teacher Login Fix, Password Management & Final UI/UX Polish
- Fixed the broken **Teacher Sign In** password input bug (input was previously disabled when the auth server was offline/unconfigured).
- Preserved typed password on failed login instead of clearing it unconditionally.
- Added reusable accessible `PasswordField` with Show/Hide toggle (`Eye` / `EyeOff`), mobile keyboard flags (`autoCapitalize="none"`, `autoCorrect="off"`, `spellCheck={false}`), and `aria-invalid`/`aria-describedby` wiring.
- Added collapsible **Teacher Password** management (`POST /api/teacher/change-password`) with Current / New / Confirm fields, validation, atomic `0o600` persistence (`server/.teacher-hash`), session rotation, and revocation of all other sessions.
- Added explicit per-field `errorField` highlighting on password mismatch / wrong current password, fixed `360px` footer wrapping, added `pointer-events-none` + clear button + empty state to Teacher grammar mistakes filter, and standardized `min-h-[40px]` touch targets on mobile nav pills and Teacher actions.
- Added Vite dev proxy (`/api` → `http://127.0.0.1:8787`) in `vite.config.ts`.

### V4.0–V5.0 — Slide-Based Curriculum, Public-First Workspace & PDF V5
- Converted all **42 grammar lessons (`g1..g42`)** into a consistent 6-slide experience (`Concept` → `Pattern` → `Examples` → `Watch out` → `Try it` → `Complete`) matching Lesson 1, with restored `ex.note` grammar tips, high-contrast dark `Done` badge, right-aligned Persian table column headers, and balanced mobile controls.
- Removed duplicate `Curriculum roadmap` block in `StudentHome`.
- Defaulted landing workspace to public `Student` view with private PDFs and Practice answer-key toggles locked when unauthenticated.
- Maintained warm editorial PDF V5 system with unified vector printing (`Save Vector PDF`).

---

## Setup & Startup Guide

### Recommended (Production / Local Tutoring with Teacher Login)
Requires **Node.js v26+** (uses built-in native `crypto.argon2Sync`; zero extra npm packages).

1. **Build the app (first time or after updates):**
   ```powershell
   npm run build
   ```
2. **Set your teacher password (first time only):**
   ```powershell
   $env:TEACHER_PASSWORD="YourChosenPassword"
   npm start
   ```
   *(Or generate a hash with `node server/setup-password.mjs` and set `$env:TEACHER_PASSWORD_HASH="argon2id$..."`.)*
3. **Open:** `http://localhost:8787`
   - Students land directly on **Course Home** (no password required).
   - Click **Teacher** to sign in. Once signed in, use **Teacher password → Change password** to update your password anytime; the updated Argon2id hash persists in `server/.teacher-hash` across restarts.
4. **Custom port (if `8787` is busy):**
   ```powershell
   $env:PORT="8788"
   npm start
   ```

### Development Mode (Hot Reload + Auth Proxy)
Run in two terminals:
1. Terminal 1: `$env:TEACHER_PASSWORD="YourChosenPassword"; npm start`
2. Terminal 2: `npm run dev` (proxies `/api/*` automatically to `http://127.0.0.1:8787`)

### Offline Single-File Preview (`file://`)
Opening `dist/index.html` directly from disk works offline with all 42 lessons, audio, exercises, and PDFs. No backend runs on `file://`, so the app shows a local-preview banner and password changes require running `npm start`.

---

## Known Limitations
- **Basic access barrier (not strong confidentiality):** Because `vite-plugin-singlefile` compiles `TeacherWorkspace`, teacher scripts, and answer keys into `dist/index.html` for offline portability, the password gate protects the UI and `/api/teacher/*` routes but cannot prevent a technically knowledgeable user from inspecting bundled JS in DevTools.
- **In-memory sessions & rate limits:** Restarting `authServer.mjs` clears active login sessions and rate-limit counters (the saved password hash in `server/.teacher-hash` persists).
- **Credential file safety:** Never commit `server/.teacher-hash` to a public Git repository.
- **TypeScript CLI:** `tsc` is not installed in `node_modules/.bin`; verification uses Vite bundling, `node --test`, and Playwright runtime audits.
