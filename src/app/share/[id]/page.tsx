import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getRepository } from "@/lib/store";
import { getUniverse } from "@/lib/universes";

export async function generateMetadata(props: PageProps<"/share/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const life = await getRepository().getLife(id);
  if (!life) return { title: "Otherlife" };
  const title = `${life.free_identity.characterTitle} — an Otherlife`;
  const description = `${life.free_identity.characterName}, ${life.free_identity.occupation}. Who would you have been in another life?`;
  return {
    title, description,
    openGraph: { title, description, images: [{ url: `/api/card/${id}`, width: 1080, height: 1350 }] },
    twitter: { card: "summary_large_image", title, description, images: [`/api/card/${id}`] },
  };
}

/** Public page for shared lives: shows only the free identity — the viral entry point. */
async function Shared({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const life = await getRepository().getLife(id);
  if (!life) notFound();
  const u = getUniverse(life.universe_id)!;
  const i = life.free_identity;
  return (
    <section className="mx-auto max-w-4xl px-5 py-12">
      <div className="grid items-center gap-10 md:grid-cols-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/card/${id}`} alt={`${i.characterTitle} character card`} className="w-full rounded-3xl border border-lavender/20 shadow-[0_30px_90px_-30px_rgba(121,84,188,0.9)]" />
        <div>
          <p className="eyebrow">Someone discovered their Otherlife in {u.name}</p>
          <h1 className="mt-3 font-display text-5xl">{i.characterTitle}</h1>
          <p className="mt-2 text-offwhite/75">{i.characterName} · {i.occupation}</p>
          <p className="mt-6 font-display text-2xl italic">“{i.motto}”</p>
          <p className="mt-6 text-offwhite/70 line-clamp-6">{i.shortBiography}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={`/create?universe=${u.id}`} className="btn-primary">Discover your Otherlife</Link>
            <Link href="/universes" className="btn-ghost">Choose another world</Link>
          </div>
          <p className="mt-4 text-sm text-offwhite/45">Free · under 60 seconds · Somewhere, another version of you exists.</p>
        </div>
      </div>
    </section>
  );
}

export default function SharePage(props: PageProps<"/share/[id]">) {
  return <Suspense fallback={<div className="h-[70vh]" />}><Shared params={props.params} /></Suspense>;
}
