import { NextResponse } from "next/server";
import { assertSameOrigin, handleRouteError, jsonError } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { generatePremium, toLifeView } from "@/lib/services/lives";
import { getCurrentUser } from "@/lib/session";

export const maxDuration = 300;

/** Runs premium generation. Authorisation is based solely on server-side payment state. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const { id } = await params;
    const rl = rateLimit(`premium:${clientIp(req)}`, 10, 10 * 60_000);
    if (!rl.ok) return jsonError("Please wait a moment and try again.", 429, "rate_limited");
    const user = await getCurrentUser();
    if (!user) return jsonError("Not found", 404, "not_found");
    const life = await generatePremium(id, user.id);
    return NextResponse.json(toLifeView(life, user.id));
  } catch (e) {
    return handleRouteError(e);
  }
}
