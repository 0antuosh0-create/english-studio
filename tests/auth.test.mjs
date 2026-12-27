import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createAuthServer, hashPassword, verifyPassword } from "../server/authServer.mjs";

async function startServer(options = {}) {
  const server = createAuthServer(options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, baseUrl };
}

test("Argon2id hashPassword and verifyPassword work without hardcoded secrets", () => {
  const secret = crypto.randomBytes(18).toString("base64url");
  const encoded = hashPassword(secret);
  assert.ok(encoded.startsWith("argon2id$m=19456,t=2,p=1$"));
  assert.equal(verifyPassword(secret, encoded), true);
  assert.equal(verifyPassword(secret + "x", encoded), false);
  assert.equal(verifyPassword("", encoded), false);
  assert.equal(verifyPassword(secret, "plain$" + secret), false);
});

test("Server fails closed with 503 when TEACHER_PASSWORD_HASH is unconfigured", async () => {
  const { server, baseUrl } = await startServer({ teacherPasswordHash: null });
  try {
    const me = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(me.status, 200);
    const meJson = await me.json();
    assert.equal(meJson.authenticated, false);
    assert.equal(meJson.configured, false);

    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "any-password" }),
    });
    assert.equal(login.status, 503);

    const protectedRes = await fetch(`${baseUrl}/api/teacher/status`);
    assert.equal(protectedRes.status, 401);
  } finally {
    server.close();
  }
});

test("Full auth lifecycle: 401 unauth, /teacher redirect, HttpOnly cookie, logout revocation, no hash leak", async () => {
  const password = crypto.randomBytes(16).toString("base64url");
  const teacherPasswordHash = hashPassword(password);
  const { server, baseUrl } = await startServer({ teacherPasswordHash, isProd: true });
  try {
    // 1. Protected API rejects unauthenticated access
    const rUnauthApi = await fetch(`${baseUrl}/api/teacher/status`);
    assert.equal(rUnauthApi.status, 401);

    // 2. Direct /teacher route redirects unauthenticated user to sign-in
    const rTeacherRoute = await fetch(`${baseUrl}/teacher`, { redirect: "manual" });
    assert.equal(rTeacherRoute.status, 302);
    assert.equal(rTeacherRoute.headers.get("location"), "/?auth=required");

    // 3. Public /api/auth/me never exposes hashes or passwords
    const rMe = await fetch(`${baseUrl}/api/auth/me`);
    const meText = await rMe.text();
    assert.ok(!meText.includes("argon2id"));
    assert.ok(!meText.includes(password));
    assert.deepEqual(JSON.parse(meText), { authenticated: false, configured: true });

    // 4. Wrong password rejected with 401
    const rWrong = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "wrong-password" }),
    });
    assert.equal(rWrong.status, 401);
    assert.equal(rWrong.headers.get("set-cookie"), null);

    // 5. Correct password issues HttpOnly, SameSite=Strict, Secure (in prod) session cookie
    const rLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    assert.equal(rLogin.status, 200);
    const setCookie = rLogin.headers.get("set-cookie") || "";
    assert.match(setCookie, /es_teacher_session=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);
    assert.match(setCookie, /Secure/i);
    const cookieHeader = setCookie.split(";")[0];

    // 6. Authenticated request accesses /api/teacher/status
    const rAuthedApi = await fetch(`${baseUrl}/api/teacher/status`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(rAuthedApi.status, 200);
    const authedJson = await rAuthedApi.json();
    assert.equal(authedJson.role, "teacher");

    // 7. Logout revokes server-side session AND clears cookie
    const rLogout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
    });
    assert.equal(rLogout.status, 200);
    const clearCookie = rLogout.headers.get("set-cookie") || "";
    assert.match(clearCookie, /Max-Age=0/);

    // 8. Replaying old cookie after logout fails with 401
    const rReplay = await fetch(`${baseUrl}/api/teacher/status`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(rReplay.status, 401);
  } finally {
    server.close();
  }
});

test("Rate limiter returns 429 with Retry-After after 5 failed attempts", async () => {
  const password = crypto.randomBytes(16).toString("base64url");
  const { server, baseUrl } = await startServer({
    teacherPasswordHash: hashPassword(password),
    rateMaxAttempts: 5,
    rateWindowMs: 15 * 60 * 1000,
  });
  try {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: `bad-${i}` }),
      });
      assert.equal(r.status, 401);
    }
    const rBlocked = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }), // even valid password must be blocked while rate-limited
    });
    assert.equal(rBlocked.status, 429);
    assert.ok(Number(rBlocked.headers.get("retry-after")) > 0);
  } finally {
    server.close();
  }
});

