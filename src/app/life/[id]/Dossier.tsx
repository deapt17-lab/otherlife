"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { Portal } from "@/components/Portal";
import { SaveEmail } from "@/components/SaveEmail";
import { IdentityFacts, PremiumSections, Section } from "@/components/DossierSections";
import { ShareActions } from "@/components/ShareActions";
import { CharacterPortrait, type Hair } from "@/components/art/CharacterPortrait";
import { PRODUCTS, formatPrice } from "@/lib/payments/products";
import type { LifeView } from "@/lib/services/lives";
import { PLANS, PLUS_DOSSIERS_PER_MONTH } from "@/lib/subscriptions/plans";
import { getUniverse } from "@/lib/universes";

const HAIRS: Hair[] = ["short", "long", "bun"];
/** A stable silhouette variant per life, so the same life always looks the same. */
function hairFor(lifeId: string): Hair {
  let h = 0;
  for (const c of lifeId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return HAIRS[h % HAIRS.length];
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

function RetryPortrait({ lifeId, onDone }: { lifeId: string; onDone: (l: LifeView) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    setBusy(true); setError(null);
    const res = await fetch(`/api/lives/${lifeId}/portrait`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(json?.error?.message ?? "The portrait couldn't be drawn. Please try again."); return; }
    onDone(json);
    track("portrait_retried");
  }
  return (
    <div className="glass mt-4 flex flex-col items-center gap-2 rounded-2xl p-4 text-center sm:flex-row sm:justify-between sm:text-left">
      <p className="text-sm text-offwhite/75">{busy ? "Drawing your portrait… this takes up to a minute." : "Your portrait wasn't drawn yet."}</p>
      <button className="btn-primary px-5 py-2 text-sm" disabled={busy} onClick={go}>{busy ? "Drawing…" : "✦ Create my portrait"}</button>
      {error && <p className="w-full text-sm text-red-300">{error}</p>}
    </div>
  );
}

export interface PlusOffer { enabled: boolean; active: boolean; dossiersLeft: number }

function PlusFeatured() {
  const monthly = PLANS.plus_monthly;
  const yearly = PLANS.plus_yearly;
  const perDossier = formatPrice(Math.floor(monthly.amount / PLUS_DOSSIERS_PER_MONTH), monthly.currency);
  const yearlySaving = Math.round((1 - yearly.amount / (monthly.amount * 12)) * 100);
  return (
    <div className="relative mt-8 rounded-2xl border-2 border-lavender bg-gradient-to-br from-cosmic/50 via-cosmic/20 to-midnight/80 p-6 shadow-[0_20px_70px_-25px_rgba(160,120,240,0.9)]">
      <span className="absolute -top-3 left-6 rounded-full bg-lavender px-3 py-1 text-xs font-semibold uppercase tracking-wider text-midnight">Best value</span>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-3xl">Otherlife+</h3>
        <p><span className="text-3xl font-semibold">{formatPrice(monthly.amount, monthly.currency)}</span><span className="text-offwhite/65"> / month</span></p>
      </div>
      <p className="mt-1 text-sm text-lavender">Unlock this life, plus {PLUS_DOSSIERS_PER_MONTH - 1} more this month — just {perDossier} a dossier.</p>
      <ul className="mt-4 space-y-1.5 text-sm text-offwhite/85">
        <li>✦ {PLUS_DOSSIERS_PER_MONTH} complete premium dossiers every month</li>
        <li>✦ Live every life interactively — make the choices, chapter by chapter</li>
        <li>✦ Cancel anytime</li>
      </ul>
      <Link href="/plus" onClick={() => track("plus_offer_click", { from: "dossier_unlock" })} className="btn-primary mt-5 w-full">Join Otherlife+</Link>
      <p className="mt-2 text-center text-xs text-offwhite/55">Or {formatPrice(yearly.amount, yearly.currency)} a year — save {yearlySaving}%</p>
    </div>
  );
}

function UnlockPanel({ lifeId, credits, plus }: { lifeId: string; credits: number; plus: PlusOffer }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(product: "premium" | "multiverse", useCredit = false, usePlus = false) {
    setBusy(usePlus ? "plus" : useCredit ? "credit" : product); setError(null);
    track("checkout_started", { product, useCredit, usePlus });
    const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lifeId, product, useCredit, usePlus }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) { setBusy(null); setError(json?.error?.message ?? "Could not start checkout"); return; }
    window.location.href = json.url;
  }

  const showPlus = plus.enabled && !plus.active;

  return (
    <section id="unlock" className="rounded-3xl border border-lavender/50 bg-gradient-to-b from-cosmic/25 to-midnight/60 p-6 sm:p-8 shadow-[0_30px_90px_-40px_rgba(121,84,188,1)]">
      <p className="eyebrow">There is more to this life</p>
      <h2 className="mt-2 font-display text-4xl">Unlock the complete dossier</h2>
      <p className="mt-2 text-offwhite/70">Your full biography, character portrait, timeline, relationships, defining decisions and a philosophical reflection on the life you never lived.</p>
      <Link href="/example" target="_blank" className="mt-2 inline-block text-sm text-lavender hover:text-offwhite">See a complete example dossier →</Link>
      {plus.active && plus.dossiersLeft > 0 && (
        <button className="btn-primary mt-6 w-full" disabled={!!busy} onClick={() => buy("premium", false, true)}>
          {busy === "plus" ? "Unlocking…" : `Unlock with Otherlife+ (${plus.dossiersLeft} left this month)`}
        </button>
      )}
      {plus.active && plus.dossiersLeft === 0 && (
        <p className="mt-6 text-center text-sm text-offwhite/60">You&apos;ve used this month&apos;s Otherlife+ dossiers — they refresh soon, or unlock this one below.</p>
      )}
      {credits > 0 && (
        <button className="btn-primary mt-6 w-full" disabled={!!busy} onClick={() => buy("premium", true)}>
          {busy === "credit" ? "Unlocking…" : `Use 1 of your ${credits} Multiverse unlocks`}
        </button>
      )}
      {showPlus && <PlusFeatured />}
      {showPlus && <p className="mt-6 text-center text-xs uppercase tracking-[0.2em] text-offwhite/45">Or buy once</p>}
      <div className={`${showPlus ? "mt-3" : "mt-6"} grid gap-4 sm:grid-cols-2`}>
        {[PRODUCTS.premium, PRODUCTS.multiverse].map((p) => (
          <div key={p.id} className="glass flex flex-col rounded-2xl p-5">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-2xl">{p.name}</h3>
              <span className="text-xl font-semibold">{formatPrice(p.amount, p.currency)}</span>
            </div>
            <ul className="mt-3 flex-1 space-y-1 text-sm text-offwhite/70">{p.features.slice(0, 4).map((f) => <li key={f}>✦ {f}</li>)}</ul>
            <button className={`${p.id === "premium" && !showPlus ? "btn-primary" : "btn-ghost"} mt-5 w-full`} disabled={!!busy} onClick={() => buy(p.id)}>
              {busy === p.id ? "Opening secure checkout…" : p.id === "premium" ? "Unlock this life" : "Get the Multiverse Pack"}
            </button>
          </div>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      <p className="mt-4 text-center text-xs text-offwhite/45">Secure payment by Stripe · {showPlus ? "Membership cancels anytime" : "One-time purchase"} · Prices in AUD</p>
    </section>
  );
}

export function Dossier({ initial, credits, hasEmail, plus, portraitsEnabled = false }: { initial: LifeView; credits: number; hasEmail: boolean; plus: PlusOffer; portraitsEnabled?: boolean }) {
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
          if (j.status === "paid") { track("purchase_completed", { universe: life.universeId }); break; }
          await new Promise((res) => setTimeout(res, 1500));
        }
      }
      await refresh();
      router.replace(`/life/${life.id}`, { scroll: false });
    })();
  }, [search, refresh, router, life.id, life.universeId]);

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
  // Placeholder portraits from the template image engine are SVGs; show the illustrated portrait instead.
  const hasAiPortrait = !!life.portraitUrl && !/\.svg($|\?)/.test(life.portraitUrl);
  const saveUnlocks = credits > 0 && !hasEmail;
  const canRetryPortrait = portraitsEnabled && life.isOwner && life.premiumStatus === "ready" && !hasAiPortrait;
  const isNew = search.get("new") === "1";

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      {/* Reveal header */}
      <header className="relative overflow-hidden rounded-[2rem] border border-lavender/20">
        {hasAiPortrait ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={life.portraitUrl!} alt={`Portrait of ${id.characterName}`} className="h-[380px] w-full object-cover sm:h-[520px]" />
        ) : (
          <CharacterPortrait universeId={universe.id} hair={hairFor(life.id)} className="h-[380px] sm:h-[520px]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/40 to-transparent" />
        {/* On phones the title sits under the face; on wider screens it overlays the portrait. */}
        <div className="relative -mt-24 px-6 pb-7 sm:absolute sm:inset-x-0 sm:bottom-0 sm:mt-0 sm:p-10">
          <p className={`eyebrow ${isNew ? "reveal" : ""}`}>{universe.name} · {id.year}</p>
          <h1 className={`mt-3 font-display text-5xl leading-none sm:text-7xl ${isNew ? "reveal reveal-delay-1" : ""}`}>{id.characterTitle}</h1>
          <p className={`mt-3 text-xl text-offwhite/85 ${isNew ? "reveal reveal-delay-2" : ""}`}>{id.characterName}</p>
        </div>
      </header>

      {canRetryPortrait && <RetryPortrait lifeId={life.id} onDone={setLife} />}

      <IdentityFacts identity={id} />

      {saveUnlocks && (
        <div className="mt-6">
          <SaveEmail
            title={`Save your ${credits} unlock${credits === 1 ? "" : "s"}`}
            description="Your Multiverse unlocks are tied to this browser. Add your email so you can use them, and see all your lives, on any device. No password needed."
          />
        </div>
      )}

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
          {plus.enabled ? (
            <Link href={`/life/${life.id}/play`} className="btn-primary mt-6">Live this life → <span className="font-normal opacity-80">first chapter free</span></Link>
          ) : (
            <Link href={`/life/${life.id}/play`} className="mt-4 inline-block text-sm text-lavender hover:text-offwhite">Live this decision → <span className="text-offwhite/45">(interactive lives coming soon)</span></Link>
          )}
        </Section>

        {/* Premium area */}
        {life.premiumStatus === "locked" && (
          <>
            <UnlockPanel lifeId={life.id} credits={credits} plus={plus} />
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

        {p && life.premiumStatus === "ready" && <PremiumSections dossier={p} />}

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

        {!hasEmail && !saveUnlocks && <SaveEmail />}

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
