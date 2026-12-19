import Stripe from "stripe";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { snapshotFromStripe } from "@/lib/payments/provider";
import { createFreeLife } from "@/lib/services/lives";
import {
  cancelMembershipForDeletion, completeMockPlusCheckout, getPlusStatus, startPlusCheckout, syncSubscription, unlockWithPlus,
} from "@/lib/services/subscriptions";
import type { MemoryRepository } from "@/lib/store/memory";
import { allowanceWindow, isSubscriptionActive } from "@/lib/subscriptions/plans";
import type { SubscriptionSnapshot } from "@/lib/types";
import { freshEnv, profile } from "./helpers";

let repo: MemoryRepository;
beforeEach(() => { repo = freshEnv(); });

async function withEmail(email: string) {
  const u = await repo.createUser();
  await repo.setUserEmail(u.id, email);
  return (await repo.getUser(u.id))!;
}

async function member(plan: "plus_monthly" | "plus_yearly" = "plus_monthly") {
  const user = await withEmail("member@example.com");
  await completeMockPlusCheckout(`mock_sub_${plan}_abc123`, user);
  return user;
}

const life = async (userId: string) => {
  const user = (await repo.getUser(userId))!;
  return createFreeLife({ user, universeId: "ancient-rome", profile, photoConsent: false });
};

describe("allowance window", () => {
  it("uses the billing anniversary each month, including on yearly plans", () => {
    const start = "2026-01-31T10:00:00.000Z";
    expect(allowanceWindow(start, new Date("2026-02-15T00:00:00Z")).start).toBe("2026-01-31T10:00:00.000Z");
    // February has no 31st: the window starts on the last day instead.
    expect(allowanceWindow(start, new Date("2026-03-01T00:00:00Z")).start).toBe("2026-02-28T10:00:00.000Z");
    expect(allowanceWindow(start, new Date("2026-09-30T12:00:00Z")).start).toBe("2026-09-30T10:00:00.000Z");
  });

  it("treats past_due as active only until the period ends", () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(isSubscriptionActive({ status: "past_due", current_period_end: future })).toBe(true);
    expect(isSubscriptionActive({ status: "canceled", current_period_end: future })).toBe(false);
    expect(isSubscriptionActive({ status: "active", current_period_end: new Date(Date.now() - 1000).toISOString() })).toBe(false);
  });
});

