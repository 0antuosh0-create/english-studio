import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_HTML = path.resolve(__dirname, "../dist/index.html");

const PORT = Number(process.env.PORT || 8787);
const IS_PROD = process.env.NODE_ENV === "production";
const SESSION_COOKIE = "es_teacher_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_MAX_ATTEMPTS = 5;

/**
 * Argon2id parameters (OWASP recommended baseline for interactive logins).
 * Node v26 provides native `crypto.argon2Sync`. Zero external native addons required.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.argon2Sync("argon2id", {
    message: password,
    nonce: salt,
    parallelism: 1,
    tagLength: 32,
    memory: 19456, // ~19 MiB
    passes: 2,
  });
  return `argon2id$m=19456,t=2,p=1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export function verifyPassword(password, encoded) {
  if (typeof password !== "string" || typeof encoded !== "string") return false;
  const parts = encoded.split("$");
  if (parts.length !== 4 || parts[0] !== "argon2id") return false;
  const salt = Buffer.from(parts[2], "base64url");
  const expected = Buffer.from(parts[3], "base64url");
  const params = Object.fromEntries(
    parts[1].split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, Number(v)];
    })
  );
  const actual = crypto.argon2Sync("argon2id", {
    message: password,
    nonce: salt,
    parallelism: params.p || 1,
    tagLength: expected.length,
    memory: params.m || 19456,
    passes: params.t || 2,
  });
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/**
 * Resolve configured teacher credential hash from environment variables ONLY.
 * Never invents or hardcodes a default password.
 */
function loadTeacherPasswordHash() {
  if (process.env.TEACHER_PASSWORD_HASH) {
    return process.env.TEACHER_PASSWORD_HASH.trim();
  }
  if (process.env.TEACHER_PASSWORD) {
    return hashPassword(process.env.TEACHER_PASSWORD);
  }
  return null;
}

const TEACHER_HASH = loadTeacherPasswordHash();

function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) return fwd.split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

function makeCookieHeader(token, maxAgeSeconds, isProd = IS_PROD) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) parts.push("Secure");
  return parts.join("; ");
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 16 * 1024) {
        reject(new Error("Body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function writeCredentialFileAtomic(filePath, hash) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, `${hash}\n`, { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function readCredentialFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8").trim();
    return raw.startsWith("argon2id$") ? raw : null;
  } catch {
    return null;
  }
}

