import Stripe from "stripe";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { fulfillCheckout } from "@/lib/payments/fulfill";
import { createFreeLife } from "@/lib/services/lives";
import type { MemoryRepository } from "@/lib/store/memory";
import { freshEnv, profile } from "./helpers";

let repo: MemoryRepository;
beforeEach(() => { repo = freshEnv(); });

async function pending(product: "premium" | "multiverse" = "premium", sessionId = "cs_test_abc") {
  const user = await repo.createUser();
  const life = await createFreeLife({ user, universeId: "dystopia", profile, photoConsent: false });
  await repo.createPurchase({
    user_id: user.id, life_id: life.id, product, provider: "stripe", provider_session_id: sessionId,
    provider_payment_id: null, amount: product === "premium" ? 999 : 1999, currency: "aud", status: "pending",
  });
  return { user, life };
}

describe("fulfilment", () => {
  it("unlocks the life exactly once even when called concurrently", async () => {
    const { user, life } = await pending("multiverse");
    const args = { sessionId: "cs_test_abc", paymentId: "pi_1", amountTotal: 1999, currency: "aud" };
    const results = await Promise.all([fulfillCheckout(args), fulfillCheckout(args), fulfillCheckout(args)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await repo.getLife(life.id))?.premium_status).toBe("paid");
    expect((await repo.getUser(user.id))?.credits).toBe(4);
  });

  it("rejects amount or currency mismatches", async () => {
    const { life } = await pending();
    expect((await fulfillCheckout({ sessionId: "cs_test_abc", paymentId: "pi", amountTotal: 1, currency: "aud" })).status).toBe("amount_mismatch");
    expect((await repo.getLife(life.id))?.premium_status).toBe("locked");
  });

  it("accepts a promotion-code discount, even to zero, when the full price matches", async () => {
    const { life } = await pending();
    const r = await fulfillCheckout({ sessionId: "cs_test_abc", paymentId: null, amountTotal: 0, amountSubtotal: 999, currency: "aud" });
    expect(r.status).toBe("fulfilled");
    expect((await repo.getLife(life.id))?.premium_status).toBe("paid");
  });

  it("rejects a discounted session whose full price doesn't match", async () => {
    const { life } = await pending();
    expect((await fulfillCheckout({ sessionId: "cs_test_abc", paymentId: null, amountTotal: 0, amountSubtotal: 500, currency: "aud" })).status).toBe("amount_mismatch");
    expect((await repo.getLife(life.id))?.premium_status).toBe("locked");
  });

  it("ignores unknown sessions", async () => {
    expect((await fulfillCheckout({ sessionId: "cs_test_unknown", paymentId: null, amountTotal: 999, currency: "aud" })).status).toBe("unknown_session");
  });

  it("consumes credits atomically", async () => {
    const user = await repo.createUser();
    await repo.addCredits(user.id, 1);
    const r = await Promise.all([repo.consumeCredit(user.id), repo.consumeCredit(user.id)]);
    expect(r.filter(Boolean)).toHaveLength(1);
  });
});

describe("stripe webhook", () => {
  const secret = "whsec_test_secret";
  beforeAll(() => {
    process.env.STRIPE_WEBHOOK_SECRET = secret;
    process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
  });

  function event(sessionId: string, amount: number, paymentStatus = "paid") {
    return JSON.stringify({
      id: "evt_1", object: "event", type: "checkout.session.completed",
      data: { object: { id: sessionId, object: "checkout.session", payment_status: paymentStatus, amount_total: amount, currency: "aud", payment_intent: "pi_123" } },
    });
  }

  async function post(body: string, signature?: string) {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (signature) headers["stripe-signature"] = signature;
    return POST(new Request("http://localhost/api/stripe/webhook", { method: "POST", body, headers }));
  }

  it("rejects requests with a missing or forged signature", async () => {
    await pending();
    const body = event("cs_test_abc", 999);
    expect((await post(body)).status).toBe(400);
    const forged = Stripe.webhooks.generateTestHeaderString({ payload: body, secret: "whsec_wrong" });
    expect((await post(body, forged)).status).toBe(400);
  });

  it("fulfils on a correctly signed event and is idempotent on replay", async () => {
    const { life } = await pending();
    const body = event("cs_test_abc", 999);
    const sig = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });
    expect((await post(body, sig)).status).toBe(200);
    expect((await post(body, sig)).status).toBe(200);
    expect((await repo.getLife(life.id))?.premium_status).toBe("paid");
    expect((await repo.adminStats()).purchasesPaid).toBe(1);
  });

  it("does not unlock unpaid sessions", async () => {
    const { life } = await pending();
    const body = event("cs_test_abc", 999, "unpaid");
    const sig = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });
    expect((await post(body, sig)).status).toBe(200);
    expect((await repo.getLife(life.id))?.premium_status).toBe("locked");
  });
});
