"use client";
import { useEffect, useRef, useState } from "react";
import { Bubble } from "../WaParts";
import Hadi from "../Hadi";

type Msg = { id: string; at: string; direction: "to-phone" | "from-phone"; body: string };
type Phone = { id: string; nameEn: string; nameAr: string; phone: string; messages: Msg[] };

function PhoneScreen({ p, busy, onReply }: { p: Phone; busy: boolean; onReply: (t: string) => void }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [p.messages.length]);
  return (
    <div className="phone-frame">
      <div className="wa-app">
        <header className="wa-header">
          <div className="wa-avatar hadi-av"><Hadi variant="head" /></div>
          <div className="wa-title">
            <b>Hadi · Hadaya Liwa</b>
            <small>{p.nameEn} · {p.phone}</small>
          </div>
        </header>
        <div className="wa-body">
          <div className="wa-notice">{/^\+97150000000\d$/.test(p.phone)
            ? <>Simulated WhatsApp for {p.nameEn} ({p.nameAr}). Demo number: tap a reply below.</>
            : <>Live WhatsApp for {p.nameEn} ({p.nameAr}). Messages to and from this number show here.</>}</div>
          {p.messages.length === 0 && <div className="wa-day">No messages yet</div>}
          {p.messages.map((m, i) => (
            <Bubble key={m.id} out={m.direction === "from-phone"} first={i === 0 || p.messages[i - 1].direction !== m.direction} text={m.body} at={m.at} read />
          ))}
          <div ref={end} />
        </div>
        <div className="wa-reply-row">
          <button disabled={busy} onClick={() => onReply("1")} style={{ background: "var(--wa-accent)" }}>1 · Accept · قبول</button>
          <button disabled={busy} onClick={() => onReply("2")} style={{ background: "#ea0038" }}>2 · Decline · اعتذار</button>
        </div>
      </div>
    </div>
  );
}

export default function Phones() {
  const [phones, setPhones] = useState<Phone[]>([]);
  const [busy, setBusy] = useState("");
  const load = async () => { const r = await fetch("/api/phones", { cache: "no-store" }); if (r.ok) setPhones((await r.json()).members); };
  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, []);

  async function reply(memberId: string, text: string) {
    setBusy(memberId);
    await fetch("/api/phones", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId, text }) });
    await load();
    setBusy("");
  }

  return (
    <div className="phones-page">
      <div style={{ maxWidth: 1200, margin: "0 auto 10px" }}>
        <h1>Producer phones (simulated) · هواتف المنتجين</h1>
        <p className="sub" style={{ color: "#3b4a54" }}>Each phone is one cooperative member&apos;s WhatsApp. When a buyer confirms an order, the member&apos;s share arrives here: tap 1 to accept or 2 to decline. Refreshes every 4 s. <a href="/">Home</a> · <a href="/chat">Buyer chat</a> · <a href="/admin">Admin</a></p>
      </div>
      <div className="phones-grid">
        {phones.map((p) => <PhoneScreen key={p.id} p={p} busy={busy === p.id} onReply={(t) => reply(p.id, t)} />)}
      </div>
    </div>
  );
}