describe("Otherlife+ membership", () => {
  it("requires a confirmed email and refuses a second membership", async () => {
    const anon = await repo.createUser();
    await expect(startPlusCheckout(anon, "plus_monthly")).rejects.toMatchObject({ code: "email_required" });
    const m = await member();
    await expect(startPlusCheckout(m, "plus_yearly")).rejects.toMatchObject({ code: "already_member" });
  });

  it("starts a checkout for a verified non-member", async () => {
    const user = await withEmail("new@example.com");
    const { url } = await startPlusCheckout(user, "plus_yearly");
    expect(url).toContain("kind=plus");
  });

  it("unlocks exactly 3 dossiers a month, atomically", async () => {
    const m = await member();
    const lives = await Promise.all([1, 2, 3, 4, 5].map(() => life(m.id)));
    const results = await Promise.allSettled(lives.map((l) => unlockWithPlus(m, l)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(rejected.reason).toMatchObject({ code: "allowance_used" });
    expect((await getPlusStatus(m)).dossiersLeft).toBe(0);
    const unlocked = await Promise.all(lives.map((l) => repo.getLife(l.id)));
    expect(unlocked.filter((l) => l?.premium_status === "paid")).toHaveLength(3);
  });

  it("refreshes the allowance in a new window without losing the membership", async () => {
    const m = await member("plus_yearly");
    const sub = (await repo.listSubscriptionsByUser(m.id))[0];
    expect(await repo.consumePlusDossier(sub.id, "2026-01-01T00:00:00.000Z", 1)).toBe(true);
    expect(await repo.consumePlusDossier(sub.id, "2026-01-01T00:00:00.000Z", 1)).toBe(false);
    expect(await repo.consumePlusDossier(sub.id, "2026-02-01T00:00:00.000Z", 1)).toBe(true);
  });

  it("refuses non-members", async () => {
    const user = await repo.createUser();
    await expect(unlockWithPlus(user, await life(user.id))).rejects.toMatchObject({ code: "not_member" });
  });

  it("keeps usage counters when the provider updates the subscription", async () => {
    const m = await member();
    await unlockWithPlus(m, await life(m.id));
    const sub = (await repo.listSubscriptionsByUser(m.id))[0];
    await syncSubscription({ ...sub, cancel_at_period_end: true, user_id: null });
    const status = await getPlusStatus(m);
    expect(status).toMatchObject({ active: true, cancelAtPeriodEnd: true, dossiersLeft: 2 });
  });

  it("spends one dossier when the same life is unlocked twice at once", async () => {
    const m = await member();
    const l = await life(m.id);
    await Promise.allSettled([unlockWithPlus(m, l), unlockWithPlus(m, l)]);
    expect((await getPlusStatus(m)).dossiersLeft).toBe(2);
    expect((await repo.getLife(l.id))?.premium_status).toBe("paid");
  });

  it("never revives a cancelled membership from a late event", async () => {
    const m = await member();
    const sub = (await repo.listSubscriptionsByUser(m.id))[0];
    await syncSubscription({ ...sub, status: "canceled", user_id: null });
    await syncSubscription({ ...sub, status: "active", user_id: null });
    expect((await getPlusStatus(m)).active).toBe(false);
  });

  it("ignores subscriptions whose owner it doesn't know", async () => {
    const snap: SubscriptionSnapshot = {
      provider: "stripe", provider_customer_id: "cus_x", provider_subscription_id: "sub_unknown", plan: "plus_monthly",
      status: "active", current_period_start: new Date().toISOString(), current_period_end: new Date(Date.now() + 1e9).toISOString(),
      cancel_at_period_end: false, user_id: "00000000-0000-0000-0000-000000000000",
    };
    expect(await syncSubscription(snap)).toBeNull();
  });

  it("ends the membership when the account is deleted", async () => {
    const m = await member();
    await cancelMembershipForDeletion(m.id);
    expect((await getPlusStatus(m)).active).toBe(false);
  });
});

describe("stripe subscription webhooks", () => {
  const secret = "whsec_test_secret";
  beforeAll(() => {
    process.env.STRIPE_WEBHOOK_SECRET = secret;
    process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
  });

  function subscription(userId: string, status = "active", extra: Record<string, unknown> = {}) {
    const now = Math.floor(Date.now() / 1000);
    return {
      id: "sub_test_123", object: "subscription", customer: "cus_test_1", status, cancel_at_period_end: false,
      metadata: { kind: "plus", userId, plan: "plus_monthly" },
      items: { object: "list", data: [{ id: "si_1", object: "subscription_item", current_period_start: now, current_period_end: now + 30 * 86400, price: { id: "price_1", lookup_key: "otherlife_plus_monthly_aud" } }] },
      ...extra,
    };
  }

  async function send(type: string, object: unknown) {
    const body = JSON.stringify({ id: `evt_${type}`, object: "event", type, data: { object } });
    const sig = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });
    const { POST } = await import("@/app/api/stripe/webhook/route");
    return POST(new Request("http://localhost/api/stripe/webhook", { method: "POST", body, headers: { "content-type": "application/json", "stripe-signature": sig } }));
  }

  it("reads the plan and period from a Stripe subscription", () => {
    const snap = snapshotFromStripe(subscription("u1") as unknown as Stripe.Subscription)!;
    expect(snap).toMatchObject({ plan: "plus_monthly", status: "active", provider_customer_id: "cus_test_1", user_id: "u1" });
  });

  it("creates, updates and ends a membership from subscription events", async () => {
    const user = await repo.createUser();
    expect((await send("customer.subscription.created", subscription(user.id))).status).toBe(200);
    expect((await getPlusStatus(user)).active).toBe(true);

    await send("customer.subscription.updated", subscription(user.id, "active", { cancel_at_period_end: true }));
    expect((await getPlusStatus(user)).cancelAtPeriodEnd).toBe(true);

    await send("customer.subscription.deleted", subscription(user.id, "canceled"));
    expect((await getPlusStatus(user)).active).toBe(false);
  });

  it("does not treat a subscription checkout as a one-off purchase", async () => {
    const res = await send("checkout.session.completed", { id: "cs_sub_1", object: "checkout.session", mode: "subscription", status: "incomplete", payment_status: "unpaid", subscription: "sub_test_123", amount_total: 799, currency: "aud" });
    expect(res.status).toBe(200);
  });
});
