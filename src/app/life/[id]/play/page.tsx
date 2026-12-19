import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Portal } from "@/components/Portal";
import { config } from "@/lib/env";
import { getStory } from "@/lib/services/story";
import { getRepository } from "@/lib/store";
import { getCurrentUser } from "@/lib/session";
import { StoryPlayer } from "./StoryPlayer";

export const metadata = { title: "Live this life", robots: { index: false } };

async function Play({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [life, user] = await Promise.all([getRepository().getLife(id), getCurrentUser()]);
  if (!life) notFound();
  if (!user || life.user_id !== user.id) redirect(`/share/${id}`);

  if (!config.plusEnabled()) {
    const scenario = life.premium?.initialScenario;
    return (
      <section className="mx-auto max-w-2xl px-5 py-16 text-center">
        <p className="eyebrow">Interactive lives · coming soon</p>
        <h1 className="mt-4 font-display text-5xl">Every decision creates another story</h1>
        <p className="mt-4 text-offwhite/70">Soon you&apos;ll be able to live as {life.character_name} — make choices, build relationships and reach a lifetime legacy.</p>
        <div className="glass mt-10 rounded-3xl p-8 text-left">
          <p className="eyebrow">Chapter one</p>
          <p className="mt-3 text-lg text-offwhite/85">{scenario?.situation ?? life.free_identity.pivotalDecision}</p>
          {scenario && (
            <div className="mt-6 grid gap-3">
              {scenario.choices.map((c) => <button key={c} disabled className="btn-ghost justify-start opacity-60">{c}</button>)}
            </div>
          )}
        </div>
        <Link href={`/life/${id}`} className="btn-primary mt-10">Back to the dossier</Link>
      </section>
    );
  }

  return <StoryPlayer initial={await getStory(id, user)} />;
}

export default function PlayPage(props: PageProps<"/life/[id]/play">) {
  return (
    <Suspense fallback={<div className="flex min-h-[70vh] items-center justify-center"><Portal className="w-64" /></div>}>
      <Play params={props.params} />
    </Suspense>
  );
}
