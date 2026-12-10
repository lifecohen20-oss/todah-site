/* כניסת המנהל: סיסמה מול Secret, וטוקן חתום קצר-מועד */

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const encoder = new TextEncoder();

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(text) {
  const normalized = text.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacKey(env) {
  const material = encoder.encode(`todah-admin-token-v1|${env.ADMIN_PASSWORD || ""}`);
  return crypto.subtle.importKey(
    "raw",
    material,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createToken(env) {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = `v1.${expiresAt}`;
  const key = await hmacKey(env);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return { token: `${payload}.${b64url(new Uint8Array(signature))}`, expiresAt };
}

async function isValidToken(env, token) {
  if (typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expiresAt = parseInt(parts[1], 10);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  try {
    const key = await hmacKey(env);
    return await crypto.subtle.verify(
      "HMAC",
      key,
      fromB64url(parts[2]),
      encoder.encode(`v1.${expiresAt}`)
    );
  } catch {
    return false;
  }
}

export async function isAuthorized(request, env) {
  const header = request.headers.get("Authorization") || "";
  if (!header.startsWith("Bearer ")) return false;
  return isValidToken(env, header.slice(7).trim());
}

export async function passwordMatches(env, given) {
  const expected = env.ADMIN_PASSWORD || "";
  if (!expected || !given) return false;
  const digest = async (value) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
