import type { Metadata } from "next";
import Link from "next/link";
import { CharacterPortrait } from "@/components/art/CharacterPortrait";
import { IdentityFacts, PremiumSections, Section } from "@/components/DossierSections";
import { EXAMPLE_ANSWERS, EXAMPLE_DOSSIER, EXAMPLE_IDENTITY, EXAMPLE_UNIVERSE_ID } from "@/lib/example";
import { PRODUCTS, formatPrice } from "@/lib/payments/products";
import { getUniverse } from "@/lib/universes";

export const metadata: Metadata = {
  title: "Example dossier",
  description: "See a complete Otherlife premium dossier: Daniel Aurelius, The Architect of Power, Ancient Rome, 172 AD.",
};

export default function ExamplePage() {
  const universe = getUniverse(EXAMPLE_UNIVERSE_ID)!;
  const id = EXAMPLE_IDENTITY;
  const price = formatPrice(PRODUCTS.premium.amount, PRODUCTS.premium.currency);
  const shaped = [
    ["Never pursued", EXAMPLE_ANSWERS.roadNotTaken, "In Rome, he became the architect of the empire’s frontier."],
    ["Would choose", EXAMPLE_ANSWERS.coreDrive, "His pivotal decision is a test of how far he’ll go for it."],
    ["Matters most", EXAMPLE_ANSWERS.mattersMost, "Lucius stands on the walls Daniel built. Everything he risks, he risks for him."],
    ["Greatest ambition", EXAMPLE_ANSWERS.ambition, "A basilica that stands for three hundred years."],
  ];

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <div className="mb-6 rounded-2xl border border-lavender/30 bg-cosmic/15 px-5 py-4 text-sm text-offwhite/85">
        <span className="eyebrow mr-2">Example</span>
        This is a complete premium dossier, exactly as a customer receives it for {price} AUD. Yours is written from scratch, about you.
      </div>

      <header className="relative overflow-hidden rounded-[2rem] border border-lavender/20">
        <CharacterPortrait universeId={EXAMPLE_UNIVERSE_ID} hair="short" className="h-[380px] sm:h-[540px]" />
        <div className="relative -mt-24 px-6 pb-7 sm:absolute sm:inset-x-0 sm:bottom-0 sm:mt-0 sm:p-10">
          <p className="eyebrow">{universe.name} · {id.year}</p>
          <h1 className="mt-3 font-display text-5xl leading-none sm:text-7xl">{id.characterTitle}</h1>
          <p className="mt-3 text-xl text-offwhite/85">{id.characterName}</p>
        </div>
      </header>

      <IdentityFacts identity={id} />

      <div className="mt-6 space-y-6">
        <Section eyebrow="What Daniel told us" title="How his answers shaped this life">
          <div className="grid gap-3 sm:grid-cols-2">
            {shaped.map(([q, a, how]) => (
              <div key={q} className="rounded-2xl border border-lavender/15 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-lavender">{q}</p>
                <p className="mt-1 font-display text-xl">“{a}”</p>
                <p className="mt-2 text-sm text-offwhite/70">→ {how}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-offwhite/45">Also shared: interests ({EXAMPLE_ANSWERS.interests.join(", ")}) and three words ({EXAMPLE_ANSWERS.personality.join(", ")}).</p>
        </Section>

        <Section eyebrow="Biography">
          {EXAMPLE_DOSSIER.fullBiography.map((para, i) => (
            <p key={i} className="mb-4 text-lg leading-relaxed text-offwhite/85 last:mb-0">{para}</p>
          ))}
        </Section>

        <Section eyebrow="Defining characteristics">
          <div className="flex flex-wrap gap-2">{id.traits.map((t) => <span key={t} className="chip">{t}</span>)}</div>
          <p className="mt-6 font-display text-3xl italic leading-snug">“{id.motto}”</p>
        </Section>

        <Section eyebrow="The pivotal decision">
          <p className="text-lg text-offwhite/85">{id.pivotalDecision}</p>
        </Section>

        <PremiumSections dossier={EXAMPLE_DOSSIER} />

        <section className="rounded-3xl border border-lavender/50 bg-gradient-to-b from-cosmic/25 to-midnight/60 p-8 text-center shadow-[0_30px_90px_-40px_rgba(121,84,188,1)]">
          <p className="eyebrow">Your turn</p>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl">Who would you have become?</h2>
          <p className="mx-auto mt-3 max-w-md text-offwhite/70">Your identity is free. Unlock your own complete dossier for {price}, written from scratch around your answers.</p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/universes" className="btn-primary text-lg">Discover My Otherlife</Link>
            <Link href="/universes?surprise=1" className="btn-ghost">✦ Let the universe choose</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
