import Link from "next/link";
import type { Universe } from "@/lib/universes";
import { UniverseScene } from "./art/UniverseScene";

export function UniverseArt({ universe, className = "" }: { universe: Universe; className?: string; glyphTop?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-midnight ${className}`} aria-hidden>
      <UniverseScene universeId={universe.id} className="absolute inset-0 h-full w-full transition-transform duration-[1.6s] ease-out group-hover:scale-105" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-midnight to-transparent" />
    </div>
  );
}

export function UniverseCard({ universe, href }: { universe: Universe; href?: string }) {
  return (
    <Link
      href={href ?? `/create?universe=${universe.id}`}
      className="group glass block overflow-hidden rounded-3xl transition hover:-translate-y-1 hover:border-lavender/50 hover:shadow-[0_20px_60px_-20px_rgba(121,84,188,0.7)]"
    >
      <UniverseArt universe={universe} className="h-44" />
      <div className="p-6">
        <p className="eyebrow">{universe.era}</p>
        <h3 className="mt-2 font-display text-3xl">{universe.name}</h3>
        <p className="mt-2 text-offwhite/70">{universe.tagline}</p>
        <p className="mt-5 text-sm text-lavender group-hover:text-offwhite transition">Enter this world →</p>
      </div>
    </Link>
  );
}
