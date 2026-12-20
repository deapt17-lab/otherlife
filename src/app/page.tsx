import Link from "next/link";
import { CharacterPortrait, type Hair } from "@/components/art/CharacterPortrait";
import { UniverseScene } from "@/components/art/UniverseScene";
import { UniverseCard } from "@/components/UniverseCard";
import { EXAMPLE_DOSSIER, EXAMPLE_IDENTITY } from "@/lib/example";
import { PRODUCTS, formatPrice } from "@/lib/payments/products";
import { UNIVERSES } from "@/lib/universes";
import { config } from "@/lib/env";
import { PLANS, PLUS_FEATURES } from "@/lib/subscriptions/plans";

const HERO_CHARACTERS: { universeId: string; hair: Hair; title: string; name: string; meta: string; style: React.CSSProperties; delay: string }[] = [
  { universeId: "distant-future", hair: "long", title: "The Gardener of Mars", name: "Priya Halden", meta: "2186 · Olympus Terrace", style: { left: "0%", top: "12%", rotate: "-7deg" }, delay: "0s" },
  { universeId: "dystopia", hair: "bun", title: "The Ghost in the Index", name: "Sam Kade", meta: "Year 41 · Sector 7", style: { right: "0%", top: "4%", rotate: "6deg" }, delay: "1.2s" },
  { universeId: "ancient-rome", hair: "short", title: "The Architect of Power", name: "Daniel Aurelius", meta: "172 AD · Danube frontier", style: { left: "22%", top: "30%", rotate: "-1deg", zIndex: 2 }, delay: "0.6s" },
];

const ONE_PERSON: { universeId: string; title: string; name: string; meta: string; motto: string }[] = [
  { universeId: "ancient-rome", title: "The Architect of Power", name: "Daniel Aurelius", meta: "Imperial engineer · 172 AD", motto: "Build the wall, and you decide who stands inside it." },
  { universeId: "distant-future", title: "The Cartographer of the Dark", name: "Daniel Halden-Rao", meta: "Deep-space navigator · 2311", motto: "Every map is a promise to come back." },
  { universeId: "parallel-present", title: "The Composer Who Stayed", name: "Daniel Mercer", meta: "Film composer · Lisbon · now", motto: "Play it as if no one is keeping score." },
  { universeId: "dystopia", title: "The Quiet Saboteur", name: "Daniel Kestrel", meta: "Index auditor · Year 41", motto: "They can score my choices, not my reasons." },
  { universeId: "victorian-london", title: "The Engineer of Fog", name: "Daniel Ashcombe", meta: "Inventor · London · 1887", motto: "Progress waits for no one." },
  { universeId: "age-of-pirates", title: "The Captain Without a Flag", name: "Daniel Drayke", meta: "Privateer captain · 1718", motto: "Every crew is a kingdom." },
  { universeId: "feudal-japan", title: "The Castle Builder", name: "Daniel Kuroda", meta: "Master builder · Kanazawa · 1673", motto: "Patience is a sharper blade." },
  { universeId: "elder-realm", title: "The Spellwright of Highmere", name: "Daniel Thornvale", meta: "Royal spellwright · Year 412", motto: "Every spell is paid for." },
];

