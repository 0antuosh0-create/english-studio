# English Studio — Teacher Authentication Setup & Deployment Guide

## Honest Architecture Note
English Studio originally shipped as a **100% static single-file bundle** (`dist/index.html`). A static HTML/JS app **cannot** securely enforce password authentication on the client alone because any user can inspect bundled JavaScript in DevTools.

To genuinely protect the Teacher Workspace on public deployments, use the included **Node.js Argon2id authentication server** (`server/authServer.mjs`), which requires **zero external npm dependencies** (uses Node.js v26 native `crypto.argon2Sync`).

## Security Features Implemented
- **Argon2id password hashing** (`m=19456, t=2, p=1`, random 16-byte salt, constant-time `crypto.timingSafeEqual`).
- **No default / hardcoded password** — fails closed (`503`) if `TEACHER_PASSWORD_HASH` is unset.
- **HTTP-only, `SameSite=Strict` cookies** (`Secure` enabled when `NODE_ENV=production`).
- **Expiring server-side sessions** (`8h` TTL) with immediate server-side revocation on logout (`POST /api/auth/logout`).
- **Per-IP login rate limiting** (`5` failed attempts per `15 min` → HTTP `429 Too Many Requests` + `Retry-After`).
- **Server-side authorization guards** on `/api/teacher/*` (returns HTTP `401`) and direct `/teacher` redirects.

## 1. Generate Your Teacher Password Hash
```bash
node server/setup-password.mjs
```
Copy the printed `TEACHER_PASSWORD_HASH="argon2id$..."` line into your server's secret manager or environment variables. **Never commit it to Git or put it in frontend code.**

## 2. Build & Run Behind the Auth Server
```bash
npm run build
NODE_ENV=production PORT=8787 TEACHER_PASSWORD_HASH="argon2id$..." node server/authServer.mjs
```
*(In PowerShell locally without HTTPS, omit `NODE_ENV=production` so browsers accept the cookie over `http://localhost:8787`.)*

## 3. Rotating the Password
Run `node server/setup-password.mjs` again, update `TEACHER_PASSWORD_HASH`, and restart the server. All old sessions are invalidated immediately on restart.

## Important Static-Bundle Limitation
Because `vite-plugin-singlefile` currently bundles `TeacherWorkspace`, `teacherNote`, and answer keys into `dist/index.html` for offline single-file use, serving `dist/index.html` **directly** (e.g., `file://` or GitHub Pages without splitting the bundle) still ships teacher code in the JS bundle. For strict public secrecy of answer keys and teacher scripts before deployment, move private teacher data behind authenticated `/api/teacher/*` responses or build a separate private teacher bundle served only behind `isAuthenticated(req)`.
