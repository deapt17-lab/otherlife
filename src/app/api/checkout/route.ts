import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { grantEntitlements } from "@/lib/payments/fulfill";
import { getProduct } from "@/lib/payments/products";
import { getPaymentProvider } from "@/lib/payments/provider";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { randomToken } from "@/lib/crypto";
import { getRepository } from "@/lib/store";
import { getCurrentUser } from "@/lib/session";
import { unlockWithPlus } from "@/lib/services/subscriptions";

const Body = z.object({
  lifeId: z.string().uuid(),
  product: z.enum(["premium", "multiverse"]),
  useCredit: z.boolean().optional(),
  /** Use one of an Otherlife+ member's included monthly dossiers. */
  usePlus: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const rl = rateLimit(`checkout:${clientIp(req)}`, 20, 10 * 60_000);
    if (!rl.ok) return jsonError("Too many attempts. Please wait a moment.", 429, "rate_limited");

    const body = Body.parse(await readJson(req));
    const user = await getCurrentUser();
    const repo = getRepository();
    const life = await repo.getLife(body.lifeId);
    if (!user || !life || life.user_id !== user.id) return jsonError("Not found", 404, "not_found");
    if (life.premium_status !== "locked") return NextResponse.json({ alreadyUnlocked: true, url: `/life/${life.id}` });

    const product = getProduct(body.product)!;

    if (body.usePlus) {
      await unlockWithPlus(user, life);
      return NextResponse.json({ url: `/life/${life.id}?checkout=success` });
    }

    // Spend a Multiverse Pack credit instead of paying again.
    if (body.useCredit) {
      if (!(await repo.consumeCredit(user.id))) return jsonError("No unlocks remaining.", 402, "no_credits");
      await repo.createPurchase({
        user_id: user.id, life_id: life.id, product: "premium", provider: "credit",
        provider_session_id: `credit_${randomToken(12)}`, provider_payment_id: null, amount: 0, currency: product.currency, status: "paid",
      });
      await grantEntitlements(user.id, life.id, "premium");
      return NextResponse.json({ url: `/life/${life.id}?checkout=success` });
    }

    const provider = getPaymentProvider();
    const session = await provider.createCheckout({ product, lifeId: life.id, userId: user.id, email: user.email });
    await repo.createPurchase({
      user_id: user.id, life_id: life.id, product: product.id, provider: provider.name,
      provider_session_id: session.sessionId, provider_payment_id: null,
      amount: product.amount, currency: product.currency, status: "pending",
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    return handleRouteError(e);
  }
}
