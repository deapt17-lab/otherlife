"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { track } from "@/components/Analytics";
import type { PlanId } from "@/lib/types";

export interface PlanView { id: PlanId; label: string; price: string; per: string; note: string }

/** Monthly/yearly picker and the join button. */
export function JoinPlus({ plans, hasEmail }: { plans: PlanView[]; hasEmail: boolean }) {
  const [plan, setPlan] = useState<PlanId>("plus_monthly");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = plans.find((p) => p.id === plan)!;

  async function join() {
    setBusy(true); setError(null);
    track("plus_checkout_started", { plan });
    const res = await fetch("/api/plus/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) { setBusy(false); setError(json?.error?.message ?? "Could not start checkout"); return; }
    window.location.href = json.url;
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Billing period">
        {plans.map((p) => (
          <button key={p.id} role="radio" aria-checked={plan === p.id} onClick={() => setPlan(p.id)}
            className={`rounded-2xl border p-4 text-left transition ${plan === p.id ? "border-lavender bg-cosmic/25" : "border-white/10 hover:border-white/25"}`}>
            <p className="text-sm text-offwhite/65">{p.label}</p>
            <p className="mt-1 text-2xl font-semibold">{p.price}<span className="text-sm font-normal text-offwhite/55"> / {p.per}</span></p>
            <p className="mt-1 text-xs text-lavender">{p.note}</p>
          </button>
        ))}
      </div>
      <button className="btn-primary mt-5 w-full" disabled={busy || !hasEmail} onClick={join}>
        {busy ? "Opening secure checkout…" : `Join Otherlife+ · ${chosen.price}/${chosen.per}`}
      </button>
      {!hasEmail && <p className="mt-2 text-center text-sm text-offwhite/60">Confirm your email below first — it&apos;s how you sign in and manage your membership.</p>}
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      <p className="mt-4 text-xs leading-relaxed text-offwhite/50">
        {chosen.price} is charged today and then every {chosen.per} until you cancel. Your membership renews automatically.
        Cancel anytime from My lives → Manage billing; you keep access until the end of the period you&apos;ve paid for.
        Included dossiers refresh monthly and unused ones don&apos;t roll over. Secure payment by Stripe · Prices in AUD.
      </p>
    </div>
  );
}

/** Opens the billing portal (update card, switch plan, cancel). */
export function ManageBilling({ className = "btn-ghost" }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function open() {
    setBusy(true); setError(null);
    const res = await fetch("/api/plus/portal", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) { setBusy(false); setError(json?.error?.message ?? "Could not open billing"); return; }
    window.location.href = json.url;
  }
  return (
    <>
      <button className={className} disabled={busy} onClick={open}>{busy ? "Opening…" : "Manage billing"}</button>
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
    </>
  );
}

/** On return from checkout, confirms the membership (the webhook may not have arrived yet). */
export function ConfirmReturn({ active }: { active: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("checkout");
  const sessionId = params.get("session_id");
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (status !== "success" || active) return;
    let tries = 0;
    let stop = false;
    async function poll() {
      tries++;
      if (sessionId) {
        await fetch("/api/plus/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) }).catch(() => null);
      }
      router.refresh();
      if (!stop && tries < 8) setTimeout(poll, 2500);
      else if (!stop) setTimedOut(true);
    }
    poll();
    return () => { stop = true; };
  }, [status, sessionId, active, router]);

  useEffect(() => { if (status === "success" && active) track("plus_joined"); }, [status, active]);

  if (status === "cancelled") return <p className="mt-6 rounded-2xl border border-white/10 p-4 text-sm text-offwhite/70">Checkout cancelled — you haven&apos;t been charged.</p>;
  if (status === "success" && active) return <p className="mt-6 rounded-2xl border border-lavender/40 bg-cosmic/20 p-4 text-sm">Welcome to Otherlife+. Your other lives are waiting.</p>;
  if (status === "success") {
    return (
      <p className="mt-6 rounded-2xl border border-white/10 p-4 text-sm text-offwhite/70">
        {timedOut ? "Your payment went through — your membership can take a minute to appear. Refresh this page shortly." : "Confirming your membership…"}
      </p>
    );
  }
  return null;
}
