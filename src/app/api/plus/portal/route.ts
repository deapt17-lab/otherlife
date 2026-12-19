import { NextResponse } from "next/server";
import { assertSameOrigin, handleRouteError, jsonError } from "@/lib/http";
import { billingPortalUrl } from "@/lib/services/subscriptions";
import { getCurrentUser } from "@/lib/session";

/** Opens the provider's billing portal (update card, switch plan, cancel). */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) return jsonError("Not found", 404, "not_found");
    return NextResponse.json({ url: await billingPortalUrl(user) });
  } catch (e) {
    return handleRouteError(e);
  }
}
