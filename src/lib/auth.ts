import { createHmac, timingSafeEqual } from "crypto";

export const AUTH_COOKIE = "taxpert_session";

function secret() {
  const s = process.env.APP_PASSWORD;
  if (!s) throw new Error("Missing APP_PASSWORD environment variable.");
  return s;
}

// Signed token so we don't need a session store: token = hmac(secret, "ok").
export function makeSessionToken(): string {
  return createHmac("sha256", secret()).update("ok").digest("hex");
}

export function isValidSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const expected = makeSessionToken();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function checkPassword(candidate: string): boolean {
  const expected = process.env.APP_PASSWORD;
  if (!expected) throw new Error("Missing APP_PASSWORD environment variable.");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
}
