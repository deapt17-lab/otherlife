import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { config } from "./env";

export function hmac(value: string, secret = config.sessionSecret()): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a); const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** `value.signature` */
export function sign(value: string): string { return `${value}.${hmac(value)}`; }

export function unsign(signed: string | undefined | null): string | null {
  if (!signed) return null;
  const i = signed.lastIndexOf(".");
  if (i <= 0) return null;
  const value = signed.slice(0, i);
  return safeEqual(signed.slice(i + 1), hmac(value)) ? value : null;
}

/** Short-lived signed token carrying a JSON payload with an expiry. */
export function createToken(payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString("base64url");
  return sign(body);
}

export function verifyToken<T extends Record<string, unknown>>(token: string | null | undefined): T | null {
  const body = unsign(token);
  if (!body) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { exp: number };
    if (typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch { return null; }
}

export function randomToken(bytes = 18): string { return randomBytes(bytes).toString("base64url"); }
