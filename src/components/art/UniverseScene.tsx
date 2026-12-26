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

function Realm({ id }: { id: string }) {
  const r = rng(77);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060818" />
          <stop offset="0.5" stopColor="#1a1440" />
          <stop offset="0.85" stopColor="#1f5a52" />
          <stop offset="1" stopColor="#5fbf8f" />
        </linearGradient>
        <linearGradient id={`${id}-aurora`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5fffb0" stopOpacity="0" />
          <stop offset="0.5" stopColor="#7dffc4" stopOpacity="0.45" />
          <stop offset="1" stopColor="#b7a1ed" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-moon`}>
          <stop offset="0" stopColor="#fff6da" />
          <stop offset="0.6" stopColor="#ffe9a8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <Stars count={120} seed={11} maxY={300} />
      <path d="M-20 140 C160 60 300 200 470 110 S740 90 820 150 L820 190 C700 140 600 230 440 170 S140 130 -20 200 Z" fill={`url(#${id}-aurora)`} />
      <circle cx="170" cy="110" r="90" fill={`url(#${id}-moon)`} />
      <circle cx="170" cy="110" r="34" fill="#fff3cf" />
      {/* dragon */}
      <g fill="#05060f" transform="translate(560 120) rotate(-8)">
        <path d="M0 20 C30 8 60 10 90 18 C110 24 130 20 150 12 C130 28 110 34 88 32 C60 30 30 30 0 20 Z" />
        <path d="M60 18 C70 -30 110 -60 150 -70 C130 -40 120 -10 96 18 Z" />
        <path d="M50 22 C40 -20 10 -46 -30 -56 C-10 -26 0 0 28 22 Z" />
        <path d="M0 20 C-14 16 -26 20 -34 26 L-20 24 Z" />
      </g>
      {/* mountains */}
      <path d="M0 360 L90 250 L160 320 L250 210 L340 330 L430 260 L520 340 L640 230 L730 310 L800 270 V500 H0 Z" fill="#0b1426" />
      <path d="M250 210 L272 238 L258 236 L246 250 L236 228 Z M640 230 L662 258 L648 256 L636 268 L624 250 Z" fill="#cfe9ff" opacity="0.5" />
      {/* castle on the cliff */}
      <g fill="#04060d">
        <path d="M430 400 L450 300 L610 300 L640 400 Z" />
        <rect x="470" y="220" width="34" height="90" />
        <rect x="540" y="190" width="40" height="120" />
        <rect x="505" y="250" width="35" height="60" />
        <path d="M466 222 L487 186 L508 222 Z M536 192 L560 146 L584 192 Z M502 252 L522 226 L543 252 Z" />
        {Array.from({ length: 6 }, (_, i) => <rect key={i} x={452 + i * 26} y="292" width="12" height="10" />)}
      </g>
      <g fill="#ffd36b">
        {[[484, 250], [556, 214], [562, 250], [520, 274], [488, 280]].map(([x, y], i) => <rect key={i} x={x} y={y} width="5" height="9" opacity={0.7 + r() * 0.3} />)}
      </g>
      <path d="M0 420 C150 400 260 430 420 410 S700 400 800 420 V500 H0 Z" fill="#03040a" />
      {/* drifting embers */}
      <g fill="#7dffc4">
        {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={r() * W} cy={300 + r() * 180} r={0.8 + r() * 1.6} opacity={0.3 + r() * 0.6} />)}
      </g>
    </>
  );
}

