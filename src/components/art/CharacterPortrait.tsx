import { useId } from "react";
import { UniverseScene } from "./UniverseScene";

export type Hair = "short" | "long" | "bun";

/**
 * A cinematic, faceless portrait of "another you": a rim-lit silhouette in
 * the dress of a universe, standing in front of that universe's scenery.
 * Faceless on purpose: anyone can imagine themselves in it.
 */

const BODY =
  "M40 500 C50 412 110 374 160 362 L170 330 C150 318 138 290 136 250 C130 175 160 130 200 130 C240 130 270 175 264 250 C262 290 250 318 230 330 L240 362 C290 374 350 412 360 500 Z";

const HAIR: Record<Hair, React.ReactNode> = {
  short: <path d="M132 238 C126 158 160 114 200 113 C244 114 276 158 268 238 C260 192 242 162 200 160 C160 162 142 192 132 238 Z" />,
  long: <path d="M130 250 C118 160 158 108 200 108 C242 108 282 160 270 250 C274 302 288 350 304 384 L262 374 C256 342 254 302 258 262 L142 262 C146 302 144 342 138 374 L96 384 C112 350 126 302 130 250 Z" />,
  bun: (
    <>
      <circle cx="200" cy="112" r="28" />
      <path d="M134 236 C128 160 160 122 200 121 C242 122 272 160 266 236 C258 194 240 168 200 166 C160 168 142 194 134 236 Z" />
    </>
  ),
};

const RIM: Record<string, [string, string]> = {
  "ancient-rome": ["#ffb35c", "#ff7a3d"],
  "distant-future": ["#5ff2ff", "#b7a1ed"],
  "parallel-present": ["#ffc0a8", "#7aa8ff"],
  dystopia: ["#ff3b4e", "#ff8a96"],
  "elder-realm": ["#7dffc4", "#ffd36b"],
  "victorian-london": ["#ffd98a", "#9fc7c9"],
  "age-of-pirates": ["#ffc161", "#5fd3d8"],
  "feudal-japan": ["#ff6b7a", "#ffc8d6"],
  "anime-realm": ["#ff7ac0", "#ffd36b"],
};

function Figure({ hair }: { hair: Hair }) {
  return (
    <>
      <path d={BODY} />
      {HAIR[hair]}
    </>
  );
}

function Laurel() {
  // Leaves follow the front arc of an ellipse around the head, pointing to the centre.
  const leaves = Array.from({ length: 8 }, (_, i) => i);
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side}>
          {leaves.map((i) => {
            const a = (i / 8) * (Math.PI / 2 - 0.12);
            const x = 200 + side * Math.cos(a) * 74;
            const y = 186 + Math.sin(a) * 16;
            const tilt = side * (-35 + (i / 8) * 25);
            return (
              <g key={i}>
                <ellipse cx={x} cy={y - 7} rx="10" ry="4.2" transform={`rotate(${tilt - side * 25} ${x} ${y - 7})`} fill="#c58f2e" stroke="#fbe3a0" strokeWidth="0.5" />
                <ellipse cx={x} cy={y + 6} rx="10" ry="4.2" transform={`rotate(${tilt + side * 25} ${x} ${y + 6})`} fill="#e9b956" stroke="#fbe3a0" strokeWidth="0.5" />
              </g>
            );
          })}
        </g>
      ))}
      <path d="M126 186 A74 16 0 0 0 274 186" fill="none" stroke="#a8761f" strokeWidth="2.5" />
    </g>
  );
}

