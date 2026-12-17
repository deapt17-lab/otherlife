import { Suspense } from "react";
import { CheckoutRedirect } from "./CheckoutRedirect";

export const metadata = { title: "Secure checkout", robots: { index: false } };

/** /checkout?life=<id>&product=premium|multiverse — starts a Stripe Checkout session. */
export default function CheckoutPage() {
  return <Suspense><CheckoutRedirect /></Suspense>;
}
