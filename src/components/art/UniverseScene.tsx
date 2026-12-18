import { useId } from "react";

/**
 * Illustrated, cinematic backdrops for each universe, drawn as SVG so they
 * stay sharp at any size and cost nothing to serve. Everything is
 * deterministic (no Math.random) so server and client render identically.
 */

function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

const W = 800;
const H = 500;

function Stars({ count, seed, maxY, opacity = 0.9 }: { count: number; seed: number; maxY: number; opacity?: number }) {
  const r = rng(seed);
  return (
    <g fill="#fff" opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const size = r() < 0.08 ? 1.8 : r() * 0.9 + 0.3;
        return <circle key={i} cx={r() * W} cy={r() * maxY} r={size} opacity={0.3 + r() * 0.7} />;
      })}
    </g>
  );
}

function Grain({ id }: { id: string }) {
  return (
    <>
      <filter id={`${id}-grain`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
    </>
  );
}

function Rome({ id }: { id: string }) {
  const r = rng(7);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d0b22" />
          <stop offset="0.45" stopColor="#6e1f2a" />
          <stop offset="0.75" stopColor="#c8582e" />
          <stop offset="1" stopColor="#f2a54a" />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#fff1c7" />
          <stop offset="0.35" stopColor="#ffc46b" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-arch`} width="26" height="34" patternUnits="userSpaceOnUse">
          <path d="M5 34 V16 a8 8 0 0 1 16 0 V34 Z" fill="#f2a54a" opacity="0.55" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <circle cx="560" cy="318" r="150" fill={`url(#${id}-sun)`} />
      <circle cx="560" cy="318" r="46" fill="#ffe3a6" opacity="0.95" />
      {/* clouds */}
      <g fill="#ffb27a" opacity="0.22">
        <ellipse cx="200" cy="170" rx="180" ry="10" />
        <ellipse cx="640" cy="215" rx="220" ry="8" />
        <ellipse cx="420" cy="120" rx="140" ry="6" />
      </g>
      {/* distant hills */}
      <path d="M0 360 C120 320 210 330 300 345 S520 310 640 335 S760 330 800 340 V500 H0 Z" fill="#5b1c24" opacity="0.85" />
      {/* colosseum */}
      <g>
        <path d="M150 400 V300 C260 282 420 282 520 296 L520 318 L548 322 L548 400 Z" fill="#2a0d17" />
        <rect x="160" y="304" width="360" height="94" fill={`url(#${id}-arch)`} />
        <g stroke="#2a0d17" strokeWidth="5">
          <line x1="150" y1="336" x2="548" y2="336" />
          <line x1="150" y1="370" x2="548" y2="370" />
        </g>
      </g>
      {/* aqueduct on the right */}
      <g fill="#24090f">
        <rect x="600" y="352" width="200" height="10" />
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M${604 + i * 30} 400 V372 a11 11 0 0 1 22 0 V400`} fill="none" stroke="#24090f" strokeWidth="8" />
        ))}
      </g>
      {/* birds */}
      <g stroke="#2a0d17" strokeWidth="2" fill="none" strokeLinecap="round">
        {Array.from({ length: 6 }, (_, i) => {
          const x = 380 + r() * 220; const y = 150 + r() * 80; const s = 5 + r() * 5;
          return <path key={i} d={`M${x} ${y} q${s} -${s} ${s * 2} 0 q${s} -${s} ${s * 2} 0`} />;
        })}
      </g>
      {/* ground and foreground columns */}
      <rect y="398" width={W} height="102" fill="#150509" />
      <g fill="#0d0306">
        {[40, 110].map((x) => (
          <g key={x}>
            <rect x={x - 6} y="190" width="52" height="14" />
            <rect x={x} y="204" width="40" height="230" />
            <rect x={x - 8} y="432" width="56" height="16" />
          </g>
        ))}
        <rect x="26" y="176" width="150" height="16" />
        {/* cypresses */}
        <path d="M700 470 C682 400 690 300 712 250 C734 300 742 400 724 470 Z" />
        <path d="M748 470 C734 410 740 340 758 300 C776 340 782 410 768 470 Z" />
      </g>
      <rect width={W} height={H} fill="#ffb066" opacity="0.06" />
    </>
  );
}

function Future({ id }: { id: string }) {
  const r = rng(21);
  const spires = Array.from({ length: 14 }, (_, i) => {
    const x = 20 + i * 56 + r() * 20;
    const w = 22 + r() * 26;
    const h = 120 + r() * 210;
    return { x, w, h };
  });
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#03040f" />
          <stop offset="0.6" stopColor="#170f45" />
          <stop offset="1" stopColor="#2c6f8f" />
        </linearGradient>
        <radialGradient id={`${id}-planet`} cx="0.35" cy="0.35">
          <stop offset="0" stopColor="#9fe6ff" />
          <stop offset="0.45" stopColor="#5a4bd1" />
          <stop offset="1" stopColor="#140b3d" />
        </radialGradient>
        <linearGradient id={`${id}-trail`} x1="0" x2="1">
          <stop offset="0" stopColor="#5ff2ff" stopOpacity="0" />
          <stop offset="1" stopColor="#c9fbff" />
        </linearGradient>
        <linearGradient id={`${id}-glow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3aa7c9" stopOpacity="0" />
          <stop offset="1" stopColor="#3aa7c9" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <Stars count={140} seed={3} maxY={330} />
      {/* ringed planet */}
      <g transform="rotate(-14 590 150)">
        <ellipse cx="590" cy="150" rx="200" ry="36" fill="none" stroke="#b7a1ed" strokeOpacity="0.35" strokeWidth="10" />
        <circle cx="590" cy="150" r="104" fill={`url(#${id}-planet)`} />
        <path d="M390 150 A200 36 0 0 0 790 150" fill="none" stroke="#d9ccff" strokeOpacity="0.7" strokeWidth="5" />
      </g>
      <circle cx="150" cy="90" r="16" fill="#cfd6ff" opacity="0.8" />
      {/* orbital tether */}
      <line x1="330" y1="0" x2="330" y2="420" stroke="#9ff3ff" strokeOpacity="0.35" strokeWidth="2" />
      {/* ship trails */}
      <g strokeLinecap="round">
        <line x1="40" y1="250" x2="300" y2="205" stroke={`url(#${id}-trail)`} strokeWidth="2.5" />
        <line x1="460" y1="300" x2="760" y2="265" stroke={`url(#${id}-trail)`} strokeWidth="1.6" />
      </g>
      <rect y="300" width={W} height="200" fill={`url(#${id}-glow)`} />
      {/* city */}
      <g>
        {spires.map((s, i) => (
          <g key={i}>
            <path d={`M${s.x} 500 V${500 - s.h} L${s.x + s.w / 2} ${500 - s.h - 30 - (i % 3) * 14} L${s.x + s.w} ${500 - s.h} V500 Z`} fill="#070a1f" />
            {Array.from({ length: Math.floor(s.h / 22) }, (_, j) => (
              <rect key={j} x={s.x + 5} y={500 - s.h + 12 + j * 22} width={s.w - 10} height="2" fill={j % 4 === 0 ? "#b7a1ed" : "#5ff2ff"} opacity={0.25 + ((i + j) % 3) * 0.2} />
            ))}
          </g>
        ))}
        <path d="M0 470 Q400 430 800 470 V500 H0 Z" fill="#04050f" />
      </g>
    </>
  );
}

function Parallel({ id }: { id: string }) {
  const r = rng(42);
  const buildings: { x: number; w: number; h: number }[] = [];
  let x = 0;
  while (x < W) { const w = 30 + r() * 60; buildings.push({ x, w, h: 50 + r() * 150 }); x += w + 4; }
  const skyline = (
    <g>
      {buildings.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={330 - b.h} width={b.w} height={b.h} fill="#0b1324" />
          {Array.from({ length: Math.floor(b.h / 16) }, (_, j) =>
            Array.from({ length: Math.floor(b.w / 12) }, (_, k) =>
              (i * 7 + j * 3 + k) % 5 === 0 ? <rect key={`${j}-${k}`} x={b.x + 4 + k * 12} y={330 - b.h + 8 + j * 16} width="5" height="7" fill="#ffc98a" opacity="0.8" /> : null,
            ),
          )}
        </g>
      ))}
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1626" />
          <stop offset="0.55" stopColor="#3a4f7c" />
          <stop offset="1" stopColor="#e7a48f" />
        </linearGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3a5e" />
          <stop offset="1" stopColor="#070b14" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <Stars count={50} seed={9} maxY={160} opacity={0.6} />
      {/* two moons: the tell that this is not our world */}
      <circle cx="610" cy="110" r="34" fill="#f6e7da" opacity="0.92" />
      <circle cx="680" cy="150" r="14" fill="#cfe3ff" opacity="0.75" />
      {skyline}
      <rect y="330" width={W} height="170" fill={`url(#${id}-water)`} />
      {/* the reflection is slightly out of step */}
      <g transform="translate(14 660) scale(1 -1)" opacity="0.38">{skyline}</g>
      <g opacity="0.55">
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={r() * 700} y={340 + i * 11} width={40 + r() * 160} height="1.5" fill="#ffd5b0" opacity={0.15 + r() * 0.3} />
        ))}
      </g>
      <rect x="0" y="388" width={W} height="3" fill="#ff5fd2" opacity="0.35" />
      <rect x="0" y="392" width={W} height="2" fill="#5ff2ff" opacity="0.35" />
      {/* a lone figure on the shore */}
      <g fill="#05070d">
        <circle cx="402" cy="318" r="5" />
        <path d="M396 330 q6 -8 12 0 l2 20 h-16 Z" />
      </g>
    </>
  );
}

