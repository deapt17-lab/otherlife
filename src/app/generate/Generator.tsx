"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { syncIdentity, track } from "@/components/Analytics";
import { Portal } from "@/components/Portal";

const PENDING_KEY = "otherlife:pending";
const LINES = [
  "Locating the point where your paths diverged…",
  "Tuning to another century…",
  "Reading the threads of a life not lived…",
  "Assembling memories that never happened…",
  "Your other self is turning around…",
];
const MIN_MS = 4500;

export function Generator() {
  const router = useRouter();
  const [line, setLine] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setLine((l) => (l + 1) % LINES.length), 2200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) { router.replace("/universes"); return; }
    const t0 = Date.now();
    (async () => {
      try {
        const res = await fetch("/api/lives", { method: "POST", headers: { "Content-Type": "application/json" }, body: raw });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message ?? "Something went wrong");
        sessionStorage.removeItem(PENDING_KEY);
        await syncIdentity(); // the first generation creates the owner cookie
        track("life_generated", { ms: Date.now() - t0 });
        await new Promise((r) => setTimeout(r, Math.max(0, MIN_MS - (Date.now() - t0))));
        router.replace(`/life/${json.id}?new=1`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      }
    })();
  }, [router]);

  return (
    <section className="mx-auto flex min-h-[78vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <Portal fast={!error} className="w-[min(78vw,380px)]" />
      {!error ? (
        <>
          <p className="eyebrow mt-10">Crossing over</p>
          <p key={line} className="reveal mt-4 font-display text-2xl sm:text-3xl">{LINES[line]}</p>
        </>
      ) : (
        <div className="mt-10">
          <p className="font-display text-3xl">The portal flickered.</p>
          <p className="mt-3 text-offwhite/70">{error}</p>
          <div className="mt-8 flex justify-center gap-3">
            <button className="btn-primary" onClick={() => { started.current = false; setError(null); location.reload(); }}>Try again</button>
            <Link href="/create" className="btn-ghost">Edit answers</Link>
          </div>
        </div>
      )}
    </section>
  );
}
