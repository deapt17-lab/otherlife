import { NextResponse } from "next/server";
import { assertSameOrigin, handleRouteError, jsonError } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { retryPortrait, toLifeView } from "@/lib/services/lives";
import { getCurrentUser } from "@/lib/session";

export const maxDuration = 180;

/** Owner-only: draws the portrait again for a paid dossier whose portrait failed. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const { id } = await params;
    if (!rateLimit(`portrait:${clientIp(req)}`, 5, 10 * 60_000).ok) return jsonError("Please wait a moment and try again.", 429, "rate_limited");
    const user = await getCurrentUser();
    if (!user) return jsonError("Not found", 404, "not_found");
    const life = await retryPortrait(id, user.id);
    return NextResponse.json(toLifeView(life, user.id));
  } catch (e) {
    return handleRouteError(e);
  }
}
