"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bubble, SendIcon, Typing } from "../WaParts";

type ChatMsg = { from: "me" | "bot"; text: string; at: string };
type PhoneMsg = { id: string; at: string; direction: "to-phone" | "from-phone"; body: string };
type Phone = { id: string; nameEn: string; nameAr: string; phone: string; messages: PhoneMsg[] };
type Share = { memberId: string; memberName: string; boxes: number; shareAed: number; status: string };
type OrderView = { ref: string; company: string; city: string; deliverBy: string; pricing: { qty: number; tier: string; totalAed: number; depositAed: number; discountPct: number }; shares: Share[] };

type Step =
  | { kind: "intro"; title: string; caption: string }
  | { kind: "buyer"; title: string; caption: string; say: string[] }
  | { kind: "wait-phones"; title: string; caption: string }
  | { kind: "producers"; title: string; caption: string; replies: [string, "1" | "2"][] }
  | { kind: "outro"; title: string; caption: string };

const STEPS: Step[] = [
  { kind: "intro", title: "Meet Hadaya Liwa · هدايا ليوا",
    caption: "Al Dhafra producers (date farmers, Sadu weavers, bakhoor and honey makers) fill corporate gift orders together as a cooperative: Ramadan, Eid and National Day boxes for companies. Buyers order on WhatsApp; each producer gets their share on WhatsApp too." },
  { kind: "buyer", title: "1. A company buyer starts an order",
    caption: "The assistant asks for one detail at a time: number of boxes, tier or budget, delivery date, city and company. It replies in English or Arabic.",
    say: ["Hi, we need 250 Signature gift boxes for National Day"] },
  { kind: "buyer", title: "2. Delivery date, city and company",
    caption: "Delivery must be at least 7 days away; anything sooner is refused by the rules, not by the AI.",
    say: ["28 December", "Abu Dhabi", "Tatweer Demo LLC"] },
  { kind: "buyer", title: "3. The buyer confirms the quote",
    caption: "Every number in the quote comes from the pricing rules: AED 90 per Signature box, 5% off from 200 boxes, 5% VAT, 30% deposit. Payment is simulated in this pilot.",
    say: ["Yes, please confirm the order"] },
  { kind: "wait-phones", title: "4. Producers get their share",
    caption: "The 250 boxes are split in proportion to each member's stock, and leftover boxes go to the member who has earned least this season. Each producer gets their share on WhatsApp in Arabic and English." },
  { kind: "producers", title: "5. Producers reply 1 or 2",
    caption: "Three producers accept. One declines, and the order dashboard flags it so the cooperative can reassign those boxes.",
    replies: [["m1", "1"], ["m2", "1"], ["m3", "1"], ["m4", "2"]] },
  { kind: "outro", title: "Lasting income after the visitors leave",
    caption: "One buyer message turned into paid work for four Al Dhafra families. Real in this pilot: the assistant, pricing and allocation rules, orders and accept/decline. Simulated: payments, VAT invoices, deposits, and WhatsApp delivery to these demo phones." },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const aed = (n: number) => "AED " + n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Demo() {
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [phones, setPhones] = useState<Phone[]>([]);
  const [order, setOrder] = useState<OrderView | null>(null);
  const [startAt, setStartAt] = useState("");
  const sid = useRef("");
  const ref = useRef("");
  const chatEnd = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [chat, typing]);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/phones", { cache: "no-store" });
    if (r.ok) setPhones((await r.json()).members);
    if (ref.current) {
      const o = await fetch(`/api/demo?ref=${ref.current}`, { cache: "no-store" });
      if (o.ok) setOrder(await o.json());
    }
  }, []);
  useEffect(() => { refresh(); const t = setInterval(refresh, 3000); return () => clearInterval(t); }, [refresh]);

  async function buyerSays(text: string) {
    for (let i = 1; i <= text.length; i++) { setDraft(text.slice(0, i)); await sleep(28); }
    await sleep(250);
    setDraft("");
    setChat((c) => [...c, { from: "me", text, at: new Date().toISOString() }]);
    setTyping(true);
    let reply = "";
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessionId: sid.current, message: text }) });
      reply = (await r.json()).reply ?? "Sorry, something went wrong.";
    } catch { reply = "Network error."; }
    setTyping(false);
    setChat((c) => [...c, { from: "bot", text: reply, at: new Date().toISOString() }]);
    const m = reply.match(/HL-\d{4}/);
    if (m) ref.current = m[0];
    await sleep(700);
  }

  async function runStep(i: number) {
    const s = STEPS[i];
    setRunning(true);
    try {
      if (s.kind === "buyer") for (const line of s.say) await buyerSays(line);
      if (s.kind === "wait-phones") { for (let k = 0; k < 6 && !ref.current; k++) await sleep(1000); await refresh(); await sleep(1200); }
      if (s.kind === "producers") {
        for (const [memberId, text] of s.replies) {
          await fetch("/api/phones", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId, text, orderRef: ref.current || undefined }) });
          await refresh();
          await sleep(900);
        }
      }
    } finally { setRunning(false); }
  }

  async function start() {
    sid.current = crypto.randomUUID();
    ref.current = "";
    setChat([]); setOrder(null); setStep(0);
    setStartAt(new Date().toISOString());
    await fetch("/api/demo", { method: "POST" });
    await refresh();
  }
  useEffect(() => { start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function next() {
    if (running || step >= STEPS.length - 1) return;
    const n = step + 1;
    setStep(n);
    await runStep(n);
  }

  // Auto-play: advance after each step finishes, with time to read the caption.
  useEffect(() => {
    if (!auto || running) return;
    if (step >= STEPS.length - 1) { setAuto(false); return; }
    const t = setTimeout(next, step === 0 ? 3500 : 2500);
    return () => clearTimeout(t);
  }, [auto, running, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = STEPS[step];
  const recent = (p: Phone) => p.messages.filter((m) => m.at >= startAt);
  const accepted = order?.shares.filter((x) => x.status === "accepted").length ?? 0;

  return (
    <div className="demo-page">
      <section className="demo-caption">
        <div className="demo-progress">{STEPS.map((_, i) => <span key={i} className={i <= step ? "on" : ""} />)}</div>
        <h1>{s.title}</h1>
        <p>{s.caption}</p>
        <div className="demo-controls">
          {step < STEPS.length - 1
            ? <button onClick={next} disabled={running || auto}>{running ? "Playing…" : "Next ▶"}</button>
            : <button onClick={start}>↺ Restart demo</button>}
          {step < STEPS.length - 1 && (
            <button className="ghost" onClick={() => setAuto(!auto)}>{auto ? "⏸ Pause" : "⏵ Auto-play"}</button>
          )}
          {step > 0 && step < STEPS.length - 1 && <button className="ghost" onClick={start} disabled={running}>↺ Restart</button>}
        </div>
        <p className="demo-foot">Live app, dummy data. <a href="/">Try the buyer chat yourself</a> · <a href="/phones">Producer phones</a></p>
      </section>

      <section className="demo-buyer">
        <div className="demo-label">Buyer · company gift order</div>
        <div className="phone-frame demo-tall">
          <div className="wa-app">
            <header className="wa-header">
              <div className="wa-avatar">🎁</div>
              <div className="wa-title"><b>Hadaya Liwa · هدايا ليوا</b><small>{typing ? "typing…" : "Al Dhafra gift cooperative"}</small></div>
            </header>
            <div className="wa-body">
              <div className="wa-notice">🔒 Pilot: payments, VAT and deposits are simulated.</div>
              {chat.map((m, i) => <Bubble key={i} out={m.from === "me"} first={i === 0 || chat[i - 1].from !== m.from} text={m.text} at={m.at} read />)}
              {typing && <Typing />}
              <div ref={chatEnd} />
            </div>
            <div className="wa-footer">
              <div className="wa-input"><input value={draft} readOnly placeholder="Message" dir="auto" /></div>
              <div className="wa-send"><SendIcon /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="demo-side">
        <div className="demo-label">Producers · their WhatsApp</div>
        <div className="demo-mini-grid">
          {phones.map((p) => {
            const msgs = recent(p);
            const share = order?.shares.find((x) => x.memberId === p.id);
            return (
              <div key={p.id} className={`demo-mini ${msgs.length ? "lit" : ""}`}>
                <div className="demo-mini-head"><b>{p.nameEn}</b><small dir="rtl">{p.nameAr}</small></div>
                <div className="demo-mini-body">
                  {msgs.length === 0 ? <small className="sub">Waiting for an order…</small>
                    : msgs.slice(-2).map((m) => <div key={m.id} className={`demo-mini-msg ${m.direction === "from-phone" ? "out" : "in"}`} dir="auto">{m.body.split("\n").slice(0, 3).join("\n")}</div>)}
                </div>
                {share && <div className={`pill ${share.status}`}>{share.boxes} boxes · {share.status}</div>}
              </div>
            );
          })}
        </div>

        <div className="demo-label" style={{ marginTop: 12 }}>Cooperative dashboard</div>
        <div className="demo-dash">
          {!order ? <small className="sub">No order yet. It appears here as soon as the buyer confirms.</small> : (
            <>
              <div><b>{order.ref}</b> · {order.company} · {order.pricing.qty} × {order.pricing.tier} · deliver by {order.deliverBy}, {order.city}</div>
              <div>Total {aed(order.pricing.totalAed)} · deposit {aed(order.pricing.depositAed)} (simulated){order.pricing.discountPct ? ` · ${order.pricing.discountPct}% volume discount` : ""}</div>
              <table>
                <tbody>
                  {order.shares.map((x) => (
                    <tr key={x.memberId}><td>{x.memberName}</td><td>{x.boxes} boxes</td><td>{aed(x.shareAed)}</td><td><span className={`pill ${x.status}`}>{x.status}</span></td></tr>
                  ))}
                </tbody>
              </table>
              <div><b>{accepted}/{order.shares.length} accepted</b>{order.shares.some((x) => x.status === "declined") && " · 1 share declined: reassign those boxes"}</div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
