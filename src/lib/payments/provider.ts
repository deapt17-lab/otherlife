import Stripe from "stripe";
import { randomToken } from "../crypto";
import { config } from "../env";
import type { Product } from "./products";

export interface CheckoutInput {
  product: Product;
  lifeId: string;
  userId: string;
  email?: string | null;
}
export interface CheckoutSession { sessionId: string; url: string }
export interface CompletedSession { sessionId: string; paymentId: string | null; amountTotal: number; currency: string; paid: boolean }

export interface PaymentProvider {
  readonly name: "stripe" | "mock";
  createCheckout(input: CheckoutInput): Promise<CheckoutSession>;
  /** Server-side lookup used when the user returns from checkout before the webhook arrives. */
  retrieveSession(sessionId: string): Promise<CompletedSession | null>;
}

export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock" as const;
  async createCheckout(input: CheckoutInput) {
    const sessionId = `mock_${randomToken(12)}`;
    return { sessionId, url: `${config.appUrl()}/checkout/mock?session=${sessionId}&life=${input.lifeId}` };
  }
  async retrieveSession() { return null; }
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
      client_reference_id: lifeId,
      metadata: { lifeId, userId, product: product.id },
      success_url: `${appUrl}/life/${lifeId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/life/${lifeId}?checkout=cancelled`,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { sessionId: session.id, url: session.url };
  }
  async retrieveSession(sessionId: string) {
    if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return null;
    const s = await getStripe().checkout.sessions.retrieve(sessionId);
    return {
      sessionId: s.id,
      paymentId: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null,
      amountTotal: s.amount_total ?? 0,
      currency: s.currency ?? "",
      paid: s.payment_status === "paid",
    };
  }
}

let cached: PaymentProvider | undefined;
export function getPaymentProvider(): PaymentProvider {
  if (cached) return cached;
  cached = config.paymentsProvider() === "stripe" ? new StripePaymentProvider() : new MockPaymentProvider();
  return cached;
}
export function setPaymentProvider(p: PaymentProvider | undefined) { cached = p; }
