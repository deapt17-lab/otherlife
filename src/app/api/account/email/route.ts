import { NextResponse } from "next/server";
import { z } from "zod";
import { isProduction } from "@/lib/env";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { captureServer } from "@/lib/posthog-server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { EmailSchema, requestMagicLink } from "@/lib/services/account";
import { getCurrentUser } from "@/lib/session";

/** The current owner's stable id (and saved email, if any), so the browser can identify them to analytics. */
export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  return NextResponse.json(
    { user: user ? { id: user.id, email: user.email } : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Sends a magic link used both to save lives to an email and to recover them later. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const ip = clientIp(req);
    if (!rateLimit(`email:${ip}`, 5, 15 * 60_000).ok) return jsonError("Too many requests. Try again later.", 429, "rate_limited");
    const { email } = z.object({ email: EmailSchema }).parse(await readJson(req));
    if (!rateLimit(`email-to:${email}`, 3, 15 * 60_000).ok) return jsonError("Too many requests. Try again later.", 429, "rate_limited");
    const user = await getCurrentUser();
    const link = await requestMagicLink(email, user?.id ?? null);
    await captureServer(user?.id, "magic_link_requested");
    return NextResponse.json({
      ok: true,
      message: "If that address is valid, a link is on its way.",
      ...(isProduction ? {} : { devLink: link }),
    });
  } catch (e) {
    return handleRouteError(e);
  }
}
