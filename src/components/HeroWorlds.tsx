"use client";

import Link from "next/link";
import { track } from "@/components/Analytics";

/** Tappable world strip on the homepage: one tap takes you straight into the questions for that world. */
export function HeroWorlds({ worlds }: { worlds: { id: string; name: string }[] }) {
  return (
    <div className="mt-8">
      <p className="text-xs uppercase tracking-[0.25em] text-offwhite/50">Or tap a world to begin</p>
      <div className="-mx-5 mt-3 flex snap-x gap-3 overflow-x-auto px-5 pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
        {worlds.map((w) => (
          <Link
            key={w.id}
            href={`/create?universe=${w.id}`}
            onClick={() => track("landing_cta", { target: "world", universeId: w.id })}
            className="group relative w-[30%] min-w-[104px] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 lg:w-auto lg:min-w-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/home/${w.id}.jpg`} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover lg:aspect-[4/3] transition duration-500 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-2.5 text-left text-xs font-medium leading-tight text-offwhite">{w.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** Main call to action, tracked so the funnel shows homepage → questions. */
export function HeroCta() {
  return (
    <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
      <Link href="/create" onClick={() => track("landing_cta", { target: "create" })} className="btn-primary w-full whitespace-nowrap text-lg sm:w-auto">
        Meet yours — free, 60 seconds
      </Link>
      <Link href="/universes?surprise=1" onClick={() => track("landing_cta", { target: "surprise" })} className="btn-ghost w-full whitespace-nowrap text-lg sm:w-auto">
        ✦ Let the universe choose
      </Link>
    </div>
  );
}
