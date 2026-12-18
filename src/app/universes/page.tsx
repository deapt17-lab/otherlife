import { connection } from "next/server";
import { Suspense } from "react";
import { UniverseCard } from "@/components/UniverseCard";
import { UniverseRoulette } from "@/components/UniverseRoulette";
import { getRepository } from "@/lib/store";
import { UNIVERSES } from "@/lib/universes";

export const metadata = { title: "Choose a universe" };

async function UniverseGrid({ searchParams }: { searchParams: Promise<{ surprise?: string }> }) {
  await connection();
  const [{ surprise }, overrides] = await Promise.all([searchParams, getRepository().getUniverseOverrides()]);
  const active = UNIVERSES.filter((u) => overrides[u.id]?.active ?? true);
  return (
    <>
      <div className="mt-10">
        <UniverseRoulette universeIds={active.map((u) => u.id)} autoStart={surprise === "1"} />
      </div>
      <p className="mt-12 eyebrow">Or choose for yourself</p>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        {active.map((u) => <UniverseCard key={u.id} universe={u} />)}
      </div>
    </>
  );
}

export default function UniversesPage({ searchParams }: PageProps<"/universes">) {
  return (
    <section className="mx-auto max-w-5xl px-5 py-14">
      <p className="eyebrow">Step 1 of 2</p>
      <h1 className="mt-3 font-display text-5xl sm:text-6xl">Choose your universe</h1>
      <p className="mt-4 max-w-xl text-offwhite/70">Every world has its own rules, dangers and possibilities. Where will your other life unfold?</p>
      <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-3xl bg-navy/40" />}>
        <UniverseGrid searchParams={searchParams as Promise<{ surprise?: string }>} />
      </Suspense>
      <p className="mt-10 text-sm text-offwhite/45">More worlds — Feudal Japan, Viking civilisation, fantasy kingdoms and your own custom universe — are on their way.</p>
    </section>
  );
}
