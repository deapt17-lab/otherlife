"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { Portal } from "@/components/Portal";
import type { ChapterView, StoryView } from "@/lib/services/story";

const CUSTOM_MAX = 200;

function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  return <div className={`space-y-4 ${className}`}>{text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>;
}

function Delta({ value }: { value: number }) {
  return <span className={value > 0 ? "text-emerald-300" : "text-rose-300"}>{value > 0 ? `+${value}` : value}</span>;
}

function Changes({ chapter, labels }: { chapter: ChapterView; labels: Record<string, string> }) {
  const stats = Object.entries(chapter.statChanges);
  if (!stats.length && !chapter.bondChanges.length) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2 text-sm">
      {stats.map(([k, v]) => <span key={k} className="chip">{labels[k] ?? k} <Delta value={v} /></span>)}
      {chapter.bondChanges.map((b) => <span key={b.name} className="chip">{b.name} <Delta value={b.delta} /></span>)}
    </div>
  );
}

function StatBars({ story }: { story: StoryView }) {
  return (
    <div className="glass rounded-3xl p-5">
      <p className="eyebrow">This life</p>
      <ul className="mt-4 space-y-4">
        {story.stats.map((s) => (
          <li key={s.key} title={s.description}>
            <div className="flex justify-between text-sm"><span>{s.label}</span><span className="text-offwhite/60">{s.value}</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-cosmic to-lavender transition-[width] duration-700" style={{ width: `${s.value}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {story.bonds.length > 0 && (
        <>
          <p className="eyebrow mt-8">People</p>
          <ul className="mt-3 space-y-2 text-sm">
            {story.bonds.map((b) => (
              <li key={b.name} className="flex items-center justify-between gap-3">
                <span><span className="text-offwhite">{b.name}</span> <span className="text-offwhite/50">· {b.role}</span></span>
                <span className={b.bond >= 30 ? "text-emerald-300" : b.bond <= -30 ? "text-rose-300" : "text-offwhite/60"}>
                  {b.bond >= 60 ? "Devoted" : b.bond >= 30 ? "Close" : b.bond > -30 ? "Uncertain" : b.bond > -60 ? "Wary" : "Enemy"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function StoryPlayer({ initial }: { initial: StoryView }) {
  const [story, setStory] = useState(initial);
  const [busy, setBusy] = useState<string | null>(initial.status === "not_started" ? "Opening a door to your other life…" : null);
  const [error, setError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const labels = Object.fromEntries(story.stats.map((s) => [s.key, s.label]));

  async function send(body: Record<string, unknown>, message: string) {
    setBusy(message); setError(null);
    const res = await fetch(`/api/lives/${story.lifeId}/story`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (res.status === 402) { setPaywall(String(body.label ?? "")); track("story_paywall", { lifeId: story.lifeId }); return; }
    if (!res.ok) { setError(json?.error?.message ?? "Something went wrong. Please try again."); return; }
    setStory(json as StoryView);
    setCustom(""); setCustomOpen(false);
    if ((json as StoryView).status === "ended") track("story_ended", { lifeId: story.lifeId });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    if (initial.status !== "not_started") return;
    track("story_started", { lifeId: initial.lifeId, universe: initial.universeId });
    let cancelled = false;
    fetch(`/api/lives/${initial.lifeId}/story`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start" }) })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        setBusy(null);
        if (!res.ok) setError(json?.error?.message ?? "We couldn't open this life. Please try again.");
        else setStory(json as StoryView);
      });
    return () => { cancelled = true; };
  }, [initial.lifeId, initial.status, initial.universeId]);

  const current = story.chapters.at(-1);
  const resolved = story.chapters.filter((c) => c.selected !== null && c.outcome);
  const last = resolved.at(-1);
  const playing = story.status === "playing" && current && current.selected === null;

  function choose(i: number) {
    if (!current) return;
    track("story_choice", { chapter: current.chapter, custom: false });
    if (!story.member) { setPaywall(current.choices[i]); track("story_paywall", { lifeId: story.lifeId }); return; }
    void send({ action: "choose", eventId: current.id, choice: i, label: current.choices[i] }, "Your choice ripples through time…");
  }
  function chooseCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!current || custom.trim().length < 3) return;
    track("story_choice", { chapter: current.chapter, custom: true });
    if (!story.member) { setPaywall(custom.trim()); track("story_paywall", { lifeId: story.lifeId }); return; }
    void send({ action: "choose", eventId: current.id, custom: custom.trim(), label: custom.trim() }, "Your choice ripples through time…");
  }

  return (
    <section className="mx-auto max-w-6xl px-5 py-10" ref={top}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Interactive life</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">{story.characterTitle}</h1>
          <p className="mt-1 text-offwhite/65">
            {story.characterName}
            {current && story.status !== "ended" && <> · Chapter {current.chapter} of {story.totalChapters} · {current.stage} · Age {current.age}</>}
          </p>
        </div>
        <Link href={`/life/${story.lifeId}`} className="text-sm text-lavender hover:text-offwhite">← Back to the dossier</Link>
      </div>
      <div className="mt-5 flex gap-1.5" aria-hidden>
        {Array.from({ length: story.totalChapters }, (_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i < resolved.length ? "bg-lavender" : i === resolved.length && story.status !== "ended" ? "bg-lavender/40" : "bg-white/10"}`} />
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          {resolved.length > 1 && (
            <details className="glass rounded-3xl p-5">
              <summary className="cursor-pointer text-sm text-offwhite/70">Your story so far ({resolved.length - 1} earlier chapter{resolved.length - 1 === 1 ? "" : "s"})</summary>
              <ol className="mt-4 space-y-5">
                {resolved.slice(0, -1).map((c) => (
                  <li key={c.id} className="border-l border-lavender/30 pl-4">
                    <p className="eyebrow">Chapter {c.chapter} · Age {c.age}</p>
                    <p className="mt-1 font-display text-xl">{c.title}</p>
                    <p className="mt-1 text-sm text-offwhite/70">You {c.custom ? "decided to" : "chose:"} <span className="text-offwhite">{c.selected}</span></p>
                    {c.outcome && <p className="mt-1 text-sm text-offwhite/60">{c.outcome}</p>}
                  </li>
                ))}
              </ol>
            </details>
          )}

          {last && (
            <article className="rounded-3xl border border-lavender/30 bg-cosmic/10 p-6">
              <p className="eyebrow">What happened</p>
              <p className="mt-2 text-sm text-offwhite/60">You {last.custom ? "decided to" : "chose:"} <span className="text-offwhite">{last.selected}</span></p>
              <Paragraphs text={last.outcome!} className="mt-3 text-offwhite/85" />
              <Changes chapter={last} labels={labels} />
            </article>
          )}

          {busy && (
            <div className="glass flex flex-col items-center rounded-3xl p-10 text-center">
              <Portal className="w-40" fast />
              <p className="mt-6 font-display text-2xl">{busy}</p>
            </div>
          )}

          {error && !busy && (
            <div className="rounded-3xl border border-rose-400/30 p-5 text-sm text-rose-200">
              {error}
              {story.status === "not_started" && <button className="btn-ghost ml-3" onClick={() => send({ action: "start" }, "Opening a door to your other life…")}>Try again</button>}
            </div>
          )}

          {!busy && story.status === "ended" && story.ending && (
            <article className="relative overflow-hidden rounded-3xl border border-lavender/50 bg-gradient-to-b from-cosmic/30 to-midnight p-8 shadow-[0_30px_90px_-40px_rgba(121,84,188,1)]">
              <p className="eyebrow">The end of this life</p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl">{story.ending.title}</h2>
              <Paragraphs text={story.ending.epilogue} className="mt-6 text-lg leading-relaxed text-offwhite/85" />
              <p className="mt-8 font-display text-2xl italic">“{story.ending.legacy}”</p>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {story.stats.map((s) => <div key={s.key} className="glass rounded-2xl p-3 text-center"><p className="text-2xl font-semibold">{s.value}</p><p className="text-xs text-offwhite/60">{s.label}</p></div>)}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={`/life/${story.lifeId}`} className="btn-primary">Back to the dossier</Link>
                <button className="btn-ghost" onClick={() => { if (window.confirm("Start this life again from chapter one? This story will be replaced.")) void send({ action: "restart" }, "Rewinding time…"); }}>Live this life again</button>
                <Link href="/universes" className="btn-ghost">Discover another life</Link>
              </div>
            </article>
          )}

          {!busy && current && story.status !== "ended" && (
            <article className="glass rounded-3xl p-6 sm:p-8">
              <p className="eyebrow">Chapter {current.chapter} · {current.stage} · Age {current.age}</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl">{current.title}</h2>
              <Paragraphs text={current.text} className="mt-5 text-lg leading-relaxed text-offwhite/85" />

              {playing && !paywall && (
                <div className="mt-8 grid gap-3">
                  {current.choices.map((c, i) => (
                    <button key={c} className="rounded-2xl border border-lavender/30 px-5 py-4 text-left transition hover:-translate-y-0.5 hover:border-lavender hover:bg-cosmic/20" onClick={() => choose(i)}>
                      {c}
                    </button>
                  ))}
                  {customOpen ? (
                    <form onSubmit={chooseCustom} className="mt-1 flex flex-col gap-3 sm:flex-row">
                      <input className="field" autoFocus maxLength={CUSTOM_MAX} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="What do you do?" aria-label="Your own action" />
                      <button className="btn-primary shrink-0" disabled={custom.trim().length < 3}>Do it</button>
                    </form>
                  ) : (
                    <button className="mt-1 text-left text-sm text-lavender hover:text-offwhite" onClick={() => setCustomOpen(true)}>Or do something else…</button>
                  )}
                </div>
              )}

              {paywall !== null && (
                <div className="mt-8 rounded-3xl border border-lavender/50 bg-gradient-to-b from-cosmic/30 to-midnight/40 p-6">
                  <p className="eyebrow">Chapter one was free</p>
                  <p className="mt-2 font-display text-2xl">See what happens when you {paywall ? <>choose <span className="italic">“{paywall}”</span></> : "choose"}.</p>
                  <p className="mt-2 text-offwhite/70">Otherlife+ lets you live every life to its end — every choice, every consequence, all the way to your legacy. Plus 3 premium dossiers every month.</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href="/plus" className="btn-primary" onClick={() => track("story_paywall_click", { lifeId: story.lifeId })}>Join Otherlife+ · from A$7.99/month</Link>
                    <button className="btn-ghost" onClick={() => setPaywall(null)}>Back to the chapter</button>
                  </div>
                </div>
              )}
            </article>
          )}
        </div>

        <aside className="space-y-6"><StatBars story={story} /></aside>
      </div>
    </section>
  );
}
