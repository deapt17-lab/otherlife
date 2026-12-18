import type { FreeIdentity, PremiumDossier } from "@/lib/schemas";

export function Section({ eyebrow, title, children, delay = "" }: { eyebrow: string; title?: string; children: React.ReactNode; delay?: string }) {
  return (
    <section className={`glass reveal ${delay} rounded-3xl p-6 sm:p-8`}>
      <p className="eyebrow">{eyebrow}</p>
      {title && <h2 className="mt-2 font-display text-3xl">{title}</h2>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function IdentityFacts({ identity }: { identity: FreeIdentity }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[["Year", identity.year], ["Location", identity.location], ["Occupation", identity.occupation], ["Standing", identity.socialPosition]].map(([k, v]) => (
        <div key={k} className="glass rounded-2xl p-4">
          <p className="text-[0.65rem] uppercase tracking-[0.25em] text-lavender">{k}</p>
          <p className="mt-1 text-sm text-offwhite/90">{v}</p>
        </div>
      ))}
    </div>
  );
}

/** The paid part of a dossier, shared by real dossiers and the public example. */
export function PremiumSections({ dossier }: { dossier: PremiumDossier }) {
  return (
    <>
            <Section eyebrow="Personality" title="Who they became">
              <p className="text-offwhite/85 leading-relaxed">{dossier.personality}</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-3">
                <div><p className="eyebrow">Strengths</p><ul className="mt-2 space-y-1 text-offwhite/80">{dossier.strengths.map((s) => <li key={s}>✦ {s}</li>)}</ul></div>
                <div><p className="eyebrow">Flaws</p><ul className="mt-2 space-y-1 text-offwhite/80">{dossier.flaws.map((s) => <li key={s}>✧ {s}</li>)}</ul></div>
                <div><p className="eyebrow">Motivations</p><ul className="mt-2 space-y-1 text-offwhite/80">{dossier.motivations.map((s) => <li key={s}>→ {s}</li>)}</ul></div>
              </div>
            </Section>

            <Section eyebrow="Timeline" title="A life in moments">
              <ol className="relative ml-3 border-l border-lavender/30">
                {dossier.timeline.map((t) => (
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
                {dossier.relationships.map((r) => (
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
                {dossier.definingDecisions.map((d) => (
                  <div key={d.title} className="rounded-2xl border border-lavender/15 p-4">
                    <p className="font-display text-2xl">{d.title}</p>
                    <p className="text-offwhite/80">{d.description}</p>
                    <p className="mt-2 text-sm text-lavender">Consequence: <span className="text-offwhite/75">{d.consequence}</span></p>
                  </div>
                ))}
              </div>
            </Section>

            <Section eyebrow="Internal conflict">
              <p className="text-offwhite/85 leading-relaxed">{dossier.internalConflict}</p>
              <p className="mt-6 eyebrow">Life philosophy</p>
              <p className="mt-2 font-display text-2xl italic">{dossier.lifePhilosophy}</p>
            </Section>

            <Section eyebrow="Reflection" title="The life you never lived">
              <p className="font-display text-2xl leading-relaxed text-offwhite/90">{dossier.philosophicalReflection}</p>
            </Section>
    </>
  );
}
