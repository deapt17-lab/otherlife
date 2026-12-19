import { randomToken } from "../crypto";
import { config } from "../env";
import { grantEntitlements } from "../payments/fulfill";
import { MockPaymentProvider, getPaymentProvider } from "../payments/provider";
import { notifyPlusWelcome } from "../notify";
import { getRepository } from "../store";
import {
  PLUS_DOSSIERS_PER_MONTH, allowanceWindow, dossiersLeft, getPlan, isSubscriptionActive,
} from "../subscriptions/plans";
import type { LifeRecord, PlanId, SubscriptionRecord, SubscriptionSnapshot, UserRecord } from "../types";
import { ServiceError } from "./lives";

/** What the UI needs to know about a member. Safe to send to the browser. */
export interface PlusStatus {
  active: boolean;
  plan: PlanId | null;
  status: string | null;
  /** Renewal date, or the date access ends when cancellation is scheduled. */
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  dossiersLeft: number;
  /** When this month's included dossiers refresh. */
  allowanceResets: string | null;
  canManageBilling: boolean;
}

export const NO_PLUS: PlusStatus = {
  active: false, plan: null, status: null, periodEnd: null, cancelAtPeriodEnd: false,
  dossiersLeft: 0, allowanceResets: null, canManageBilling: false,
};

/** The membership that currently grants access, else the most recent one (for billing history). */
export async function currentSubscription(userId: string): Promise<SubscriptionRecord | null> {
  const subs = await getRepository().listSubscriptionsByUser(userId);
  return subs.find((s) => isSubscriptionActive(s)) ?? subs[0] ?? null;
}

export async function getPlusStatus(user: Pick<UserRecord, "id"> | null): Promise<PlusStatus> {
  if (!user) return NO_PLUS;
  const sub = await currentSubscription(user.id);
  if (!sub) return NO_PLUS;
  const active = isSubscriptionActive(sub);
  return {
    active,
    plan: sub.plan,
    status: sub.status,
    periodEnd: sub.current_period_end,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    dossiersLeft: active ? dossiersLeft(sub) : 0,
    allowanceResets: active ? allowanceWindow(sub.current_period_start).end : null,
    canManageBilling: !!sub.provider_customer_id,
  };
}

export async function isPlusMember(userId: string): Promise<boolean> {
  return isSubscriptionActive(await currentSubscription(userId));
}

/** Starts a membership checkout. Members must have a confirmed email: it's how they sign in and manage billing. */
export async function startPlusCheckout(user: UserRecord, planId: string): Promise<{ url: string }> {
  if (!config.plusEnabled()) throw new ServiceError("Otherlife+ isn't available yet.", 404, "not_available");
  const plan = getPlan(planId);
  if (!plan) throw new ServiceError("Unknown plan", 400, "invalid_request");
  if (!user.email) throw new ServiceError("Confirm your email first — it's how you'll sign in and manage your membership.", 403, "email_required");
  const existing = await currentSubscription(user.id);
  if (isSubscriptionActive(existing)) throw new ServiceError("You're already an Otherlife+ member.", 409, "already_member");
  const session = await getPaymentProvider().createSubscriptionCheckout({
    plan, userId: user.id, email: user.email, customerId: existing?.provider_customer_id ?? null,
  });
  return { url: session.url };
}

/**
 * Records the provider's view of a subscription. Called by the webhook and by
 * the return-from-checkout confirmation; both are safe to repeat. The owner is
 * taken from the subscription's metadata, or from an existing record.
 */
export async function syncSubscription(snapshot: SubscriptionSnapshot): Promise<SubscriptionRecord | null> {
  const repo = getRepository();
  const existing = await repo.getSubscriptionByProviderId(snapshot.provider_subscription_id);
  // Stripe can deliver events out of order. Cancellation is final for a subscription,
  // so a late "updated" event must never bring a cancelled membership back.
  const TERMINAL = ["canceled", "incomplete_expired"];
  if (existing && TERMINAL.includes(existing.status) && !TERMINAL.includes(snapshot.status)) return existing;
  const userId = existing?.user_id ?? snapshot.user_id;
  if (!userId || !(await repo.getUser(userId))) {
    console.warn(`[plus] subscription ${snapshot.provider_subscription_id} has no known owner; ignoring`);
    return null;
  }
  return repo.upsertSubscription({ ...snapshot, user_id: userId });
}

/** Completes a dev-mode membership checkout (mock payments only). */
export async function completeMockPlusCheckout(sessionId: string, user: UserRecord) {
  const snap = MockPaymentProvider.snapshotFor(sessionId, user.id);
  if (!snap) throw new ServiceError("Not found", 404, "not_found");
  const rec = await syncSubscription(snap);
  if (rec) await notifyPlusWelcome(rec.user_id);
  return rec;
}

/** Confirms a returning member's checkout directly with the provider, so access doesn't wait for the webhook. */
export async function confirmPlusCheckout(sessionId: string, user: UserRecord): Promise<PlusStatus> {
  const s = await getPaymentProvider().retrieveSubscriptionSession(sessionId);
  if (!s || s.userId !== user.id) throw new ServiceError("Not found", 404, "not_found");
  if (s.complete && s.subscription) await syncSubscription({ ...s.subscription, user_id: user.id });
  return getPlusStatus(user);
}

export async function billingPortalUrl(user: UserRecord, returnPath = "/dashboard"): Promise<string> {
  const sub = await currentSubscription(user.id);
  if (!sub?.provider_customer_id) throw new ServiceError("No membership to manage.", 404, "not_found");
  return getPaymentProvider().createBillingPortal(sub.provider_customer_id, `${config.appUrl()}${returnPath}`);
}

/** Uses one of the month's included dossiers to unlock a life. */
export async function unlockWithPlus(user: UserRecord, life: LifeRecord): Promise<void> {
  const repo = getRepository();
  const sub = await currentSubscription(user.id);
  if (!isSubscriptionActive(sub)) throw new ServiceError("Your Otherlife+ membership isn't active.", 402, "not_member");
  // Claim the life first, so two taps can't spend two dossiers on it.
  if (!(await repo.transitionPremiumStatus(life.id, ["locked"], "paid"))) return;
  const { start } = allowanceWindow(sub!.current_period_start);
  if (!(await repo.consumePlusDossier(sub!.id, start, PLUS_DOSSIERS_PER_MONTH))) {
    await repo.transitionPremiumStatus(life.id, ["paid"], "locked");
    throw new ServiceError(`You've used this month's ${PLUS_DOSSIERS_PER_MONTH} included dossiers.`, 402, "allowance_used");
  }
  await repo.createPurchase({
    user_id: user.id, life_id: life.id, product: "premium", provider: "subscription",
    provider_session_id: `plus_${randomToken(12)}`, provider_payment_id: sub!.provider_subscription_id,
    amount: 0, currency: "aud", status: "paid",
  });
  await grantEntitlements(user.id, life.id, "premium");
}

/** Stops billing before an account's data is deleted. */
export async function cancelMembershipForDeletion(userId: string): Promise<void> {
  const sub = await currentSubscription(userId);
  if (!sub || !isSubscriptionActive(sub)) return;
  await getPaymentProvider().cancelSubscriptionNow(sub.provider_subscription_id);
  await getRepository().upsertSubscription({ ...sub, status: "canceled", cancel_at_period_end: false, current_period_end: new Date().toISOString() });
}