function London({ id }: { id: string }) {
  const r = rng(1888);
  const roofs: { x: number; w: number; h: number }[] = [];
  let x = 0;
  while (x < W) { const w = 40 + r() * 50; roofs.push({ x, w, h: 60 + r() * 70 }); x += w; }
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1419" />
          <stop offset="0.55" stopColor="#2c3e44" />
          <stop offset="1" stopColor="#c9a25a" />
        </linearGradient>
        <linearGradient id={`${id}-fog`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8cfb4" stopOpacity="0" />
          <stop offset="1" stopColor="#d8cfb4" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <circle cx="610" cy="120" r="40" fill="#e9dcc0" opacity="0.35" />
      {/* clock tower and dome */}
      <g fill="#141b1f">
        <rect x="140" y="110" width="56" height="300" />
        <path d="M134 112 L168 40 L202 112 Z" />
        <rect x="160" y="20" width="16" height="30" />
        <path d="M420 300 C420 220 540 220 540 300 Z" />
        <rect x="474" y="196" width="12" height="40" />
        <rect x="410" y="296" width="140" height="120" />
      </g>
      <circle cx="168" cy="150" r="18" fill="#f3d58a" opacity="0.85" />
      <g stroke="#141b1f" strokeWidth="2.5"><line x1="168" y1="150" x2="168" y2="138" /><line x1="168" y1="150" x2="177" y2="152" /></g>
      {/* chimneys and roofs */}
      <g fill="#0a0f12">
        {roofs.map((b, i) => (
          <g key={i}>
            <path d={`M${b.x} 500 V${420 - b.h} L${b.x + b.w / 2} ${400 - b.h} L${b.x + b.w} ${420 - b.h} V500 Z`} />
            {i % 2 === 0 && <rect x={b.x + b.w * 0.65} y={395 - b.h} width="9" height="26" />}
            {Array.from({ length: 3 }, (_, j) => (i + j) % 3 === 0 ? <rect key={j} x={b.x + 8 + j * 14} y={440 - b.h + 16} width="6" height="9" fill="#ffc96b" opacity="0.75" /> : null)}
          </g>
        ))}
      </g>
      {/* smoke */}
      <g fill="#c8c0aa" opacity="0.18">
        {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={80 + i * 130} cy={260 - (i % 2) * 30} rx="70" ry="16" />)}
      </g>
      <rect y="260" width={W} height="240" fill={`url(#${id}-fog)`} />
      {/* gas lamps */}
      {[90, 700].map((lx) => (
        <g key={lx}>
          <circle cx={lx} cy="372" r="46" fill={`url(#${id}-lamp)`} />
          <rect x={lx - 3} y="378" width="6" height="122" fill="#050708" />
          <path d={`M${lx - 10} 362 h20 l-4 18 h-12 Z`} fill="#ffd98a" />
        </g>
      ))}
      <rect y="470" width={W} height="30" fill="#050708" />
    </>
  );
}

