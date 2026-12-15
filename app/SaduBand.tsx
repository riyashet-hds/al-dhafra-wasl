// A woven Sadu strip (Al Sadu: Bedouin weaving, on UNESCO's intangible heritage list): red, black and cream bands
// with the triangle (shajarah) and diamond (eyoun) motifs. Pure SVG, repeats across any width.
export default function SaduBand({ className = "", height = 26 }: { className?: string; height?: number }) {
  const id = "sadu-" + height;
  return (
    <svg className={`sadu-band ${className}`} width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id={id} width="48" height="26" patternUnits="userSpaceOnUse">
          <rect width="48" height="26" fill="#1a1312" />
          <rect y="0" width="48" height="4" fill="#b3262e" />
          <rect y="22" width="48" height="4" fill="#b3262e" />
          <rect y="4" width="48" height="2" fill="#f3e6cc" />
          <rect y="20" width="48" height="2" fill="#f3e6cc" />
          <path d="M0 20 L6 8 L12 20 Z M24 20 L30 8 L36 20 Z" fill="#f3e6cc" />
          <path d="M12 6 L18 18 L24 6 Z M36 6 L42 18 L48 6 Z" fill="#b3262e" />
          <path d="M18 9 l3 4 -3 4 -3 -4 Z M42 9 l3 4 -3 4 -3 -4 Z" fill="#e9b949" />
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} />
    </svg>
  );
}
