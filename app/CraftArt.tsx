import type { Craft } from "@/lib/families";

// A small round illustration for each family's craft.
export default function CraftArt({ craft, className = "" }: { craft: Craft; className?: string }) {
  return (
    <svg className={`craft-art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id={`ca-bg-${craft}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={craft === "honey" ? "#fbe3b0" : craft === "sadu" ? "#f6e3dc" : "#f8e6c8"} />
          <stop offset="1" stopColor={craft === "honey" ? "#f2c66d" : craft === "sadu" ? "#e9b9a6" : "#ecc48a"} />
        </linearGradient>
        <clipPath id={`ca-clip-${craft}`}><circle cx="100" cy="100" r="100" /></clipPath>
      </defs>
      <g clipPath={`url(#ca-clip-${craft})`}>
      <circle cx="100" cy="100" r="100" fill={`url(#ca-bg-${craft})`} />
      <path d="M0 150 C 50 130 90 138 120 146 C 150 154 175 142 200 140 V200 H0 Z" fill="#e0a560" opacity=".7" />
      {craft === "dates" && (
        <g>
          <path d="M100 160 C 96 120 104 90 100 62" stroke="#6b4a2b" strokeWidth="8" fill="none" strokeLinecap="round" />
          <g fill="#2f6b4f">
            <path d="M100 62 C 70 50 45 62 32 84 C 55 70 78 66 100 66 Z" /><path d="M100 62 C 130 48 156 60 168 82 C 146 68 122 66 100 66 Z" />
            <path d="M100 62 C 84 36 58 28 44 36 C 66 40 86 48 100 64 Z" /><path d="M100 62 C 116 36 142 28 156 36 C 134 40 114 48 100 64 Z" />
          </g>
          <g fill="#9a4a24">{[[90, 78], [98, 82], [106, 78], [94, 88], [102, 90], [110, 86], [98, 96]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5" ry="7" />)}</g>
        </g>
      )}
      {craft === "paste" && (
        <g>
          <ellipse cx="100" cy="150" rx="54" ry="10" fill="#c4722d" opacity=".5" />
          <path d="M62 92 h76 l-6 56 a10 10 0 0 1 -10 8 h-44 a10 10 0 0 1 -10 -8 z" fill="#7a3f1d" />
          <rect x="58" y="84" width="84" height="12" rx="6" fill="#5a2e14" />
          <path d="M70 104 h60" stroke="#e9b949" strokeWidth="3" />
          <path d="M84 84 c0 -12 8 -18 16 -18 s16 6 16 18" stroke="#b3262e" strokeWidth="4" fill="none" />
          <path d="M120 70 c10 -20 26 -24 34 -18 c-6 2 -12 10 -14 18" fill="#9a4a24" />
        </g>
      )}
      {craft === "sadu" && (
        <g>
          <rect x="40" y="58" width="120" height="96" rx="4" fill="#1a1312" />
          <rect x="40" y="58" width="120" height="14" fill="#b3262e" /><rect x="40" y="140" width="120" height="14" fill="#b3262e" />
          <rect x="40" y="74" width="120" height="4" fill="#f3e6cc" /><rect x="40" y="134" width="120" height="4" fill="#f3e6cc" />
          <path d="M40 130 L52 84 L64 130 Z M76 130 L88 84 L100 130 Z M112 130 L124 84 L136 130 Z M148 130 L160 96 L160 130 Z" fill="#f3e6cc" />
          <path d="M70 100 l6 8 -6 8 -6 -8 Z M106 100 l6 8 -6 8 -6 -8 Z M142 100 l6 8 -6 8 -6 -8 Z" fill="#e9b949" />
          <path d="M30 50 v112 M170 50 v112" stroke="#6b4a2b" strokeWidth="6" strokeLinecap="round" />
          <path d="M60 154 v10 M80 154 v12 M100 154 v10 M120 154 v12 M140 154 v10" stroke="#b3262e" strokeWidth="3" />
        </g>
      )}
      {craft === "honey" && (
        <g>
          <path d="M150 150 C 150 110 156 90 150 70" stroke="#6b4a2b" strokeWidth="6" fill="none" />
          <g fill="#4f7a3a"><circle cx="150" cy="66" r="18" /><circle cx="132" cy="78" r="13" /><circle cx="168" cy="80" r="13" /></g>
          <path d="M60 96 h56 v54 a8 8 0 0 1 -8 8 h-40 a8 8 0 0 1 -8 -8 z" fill="#e39a1f" />
          <path d="M60 96 h56 v14 c-8 6 -14 -4 -20 2 s-14 -2 -20 4 s-10 -6 -16 0 z" fill="#c97d0c" />
          <rect x="56" y="86" width="64" height="12" rx="4" fill="#6b4a2b" />
          <rect x="72" y="118" width="32" height="20" rx="3" fill="#f3e6cc" />
          <g transform="translate(44 64)"><ellipse rx="7" ry="5" fill="#e9b949" /><path d="M-3 -5 v10 M1 -5 v10" stroke="#1a1312" strokeWidth="2" /><ellipse cx="-2" cy="-7" rx="5" ry="3" fill="#fff" opacity=".8" /></g>
        </g>
      )}
      </g>
    </svg>
  );
}
