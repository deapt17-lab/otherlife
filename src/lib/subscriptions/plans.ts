import type { PlanId, SubscriptionRecord } from "../types";

export interface Plan {
  id: PlanId;
  name: string;
  /** Minor units (cents). */
  amount: number;
  currency: string;
  interval: "month" | "year";
  /** Stripe price lookup key; the price is created on first use if it doesn't exist. */
  lookupKey: string;
}

export const PLUS_NAME = "Otherlife+";
/** Premium dossiers included per calendar month of membership (yearly plans get this every month too). */
export const PLUS_DOSSIERS_PER_MONTH = 3;

export const PLANS: Record<PlanId, Plan> = {
  plus_monthly: { id: "plus_monthly", name: "Otherlife+ Monthly", amount: 799, currency: "aud", interval: "month", lookupKey: "otherlife_plus_monthly_aud" },
  plus_yearly: { id: "plus_yearly", name: "Otherlife+ Yearly", amount: 7999, currency: "aud", interval: "year", lookupKey: "otherlife_plus_yearly_aud" },
};

export const PLUS_FEATURES = [
  "Live your other lives — unlimited interactive chapters",
  `${PLUS_DOSSIERS_PER_MONTH} complete premium dossiers every month`,
  "A weekly dispatch from one of your other lives",
  "Cancel anytime",
];

export function getPlan(id: string): Plan | undefined {
  return (PLANS as Record<string, Plan>)[id];
}

/** Statuses in which a member keeps access. past_due = the provider is still retrying a failed renewal. */
const ACTIVE = new Set(["active", "trialing", "past_due"]);

export function isSubscriptionActive(sub: Pick<SubscriptionRecord, "status" | "current_period_end"> | null | undefined, now = new Date()): boolean {
  return !!sub && ACTIVE.has(sub.status) && new Date(sub.current_period_end).getTime() > now.getTime();
}

function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  const day = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + n);
  const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(day, last));
  return r;
}

/**
 * Start of the monthly allowance window containing `now`: the latest monthly
 * anniversary of the billing period start. For monthly plans this is the
 * period start itself; yearly plans get a fresh allowance every month.
 */
export function allowanceWindow(periodStartIso: string, now = new Date()): { start: string; end: string } {
  const periodStart = new Date(periodStartIso);
  let n = 0;
  while (addMonths(periodStart, n + 1).getTime() <= now.getTime() && n < 1200) n++;
  return { start: addMonths(periodStart, n).toISOString(), end: addMonths(periodStart, n + 1).toISOString() };
}

export function dossiersLeft(sub: Pick<SubscriptionRecord, "current_period_start" | "dossiers_used" | "dossiers_period_start">, now = new Date()): number {
  const { start } = allowanceWindow(sub.current_period_start, now);
  const used = sub.dossiers_period_start && new Date(sub.dossiers_period_start).getTime() === new Date(start).getTime() ? sub.dossiers_used : 0;
  return Math.max(0, PLUS_DOSSIERS_PER_MONTH - used);
}
