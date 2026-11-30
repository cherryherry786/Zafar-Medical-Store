const SESSION_TTL_MS = 30 * 60 * 1000;

function toBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64: string): Uint8Array {
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const raw = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function hmacSha256(secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyTurnstileAndIssueSession(
  turnstileToken: string,
  ip: string,
  turnstileSecret: string,
  sessionSecret: string
): Promise<{ sessionToken: string; expiresAt: string } | null> {
  const body = new URLSearchParams({
    secret: turnstileSecret,
    response: turnstileToken,
    remoteip: ip,
  });

  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { success?: boolean };
  if (!data.success) return null;

  const exp = Date.now() + SESSION_TTL_MS;
  const sig = await hmacSha256(sessionSecret, `${ip}|${exp}`);
  const payload = new TextEncoder().encode(`${exp}.${sig}`);
  return {
    sessionToken: toBase64Url(payload),
    expiresAt: new Date(exp).toISOString(),
  };
}

export async function verifySessionToken(
  token: string,
  ip: string,
  sessionSecret: string
): Promise<boolean> {
  try {
    const decoded = new TextDecoder().decode(fromBase64Url(token));
    const [expStr, sig] = decoded.split(".");
    const exp = Number(expStr);
    if (!expStr || !sig || !Number.isFinite(exp) || Date.now() > exp) {
      return false;
    }
    const expected = await hmacSha256(sessionSecret, `${ip}|${exp}`);
    return constantTimeEqual(sig, expected);
  } catch {
    return false;
  }
}
