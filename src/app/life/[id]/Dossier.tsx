"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { Portal } from "@/components/Portal";
import { SaveEmail } from "@/components/SaveEmail";
import { ShareActions } from "@/components/ShareActions";
import { UniverseArt } from "@/components/UniverseCard";
import { PRODUCTS, formatPrice } from "@/lib/payments/products";
import type { LifeView } from "@/lib/services/lives";
import { getUniverse } from "@/lib/universes";

function Section({ eyebrow, title, children, delay = "" }: { eyebrow: string; title?: string; children: React.ReactNode; delay?: string }) {
  return (
    <section className={`glass reveal ${delay} rounded-3xl p-6 sm:p-8`}>
      <p className="eyebrow">{eyebrow}</p>
      {title && <h2 className="mt-2 font-display text-3xl">{title}</h2>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Locked({ label }: { label: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-lavender/15 p-6 sm:p-8">
      <p className="eyebrow">{label}</p>
      <div className="locked-blur mt-4 space-y-2 text-offwhite/70" aria-hidden>
        <p>In the years that followed, the choices made in silence returned to shape every alliance and every loss. Nothing about this life would be simple.</p>
        <p>Those closest to them would later say that the real story was never told publicly — until now.</p>
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-midnight/30">
        <span className="rounded-full border border-lavender/40 bg-midnight/70 px-4 py-2 text-sm text-lavender">🔒 Premium</span>
      </div>
    </div>
  );
}

function UnlockPanel({ lifeId, credits }: { lifeId: string; credits: number }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(product: "premium" | "multiverse", useCredit = false) {
    setBusy(useCredit ? "credit" : product); setError(null);
    track("checkout_started", { product, useCredit });
    const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lifeId, product, useCredit }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) { setBusy(null); setError(json?.error?.message ?? "Could not start checkout"); return; }
    window.location.href = json.url;
  }

  return (
    <section id="unlock" className="rounded-3xl border border-lavender/50 bg-gradient-to-b from-cosmic/25 to-midnight/60 p-6 sm:p-8 shadow-[0_30px_90px_-40px_rgba(121,84,188,1)]">
      <p className="eyebrow">There is more to this life</p>
      <h2 className="mt-2 font-display text-4xl">Unlock the complete dossier</h2>
      <p className="mt-2 text-offwhite/70">Your full biography, cinematic portrait, timeline, relationships, defining decisions and a philosophical reflection on the life you never lived.</p>
      {credits > 0 && (
        <button className="btn-primary mt-6 w-full" disabled={!!busy} onClick={() => buy("premium", true)}>
          {busy === "credit" ? "Unlocking…" : `Use 1 of your ${credits} Multiverse unlocks`}
        </button>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[PRODUCTS.premium, PRODUCTS.multiverse].map((p) => (
          <div key={p.id} className="glass flex flex-col rounded-2xl p-5">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-2xl">{p.name}</h3>
              <span className="text-xl font-semibold">{formatPrice(p.amount, p.currency)}</span>
            </div>
            <ul className="mt-3 flex-1 space-y-1 text-sm text-offwhite/70">{p.features.slice(0, 4).map((f) => <li key={f}>✦ {f}</li>)}</ul>
            <button className={`${p.id === "premium" ? "btn-primary" : "btn-ghost"} mt-5 w-full`} disabled={!!busy} onClick={() => buy(p.id)}>
              {busy === p.id ? "Opening secure checkout…" : p.id === "premium" ? "Unlock this life" : "Get the Multiverse Pack"}
            </button>
          </div>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      <p className="mt-4 text-center text-xs text-offwhite/45">Secure payment by Stripe · One-time purchase · Prices in AUD</p>
    </section>
  );
}

export function Dossier({ initial, credits, hasEmail }: { initial: LifeView; credits: number; hasEmail: boolean }) {
  const router = useRouter();
  const search = useSearchParams();
  const [life, setLife] = useState(initial);
  const [genError, setGenError] = useState<string | null>(null);
  const universe = getUniverse(life.universeId)!;
  const id = life.identity;
  const generating = useRef(false);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/lives/${life.id}`, { cache: "no-store" });
    if (res.ok) setLife(await res.json());
  }, [life.id]);

  const startPremium = useCallback(async () => {
    if (generating.current) return;
    generating.current = true;
    const res = await fetch(`/api/lives/${life.id}/premium`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    generating.current = false;
    if (!res.ok) { setGenError(json?.error?.message ?? "Generation failed"); await refresh(); return; }
    setLife(json);
    if (json.premiumStatus === "ready") track("premium_ready", { universe: life.universeId });
  }, [life.id, life.universeId, refresh]);

  // Returning from Stripe: confirm the session server-side (webhook may lag).
  useEffect(() => {
    const sessionId = search.get("session_id");
    if (search.get("checkout") !== "success") return;
    (async () => {
      if (sessionId) {
        for (let i = 0; i < 10; i++) {
          const r = await fetch("/api/checkout/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
          const j = await r.json().catch(() => ({}));
          if (j.status === "paid") break;
          await new Promise((res) => setTimeout(res, 1500));
        }
      }
      await refresh();
      router.replace(`/life/${life.id}`, { scroll: false });
    })();
  }, [search, refresh, router, life.id]);

  // Paid but not generated → generate. Generating elsewhere → poll.
  useEffect(() => {
    if (life.premiumStatus === "paid") {
      const t = setTimeout(() => void startPremium(), 0);
      return () => clearTimeout(t);
    }
    if (life.premiumStatus === "generating" && !generating.current) {
      const t = setInterval(refresh, 3000);
      return () => clearInterval(t);
    }
  }, [life.premiumStatus, startPremium, refresh]);

  const p = life.premium;
  const isNew = search.get("new") === "1";

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      {/* Reveal header */}
      <header className="relative overflow-hidden rounded-[2rem] border border-lavender/20">
        {life.portraitUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={life.portraitUrl} alt={`Portrait of ${id.characterName}`} className="h-[420px] w-full object-cover sm:h-[520px]" />
        ) : (
          <UniverseArt universe={universe} glyphTop className="h-[340px] sm:h-[380px]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
          <p className={`eyebrow ${isNew ? "reveal" : ""}`}>{universe.name} · {id.year}</p>
          <h1 className={`mt-3 font-display text-5xl leading-none sm:text-7xl ${isNew ? "reveal reveal-delay-1" : ""}`}>{id.characterTitle}</h1>
          <p className={`mt-3 text-xl text-offwhite/85 ${isNew ? "reveal reveal-delay-2" : ""}`}>{id.characterName}</p>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Year", id.year], ["Location", id.location], ["Occupation", id.occupation], ["Standing", id.socialPosition]].map(([k, v]) => (
          <div key={k} className="glass rounded-2xl p-4">
            <p className="text-[0.65rem] uppercase tracking-[0.25em] text-lavender">{k}</p>
            <p className="mt-1 text-sm text-offwhite/90">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-6">
        <Section eyebrow="Biography" delay={isNew ? "reveal-delay-3" : ""}>
          {(p ? p.fullBiography : id.shortBiography.split(/\n\n+/)).map((para, i) => (
            <p key={i} className="mb-4 text-lg leading-relaxed text-offwhite/85 last:mb-0">{para}</p>
          ))}
        </Section>

        <Section eyebrow="Defining characteristics" delay={isNew ? "reveal-delay-4" : ""}>
          <div className="flex flex-wrap gap-2">{id.traits.map((t) => <span key={t} className="chip">{t}</span>)}</div>
          <p className="mt-6 font-display text-3xl italic leading-snug">“{id.motto}”</p>
        </Section>

        <Section eyebrow="The pivotal decision">
          <p className="text-lg text-offwhite/85">{id.pivotalDecision}</p>
          <Link href={`/life/${life.id}/play`} className="mt-4 inline-block text-sm text-lavender hover:text-offwhite">Live this decision → <span className="text-offwhite/45">(interactive lives coming soon)</span></Link>
        </Section>

        {/* Premium area */}
        {life.premiumStatus === "locked" && (
          <>
            <UnlockPanel lifeId={life.id} credits={credits} />
            <Locked label="Timeline of major life events" />
            <Locked label="Relationships & rivals" />
            <Locked label="Philosophical reflection" />
          </>
        )}

        {(life.premiumStatus === "paid" || life.premiumStatus === "generating") && (
          <section className="glass flex flex-col items-center rounded-3xl p-10 text-center">
            <Portal fast className="w-40" />
            <p className="mt-6 font-display text-3xl">Your complete dossier is being written</p>
            <p className="mt-2 text-offwhite/65">Biography, portrait, timeline and reflection. This usually takes under two minutes — you can safely leave and return.</p>
          </section>
        )}

        {life.premiumStatus === "failed" && (
          <section className="glass rounded-3xl p-8 text-center">
            <p className="font-display text-3xl">The transmission was interrupted.</p>
            <p className="mt-2 text-offwhite/65">{genError ?? "Your purchase is safe. Try generating your dossier again."}</p>
            <button className="btn-primary mt-6" onClick={() => { setGenError(null); setLife((l) => ({ ...l, premiumStatus: "generating" })); void startPremium(); }}>Try again</button>
          </section>
        )}

        {p && life.premiumStatus === "ready" && (
          <>
            <Section eyebrow="Personality" title="Who they became">
              <p className="text-offwhite/85 leading-relaxed">{p.personality}</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-3">
                <div><p className="eyebrow">Strengths</p><ul className="mt-2 space-y-1 text-offwhite/80">{p.strengths.map((s) => <li key={s}>✦ {s}</li>)}</ul></div>
                <div><p className="eyebrow">Flaws</p><ul className="mt-2 space-y-1 text-offwhite/80">{p.flaws.map((s) => <li key={s}>✧ {s}</li>)}</ul></div>
                <div><p className="eyebrow">Motivations</p><ul className="mt-2 space-y-1 text-offwhite/80">{p.motivations.map((s) => <li key={s}>→ {s}</li>)}</ul></div>
              </div>
            </Section>

            <Section eyebrow="Timeline" title="A life in moments">
              <ol className="relative ml-3 border-l border-lavender/30">
                {p.timeline.map((t) => (
                  <li key={`${t.age}-${t.title}`} className="mb-7 ml-6 last:mb-0">
                    <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-lavender shadow-[0_0_14px_rgba(183,161,237,0.9)]" />
                    <p className="text-xs uppercase tracking-[0.2em] text-lavender">Age {t.age} · {t.year}</p>
                    <p className="mt-1 font-display text-2xl">{t.title}</p>
                    <p className="text-offwhite/75">{t.description}</p>
                  </li>
                ))}
              </ol>
            </Section>

            <Section eyebrow="Relationships" title="The people who shaped them">
              <div className="grid gap-4 sm:grid-cols-2">
                {p.relationships.map((r) => (
                  <div key={r.name} className="rounded-2xl border border-lavender/15 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-lavender">{r.role}</p>
                    <p className="mt-1 font-display text-2xl">{r.name}</p>
                    <p className="mt-1 text-sm text-offwhite/75">{r.description}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section eyebrow="Defining decisions" title="Every decision creates another story">
              <div className="space-y-4">
                {p.definingDecisions.map((d) => (
                  <div key={d.title} className="rounded-2xl border border-lavender/15 p-4">
                    <p className="font-display text-2xl">{d.title}</p>
                    <p className="text-offwhite/80">{d.description}</p>
                    <p className="mt-2 text-sm text-lavender">Consequence: <span className="text-offwhite/75">{d.consequence}</span></p>
                  </div>
                ))}
              </div>
            </Section>

            <Section eyebrow="Internal conflict">
              <p className="text-offwhite/85 leading-relaxed">{p.internalConflict}</p>
              <p className="mt-6 eyebrow">Life philosophy</p>
              <p className="mt-2 font-display text-2xl italic">{p.lifePhilosophy}</p>
            </Section>

            <Section eyebrow="Reflection" title="The life you never lived">
              <p className="font-display text-2xl leading-relaxed text-offwhite/90">{p.philosophicalReflection}</p>
            </Section>
          </>
        )}

        {/* Share */}
        <Section eyebrow="Share your Otherlife" title="Who were they in another life?">
          <div className="grid items-start gap-6 sm:grid-cols-[200px_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/card/${life.id}?v=${life.premiumStatus}`} alt="Your shareable character card" className="w-full rounded-2xl border border-lavender/20" />
            <div>
              <p className="mb-4 text-offwhite/70">Your branded card links friends back to discover their own other life.</p>
              <ShareActions lifeId={life.id} title={id.characterTitle} />
            </div>
          </div>
        </Section>

        {!hasEmail && <SaveEmail />}

        <div className="flex flex-col items-center gap-3 pt-6 text-center">
          <p className="font-display text-3xl">Your story doesn’t end with this reality.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={`/create?universe=${life.universeId}`} className="btn-ghost">Live another life here</Link>
            <Link href="/universes" className="btn-primary">Explore another universe</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
