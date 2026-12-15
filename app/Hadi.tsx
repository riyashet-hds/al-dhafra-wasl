// Hadi (هادي), the Hadaya Liwa mascot: a friendly Al Dhafra camel wearing a Sadu saddle blanket
// and carrying gift boxes. Pure SVG, so it scales and needs no image files.
type Props = { variant?: "full" | "head"; className?: string; title?: string };

export default function Hadi({ variant = "full", className, title = "Hadi, the Hadaya Liwa camel" }: Props) {
  const viewBox = variant === "head" ? "282 62 112 112" : "20 40 380 360";
  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hadi-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e7bd84" />
          <stop offset="1" stopColor="#cf9a5c" />
        </linearGradient>
        <linearGradient id="hadi-fur-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c99256" />
          <stop offset="1" stopColor="#b07a42" />
        </linearGradient>
        <clipPath id="hadi-blanket">
          <path d="M128 222 C130 180 160 160 196 160 C236 160 262 182 262 222 L256 262 C230 270 160 270 134 262 Z" />
        </clipPath>
        <radialGradient id="hadi-shadow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#1b1b22" stopOpacity=".18" />
          <stop offset="1" stopColor="#1b1b22" stopOpacity="0" />
        </radialGradient>
      </defs>

      {variant === "full" && <ellipse cx="200" cy="378" rx="150" ry="14" fill="url(#hadi-shadow)" />}

      {variant === "full" && (
        <g>
          {/* back legs */}
          <path d="M120 280 q-4 40 2 86 h18 q6 -46 2 -86z" fill="url(#hadi-fur-dark)" />
          <path d="M238 284 q-2 40 4 82 h18 q4 -44 0 -82z" fill="url(#hadi-fur-dark)" />
          {/* tail */}
          <path d="M86 236 q-18 18 -14 50" stroke="#b07a42" strokeWidth="7" fill="none" strokeLinecap="round" />
          <ellipse cx="72" cy="290" rx="7" ry="11" fill="#8f5f30" />
          {/* body */}
          <ellipse cx="180" cy="252" rx="104" ry="58" fill="url(#hadi-fur)" />
          {/* hump */}
          <path d="M132 214 C138 168 168 150 196 150 C228 150 256 172 260 214 Z" fill="url(#hadi-fur)" />
          {/* front legs */}
          <path d="M150 288 q-4 40 2 78 h18 q6 -40 2 -78z" fill="url(#hadi-fur)" />
          <path d="M262 282 q-2 44 4 84 h18 q4 -46 -2 -84z" fill="url(#hadi-fur)" />
          {/* knees and hooves */}
          {[[160, 330], [131, 330], [250, 330], [274, 330]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="10" ry="6" fill="#b88148" opacity=".55" />
          ))}
          {[[152, 362], [122, 362], [242, 362], [266, 362]].map(([x, y], i) => (
            <rect key={i} x={x - 2} y={y} width="22" height="10" rx="5" fill="#6d4524" />
          ))}

          {/* Sadu saddle blanket: red, black and cream bands with a row of triangles */}
          <g clipPath="url(#hadi-blanket)">
            <rect x="120" y="150" width="150" height="130" fill="#b3262e" />
            <rect x="120" y="196" width="150" height="12" fill="#1d1a1a" />
            <rect x="120" y="208" width="150" height="18" fill="#f4ecdd" />
            {Array.from({ length: 10 }).map((_, i) => (
              <path key={i} d={`M${122 + i * 15} 226 l7.5 -16 l7.5 16z`} fill="#1d1a1a" />
            ))}
            <rect x="120" y="226" width="150" height="8" fill="#1d1a1a" />
            <rect x="120" y="234" width="150" height="14" fill="#b3262e" />
            {Array.from({ length: 12 }).map((_, i) => (
              <rect key={i} x={124 + i * 12.5} y="238" width="6" height="6" transform={`rotate(45 ${127 + i * 12.5} 241)`} fill="#f4ecdd" />
            ))}
            <rect x="120" y="248" width="150" height="30" fill="#1d1a1a" />
          </g>
          {/* tassels */}
          {[140, 160, 180, 200, 220, 240].map((x) => (
            <path key={x} d={`M${x} 266 v12`} stroke="#b3262e" strokeWidth="4" strokeLinecap="round" />
          ))}

          {/* gift boxes on the hump */}
          <g>
            <rect x="150" y="112" width="70" height="52" rx="6" fill="#0f7a66" />
            <rect x="180" y="112" width="10" height="52" fill="#d4f36b" />
            <rect x="150" y="132" width="70" height="9" fill="#d4f36b" />
            <rect x="188" y="80" width="46" height="36" rx="5" fill="#f4ecdd" />
            <rect x="207" y="80" width="8" height="36" fill="#b3262e" />
            <path d="M211 80 c-14 -16 -26 -4 -14 2 z M211 80 c14 -16 26 -4 14 2 z" fill="#b3262e" />
          </g>
        </g>
      )}

      {/* neck and head (the head view crops to this) */}
      <g className="hadi-head">
        {variant === "full" && <path d="M262 236 C282 200 290 160 306 128 L338 138 C324 170 314 214 290 250 Z" fill="url(#hadi-fur)" />}
        <ellipse cx="333" cy="112" rx="38" ry="31" fill="url(#hadi-fur)" />
        <ellipse cx="366" cy="124" rx="22" ry="18" fill="#e9c48f" />
        <path d="M306 88 q-6 -16 6 -18 q6 8 2 20z" fill="#c99256" />
        <path d="M322 82 q-2 -18 10 -16 q2 10 -4 18z" fill="#cf9a5c" />
        {/* tuft */}
        <path d="M318 84 q6 -12 14 -4 q6 -10 12 0" stroke="#8f5f30" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* eye with lashes and shine */}
        <ellipse cx="338" cy="106" rx="6.5" ry="8" fill="#2b1d14" />
        <circle cx="340.5" cy="102.5" r="2.2" fill="#fff" />
        <path d="M331 97 l-4 -4 M335 95 l-2 -5 M340 95 l0 -5" stroke="#2b1d14" strokeWidth="2" strokeLinecap="round" />
        {/* cheek, nostril, smile */}
        <ellipse cx="350" cy="124" rx="7" ry="4.5" fill="#f08a7a" opacity=".55" />
        <path d="M374 116 q4 2 2 6" stroke="#6d4524" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M356 134 q12 10 24 0" stroke="#6d4524" strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* small Sadu headband */}
        <path d="M300 100 q30 -14 62 -2" stroke="#b3262e" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M300 100 q30 -14 62 -2" stroke="#f4ecdd" strokeWidth="2" strokeDasharray="4 5" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
