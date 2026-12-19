import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { startPlusCheckout } from "@/lib/services/subscriptions";
import { getCurrentUser } from "@/lib/session";

/** Starts an Otherlife+ membership checkout. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    if (!rateLimit(`plus:${clientIp(req)}`, 10, 10 * 60_000).ok) return jsonError("Too many attempts. Please wait a moment.", 429, "rate_limited");
    const { plan } = z.object({ plan: z.enum(["plus_monthly", "plus_yearly"]) }).parse(await readJson(req));
    const user = await getCurrentUser();
    if (!user) return jsonError("Confirm your email first — it's how you'll sign in and manage your membership.", 403, "email_required");
    return NextResponse.json(await startPlusCheckout(user, plan));
  } catch (e) {
    return handleRouteError(e);
  }
}
