import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SaveEmail } from "@/components/SaveEmail";
import { getRepository } from "@/lib/store";
import { getCurrentUser } from "@/lib/session";
import { getUniverse } from "@/lib/universes";
import { DeleteData } from "./DeleteData";
import { PlusPanel } from "./PlusPanel";

export const metadata = { title: "My lives", robots: { index: false } };

async function Lives() {
  await connection();
  const user = await getCurrentUser();
  const lives = user ? await getRepository().listLivesByUser(user.id) : [];
  if (!user || lives.length === 0) {
    return (
      <>
      {user && <PlusPanel user={user} />}
      <div className="glass mt-10 rounded-3xl p-10 text-center">
        <p className="font-display text-3xl">No other lives… yet.</p>
        <p className="mt-2 text-offwhite/65">Discover your first one, or recover lives you saved with your email.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/universes" className="btn-primary">Discover My Otherlife</Link>
          <Link href="/recover" className="btn-ghost">Recover my lives</Link>
        </div>
      </div>
      </>
    );
  }
  return (
    <>
      <p className="mt-3 text-offwhite/60">
        {user.email ? <>Saved to <span className="text-offwhite">{user.email}</span></> : "Saved on this device only."}
        {user.credits > 0 && <> · <span className="text-lavender">{user.credits} Multiverse unlocks remaining</span></>}
      </p>
      <PlusPanel user={user} />
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {lives.map((l) => {
          const u = getUniverse(l.universe_id)!;
          return (
            <Link key={l.id} href={`/life/${l.id}`} className="glass group overflow-hidden rounded-3xl transition hover:-translate-y-0.5 hover:border-lavender/50">
              <div className="h-28" style={{ background: `radial-gradient(120% 100% at 50% 0%, ${u.palette[0]}, ${u.palette[1]} 55%, #080B14)` }} />
              <div className="p-5">
                <p className="eyebrow">{u.name} · {l.free_identity.year}</p>
                <p className="mt-1 font-display text-2xl">{l.character_title}</p>
                <p className="text-sm text-offwhite/65">{l.character_name}</p>
                <p className="mt-3 text-xs text-lavender">{l.premium_status === "ready" ? "✦ Premium dossier" : l.premium_status === "locked" ? "Free identity" : "Premium · in progress"}</p>
              </div>
            </Link>
          );
        })}
      </div>
      {!user.email && <div className="mt-10"><SaveEmail /></div>}
      <div className="mt-16 border-t border-white/5 pt-8"><DeleteData /></div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <section className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-display text-5xl">My lives</h1>
      <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-3xl bg-navy/40" />}><Lives /></Suspense>
    </section>
  );
}
