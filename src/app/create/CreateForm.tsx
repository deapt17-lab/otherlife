"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { track } from "@/components/Analytics";
import { UniverseArt } from "@/components/UniverseCard";
import { AGE_RANGES, CORE_DRIVES, INTEREST_OPTIONS, PERSONALITY_OPTIONS, ProfileInputSchema } from "@/lib/schemas";
import { UNIVERSES, getUniverse } from "@/lib/universes";

export const PENDING_KEY = "otherlife:pending";

const DRIVE_DETAILS: Record<(typeof CORE_DRIVES)[number], { glyph: string; line: string }> = {
  Power: { glyph: "♛", line: "To shape the world" },
  Freedom: { glyph: "➶", line: "To answer to no one" },
  Knowledge: { glyph: "✶", line: "To understand everything" },
  Love: { glyph: "❦", line: "To be truly known" },
};

function toggle<T>(list: T[], v: T, max: number): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v];
}

/** Downscales a photo to max 768px JPEG to keep uploads small and strip EXIF metadata. */
async function downscale(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 768 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function CreateForm({ photoEnabled = false }: { photoEnabled?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [universeId, setUniverseId] = useState(() => getUniverse(params.get("universe") ?? "")?.id ?? UNIVERSES[0].id);
  const universe = useMemo(() => getUniverse(universeId)!, [universeId]);

  const [firstName, setFirstName] = useState("");
  const [ageRange, setAgeRange] = useState<(typeof AGE_RANGES)[number]>("25-34");
  const [interests, setInterests] = useState<string[]>([]);
  const [personality, setPersonality] = useState<string[]>([]);
  const [occupation, setOccupation] = useState("");
  const [ambition, setAmbition] = useState("");
  const [motivation, setMotivation] = useState("");
  const [coreDrive, setCoreDrive] = useState<(typeof CORE_DRIVES)[number] | undefined>();
  const [roadNotTaken, setRoadNotTaken] = useState("");
  const surprised = params.get("surprise") === "1";
  const [more, setMore] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { track("universe_selected", { universeId }); }, [universeId]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = ProfileInputSchema.safeParse({ firstName, ageRange, interests, personality, occupation, ambition, motivation, coreDrive, roadNotTaken });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Please check your answers"); return; }
    if (photo && !photoConsent) { setError("Please confirm you have permission to use this photo, or remove it."); return; }
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ universeId, profile: parsed.data, photo: photo ?? undefined, photoConsent, website }));
    track("questionnaire_completed", { universeId, hasPhoto: !!photo, surprised, coreDrive: coreDrive ?? null, answeredPersonal: [ambition, motivation, roadNotTaken].filter(Boolean).length });
    router.push("/generate");
  }

  return (
    <form onSubmit={submit} className="space-y-9">
      <div>
        {surprised && (
          <p className="reveal mb-5 rounded-2xl border border-lavender/30 bg-cosmic/15 px-4 py-3 text-sm text-offwhite/85">
            ✦ The universe has chosen <span className="font-semibold text-offwhite">{universe.name}</span> for you.
          </p>
        )}
        <p className="eyebrow">Step 2 of 2 · under a minute</p>
        <h1 className="mt-3 font-display text-5xl">Who are you, here?</h1>
        <p className="mt-3 text-offwhite/65">A few details shape who you became over there. Only what you choose to share is used.</p>
      </div>

      <div className="glass overflow-hidden rounded-3xl">
        <UniverseArt universe={universe} className="h-28" />
        <div className="flex flex-wrap gap-2 p-4">
          {UNIVERSES.map((u) => (
            <button type="button" key={u.id} className="chip" aria-pressed={u.id === universeId} onClick={() => setUniverseId(u.id)}>{u.shortName}</button>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="mb-2 block text-sm text-offwhite/80">First name</span>
        <input className="field text-lg" value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="e.g. Daniel" required />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm text-offwhite/80">Age range</legend>
        <div className="flex flex-wrap gap-2">
          {AGE_RANGES.map((a) => <button type="button" key={a} className="chip" aria-pressed={ageRange === a} onClick={() => setAgeRange(a)}>{a}</button>)}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm text-offwhite/80">What draws you in? <span className="text-offwhite/45">(up to 5)</span></legend>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((i) => <button type="button" key={i} className="chip" aria-pressed={interests.includes(i)} onClick={() => setInterests(toggle(interests, i, 5))}>{i}</button>)}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm text-offwhite/80">Three words that describe you <span className="text-offwhite/45">(optional)</span></legend>
        <div className="flex flex-wrap gap-2">
          {PERSONALITY_OPTIONS.map((p) => <button type="button" key={p} className="chip" aria-pressed={personality.includes(p)} onClick={() => setPersonality(toggle(personality, p, 3))}>{p}</button>)}
        </div>
      </fieldset>

      <div className="space-y-6 rounded-3xl border border-lavender/25 bg-gradient-to-b from-cosmic/15 to-transparent p-5 sm:p-7">
        <div>
          <p className="eyebrow">Make it personal</p>
          <p className="mt-2 text-sm text-offwhite/60">Optional, but these are what make your other life feel like yours.</p>
        </div>

        <fieldset>
          <legend className="mb-3 font-display text-2xl">If you could only choose one…</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CORE_DRIVES.map((d) => (
              <button type="button" key={d} aria-pressed={coreDrive === d} onClick={() => setCoreDrive(coreDrive === d ? undefined : d)}
                className="rounded-2xl border border-lavender/20 bg-midnight/40 p-4 text-left transition hover:border-lavender/60 aria-pressed:border-lavender aria-pressed:bg-cosmic/30 aria-pressed:shadow-[0_0_30px_-8px_rgba(183,161,237,0.8)]">
                <span aria-hidden className="block h-8 font-display text-3xl leading-8 text-lavender">{DRIVE_DETAILS[d].glyph}</span>
                <span className="mt-2 block font-display text-xl">{d}</span>
                <span className="block text-xs text-offwhite/55">{DRIVE_DETAILS[d].line}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <label className="block">
          <span className="mb-2 block font-display text-2xl">What is your greatest ambition?</span>
          <input className="field" value={ambition} onChange={(e) => setAmbition(e.target.value)} maxLength={160} placeholder="e.g. to build something that outlasts me" />
        </label>
        <label className="block">
          <span className="mb-2 block font-display text-2xl">What matters most to you?</span>
          <input className="field" value={motivation} onChange={(e) => setMotivation(e.target.value)} maxLength={160} placeholder="e.g. my family, my independence, telling the truth" />
        </label>
        <label className="block">
          <span className="mb-2 block font-display text-2xl">What is one path in life you never pursued?</span>
          <input className="field" value={roadNotTaken} onChange={(e) => setRoadNotTaken(e.target.value)} maxLength={160} placeholder="e.g. becoming a musician, moving overseas, studying medicine" />
          <span className="mt-2 block text-xs text-offwhite/45">Your other self might have taken it.</span>
        </label>
      </div>

      {!more ? (
        <button type="button" className="text-sm text-lavender hover:text-offwhite" onClick={() => setMore(true)}>+ Add your occupation{photoEnabled ? " or a photo" : ""} (optional)</button>
      ) : (
        <div className="space-y-6">
          <label className="block">
            <span className="mb-2 block text-sm text-offwhite/80">Occupation</span>
            <input className="field" value={occupation} onChange={(e) => setOccupation(e.target.value)} maxLength={60} placeholder="What you do in this life" />
          </label>
          {photoEnabled && <div className="glass rounded-2xl p-5">
            <p className="text-sm text-offwhite/80">Make your portrait look like you <span className="text-offwhite/45">(optional, premium)</span></p>
            <p className="mt-1 text-xs text-offwhite/50">Add a clear photo of your face and your anime portrait will be drawn to look like you. Used only for your portrait, stored privately, and deleted once it&apos;s made (or after 7 days). Never used to infer anything about you.</p>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-3 block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-cosmic file:px-4 file:py-2 file:text-white"
              onChange={async (e) => { const f = e.target.files?.[0]; setPhoto(f ? await downscale(f) : null); }} />
            {photo && (
              <div className="mt-4 flex items-start gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="Your photo preview" className="h-20 w-20 rounded-xl object-cover" />
                <label className="flex items-start gap-2 text-sm text-offwhite/80">
                  <input type="checkbox" checked={photoConsent} onChange={(e) => setPhotoConsent(e.target.checked)} className="mt-1 accent-[#7954BC]" />
                  I confirm this is a photo of me (or I have permission to use it) and I consent to it being processed to create a fictional portrait.
                </label>
              </div>
            )}
          </div>}
        </div>
      )}

      {/* Honeypot */}
      <input tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />

      {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}

      <div className="flex flex-col items-center gap-3 pt-2">
        <button className="btn-primary w-full text-lg sm:w-auto" disabled={!firstName.trim() || interests.length === 0}>Open the portal</button>
        <p className="text-xs text-offwhite/45 text-center">By continuing you agree to our <a href="/terms" className="underline">terms</a>. Everything generated is fiction.</p>
      </div>
    </form>
  );
}
