import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { config } from "@/lib/env";
import { fulfillCheckout } from "@/lib/payments/fulfill";
import { getStripe } from "@/lib/payments/provider";
import { getRepository } from "@/lib/store";

/**
 * Stripe webhook. The signature is verified against the raw body before any
 * processing; fulfilment is idempotent so Stripe's retries are harmless.
 */
export async function POST(req: Request) {
  const secret = config.stripeWebhookSecret();
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(raw, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.payment_status !== "paid") break;
        const result = await fulfillCheckout({
          sessionId: s.id,
          paymentId: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null,
          amountTotal: s.amount_total ?? 0,
          currency: s.currency ?? "",
        });
        if (result.status === "amount_mismatch" || result.status === "unknown_session") {
          console.warn(`[stripe] ${result.status} for session ${s.id}`);
        }
        break;
      }
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const s = event.data.object as Stripe.Checkout.Session;
        const p = await getRepository().getPurchaseBySession(s.id);
        if (p?.status === "pending") await getRepository().setPurchaseStatus(s.id, "failed");
        break;
      }
      case "charge.refunded": {
        const c = event.data.object as Stripe.Charge;
        console.info(`[stripe] refund for payment_intent ${String(c.payment_intent)} — review manually in admin`);
        break;
      }
    }
  } catch (e) {
    console.error("[stripe] webhook processing failed", e);
    // 500 makes Stripe retry later.
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