function Dystopia({ id }: { id: string }) {
  const r = rng(99);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0407" />
          <stop offset="0.5" stopColor="#3e0b14" />
          <stop offset="1" stopColor="#a1222c" />
        </linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffe6e6" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffe6e6" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}-rain`} width="14" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
          <line x1="7" y1="0" x2="7" y2="16" stroke="#ffd0d0" strokeWidth="1" opacity="0.35" />
        </pattern>
        <pattern id={`${id}-grid`} width="12" height="14" patternUnits="userSpaceOnUse">
          <rect x="3" y="3" width="5" height="6" fill="#ff3b4e" opacity="0.28" />
        </pattern>
        <radialGradient id={`${id}-eye`}>
          <stop offset="0" stopColor="#ff6b7a" />
          <stop offset="0.5" stopColor="#ff2d45" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff2d45" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      {/* searchlights */}
      <g>
        <path d="M180 500 L60 0 L140 0 Z" fill={`url(#${id}-beam)`} />
        <path d="M640 500 L700 0 L790 0 Z" fill={`url(#${id}-beam)`} />
        <path d="M420 500 L300 0 L350 0 Z" fill={`url(#${id}-beam)`} opacity="0.6" />
      </g>
      {/* towers */}
      <g>
        {[[30, 220, 90], [140, 160, 70], [520, 190, 80], [610, 130, 110], [720, 240, 70]].map(([x, y, w], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={500 - y} fill="#0a0507" />
            <rect x={x} y={y} width={w} height={500 - y} fill={`url(#${id}-grid)`} />
          </g>
        ))}
        {/* the central Index tower */}
        <path d="M310 500 V150 L400 70 L490 150 V500 Z" fill="#070305" />
        <circle cx="400" cy="190" r="70" fill={`url(#${id}-eye)`} />
        <circle cx="400" cy="190" r="26" fill="none" stroke="#ff4d60" strokeWidth="3" />
        <circle cx="400" cy="190" r="9" fill="#ff8090" />
        <rect x="340" y="250" width="120" height="250" fill={`url(#${id}-grid)`} opacity="0.7" />
      </g>
      {/* drones */}
      <g fill="#ff4d60">
        {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={60 + r() * 680} cy={60 + r() * 140} r="2.2" opacity="0.85" />)}
      </g>
      <rect width={W} height={H} fill={`url(#${id}-rain)`} />
      <rect y="460" width={W} height="40" fill="#050203" />
    </>
  );
}

const SCENES: Record<string, (p: { id: string }) => React.ReactElement> = {
  "ancient-rome": Rome,
  "distant-future": Future,
  "parallel-present": Parallel,
  dystopia: Dystopia,
};

export function UniverseScene({ universeId, className = "", grain = true }: { universeId: string; className?: string; grain?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const Scene = SCENES[universeId] ?? Parallel;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden role="presentation">
      <Scene id={id} />
      {grain && (
        <>
          <defs><Grain id={id} /></defs>
          <rect width={W} height={H} filter={`url(#${id}-grain)`} opacity="0.07" />
        </>
      )}
    </svg>
  );
}
