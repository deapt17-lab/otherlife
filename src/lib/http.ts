import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ServiceError } from "./services/lives";

export function jsonError(message: string, status: number, code = "error", headers?: Record<string, string>) {
  return NextResponse.json({ error: { message, code } }, { status, headers });
}

/** Maps known errors to safe responses; never leaks internals. */
export function handleRouteError(e: unknown) {
  if (e instanceof ServiceError) return jsonError(e.message, e.status, e.code);
  if (e instanceof ZodError) return jsonError(e.issues[0]?.message ?? "Invalid request", 400, "invalid_request");
  console.error("[api] unexpected error", e);
  return jsonError("Something went wrong. Please try again.", 500, "internal");
}

export async function readJson(req: Request, maxBytes = 4_000_000): Promise<unknown> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) throw new ServiceError("Request too large", 413, "too_large");
  const text = await req.text();
  if (text.length > maxBytes) throw new ServiceError("Request too large", 413, "too_large");
  try { return JSON.parse(text); } catch { throw new ServiceError("Invalid JSON", 400, "invalid_json"); }
}

/** Basic CSRF defence for cookie-authenticated POSTs: require same-origin requests. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients (tests, curl) don't send Origin; cookies are SameSite=Lax
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw new ServiceError("Cross-origin request blocked", 403, "bad_origin");
  } catch (e) {
    if (e instanceof ServiceError) throw e;
    throw new ServiceError("Cross-origin request blocked", 403, "bad_origin");
  }
}
