// Shared pieces for the WhatsApp-style chat screens.
export const timeOf = (iso?: string) =>
  new Date(iso ?? Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function Bubble({ out, first, text, at, read }: { out: boolean; first: boolean; text: string; at?: string; read?: boolean }) {
  return (
    <div className={`wa-bubble ${out ? "out" : "in"}${first ? " first" : ""}`} dir="auto">
      {text}
      <span className="wa-meta">
        {timeOf(at)}
        {out && <span className="wa-tick" style={{ color: read ? undefined : "#8696a0" }}>✓✓</span>}
      </span>
    </div>
  );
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
