import Link from "next/link";
import type { Universe } from "@/lib/universes";

export function UniverseArt({ universe, className = "", glyphTop = false }: { universe: Universe; className?: string; glyphTop?: boolean }) {
  const [a, b] = universe.palette;
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `radial-gradient(120% 90% at 50% 10%, ${a} 0%, ${b} 50%, #080B14 100%)` }}
      aria-hidden
    >
      <div className="absolute inset-0 opacity-40" style={{ background: "repeating-linear-gradient(115deg, transparent 0 22px, rgba(255,255,255,.05) 22px 23px)" }} />
      <div className={`absolute inset-0 flex justify-center font-display text-7xl ${glyphTop ? "items-start pt-12 opacity-60" : "items-center"}`}><span className=" text-offwhite/70 drop-shadow-[0_0_30px_rgba(255,255,255,0.35)]">{universe.glyph}</span>
      </div>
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