test("Public student HTML route serves with security headers", async () => {
  const { server, baseUrl } = await startServer({
    teacherPasswordHash: hashPassword(crypto.randomBytes(12).toString("base64url")),
    credentialFile: null,
  });
  try {
    const rHome = await fetch(`${baseUrl}/`);
    assert.equal(rHome.status, 200);
    assert.equal(rHome.headers.get("x-content-type-options"), "nosniff");
    assert.equal(rHome.headers.get("x-frame-options"), "SAMEORIGIN");
    const html = await rHome.text();
    assert.match(html, /English Studio/i);
  } finally {
    server.close();
  }
});

test("Password change flow validates inputs, revokes other sessions, and persists across restart", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "es-auth-test-"));
  const credFile = path.join(tmpDir, "teacher-hash");
  const oldPass = "OldPass-" + crypto.randomBytes(6).toString("hex");
  const newPass = "NewPass-" + crypto.randomBytes(6).toString("hex");
  fs.writeFileSync(credFile, hashPassword(oldPass) + "\n", { encoding: "utf8", mode: 0o600 });

  const { server, baseUrl } = await startServer({ credentialFile: credFile });
  try {
    // 1. Unauthenticated change-password rejected with 401
    const rUnauth = await fetch(`${baseUrl}/api/teacher/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: oldPass,
        newPassword: newPass,
        confirmPassword: newPass,
      }),
    });
    assert.equal(rUnauth.status, 401);

    // Log in from two separate sessions
    const rLogin1 = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: oldPass }),
    });
    assert.equal(rLogin1.status, 200);
    const cookie1 = (rLogin1.headers.get("set-cookie") || "").split(";")[0];

    const rLogin2 = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: oldPass }),
    });
    assert.equal(rLogin2.status, 200);
    const cookie2 = (rLogin2.headers.get("set-cookie") || "").split(";")[0];

    // 2. Wrong current password rejected (403)
    const rBadCurr = await fetch(`${baseUrl}/api/teacher/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie1 },
      body: JSON.stringify({
        currentPassword: "wrong-current-password",
        newPassword: newPass,
        confirmPassword: newPass,
      }),
    });
    assert.equal(rBadCurr.status, 403);

    // 3. Mismatched confirmation rejected (400)
    const rMismatch = await fetch(`${baseUrl}/api/teacher/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie1 },
      body: JSON.stringify({
        currentPassword: oldPass,
        newPassword: newPass,
        confirmPassword: newPass + "!",
      }),
    });
    assert.equal(rMismatch.status, 400);

    // 4. Short password rejected (400)
    const rShort = await fetch(`${baseUrl}/api/teacher/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie1 },
      body: JSON.stringify({
        currentPassword: oldPass,
        newPassword: "short",
        confirmPassword: "short",
      }),
    });
    assert.equal(rShort.status, 400);

    // 5. Same as current password rejected (400)
    const rSame = await fetch(`${baseUrl}/api/teacher/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie1 },
      body: JSON.stringify({
        currentPassword: oldPass,
        newPassword: oldPass,
        confirmPassword: oldPass,
      }),
    });
    assert.equal(rSame.status, 400);

    // 6. Valid change succeeds (200), rotates current cookie, never exposes hash
    const rOk = await fetch(`${baseUrl}/api/teacher/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie1 },
      body: JSON.stringify({
        currentPassword: oldPass,
        newPassword: newPass,
        confirmPassword: newPass,
      }),
    });
    assert.equal(rOk.status, 200);
    const okText = await rOk.text();
    assert.ok(!okText.includes("argon2id"));
    assert.ok(!okText.includes(newPass));
    assert.ok(!okText.includes(oldPass));
    const rotatedCookie = (rOk.headers.get("set-cookie") || "").split(";")[0];
    assert.ok(rotatedCookie && rotatedCookie !== cookie1);

    // Current rotated session stays active
    const rStatusRotated = await fetch(`${baseUrl}/api/teacher/status`, {
      headers: { Cookie: rotatedCookie },
    });
    assert.equal(rStatusRotated.status, 200);

    // Other existing session (cookie2) and pre-rotation cookie1 are revoked
    const rStatusOther = await fetch(`${baseUrl}/api/teacher/status`, {
      headers: { Cookie: cookie2 },
    });
    assert.equal(rStatusOther.status, 401);
    const rStatusOld1 = await fetch(`${baseUrl}/api/teacher/status`, {
      headers: { Cookie: cookie1 },
    });
    assert.equal(rStatusOld1.status, 401);

    // Old password no longer works
    const rOldLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: oldPass }),
    });
    assert.equal(rOldLogin.status, 401);

    // New password works immediately
    const rNewLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPass }),
    });
    assert.equal(rNewLogin.status, 200);
  } finally {
    server.close();
  }

  // 7. Simulated server restart reads persisted new hash from credentialFile
  const restarted = await startServer({ credentialFile: credFile });
  try {
    const rOldRestart = await fetch(`${restarted.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: oldPass }),
    });
    assert.equal(rOldRestart.status, 401);

    const rNewRestart = await fetch(`${restarted.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPass }),
    });
    assert.equal(rNewRestart.status, 200);
  } finally {
    restarted.server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
