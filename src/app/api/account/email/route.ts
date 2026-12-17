import { NextResponse } from "next/server";
import { z } from "zod";
import { isProduction } from "@/lib/env";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { EmailSchema, requestMagicLink } from "@/lib/services/account";
import { getCurrentUser } from "@/lib/session";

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
    return NextResponse.json({
      ok: true,
      message: "If that address is valid, a link is on its way.",
      ...(isProduction ? {} : { devLink: link }),
    });
  } catch (e) {
    return handleRouteError(e);
  }
}