function Pirates({ id }: { id: string }) {
  const r = rng(1718);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14213d" />
          <stop offset="0.45" stopColor="#7a3b52" />
          <stop offset="0.7" stopColor="#e0913a" />
          <stop offset="0.78" stopColor="#ffd27a" />
        </linearGradient>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d6f7a" />
          <stop offset="1" stopColor="#051c24" />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#fff1c2" />
          <stop offset="0.4" stopColor="#ffc161" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <circle cx="400" cy="330" r="160" fill={`url(#${id}-sun)`} />
      <circle cx="400" cy="335" r="48" fill="#ffe7a8" />
      <g fill="#ffb27a" opacity="0.25">
        <ellipse cx="180" cy="200" rx="170" ry="9" /><ellipse cx="620" cy="160" rx="200" ry="10" /><ellipse cx="460" cy="250" rx="120" ry="6" />
      </g>
      <rect y="340" width={W} height="160" fill={`url(#${id}-sea)`} />
      <g fill="#ffe0a0">
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x={400 - (20 + r() * 90)} y={346 + i * 9} width={40 + r() * 180} height="2" opacity={0.25 + r() * 0.4} />)}
      </g>
      {/* island with palms */}
      <g fill="#071a20">
        <path d="M0 352 C40 320 120 318 190 344 L190 352 Z" />
        <path d="M80 330 C84 290 92 262 104 240" stroke="#071a20" strokeWidth="5" fill="none" />
        <path d="M104 240 C80 236 64 244 54 256 C74 248 90 248 104 244 C96 226 82 218 66 216 C84 228 94 236 104 240 C118 222 136 218 152 222 C134 228 120 236 104 242 C124 240 142 250 150 262 C130 252 118 248 104 244 Z" />
      </g>
      {/* galleon */}
      <g fill="#050f14" transform="translate(520 210)">
        <path d="M0 120 L190 120 L170 150 L22 150 Z" />
        <path d="M150 120 L150 96 L196 96 L190 120 Z" />
        <rect x="58" y="0" width="5" height="122" /><rect x="118" y="14" width="5" height="108" />
        <path d="M20 22 C40 30 80 30 100 22 L100 66 C80 72 40 72 20 66 Z" />
        <path d="M26 72 C44 80 78 80 96 72 L96 108 C78 112 44 112 26 108 Z" />
        <path d="M90 32 C104 38 134 38 150 32 L150 72 C134 78 104 78 90 72 Z" />
        <path d="M94 80 C108 86 132 86 146 80 L146 110 C132 114 108 114 94 110 Z" />
        <path d="M63 0 L84 6 L63 12 Z" fill="#c2233c" />
        <path d="M0 120 L-36 96" stroke="#050f14" strokeWidth="3" />
      </g>
      {/* birds */}
      <g stroke="#2a1020" strokeWidth="2" fill="none" strokeLinecap="round">
        {Array.from({ length: 5 }, (_, i) => {
          const bx = 200 + r() * 260; const by = 120 + r() * 80; const sz = 5 + r() * 5;
          return <path key={i} d={`M${bx} ${by} q${sz} -${sz} ${sz * 2} 0 q${sz} -${sz} ${sz * 2} 0`} />;
        })}
      </g>
      <path d="M0 470 C120 455 220 480 400 465 S680 455 800 470 V500 H0 Z" fill="#031015" />
    </>
  );
}

function Japan({ id }: { id: string }) {
  const r = rng(1603);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14152e" />
          <stop offset="0.55" stopColor="#5b2a4a" />
          <stop offset="1" stopColor="#f0a07a" />
        </linearGradient>
        <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6d6c8" stopOpacity="0" />
          <stop offset="1" stopColor="#f6d6c8" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <circle cx="560" cy="170" r="70" fill="#e8434f" opacity="0.92" />
      {/* mountain */}
      <path d="M120 380 L330 160 C340 150 350 150 360 160 L590 380 Z" fill="#2a2347" />
      <path d="M300 192 L330 160 C340 150 350 150 360 160 L392 194 L372 188 L356 204 L340 186 L322 202 Z" fill="#f4eef2" opacity="0.85" />
      <rect y="300" width={W} height="200" fill={`url(#${id}-mist)`} />
      {/* castle */}
      <g fill="#0b0a1a" transform="translate(600 240)">
        <rect x="10" y="110" width="150" height="40" />
        <path d="M-6 112 L176 112 L150 96 L20 96 Z" />
        <rect x="30" y="66" width="110" height="32" />
        <path d="M14 68 L156 68 L134 52 L36 52 Z" />
        <rect x="50" y="28" width="70" height="26" />
        <path d="M36 30 L134 30 L114 14 L56 14 Z" />
        <path d="M76 14 L85 0 L94 14 Z" />
      </g>
      {/* torii */}
      <g fill="#a81f2e">
        <rect x="90" y="290" width="12" height="150" /><rect x="190" y="290" width="12" height="150" />
        <path d="M64 276 C100 284 192 284 228 276 L224 290 L68 290 Z" fill="#0b0a1a" />
        <rect x="76" y="300" width="140" height="10" />
      </g>
      {/* cherry branch */}
      <g>
        <path d="M800 40 C720 60 680 90 640 70 M700 64 C690 40 670 30 650 32" stroke="#14101f" strokeWidth="6" fill="none" strokeLinecap="round" />
        <g fill="#ffb7c9">
          {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={640 + r() * 160} cy={20 + r() * 70} r={2.5 + r() * 3} opacity={0.6 + r() * 0.4} />)}
        </g>
      </g>
      <g fill="#ffc8d6">
        {Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={r() * W} cy={120 + r() * 340} rx="3" ry="1.6" transform={`rotate(${r() * 180})`} opacity={0.4 + r() * 0.5} />)}
      </g>
      <path d="M0 440 C140 425 300 450 460 436 S720 430 800 444 V500 H0 Z" fill="#07060f" />
    </>
  );
}

