import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { config } from "@/lib/env";
import { MockPay } from "./MockPay";

export const metadata = { title: "Test checkout", robots: { index: false } };

async function Gate({ children }: { children: React.ReactNode }) {
  await connection();
  if (config.paymentsProvider() !== "mock" || !config.allowMockPayments()) notFound();
  return <>{children}</>;
}

/** Development stand-in for Stripe Checkout. */
export default function MockCheckoutPage() {
  return <Suspense><Gate><MockPay /></Gate></Suspense>;
}
