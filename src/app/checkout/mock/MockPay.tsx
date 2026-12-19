"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function MockPay() {
  const params = useSearchParams();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const session = params.get("session") ?? "";
  const life = params.get("life") ?? "";

  async function pay() {
    setBusy(true);
    const res = await fetch("/api/checkout/mock-complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: session }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(false); setError(json?.error?.message ?? "Payment failed"); return; }
    if (json.plus) { router.replace("/plus?checkout=success"); return; }
    router.replace(`/life/${json.lifeId ?? life}?checkout=success`);
  }

  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <div className="glass rounded-3xl p-8 text-center">
        <p className="eyebrow">Test mode · no real payment</p>
        <h1 className="mt-3 font-display text-4xl">Mock checkout</h1>
        <p className="mt-3 text-sm text-offwhite/65">PAYMENTS_PROVIDER=mock. Set it to <code>stripe</code> with test keys to use real Stripe Checkout.</p>
        <button className="btn-primary mt-8 w-full" onClick={pay} disabled={busy}>{busy ? "Processing…" : "Pay (test)"}</button>
        <button className="btn-ghost mt-3 w-full" onClick={() => router.replace(session.startsWith("mock_sub_") ? "/plus?checkout=cancelled" : `/life/${life}?checkout=cancelled`)}>Cancel</button>
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      </div>
    </section>
  );
}