export function createAuthServer(options = {}) {
  const credentialFile =
    options.credentialFile !== undefined
      ? options.credentialFile
      : process.env.TEACHER_CREDENTIAL_FILE || path.resolve(__dirname, ".teacher-hash");
  const persistedHash =
    options.teacherPasswordHash === undefined && credentialFile
      ? readCredentialFile(credentialFile)
      : null;
  let teacherHash =
    options.teacherPasswordHash !== undefined
      ? options.teacherPasswordHash
      : persistedHash || TEACHER_HASH;
  const distHtml = options.distHtml || DIST_HTML;
  const isProd = options.isProd !== undefined ? options.isProd : IS_PROD;
  const sessionTtlMs = options.sessionTtlMs ?? SESSION_TTL_MS;
  const rateWindowMs = options.rateWindowMs ?? RATE_WINDOW_MS;
  const rateMaxAttempts = options.rateMaxAttempts ?? RATE_MAX_ATTEMPTS;

  const sessions = new Map(); // tokenHash -> { expiresAt: number }
  const loginAttempts = new Map(); // ip -> number[] timestamps

  function isRateLimited(ip) {
    const now = Date.now();
    const list = (loginAttempts.get(ip) || []).filter((t) => now - t < rateWindowMs);
    loginAttempts.set(ip, list);
    return list.length >= rateMaxAttempts;
  }

  function recordFailedAttempt(ip) {
    const now = Date.now();
    const list = (loginAttempts.get(ip) || []).filter((t) => now - t < rateWindowMs);
    list.push(now);
    loginAttempts.set(ip, list);
  }

  function isAuthenticated(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE];
    if (!token) return false;
    const key = sha256(token);
    const rec = sessions.get(key);
    if (!rec) return false;
    if (Date.now() > rec.expiresAt) {
      sessions.delete(key);
      return false;
    }
    return true;
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const ip = getClientIp(req);

    // Health check
    if (url.pathname === "/api/health" && req.method === "GET") {
      return sendJson(res, 200, { ok: true, configured: Boolean(teacherHash) });
    }

    // Check auth status (never leaks secrets or hashes)
    if (url.pathname === "/api/auth/me" && req.method === "GET") {
      return sendJson(res, 200, {
        authenticated: isAuthenticated(req),
        configured: Boolean(teacherHash),
      });
    }

    // Teacher Login (Argon2id + rate limit + HTTP-only SameSite=Strict cookie)
    if (url.pathname === "/api/auth/login" && req.method === "POST") {
      if (!teacherHash) {
        return sendJson(res, 503, {
          error: "Teacher password not configured. Set TEACHER_PASSWORD_HASH on the server.",
        });
      }
      if (isRateLimited(ip)) {
        return sendJson(
          res,
          429,
          { error: "Too many failed attempts. Try again in 15 minutes." },
          { "Retry-After": String(Math.ceil(rateWindowMs / 1000)) }
        );
      }
      try {
        const raw = await readBody(req);
        const { password } = JSON.parse(raw || "{}");
        if (!verifyPassword(password, teacherHash)) {
          recordFailedAttempt(ip);
          return sendJson(res, 401, { error: "Invalid password." });
        }
        loginAttempts.delete(ip);
        const token = crypto.randomBytes(32).toString("base64url");
        sessions.set(sha256(token), { expiresAt: Date.now() + sessionTtlMs });
        return sendJson(
          res,
          200,
          { authenticated: true },
          { "Set-Cookie": makeCookieHeader(token, Math.floor(sessionTtlMs / 1000), isProd) }
        );
      } catch {
        return sendJson(res, 400, { error: "Invalid request." });
      }
    }

    // Teacher Logout (invalidate server session + clear cookie)
    if (url.pathname === "/api/auth/logout" && req.method === "POST") {
      const cookies = parseCookies(req.headers.cookie);
      const token = cookies[SESSION_COOKIE];
      if (token) sessions.delete(sha256(token));
      return sendJson(
        res,
        200,
        { authenticated: false },
        { "Set-Cookie": makeCookieHeader("", 0, isProd) }
      );
    }

    // Protected Teacher API endpoints — ALWAYS reject unauthenticated requests
    if (url.pathname.startsWith("/api/teacher")) {
      if (!isAuthenticated(req)) {
        return sendJson(res, 401, { error: "Teacher authentication required." });
      }
      if (url.pathname === "/api/teacher/status" && req.method === "GET") {
        return sendJson(res, 200, {
          ok: true,
          role: "teacher",
          sessionActive: true,
        });
      }
      if (url.pathname === "/api/teacher/change-password" && req.method === "POST") {
        if (!teacherHash) {
          return sendJson(res, 503, {
            error: "No teacher password is configured on the server yet.",
          });
        }
        if (isRateLimited(ip)) {
          return sendJson(
            res,
            429,
            { error: "Too many failed attempts. Try again in 15 minutes." },
            { "Retry-After": String(Math.ceil(rateWindowMs / 1000)) }
          );
        }
        try {
          const raw = await readBody(req);
          const { currentPassword, newPassword, confirmPassword } = JSON.parse(raw || "{}");
          if (typeof currentPassword !== "string" || !currentPassword) {
            return sendJson(res, 400, { error: "Current password is required." });
          }
          if (!verifyPassword(currentPassword, teacherHash)) {
            recordFailedAttempt(ip);
            return sendJson(res, 403, { error: "Current password is incorrect." });
          }
          if (typeof newPassword !== "string" || newPassword.length < 8) {
            return sendJson(res, 400, {
              error: "New password must be at least 8 characters long.",
            });
          }
          if (newPassword !== confirmPassword) {
            return sendJson(res, 400, {
              error: "New password and confirmation do not match.",
            });
          }
          if (newPassword === currentPassword) {
            return sendJson(res, 400, {
              error: "New password must be different from your current password.",
            });
          }

          loginAttempts.delete(ip);
          const nextHash = hashPassword(newPassword);
          if (credentialFile) {
            writeCredentialFileAtomic(credentialFile, nextHash);
          }
          teacherHash = nextHash;

          // Revoke all other active sessions and rotate the current session token
          sessions.clear();
          const rotatedToken = crypto.randomBytes(32).toString("base64url");
          sessions.set(sha256(rotatedToken), { expiresAt: Date.now() + sessionTtlMs });

          return sendJson(
            res,
            200,
            {
              ok: true,
              message: "Password updated. Other sessions have been signed out.",
            },
            {
              "Set-Cookie": makeCookieHeader(
                rotatedToken,
                Math.floor(sessionTtlMs / 1000),
                isProd
              ),
            }
          );
        } catch {
          return sendJson(res, 400, { error: "Invalid request." });
        }
      }
      return sendJson(res, 404, { error: "Not found" });
    }

    // Direct /teacher URL guard when unauthenticated
    if (url.pathname === "/teacher" && !isAuthenticated(req)) {
      res.writeHead(302, { Location: "/?auth=required", "Cache-Control": "no-store" });
      res.end();
      return;
    }

    // Public Student app serving
    if (fs.existsSync(distHtml)) {
      const html = fs.readFileSync(distHtml);
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Cache-Control": "no-cache",
      });
      res.end(html);
      return;
    }

    return sendJson(res, 503, { error: "dist/index.html not built. Run npm run build first." });
  });
}

// Start server when run directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const defaultCredFile =
    process.env.TEACHER_CREDENTIAL_FILE || path.resolve(__dirname, ".teacher-hash");
  const hasPersisted = Boolean(readCredentialFile(defaultCredFile));
  if (!TEACHER_HASH && !hasPersisted) {
    console.warn(
      "[English Studio Auth] WARNING: No teacher password is configured yet. Teacher login will return 503 until configured.\n" +
        "Set TEACHER_PASSWORD / TEACHER_PASSWORD_HASH or run: node server/setup-password.mjs"
    );
  }
  const server = createAuthServer();
  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.error(
        `[English Studio] Port ${PORT} is already in use. Stop the existing process or choose another port (e.g. PORT=${PORT + 1}).`
      );
      process.exit(1);
    }
    console.error("[English Studio] Server failed to start:", err?.message || err);
    process.exit(1);
  });
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[English Studio] Server listening on http://localhost:${PORT}`);
  });
}
