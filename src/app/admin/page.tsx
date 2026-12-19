import { connection } from "next/server";
import { Suspense } from "react";
import { formatPrice } from "@/lib/payments/products";
import { getRepository } from "@/lib/store";
import { config } from "@/lib/env";
import { UNIVERSES } from "@/lib/universes";
import { UniverseToggle } from "./UniverseToggle";

export const metadata = { title: "Admin", robots: { index: false } };

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="glass rounded-2xl p-5"><p className="text-xs uppercase tracking-[0.2em] text-lavender">{label}</p><p className="mt-2 text-3xl font-semibold">{value}</p></div>;
}

async function AdminContent() {
  await connection();
  const repo = getRepository();
  const [s, overrides] = await Promise.all([repo.adminStats(), repo.getUniverseOverrides()]);
  const revenue = Object.entries(s.revenueByCurrency).map(([c, a]) => formatPrice(a, c)).join(" + ") || "—";
  return (
    <>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Users" value={s.users} />
        <Stat label="With email" value={s.usersWithEmail} />
        <Stat label="Lives" value={s.lives} />
        <Stat label="Premium lives" value={s.premiumLives} />
        <Stat label="Paid purchases" value={s.purchasesPaid} />
        <Stat label="Revenue" value={revenue} />
        <Stat label="Otherlife+ members" value={s.activeSubscribers} />
        <Stat label="MRR" value={Object.entries(s.mrrByCurrency).map(([c, a]) => formatPrice(a, c)).join(" + ") || "—"} />
        <Stat label="AI cost today" value={`$${s.aiCostUsdToday.toFixed(2)} / $${config.aiDailyBudgetUsd()}`} />
        <Stat label="AI cost total" value={`$${s.aiCostUsdTotal.toFixed(2)}`} />
        <Stat label="Conversion" value={s.lives ? `${((s.premiumLives / s.lives) * 100).toFixed(1)}%` : "—"} />
        <Stat label="Generation errors" value={s.generationErrors} />
      </div>

      <h2 className="mt-12 font-display text-3xl">Universes</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {UNIVERSES.map((u) => (
          <div key={u.id} className="glass flex items-center justify-between rounded-2xl p-4">
            <div><p className="font-medium">{u.name}</p><p className="text-xs text-offwhite/50">{s.livesByUniverse[u.id] ?? 0} lives</p></div>
            <UniverseToggle id={u.id} active={overrides[u.id]?.active ?? true} />
          </div>
        ))}
      </div>

      <h2 className="mt-12 font-display text-3xl">Recent purchases</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-navy/60 text-offwhite/60"><tr><th className="p-3">When</th><th className="p-3">Product</th><th className="p-3">Provider</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr></thead>
          <tbody>{s.recentPurchases.map((p) => (
            <tr key={p.id} className="border-t border-white/5"><td className="p-3">{new Date(p.created_at).toLocaleString()}</td><td className="p-3">{p.product}</td><td className="p-3">{p.provider}</td><td className="p-3">{formatPrice(p.amount, p.currency)}</td><td className="p-3">{p.status}</td></tr>
          ))}</tbody>
        </table>
      </div>

      <h2 className="mt-12 font-display text-3xl">Recent generations</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-navy/60 text-offwhite/60"><tr><th className="p-3">When</th><th className="p-3">Type</th><th className="p-3">Model</th><th className="p-3">Tokens in/out</th><th className="p-3">Cost</th><th className="p-3">ms</th><th className="p-3">Status</th></tr></thead>
          <tbody>{s.recentLogs.map((l) => (
            <tr key={l.id} className="border-t border-white/5"><td className="p-3">{new Date(l.created_at).toLocaleString()}</td><td className="p-3">{l.generation_type}</td><td className="p-3">{l.model}</td><td className="p-3">{l.input_tokens}/{l.output_tokens}</td><td className="p-3">${Number(l.estimated_cost_usd).toFixed(4)}</td><td className="p-3">{l.processing_ms}</td><td className="p-3">{l.status}{l.error && <span className="block max-w-md break-words text-xs text-red-300">{l.error}</span>}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <p className="mt-8 text-xs text-offwhite/40">Providers: AI free={config.aiProviderFree()} · AI premium={config.aiProviderPremium()} · images={config.imageProvider()} · payments={config.paymentsProvider()} · store={config.dataStore()}. Funnel analytics live in PostHog.</p>
    </>
  );
}

export default function AdminPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="font-display text-5xl">Otherlife admin</h1>
      <Suspense fallback={<p className="mt-8">Loading…</p>}><AdminContent /></Suspense>
    </section>
  );
}
