import Link from "next/link";
import { Portal } from "@/components/Portal";
import { UniverseCard } from "@/components/UniverseCard";
import { PRODUCTS, formatPrice } from "@/lib/payments/products";
import { UNIVERSES } from "@/lib/universes";

const EXAMPLES = [
  { title: "The Architect of Power", name: "Daniel Aurelius", meta: "Imperial strategist · Rome · 172 AD", motto: "Power reveals the one who seeks it.", palette: UNIVERSES[0].palette },
  { title: "The Gardener of Mars", name: "Priya Halden", meta: "Terraforming ecologist · Olympus Terrace · 2186", motto: "Build what your grandchildren will thank you for.", palette: UNIVERSES[1].palette },
  { title: "The Ghost in the Index", name: "Sam Kade", meta: "Memory broker · Sector 7 · Year 41 of the Index", motto: "They can score my choices, not my reasons.", palette: UNIVERSES[3].palette },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative mx-auto flex max-w-6xl flex-col items-center px-5 pt-16 pb-20 text-center sm:pt-28">
        <div className="relative">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 w-[min(110vw,620px)] -translate-x-1/2 -translate-y-1/2 opacity-60">
            <Portal />
          </div>
          <p className="eyebrow reveal relative">Somewhere, another version of you exists</p>
          <h1 className="reveal reveal-delay-1 relative mt-6 font-display text-5xl leading-[1.02] sm:text-7xl md:text-8xl">
            <span className="text-gradient">What if you lived</span>
            <br />
            <span className="italic">another life?</span>
          </h1>
          <p className="reveal reveal-delay-2 relative mx-auto mt-6 max-w-xl text-lg text-offwhite/75">
            Discover who you could have been in another world, another century or another reality.
          </p>
          <div className="reveal reveal-delay-3 relative mt-10 flex flex-col items-center gap-4">
            <Link href="/universes" className="btn-primary text-lg">Discover My Otherlife</Link>
            <p className="text-sm text-offwhite/50">Free · under 60 seconds · no account needed</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            ["I", "Choose a world", "Ancient Rome, a distant future, a parallel present or an algorithm-ruled dystopia."],
            ["II", "Tell us a little", "Your first name, a few interests and what drives you. Nothing more."],
            ["III", "Meet your other self", "A cinematic dossier of the life you never lived — ready to share."],
          ].map(([n, t, d]) => (
            <div key={n} className="glass rounded-3xl p-7">
              <p className="font-display text-4xl text-lavender">{n}</p>
              <h3 className="mt-3 font-display text-2xl">{t}</h3>
              <p className="mt-2 text-offwhite/65">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Universes */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <p className="eyebrow">Explore ancient civilisations, distant futures and parallel worlds</p>
        <h2 className="mt-3 font-display text-4xl sm:text-5xl">Choose where your other life begins</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {UNIVERSES.map((u) => <UniverseCard key={u.id} universe={u} />)}
        </div>
      </section>

      {/* Examples */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <p className="eyebrow">Other lives, already discovered</p>
        <h2 className="mt-3 font-display text-4xl sm:text-5xl">One identity. Infinite possibilities.</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {EXAMPLES.map((e) => (
            <article key={e.title} className="relative overflow-hidden rounded-3xl border border-lavender/20 p-8 min-h-80 flex flex-col justify-end"
              style={{ background: `radial-gradient(120% 80% at 50% 0%, ${e.palette[0]}55, ${e.palette[1]}66 45%, #080B14 90%)` }}>
              <p className="eyebrow">{e.meta}</p>
              <h3 className="mt-3 font-display text-3xl">{e.title}</h3>
              <p className="text-offwhite/70">{e.name}</p>
              <p className="mt-5 font-display text-xl italic text-offwhite/90">“{e.motto}”</p>
            </article>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <p className="eyebrow">Free to discover. Unlock the full story.</p>
        <h2 className="mt-3 font-display text-4xl sm:text-5xl">Go deeper into your other life</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="glass rounded-3xl p-8">
            <h3 className="font-display text-2xl">Discover</h3>
            <p className="mt-1 text-3xl font-semibold">Free</p>
            <ul className="mt-6 space-y-2 text-offwhite/75">
              <li>✦ Alternate identity & title</li><li>✦ Short fictional biography</li><li>✦ Character traits & motto</li><li>✦ Shareable character card</li>
            </ul>
          </div>
          {[PRODUCTS.premium, PRODUCTS.multiverse].map((p, i) => (
            <div key={p.id} className={`rounded-3xl p-8 ${i === 0 ? "border border-lavender/60 bg-cosmic/15 shadow-[0_20px_80px_-30px_rgba(121,84,188,0.9)]" : "glass"}`}>
              <h3 className="font-display text-2xl">{p.name}</h3>
              <p className="mt-1 text-3xl font-semibold">{formatPrice(p.amount, p.currency)}</p>
              <ul className="mt-6 space-y-2 text-offwhite/75">{p.features.map((f) => <li key={f}>✦ {f}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h2 className="font-display text-4xl sm:text-6xl">Who could you have become?</h2>
        <p className="mx-auto mt-5 max-w-xl text-offwhite/70">
          Discover your alternate identity, uncover your fictional history and meet the version of you who made different choices.
        </p>
        <Link href="/universes" className="btn-primary mt-10 text-lg">Discover My Otherlife</Link>
      </section>
    </>
  );
}