export default function Home() {
  const price = formatPrice(PRODUCTS.premium.amount, PRODUCTS.premium.currency);
  return (
    <>
      {/* Cinematic hero */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10">
          {UNIVERSES.map((u) => (
            <div key={u.id} className="hero-slide"><UniverseScene universeId={u.id} /></div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-midnight/60 via-midnight/35 to-midnight" />
          <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_30%_45%,rgba(8,11,20,0.75),transparent)]" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-20 pt-14 sm:pt-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="text-center lg:text-left">
            <p className="eyebrow reveal">Somewhere, another version of you exists</p>
            <h1 className="reveal reveal-delay-1 mt-6 font-display text-5xl leading-[1.02] sm:text-7xl xl:text-[5.4rem]">
              <span className="text-gradient">What if you lived</span>
              <br />
              <span className="italic">another life?</span>
            </h1>
            <p className="reveal reveal-delay-2 mx-auto mt-6 max-w-xl text-lg text-offwhite/80 lg:mx-0">
              A Roman engineer. A navigator between stars. The artist you almost became. Meet the version of you who made different choices.
            </p>
            <div className="reveal reveal-delay-3 mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link href="/universes" className="btn-primary text-lg">Discover My Otherlife</Link>
              <Link href="/universes?surprise=1" className="btn-ghost text-lg">✦ Let the universe choose</Link>
            </div>
            <p className="reveal reveal-delay-4 mt-5 text-sm text-offwhite/55">
              Free · under 60 seconds · no account needed · <Link href="/example" className="text-lavender underline-offset-4 hover:underline">see a full example</Link>
            </p>
          </div>

          <div aria-hidden className="relative mx-auto h-[400px] w-full max-w-[440px] sm:h-[460px]">
            {HERO_CHARACTERS.map((c) => (
              <figure key={c.name} className="float-card absolute w-[58%] overflow-hidden rounded-3xl border border-white/15 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]" style={{ ...c.style, animationDelay: c.delay }}>
                <CharacterPortrait universeId={c.universeId} hair={c.hair} className="aspect-[4/5] w-full" />
                <figcaption className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-[0.6rem] uppercase tracking-[0.25em] text-lavender">{c.meta}</p>
                  <p className="mt-1 font-display text-xl leading-tight">{c.title}</p>
                  <p className="text-xs text-offwhite/70">{c.name}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* One person, many lives */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <p className="eyebrow">One person. Many lives.</p>
        <h2 className="mt-3 font-display text-4xl sm:text-5xl">Same Daniel. Different choices.</h2>
        <p className="mt-3 max-w-2xl text-offwhite/65">Daniel told us he never pursued architecture or music, and that he’d choose power over love. Here is who he became in every world.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ONE_PERSON.map((c) => (
            <article key={c.universeId} className="group overflow-hidden rounded-3xl border border-lavender/15 bg-navy/40">
              <CharacterPortrait universeId={c.universeId} hair="short" className="aspect-[4/5] w-full" />
              <div className="p-5">
                <p className="text-[0.62rem] uppercase tracking-[0.25em] text-lavender">{c.meta}</p>
                <h3 className="mt-2 font-display text-2xl leading-tight">{c.title}</h3>
                <p className="text-sm text-offwhite/60">{c.name}</p>
                <p className="mt-4 font-display text-lg italic text-offwhite/85">“{c.motto}”</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            ["I", "Choose a world", "Pick from eight worlds, or let the universe choose for you."],
            ["II", "Tell us who you are", "Your name, what you love, and the path you never took. About a minute."],
            ["III", "Meet your other self", "A cinematic identity in seconds, ready to share. Unlock the full life story if it grips you."],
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
        <div className="mt-8 text-center">
          <Link href="/universes?surprise=1" className="btn-ghost">✦ Can’t decide? Let the universe choose</Link>
        </div>
      </section>

      {/* Example dossier teaser */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] border border-lavender/25 bg-gradient-to-br from-cosmic/20 via-midnight to-midnight p-6 sm:p-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="relative overflow-hidden rounded-3xl border border-white/10">
            <CharacterPortrait universeId="ancient-rome" hair="short" className="aspect-[4/5] w-full" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="eyebrow">Ancient Rome · {EXAMPLE_IDENTITY.year}</p>
              <p className="mt-1 font-display text-3xl">{EXAMPLE_IDENTITY.characterTitle}</p>
            </div>
          </div>
          <div>
            <p className="eyebrow">See exactly what you unlock</p>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">Read a complete dossier</h2>
            <p className="mt-3 text-offwhite/70">
              A five-part biography, a timeline from childhood to legacy, the people who shaped them, the decisions that defined them and a reflection on the life you never lived.
            </p>
            <ol className="relative ml-3 mt-7 border-l border-lavender/30">
              {EXAMPLE_DOSSIER.timeline.slice(2, 6).map((t, i) => (
                <li key={t.title} className="mb-5 ml-6 last:mb-0" style={{ opacity: 1 - i * 0.2 }}>
                  <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-lavender shadow-[0_0_14px_rgba(183,161,237,0.9)]" />
                  <p className="text-xs uppercase tracking-[0.2em] text-lavender">Age {t.age} · {t.year}</p>
                  <p className="font-display text-xl">{t.title}</p>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/example" className="btn-primary">Read Daniel’s full dossier</Link>
              <span className="text-sm text-offwhite/55">Yours: {price}, written about you</span>
            </div>
          </div>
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
              {i === 0 && <Link href="/example" className="mt-6 inline-block text-sm text-lavender hover:text-offwhite">See an example →</Link>}
            </div>
          ))}
        </div>
        {config.plusEnabled() && (
          <Link href="/plus" className="mt-6 flex flex-col gap-4 rounded-3xl border border-lavender/40 bg-gradient-to-r from-cosmic/25 to-transparent p-8 transition hover:border-lavender md:flex-row md:items-center md:justify-between">
            <div>
              <p className="eyebrow">Otherlife+</p>
              <h3 className="mt-1 font-display text-3xl">Live your other lives, chapter by chapter</h3>
              <p className="mt-2 text-offwhite/70">{PLUS_FEATURES.slice(0, 3).join(" · ")}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-3xl font-semibold">{formatPrice(PLANS.plus_monthly.amount, PLANS.plus_monthly.currency)}<span className="text-base font-normal text-offwhite/60">/month</span></p>
              <p className="text-sm text-offwhite/60">or {formatPrice(PLANS.plus_yearly.amount, PLANS.plus_yearly.currency)}/year · cancel anytime</p>
            </div>
          </Link>
        )}
      </section>

      {/* Final CTA */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10 opacity-50">
          <UniverseScene universeId="distant-future" className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-midnight via-midnight/60 to-midnight" />
        </div>
        <div className="mx-auto max-w-3xl px-5 py-28 text-center">
          <h2 className="font-display text-4xl sm:text-6xl">Who could you have become?</h2>
          <p className="mx-auto mt-5 max-w-xl text-offwhite/75">
            Discover your alternate identity, uncover your fictional history and meet the version of you who made different choices.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/universes" className="btn-primary text-lg">Discover My Otherlife</Link>
            <Link href="/universes?surprise=1" className="btn-ghost text-lg">✦ Let the universe choose</Link>
          </div>
        </div>
      </section>
    </>
  );
}
