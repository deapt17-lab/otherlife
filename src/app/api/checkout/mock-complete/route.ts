import { NextResponse } from "next/server";
import { z } from "zod";
import { config } from "@/lib/env";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { fulfillCheckout } from "@/lib/payments/fulfill";
import { getRepository } from "@/lib/store";
import { getCurrentUser } from "@/lib/session";
import { completeMockPlusCheckout } from "@/lib/services/subscriptions";

/** Development-only stand-in for Stripe's hosted checkout. Disabled in production. */
export async function POST(req: Request) {
  try {
    if (config.paymentsProvider() !== "mock" || !config.allowMockPayments()) return jsonError("Not found", 404, "not_found");
    assertSameOrigin(req);
    const { sessionId } = z.object({ sessionId: z.string().startsWith("mock_").max(100) }).parse(await readJson(req));
    const user = await getCurrentUser();
    if (sessionId.startsWith("mock_sub_")) {
      if (!user) return jsonError("Not found", 404, "not_found");
      await completeMockPlusCheckout(sessionId, user);
      return NextResponse.json({ status: "fulfilled", plus: true });
    }
    const purchase = await getRepository().getPurchaseBySession(sessionId);
    if (!user || !purchase || purchase.user_id !== user.id) return jsonError("Not found", 404, "not_found");
    const r = await fulfillCheckout({ sessionId, paymentId: `mock_pi_${sessionId.slice(5)}`, amountTotal: purchase.amount, currency: purchase.currency });
    return NextResponse.json({ status: r.status, lifeId: purchase.life_id });
  } catch (e) {
    return handleRouteError(e);
  }
}