function Accessories({ universeId, id }: { universeId: string; id: string }) {
  switch (universeId) {
    case "ancient-rome":
      return (
        <g>
          <path d="M66 476 C120 424 192 402 262 372 L302 392 C240 424 172 462 132 500 L76 500 Z" fill="#e9dcc4" opacity="0.92" />
          <g stroke="#b5a383" strokeWidth="2" fill="none" opacity="0.8">
            <path d="M104 470 C150 438 200 418 262 390" />
            <path d="M126 486 C172 452 226 430 282 402" />
          </g>
          <circle cx="258" cy="380" r="9" fill="#d9a441" stroke="#fbe3a0" strokeWidth="1.5" />
          <Laurel />
        </g>
      );
    case "distant-future":
      return (
        <g>
          <path d="M150 360 L164 312 L236 312 L250 360 L298 378 L102 378 Z" fill="#0e1530" stroke="#5ff2ff" strokeOpacity="0.55" strokeWidth="2" />
          <path d="M120 420 L200 392 L280 420" fill="none" stroke="#5ff2ff" strokeOpacity="0.4" strokeWidth="2" />
          <rect x="140" y="222" width="120" height="11" rx="5.5" fill="#7ff6ff" filter={`url(#${id}-glow)`} />
          <rect x="140" y="222" width="120" height="11" rx="5.5" fill="#d8fdff" opacity="0.85" />
          <path d="M92 212 A110 24 0 0 0 308 212" fill="none" stroke="#9ff3ff" strokeWidth="3" filter={`url(#${id}-glow)`} />
        </g>
      );
    case "parallel-present":
      return (
        <g fill="none" strokeWidth="3" strokeLinecap="round">
          <path d="M170 336 L196 420 L184 500" stroke="#2b3550" />
          <path d="M230 336 L204 420 L216 500" stroke="#2b3550" />
          <path d="M168 340 L150 372" stroke="#ffc0a8" strokeOpacity="0.5" />
          <path d="M232 340 L250 372" stroke="#7aa8ff" strokeOpacity="0.5" />
        </g>
      );
    case "dystopia":
      return (
        <g>
          <path d="M116 304 C104 190 150 112 200 106 C250 112 296 190 284 304 C292 342 302 364 314 376 L86 376 C98 364 108 342 116 304 Z M200 146 C166 150 150 190 152 246 C154 290 170 316 200 320 C230 316 246 290 248 246 C250 190 234 150 200 146 Z"
            fill="#0a0509" fillRule="evenodd" stroke="#ff3b4e" strokeOpacity="0.35" strokeWidth="2" />
          <rect x="160" y="262" width="80" height="34" rx="10" fill="#120709" stroke="#ff3b4e" strokeOpacity="0.5" />
          {Array.from({ length: 6 }, (_, i) => <line key={i} x1={170 + i * 12} y1="268" x2={170 + i * 12} y2="290" stroke="#ff3b4e" strokeOpacity="0.45" strokeWidth="2" />)}
          <rect x="226" y="414" width="74" height="10" rx="2" fill="#ff3b4e" filter={`url(#${id}-glow)`} />
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={230 + i * 7} y="416" width={i % 3 ? 2 : 4} height="6" fill="#2a0408" />)}
        </g>
      );
    case "elder-realm":
      return (
        <g>
          <path d="M60 500 C80 420 130 380 170 366 L200 392 L230 366 C270 380 320 420 340 500 Z" fill="#0f2a22" opacity="0.92" />
          <path d="M170 366 L200 392 L230 366" fill="none" stroke="#ffd36b" strokeWidth="3" />
          <circle cx="200" cy="398" r="9" fill="#2f9e6b" stroke="#ffd36b" strokeWidth="2.5" />
          <path d="M140 196 L150 168 L168 188 L184 160 L200 184 L216 160 L232 188 L250 168 L260 196 C228 186 172 186 140 196 Z" fill="#ffd36b" stroke="#fff2c4" strokeWidth="1" />
          <circle cx="200" cy="182" r="5" fill="#7dffc4" filter={`url(#${id}-glow)`} />
          <circle cx="200" cy="182" r="3.5" fill="#c9ffe6" />
        </g>
      );
    case "victorian-london":
      return (
        <g>
          <path d="M40 500 C50 420 110 376 160 364 L200 470 L240 364 C290 376 350 420 360 500 Z" fill="#141c20" stroke="#9fc7c9" strokeOpacity="0.25" strokeWidth="2" />
          <path d="M164 354 L200 372 L236 354 L230 380 L200 392 L170 380 Z" fill="#e9e2d2" />
          <path d="M190 380 L200 420 L210 380 Z" fill="#7a2232" />
          <path d="M226 432 C240 444 262 444 270 430" fill="none" stroke="#e1b65a" strokeWidth="2" />
          <circle cx="272" cy="428" r="5" fill="#e1b65a" />
          <rect x="146" y="60" width="108" height="92" rx="6" fill="#0a0e10" stroke="#9fc7c9" strokeOpacity="0.35" strokeWidth="2" />
          <rect x="146" y="132" width="108" height="12" fill="#3a2a1a" />
          <ellipse cx="200" cy="152" rx="86" ry="12" fill="#0a0e10" stroke="#9fc7c9" strokeOpacity="0.35" strokeWidth="2" />
        </g>
      );
    case "age-of-pirates":
      return (
        <g>
          <path d="M40 500 C50 420 110 376 160 364 L186 440 L200 500 Z M360 500 C350 420 290 376 240 364 L214 440 L200 500 Z" fill="#3a1d12" stroke="#ffc161" strokeOpacity="0.35" strokeWidth="2" />
          {[400, 428, 456].map((y) => <circle key={y} cx="232" cy={y} r="4" fill="#e1b65a" />)}
          <path d="M166 366 L200 420 L234 366" fill="none" stroke="#efe6d2" strokeWidth="6" />
          <path d="M92 150 C120 126 160 136 200 124 C240 136 280 126 308 150 C290 162 272 160 262 150 C240 176 160 176 138 150 C128 160 110 162 92 150 Z" fill="#0d0a08" stroke="#ffc161" strokeOpacity="0.5" strokeWidth="2" />
          <path d="M140 150 C150 110 250 110 260 150 C230 140 170 140 140 150 Z" fill="#0d0a08" />
          <path d="M120 152 C160 164 240 164 280 152" fill="none" stroke="#e1b65a" strokeWidth="2" />
        </g>
      );
    case "feudal-japan":
      return (
        <g>
          <path d="M40 500 C50 420 110 376 160 364 L200 440 L240 364 C290 376 350 420 360 500 Z" fill="#1b1e3d" />
          <path d="M160 364 L218 470" stroke="#f4eef2" strokeWidth="7" fill="none" />
          <path d="M240 364 L190 450" stroke="#d1495b" strokeWidth="7" fill="none" />
          <rect x="92" y="456" width="216" height="26" fill="#d1495b" />
          <rect x="92" y="464" width="216" height="5" fill="#ffd36b" opacity="0.8" />
          <g fill="#ffb7c9">
            {[[86, 400], [104, 430], [300, 410], [318, 440], [120, 478]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="5" opacity="0.8" />)}
          </g>
          <path d="M236 128 L270 96" stroke="#ffd36b" strokeWidth="3" />
          <circle cx="272" cy="94" r="6" fill="#d1495b" stroke="#ffd36b" strokeWidth="1.5" />
        </g>
      );
    case "anime-realm":
      return (
        <g>
          <path d="M40 500 C50 420 110 376 160 364 L200 430 L240 364 C290 376 350 420 360 500 Z" fill="#241446" stroke="#ff7ac0" strokeOpacity="0.4" strokeWidth="2" />
          <path d="M150 372 C190 392 230 392 268 370 C300 380 330 360 352 330 C330 372 296 396 262 404 C226 414 178 410 150 392 Z" fill="#ff5fa2" />
          <path d="M268 370 C300 380 330 360 352 330" stroke="#ffd36b" strokeWidth="2" fill="none" />
          <g stroke="#ffd36b" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round">
            <path d="M96 300 L70 280" /><path d="M92 250 L62 244" /><path d="M304 300 L330 280" /><path d="M308 250 L338 244" />
          </g>
          <g fill="#ffb7d4">
            {[[84, 420], [316, 410], [110, 470], [300, 468]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy} rx="5" ry="2.6" opacity="0.85" />)}
          </g>
        </g>
      );
    default:
      return null;
  }
}

