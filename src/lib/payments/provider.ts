import Stripe from "stripe";
import { randomToken } from "../crypto";
import { config } from "../env";
import type { Product } from "./products";
import { PLANS, PLUS_NAME, type Plan } from "../subscriptions/plans";
import type { PlanId, SubscriptionSnapshot } from "../types";

export interface CheckoutInput {
  product: Product;
  lifeId: string;
  userId: string;
  email?: string | null;
}
export interface CheckoutSession { sessionId: string; url: string }
export interface CompletedSession {
  sessionId: string; paymentId: string | null; amountTotal: number; amountSubtotal?: number; currency: string; paid: boolean;
  /** The email the buyer entered at checkout. */
  email?: string | null;
}

export interface SubscriptionCheckoutInput {
  plan: Plan;
  userId: string;
  email: string;
  /** Reuse the customer from an earlier membership so billing history stays together. */
  customerId?: string | null;
}
export interface CompletedSubscriptionSession { userId: string | null; complete: boolean; subscription: SubscriptionSnapshot | null }

export interface PaymentProvider {
  readonly name: "stripe" | "mock";
  createCheckout(input: CheckoutInput): Promise<CheckoutSession>;
  /** Server-side lookup used when the user returns from checkout before the webhook arrives. */
  retrieveSession(sessionId: string): Promise<CompletedSession | null>;
  createSubscriptionCheckout(input: SubscriptionCheckoutInput): Promise<CheckoutSession>;
  retrieveSubscriptionSession(sessionId: string): Promise<CompletedSubscriptionSession | null>;
  getSubscription(providerSubscriptionId: string): Promise<SubscriptionSnapshot | null>;
  /** Self-service page where members update cards, switch plans or cancel. */
  createBillingPortal(customerId: string, returnUrl: string): Promise<string>;
  cancelSubscriptionNow(providerSubscriptionId: string): Promise<void>;
}

const MONTH_MS = 30.44 * 24 * 3600 * 1000;

export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock" as const;
  async createCheckout(input: CheckoutInput) {
    const sessionId = `mock_${randomToken(12)}`;
    return { sessionId, url: `${config.appUrl()}/checkout/mock?session=${sessionId}&life=${input.lifeId}` };
  }
  async retrieveSession() { return null; }

  // Dev-only membership flow: the session id carries the plan; completion happens on /checkout/mock.
  async createSubscriptionCheckout({ plan }: SubscriptionCheckoutInput) {
    const sessionId = `mock_sub_${plan.id}_${randomToken(10)}`;
    return { sessionId, url: `${config.appUrl()}/checkout/mock?session=${sessionId}&kind=plus` };
  }
  async retrieveSubscriptionSession() { return null; }
  async getSubscription() { return null; }
  async createBillingPortal() { return `${config.appUrl()}/dashboard?portal=mock`; }
  async cancelSubscriptionNow() { /* nothing to cancel */ }

  /** Builds the snapshot a completed mock membership checkout produces. */
  static snapshotFor(sessionId: string, userId: string, now = new Date()): SubscriptionSnapshot | null {
    const m = /^mock_sub_(plus_monthly|plus_yearly)_[A-Za-z0-9_-]+$/.exec(sessionId);
    if (!m) return null;
    const plan = PLANS[m[1] as PlanId];
    const end = new Date(now.getTime() + (plan.interval === "year" ? 12 : 1) * MONTH_MS);
    return {
      provider: "mock", provider_customer_id: `mock_cus_${userId.slice(0, 8)}`, provider_subscription_id: sessionId,
      plan: plan.id, status: "active", current_period_start: now.toISOString(), current_period_end: end.toISOString(),
      cancel_at_period_end: false, user_id: userId,
    };
  }
}

let stripeClient: Stripe | undefined;
export function getStripe(): Stripe {
  if (!stripeClient) {
    const key = config.stripeSecretKey();
    if (!key) throw new Error("STRIPE_SECRET_KEY is required when PAYMENTS_PROVIDER=stripe");
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}

export class StripePaymentProvider implements PaymentProvider {
  readonly name = "stripe" as const;
  async createCheckout({ product, lifeId, userId, email }: CheckoutInput) {
    const appUrl = config.appUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: product.currency,
          unit_amount: product.amount,
          product_data: { name: product.name, description: product.description },
        },
      }],
      customer_email: email ?? undefined,
      allow_promotion_codes: true,
      client_reference_id: lifeId,
      metadata: { lifeId, userId, product: product.id },
      success_url: `${appUrl}/life/${lifeId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/life/${lifeId}?checkout=cancelled`,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { sessionId: session.id, url: session.url };
  }
  createSubscriptionCheckout(input: SubscriptionCheckoutInput) { return StripeSubscriptions.createCheckout(input); }
  retrieveSubscriptionSession(sessionId: string) { return StripeSubscriptions.retrieveSession(sessionId); }
  async getSubscription(id: string) {
    if (!/^sub_[A-Za-z0-9]+$/.test(id)) return null;
    return snapshotFromStripe(await getStripe().subscriptions.retrieve(id));
  }
  async createBillingPortal(customerId: string, returnUrl: string) {
    const s = await getStripe().billingPortal.sessions.create({ customer: customerId, return_url: returnUrl });
    return s.url;
  }
  async cancelSubscriptionNow(id: string) {
    if (!/^sub_[A-Za-z0-9]+$/.test(id)) return;
    await getStripe().subscriptions.cancel(id);
  }
  async retrieveSession(sessionId: string) {
    if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return null;
    const s = await getStripe().checkout.sessions.retrieve(sessionId);
    return {
      sessionId: s.id,
      paymentId: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null,
      amountTotal: s.amount_total ?? 0,
      amountSubtotal: s.amount_subtotal ?? s.amount_total ?? 0,
      currency: s.currency ?? "",
      // A 100%-off promotion code completes with "no_payment_required".
      paid: s.payment_status === "paid" || s.payment_status === "no_payment_required",
      email: s.customer_details?.email ?? s.customer_email ?? null,
    };
  }
}

