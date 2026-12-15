// Shared pieces for the WhatsApp-style chat screens.
export const timeOf = (iso?: string) =>
  new Date(iso ?? Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function Bubble({ out, first, text, at, read }: { out: boolean; first: boolean; text: string; at?: string; read?: boolean }) {
  return (
    <div className={`wa-bubble ${out ? "out" : "in"}${first ? " first" : ""}`} dir="auto">
      {linkify(text)}
      <span className="wa-meta">
        {timeOf(at)}
        {out && <span className="wa-tick" style={{ color: read ? undefined : "#8696a0" }}>✓✓</span>}
      </span>
    </div>
  );
}

// Make URLs in a message clickable (the deposit payment link). Links to this site open in the same tab.
function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((p, i) => {
    if (i % 2 === 0) return p;
    const url = p.replace(/[).,]+$/, "");
    const rest = p.slice(url.length);
    let href = url;
    try { const u = new URL(url); if (typeof window !== "undefined" && (u.host === window.location.host || u.host === "hadaya-liwa.vercel.app")) href = u.pathname; } catch { /* keep */ }
    return <span key={i}><a href={href} className="wa-link" target={href.startsWith("/") ? undefined : "_blank"} rel="noreferrer">{url}</a>{rest}</span>;
  });
}

export function Typing() {
  return (
    <div className="wa-bubble in first">
      <span className="wa-typing"><i /><i /><i /></span>
    </div>
  );
}

export function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" /></svg>
  );
}