export function CharacterPortrait({ universeId, hair = "short", className = "" }: { universeId: string; hair?: Hair; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [rimA, rimB] = RIM[universeId] ?? RIM["parallel-present"];
  return (
    <div className={`relative overflow-hidden bg-midnight ${className}`} aria-hidden>
      <UniverseScene universeId={universeId} className="absolute inset-0 h-full w-full scale-110 blur-[1.5px]" />
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_45%,transparent,rgba(8,11,20,0.75))]" />
      <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#151a2b" />
            <stop offset="1" stopColor="#05060b" />
          </linearGradient>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={rimB} stopOpacity="0.55" />
            <stop offset="0.45" stopColor={rimB} stopOpacity="0" />
            <stop offset="0.6" stopColor={rimA} stopOpacity="0" />
            <stop offset="1" stopColor={rimA} />
          </linearGradient>
          <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        {universeId === "distant-future" && (
          <ellipse cx="200" cy="212" rx="108" ry="24" fill="none" stroke="#9ff3ff" strokeOpacity="0.6" strokeWidth="3" filter={`url(#${id}-glow)`} />
        )}
        {universeId === "parallel-present" && (
          <g fill="none" strokeWidth="3" opacity="0.4">
            <g transform="translate(-16 0)" stroke="#ff5fd2"><Figure hair={hair} /></g>
            <g transform="translate(16 0)" stroke="#5ff2ff"><Figure hair={hair} /></g>
          </g>
        )}
        {/* soft glow, then the crisp rim, then the figure itself */}
        <g fill="none" stroke={`url(#${id}-rim)`} strokeWidth="14" filter={`url(#${id}-glow)`} opacity="0.9"><Figure hair={hair} /></g>
        <g fill="none" stroke={`url(#${id}-rim)`} strokeWidth="5"><Figure hair={hair} /></g>
        <g fill={`url(#${id}-fill)`}><Figure hair={hair} /></g>
        <Accessories universeId={universeId} id={id} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-midnight/90 to-transparent" />
    </div>
  );
}
