// Admin session: an HMAC-signed cookie. Web Crypto only, so it runs in middleware and in node.
export const SESSION_COOKIE = "prr_admin";
const MAX_AGE = 60 * 60 * 12; // 12h

function secret() {
  return process.env.AUTH_SECRET || "prr-dev-secret-change-me";
}

export function adminCredentials() {
  return {
    email: (process.env.ADMIN_EMAIL || "admin@prestigerentroad.ma").toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "prestige2026",
  };
}

async function hmac(data: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

export async function createSession(email: string) {
  const payload = `${email}|${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  return `${btoa(payload)}.${await hmac(payload)}`;
}

export async function verifySession(token: string | undefined | null) {
  if (!token) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  let payload: string;
  try {
    payload = atob(b64);
  } catch {
    return null;
  }
  if ((await hmac(payload)) !== sig) return null;
  const [email, exp] = payload.split("|");
  if (Number(exp) < Date.now() / 1000) return null;
  return { email };
}

export const SESSION_MAX_AGE = MAX_AGE;
