import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { confirmPlusCheckout } from "@/lib/services/subscriptions";
import { getCurrentUser } from "@/lib/session";

/** Called when a new member lands back on the site; verifies the checkout with the provider. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const { sessionId } = z.object({ sessionId: z.string().min(5).max(255) }).parse(await readJson(req));
    const user = await getCurrentUser();
    if (!user) return jsonError("Not found", 404, "not_found");
    return NextResponse.json(await confirmPlusCheckout(sessionId, user));
  } catch (e) {
    return handleRouteError(e);
  }
}
