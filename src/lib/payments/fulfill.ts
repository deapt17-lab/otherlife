import { getRepository } from "../store";
import { getProduct } from "./products";

export type FulfillResult =
  | { status: "fulfilled"; lifeId: string }
  | { status: "already_processed"; lifeId: string | null }
  | { status: "unknown_session" }
  | { status: "amount_mismatch" };

/**
 * Applies a completed payment exactly once. Safe to call from the webhook,
 * the success-redirect confirmation and retries concurrently: only the caller
 * that moves the purchase from pending -> paid applies entitlements.
 */
export async function fulfillCheckout(input: {
  sessionId: string;
  paymentId: string | null;
  amountTotal: number;
  /** Price before any discount (promotion codes). Defaults to amountTotal. */
  amountSubtotal?: number;
  currency: string;
}): Promise<FulfillResult> {
  const repo = getRepository();
  const purchase = await repo.getPurchaseBySession(input.sessionId);
  if (!purchase) return { status: "unknown_session" };
  if (purchase.status !== "pending") return { status: "already_processed", lifeId: purchase.life_id };

  // The undiscounted price must match what we charged for; a Stripe promotion code may lower the total paid.
  const subtotal = input.amountSubtotal ?? input.amountTotal;
  if (purchase.amount !== subtotal || input.amountTotal < 0 || input.amountTotal > subtotal
    || purchase.currency.toLowerCase() !== input.currency.toLowerCase()) {
    await repo.setPurchaseStatus(input.sessionId, "failed");
    return { status: "amount_mismatch" };
  }

  const won = await repo.markPurchasePaid(input.sessionId, input.paymentId);
  if (!won) return { status: "already_processed", lifeId: purchase.life_id };

  await grantEntitlements(won.user_id, won.life_id, won.product);
  return { status: "fulfilled", lifeId: won.life_id };
}

export async function grantEntitlements(userId: string, lifeId: string, productId: string) {
  const repo = getRepository();
  const product = getProduct(productId);
  if (!product) throw new Error(`Unknown product ${productId}`);
  await repo.transitionPremiumStatus(lifeId, ["locked"], "paid");
  if (product.bonusCredits > 0) await repo.addCredits(userId, product.bonusCredits);
}
