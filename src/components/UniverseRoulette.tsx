"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { UNIVERSES } from "@/lib/universes";
import { UniverseScene } from "./art/UniverseScene";

function randomIndex(n: number) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
}

/**
 * "Let the universe choose": spins through the worlds like a slot machine,
 * lands on one at random and sends the visitor straight to the questionnaire.
 */
export function UniverseRoulette({ universeIds, autoStart = false }: { universeIds: string[]; autoStart?: boolean }) {
  const router = useRouter();
  const idsKey = universeIds.join(",");
  const worlds = useMemo(() => UNIVERSES.filter((u) => idsKey.split(",").includes(u.id)), [idsKey]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"idle" | "spinning" | "chosen">("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const autoStarted = useRef(false);

  const spin = useCallback(() => {
    if (worlds.length === 0) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = randomIndex(worlds.length);
    const steps = reduced ? 1 : worlds.length * 3 + target + 1;
    setPhase("spinning");
    track("universe_surprise_started");
    let elapsed = 0;
    for (let i = 1; i <= steps; i++) {
      // Ease out: each step a little slower than the last.
      elapsed += reduced ? 200 : 60 + Math.pow(i / steps, 3) * 420;
      timers.current.push(setTimeout(() => setIndex((target - (steps - i) + worlds.length * 100) % worlds.length), elapsed));
    }
    timers.current.push(setTimeout(() => {
      setPhase("chosen");
      track("universe_surprise_chosen", { universeId: worlds[target].id });
    }, elapsed + 50));
    timers.current.push(setTimeout(() => router.push(`/create?universe=${worlds[target].id}&surprise=1`), elapsed + 1400));
  }, [worlds, router]);

  // Spin once on arrival from a "Let the universe choose" link. The ref keeps
  // re-renders during the spin from starting it over.
  useEffect(() => {
    if (!autoStart || autoStarted.current) return;
    autoStarted.current = true;
    let fired = false;
    const t = setTimeout(() => { fired = true; spin(); }, 400);
    // Only allow a retry if the spin never began (e.g. React dev double-mount).
    return () => { clearTimeout(t); if (!fired) autoStarted.current = false; };
  }, [autoStart, spin]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const current = worlds[index];
  if (!current) return null;

  return (
    <div className="glass relative overflow-hidden rounded-3xl">
      <div className="relative h-56 sm:h-64">
        {phase === "idle" ? (
          <div className="absolute inset-0 grid grid-cols-4">
            {worlds.map((w) => <UniverseScene key={w.id} universeId={w.id} grain={false} className="h-full w-full opacity-60" />)}
          </div>
        ) : (
          <UniverseScene key={current.id} universeId={current.id} className="absolute inset-0 h-full w-full" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-center" aria-live="polite">
          {phase === "idle" && <p className="font-display text-3xl sm:text-4xl">Can’t decide? Don’t.</p>}
          {phase === "spinning" && <p className="font-display text-3xl sm:text-4xl text-offwhite/80">{current.name}</p>}
          {phase === "chosen" && (
            <div className="reveal">
              <p className="eyebrow">The universe has chosen</p>
              <p className="mt-1 font-display text-4xl sm:text-5xl">{current.name}</p>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col items-center gap-2 p-5">
        <button type="button" className="btn-primary w-full text-lg sm:w-auto" onClick={spin} disabled={phase !== "idle"}>
          {phase === "idle" ? "✦ Let the universe choose" : phase === "spinning" ? "The portal is turning…" : "Opening…"}
        </button>
        <p className="text-xs text-offwhite/45">One tap. A random reality. No take-backs.</p>
      </div>
    </div>
  );
}
