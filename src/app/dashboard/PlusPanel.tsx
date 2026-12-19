import Link from "next/link";
import { config } from "@/lib/env";
import { getPlusStatus } from "@/lib/services/subscriptions";
import { PLUS_DOSSIERS_PER_MONTH } from "@/lib/subscriptions/plans";
import type { UserRecord } from "@/lib/types";
import { ManageBilling } from "../plus/PlusClient";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });

/** Membership status for members; a quiet invitation for everyone else (once Otherlife+ is switched on). */
export async function PlusPanel({ user }: { user: UserRecord }) {
  const plus = await getPlusStatus(user);
  if (!plus.active && !plus.canManageBilling && !config.plusEnabled()) return null;

  if (plus.active) {
    return (
      <div className="glass mt-6 flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">Otherlife+ {plus.plan === "plus_yearly" ? "Yearly" : "Monthly"}</p>
          <p className="mt-1 text-offwhite/80"><span className="text-lavender">{plus.dossiersLeft} of {PLUS_DOSSIERS_PER_MONTH}</span> dossiers left this month</p>
          {plus.periodEnd && <p className="text-sm text-offwhite/55">{plus.cancelAtPeriodEnd ? `Access ends ${fmtDate(plus.periodEnd)}` : `Renews ${fmtDate(plus.periodEnd)}`}{plus.status === "past_due" && " · payment failed, please update your card"}</p>}
        </div>
        {plus.canManageBilling && <div><ManageBilling /></div>}
      </div>
    );
  }
  // A lapsed member can still reach invoices; others see the offer.
  return (
    <div className="glass mt-6 flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="eyebrow">Otherlife+</p>
        <p className="mt-1 text-offwhite/80">Live your other lives, chapter by chapter — plus {PLUS_DOSSIERS_PER_MONTH} dossiers a month.</p>
      </div>
      <div className="flex gap-3">
        {config.plusEnabled() && <Link href="/plus" className="btn-primary">{plus.canManageBilling ? "Rejoin" : "See Otherlife+"}</Link>}
        {plus.canManageBilling && <ManageBilling />}
      </div>
    </div>
  );
}