/** Converts a Stripe subscription into our provider-neutral snapshot. */
export function snapshotFromStripe(sub: Stripe.Subscription): SubscriptionSnapshot | null {
  const item = sub.items?.data?.[0];
  if (!item) return null;
  const lookup = item.price?.lookup_key ?? "";
  const plan = (sub.metadata?.plan as PlanId | undefined) && PLANS[sub.metadata.plan as PlanId]
    ? (sub.metadata.plan as PlanId)
    : (Object.values(PLANS).find((p) => p.lookupKey === lookup)?.id ?? (item.price?.recurring?.interval === "year" ? "plus_yearly" : "plus_monthly"));
  return {
    provider: "stripe",
    provider_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null,
    provider_subscription_id: sub.id,
    plan,
    status: sub.status,
    current_period_start: new Date(item.current_period_start * 1000).toISOString(),
    current_period_end: new Date(item.current_period_end * 1000).toISOString(),
    cancel_at_period_end: !!sub.cancel_at_period_end || !!sub.cancel_at,
    user_id: sub.metadata?.userId || null,
  };
}

const priceIds = new Map<string, string>();
const PLUS_PRODUCT_ID = "otherlife_plus";

/** Finds the recurring price for a plan by lookup key, creating the product and price on first use. */
async function ensurePrice(plan: Plan): Promise<string> {
  const cachedId = priceIds.get(plan.lookupKey);
  if (cachedId) return cachedId;
  const stripe = getStripe();
  const found = (await stripe.prices.list({ lookup_keys: [plan.lookupKey], active: true, limit: 1 })).data[0];
  if (found && found.unit_amount === plan.amount && found.currency === plan.currency && found.recurring?.interval === plan.interval) {
    priceIds.set(plan.lookupKey, found.id);
    return found.id;
  }
  try {
    await stripe.products.retrieve(PLUS_PRODUCT_ID);
  } catch {
    await stripe.products.create({ id: PLUS_PRODUCT_ID, name: PLUS_NAME, description: "Interactive alternate lives, 3 premium dossiers every month." });
  }
  const price = await stripe.prices.create({
    product: PLUS_PRODUCT_ID, currency: plan.currency, unit_amount: plan.amount,
    recurring: { interval: plan.interval }, lookup_key: plan.lookupKey, transfer_lookup_key: true, nickname: plan.name,
  });
  priceIds.set(plan.lookupKey, price.id);
  return price.id;
}

export class StripeSubscriptions {
  static async createCheckout({ plan, userId, email, customerId }: SubscriptionCheckoutInput): Promise<CheckoutSession> {
    const appUrl = config.appUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: await ensurePrice(plan), quantity: 1 }],
      ...(customerId ? { customer: customerId } : { customer_email: email }),
      client_reference_id: userId,
      metadata: { kind: "plus", userId, plan: plan.id },
      subscription_data: { metadata: { userId, plan: plan.id } },
      allow_promotion_codes: true,
      success_url: `${appUrl}/plus?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/plus?checkout=cancelled`,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { sessionId: session.id, url: session.url };
  }
  static async retrieveSession(sessionId: string): Promise<CompletedSubscriptionSession | null> {
    if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return null;
    const s = await getStripe().checkout.sessions.retrieve(sessionId, { expand: ["subscription"] });
    if (s.mode !== "subscription") return null;
    const sub = typeof s.subscription === "object" && s.subscription ? s.subscription : null;
    return { userId: s.metadata?.userId ?? null, complete: s.status === "complete", subscription: sub ? snapshotFromStripe(sub) : null };
  }
}

let cached: PaymentProvider | undefined;
export function getPaymentProvider(): PaymentProvider {
  if (cached) return cached;
  cached = config.paymentsProvider() === "stripe" ? new StripePaymentProvider() : new MockPaymentProvider();
  return cached;
}
export function setPaymentProvider(p: PaymentProvider | undefined) { cached = p; }
