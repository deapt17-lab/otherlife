import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { SaveEmail } from "@/components/SaveEmail";
import { config } from "@/lib/env";
import { formatPrice } from "@/lib/payments/products";
import { getPlusStatus } from "@/lib/services/subscriptions";
import { getCurrentUser } from "@/lib/session";
import { PLANS, PLUS_DOSSIERS_PER_MONTH, PLUS_FEATURES } from "@/lib/subscriptions/plans";
import { ConfirmReturn, JoinPlus, ManageBilling, type PlanView } from "./PlusClient";

export const metadata = { title: "Otherlife+", description: "Live your other lives. Unlimited interactive chapters, premium dossiers every month and a weekly dispatch from the lives you never lived." };

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

async function PlusBody() {
  await connection();
  if (!config.plusEnabled()) notFound();
  const user = await getCurrentUser();
  const plus = await getPlusStatus(user);
  const m = PLANS.plus_monthly, y = PLANS.plus_yearly;
  const saving = Math.round((1 - y.amount / (m.amount * 12)) * 100);
  const plans: PlanView[] = [
    { id: m.id, label: "Monthly", price: formatPrice(m.amount, m.currency), per: "month", note: "Cancel anytime" },
    { id: y.id, label: "Yearly", price: formatPrice(y.amount, y.currency), per: "year", note: `Save ${saving}% · ${formatPrice(Math.round(y.amount / 12), y.currency)}/month` },
  ];

  return (
    <>
      <p className="eyebrow">Otherlife+</p>
      <h1 className="mt-2 font-display text-5xl sm:text-6xl">Don&apos;t just read your other life. Live it.</h1>
      <p className="mt-4 max-w-2xl text-lg text-offwhite/70">Step into the lives you never lived and make their choices yourself, chapter by chapter — with premium dossiers every month and dispatches from your other selves.</p>
      <ConfirmReturn active={plus.active} />
      {plus.active ? (
        <div className="glass mt-8 rounded-3xl p-6 sm:p-8">
          <p className="eyebrow">You&apos;re a member</p>
          <h2 className="mt-1 font-display text-3xl">Otherlife+ {plus.plan === "plus_yearly" ? "Yearly" : "Monthly"}</h2>
          <p className="mt-3 text-offwhite/75">
            <span className="text-lavender">{plus.dossiersLeft} of {PLUS_DOSSIERS_PER_MONTH}</span> premium dossiers left this month
            {plus.allowanceResets && <> · refreshes {fmtDate(plus.allowanceResets)}</>}
          </p>
          {plus.periodEnd && (
            <p className="mt-1 text-sm text-offwhite/60">
              {plus.cancelAtPeriodEnd ? `Cancelled — your access ends ${fmtDate(plus.periodEnd)}.` : `Renews ${fmtDate(plus.periodEnd)}.`}
              {plus.status === "past_due" && " Your last payment failed — please update your card."}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn-primary">Go to my lives</Link>
            {plus.canManageBilling && <ManageBilling />}
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.1fr]">
          <ul className="space-y-3 text-offwhite/80">
            {PLUS_FEATURES.map((f) => <li key={f} className="flex gap-3"><span className="text-lavender">✦</span>{f}</li>)}
            <li className="pt-2 text-sm text-offwhite/55">Not ready? The first chapter of every life is free, and you can still unlock single dossiers.</li>
          </ul>
          <div className="glass rounded-3xl p-6">
            <JoinPlus plans={plans} hasEmail={!!user?.email} />
          </div>
          {!user?.email && <div className="md:col-span-2"><SaveEmail title="First, confirm your email" description="Your membership is tied to your email so you can sign in on any device and manage billing. We'll send you a link — no password needed." /></div>}
        </div>
      )}
    </>
  );
}

export default function PlusPage() {
  return (
    <section className="mx-auto max-w-4xl px-5 py-12">
      <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-3xl bg-navy/40" />}><PlusBody /></Suspense>
    </section>
  );
}
