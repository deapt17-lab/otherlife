import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { fulfillCheckout } from "@/lib/payments/fulfill";
import { getPaymentProvider } from "@/lib/payments/provider";
import { getRepository } from "@/lib/store";
import { getCurrentUser } from "@/lib/session";

/**
 * Called when the buyer lands back on the site. Verifies the session directly
 * with Stripe (never trusting the redirect itself) so access doesn't depend on
 * webhook latency. The webhook remains the source of truth for late payments.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const { sessionId } = z.object({ sessionId: z.string().min(5).max(255) }).parse(await readJson(req));
    const user = await getCurrentUser();
    const purchase = await getRepository().getPurchaseBySession(sessionId);
    if (!user || !purchase || purchase.user_id !== user.id) return jsonError("Not found", 404, "not_found");
    if (purchase.status !== "pending") return NextResponse.json({ status: purchase.status });

    const s = await getPaymentProvider().retrieveSession(sessionId);
    if (!s || !s.paid) return NextResponse.json({ status: "pending" });
    const r = await fulfillCheckout({ sessionId, paymentId: s.paymentId, amountTotal: s.amountTotal, amountSubtotal: s.amountSubtotal, currency: s.currency });
    return NextResponse.json({ status: r.status === "fulfilled" || r.status === "already_processed" ? "paid" : r.status });
  } catch (e) {
    return handleRouteError(e);
  }
}