function Anime({ id }: { id: string }) {
  const r = rng(2025);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1450" />
          <stop offset="0.5" stopColor="#8a3c8f" />
          <stop offset="1" stopColor="#ffb38a" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.6" stopColor="#ffc46b" />
          <stop offset="1" stopColor="#ff7aa8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      {/* speed lines radiating from the sun */}
      <g stroke="#fff2d6" strokeOpacity="0.16" strokeWidth="3">
        {Array.from({ length: 36 }, (_, i) => {
          const a = (i / 36) * Math.PI * 2;
          return <line key={i} x1={400 + Math.cos(a) * 110} y1={250 + Math.sin(a) * 110} x2={400 + Math.cos(a) * 700} y2={250 + Math.sin(a) * 700} />;
        })}
      </g>
      <circle cx="400" cy="250" r="150" fill={`url(#${id}-sun)`} />
      <circle cx="400" cy="250" r="78" fill="#fff0c8" opacity="0.9" />
      {/* floating islands */}
      <g fill="#2a1747">
        <path d="M70 190 C110 176 170 178 200 192 C186 214 160 236 134 244 C112 232 86 212 70 190 Z" />
        <path d="M610 140 C650 128 718 130 748 146 C734 168 704 188 680 194 C656 182 626 162 610 140 Z" />
        <path d="M560 300 C584 292 620 293 638 302 C628 316 612 326 598 330 C584 322 570 312 560 300 Z" opacity="0.8" />
      </g>
      <g fill="#3b2160">
        <rect x="120" y="160" width="6" height="32" /><path d="M108 164 L123 140 L138 164 Z" />
        <rect x="680" y="112" width="6" height="34" /><path d="M668 116 L683 92 L698 116 Z" />
      </g>
      {/* skyline with a pagoda and a tower */}
      <g fill="#120a26">
        <path d="M0 420 L0 370 L40 370 L40 340 L70 340 L70 380 L110 380 L110 330 L150 330 L150 390 L200 390 L200 360 L230 360 L230 400 L800 400 L800 420 Z" />
        <g transform="translate(520 300)">
          <rect x="30" y="70" width="60" height="40" />
          <path d="M10 72 L110 72 L92 60 L28 60 Z" /><rect x="40" y="36" width="40" height="26" />
          <path d="M24 38 L96 38 L82 26 L38 26 Z" /><path d="M56 26 L60 6 L64 26 Z" />
        </g>
        <rect x="660" y="250" width="16" height="150" /><path d="M652 250 L668 196 L684 250 Z" />
      </g>
      <g fill="#ffb7d4">
        {Array.from({ length: 30 }, (_, i) => <ellipse key={i} cx={r() * W} cy={60 + r() * 380} rx="3.2" ry="1.7" transform={`rotate(${r() * 180})`} opacity={0.45 + r() * 0.5} />)}
      </g>
      <path d="M0 440 C160 426 320 452 480 438 S720 430 800 444 V500 H0 Z" fill="#0b0618" />
    </>
  );
}

const SCENES: Record<string, (p: { id: string }) => React.ReactElement> = {
  "ancient-rome": Rome,
  "distant-future": Future,
  "parallel-present": Parallel,
  dystopia: Dystopia,
  "elder-realm": Realm,
  "victorian-london": London,
  "age-of-pirates": Pirates,
  "feudal-japan": Japan,
  "anime-realm": Anime,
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
