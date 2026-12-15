// Liwa at golden hour: the big dunes of Al Dhafra, date palms of the Liwa oasis, a mud-brick fort and a camel caravan.
export default function LiwaScene({ className = "" }: { className?: string }) {
  const palm = (x: number, y: number, s: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`} className="palm">
      <path d="M0 0 C -3 -40 4 -80 2 -120" stroke="#6b4a2b" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M0 -10 h4 M0 -30 h5 M1 -50 h5 M2 -70 h5 M2 -90 h4" stroke="#56391f" strokeWidth="2" />
      <g fill="#2f6b4f">
        <path d="M2 -120 C -30 -135 -60 -120 -75 -95 C -50 -112 -25 -118 2 -116 Z" />
        <path d="M2 -120 C 30 -138 62 -126 78 -100 C 52 -116 26 -120 2 -116 Z" />
        <path d="M2 -120 C -18 -150 -50 -160 -68 -150 C -40 -146 -16 -136 2 -118 Z" />
        <path d="M2 -120 C 20 -152 52 -160 70 -146 C 42 -146 20 -136 2 -118 Z" />
        <path d="M2 -120 C -4 -150 6 -170 12 -176 C 10 -160 8 -140 4 -118 Z" />
      </g>
      <g fill="#a8552b"><circle cx="-4" cy="-110" r="4" /><circle cx="4" cy="-108" r="4" /><circle cx="0" cy="-104" r="4" /></g>
    </g>
  );
  return (
    <svg className={`liwa-scene ${className}`} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Liwa dunes with date palms, a fort and a camel caravan">
      <defs>
        <linearGradient id="ls-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2f2f5" stopOpacity="0" /><stop offset="1" stopColor="#fbe7cf" /></linearGradient>
        <linearGradient id="ls-d1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3c98f" /><stop offset="1" stopColor="#e9b06c" /></linearGradient>
        <linearGradient id="ls-d2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8a85f" /><stop offset="1" stopColor="#d98f45" /></linearGradient>
        <linearGradient id="ls-d3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8873c" /><stop offset="1" stopColor="#c4722d" /></linearGradient>
      </defs>
      <rect width="1440" height="420" fill="url(#ls-sky)" />
      <circle cx="1120" cy="170" r="70" fill="#f7c873" opacity=".55" />
      <circle cx="1120" cy="170" r="46" fill="#f4b04f" opacity=".8" />
      {/* far dunes */}
      <path d="M0 260 C 160 190 300 200 420 235 C 560 275 650 170 820 190 C 980 210 1060 255 1200 230 C 1320 210 1390 220 1440 235 L1440 420 L0 420 Z" fill="url(#ls-d1)" />
      {/* fort on the far dune */}
      <g transform="translate(250 205)" fill="#c98b4f">
        <rect x="0" y="10" width="90" height="34" />
        <rect x="-14" y="-8" width="24" height="52" rx="3" />
        <rect x="80" y="-2" width="22" height="46" rx="3" />
        <path d="M-14 -8 h24 v-5 h-4 v3 h-4 v-3 h-4 v3 h-4 v-3 h-4 v3 h-4 z" />
        <rect x="38" y="26" width="14" height="18" rx="7" fill="#9b6334" />
        <path d="M0 10 h90 v-4 h-6 v3 h-6 v-3 h-6 v3 h-6 v-3 h-6 v3 h-6 v-3 h-6 v3 h-6 v-3 h-6 v3 h-6 v-3 h-6 v3 h-6 v-3 h-6 v3 h-6 v-3 h-6 z" />
      </g>
      {/* caravan on the ridge */}
      <g fill="#7a4a24" opacity=".75" transform="translate(860 182) scale(.55)">
        {[0, 70, 140].map((dx) => (
          <path key={dx} transform={`translate(${dx} 0)`} d="M0 20 c6 -14 16 -18 24 -10 c6 -12 18 -12 22 2 l8 -6 c4 -2 8 0 8 4 l-4 6 c-2 4 -6 4 -8 2 l-4 12 v18 h-4 v-16 h-18 v16 h-4 v-16 c-6 -2 -10 -6 -12 -12 h-6 v18 h-4 z" />
        ))}
      </g>
      {/* middle dunes with the oasis */}
      <path d="M0 320 C 140 270 260 280 380 300 C 520 325 600 270 760 280 C 900 290 980 330 1120 310 C 1260 290 1360 300 1440 310 L1440 420 L0 420 Z" fill="url(#ls-d2)" />
      {[palm(120, 312, .62, "p1"), palm(170, 318, .5, "p2"), palm(1250, 306, .6, "p3"), palm(1300, 314, .48, "p4"), palm(1335, 318, .4, "p5")]}
      {/* near dune with ripples */}
      <path d="M0 380 C 200 350 380 355 560 372 C 760 392 900 350 1100 360 C 1260 368 1360 378 1440 372 L1440 420 L0 420 Z" fill="url(#ls-d3)" />
      <path d="M80 398 c60 -10 120 -10 180 0 M420 392 c50 -8 100 -8 150 0 M900 396 c70 -10 140 -10 210 0" stroke="#e9a35a" strokeWidth="2" fill="none" opacity=".6" />
    </svg>
  );
}
