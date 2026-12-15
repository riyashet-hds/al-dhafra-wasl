"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bubble, SendIcon, Typing } from "../WaParts";
import Hadi from "../Hadi";

type ChatMsg = { from: "me" | "bot"; text: string; at: string };
type PhoneMsg = { id: string; at: string; direction: "to-phone" | "from-phone"; body: string };
type Phone = { id: string; nameEn: string; nameAr: string; phone: string; messages: PhoneMsg[] };
type Share = { memberId: string; memberName: string; boxes: number; shareAed: number; status: string; offeredBoxes: number | null; extra: boolean };
type OrderView = { ref: string; company: string; city: string; deliverBy: string; openBoxes: number; depositPaidAt: string | null; pricing: { qty: number; tier: string; totalAed: number; depositAed: number; discountPct: number }; shares: Share[] };

type Step =
  | { kind: "intro"; title: string; caption: string }
  | { kind: "buyer"; title: string; caption: string; say: string[] }
  | { kind: "wait-phones"; title: string; caption: string }
  | { kind: "producers"; title: string; caption: string; replies: [string, string][] }
  | { kind: "pay"; title: string; caption: string }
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
    caption: "Every number in the quote comes from the pricing rules: AED 90 per Signature box, 5% off from 200 boxes, 5% VAT, 30% deposit.",
    say: ["Yes, please confirm the order"] },
  { kind: "wait-phones", title: "4. The order goes out to the families",
    caption: "Each family is offered a share by how much it has ready, on WhatsApp in Arabic and English. They reply 1 to take it all, 2 to decline, or the number of boxes they can make." },
  { kind: "producers", title: "5. Families say what they can make",
    caption: "Bin Hamad Farm and Bint Khalifa Sadu take their full shares. Umm Saeed can only make 80 of her 107. Al Qasr Honey has too little honey this time and declines.",
    replies: [["m2", "1"], ["m3", "1"], ["m1", "80"], ["m4", "2"]] },
  { kind: "producers", title: "6. Open demand fills the gap",
    caption: "The 46 boxes nobody has taken go out to the other families as open demand. Bin Hamad pledges 30 more and Bint Khalifa 16, and the order is fully covered.",
    replies: [["m2", "30"], ["m3", "16"]] },
  { kind: "pay", title: "7. The buyer pays the deposit",
    caption: "Hadi's message carries a payment link. The buyer pays the 30% deposit on the checkout page, and every family on the order is told to start making." },
  { kind: "outro", title: "Steady work after the visitors leave",
    caption: "One buyer message became paid work for Al Dhafra families, shared by what each can make. In this pilot the checkout is a demo (no money moves) and the families' WhatsApp is shown on these screens." },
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
    for (let i = 1; i <= text.length; i++) { setDraft(text.slice(0, i)); await sleep(14); }
    await sleep(150);
    setDraft("");
    setChat((c) => [...c, { from: "me", text, at: new Date().toISOString() }]);
    setTyping(true);
    const typingSince = Date.now();
    let reply = "";
    // The AI can be briefly overloaded: retry the same message before showing an error.
    for (let attempt = 0; attempt < 3 && !reply; attempt++) {
      if (attempt) await sleep(1500);
      try {
        const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessionId: sid.current, message: text, demo: true }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.reply && !/something went wrong on our side/i.test(j.reply)) reply = j.reply;
      } catch { /* retry */ }
    }
    if (!reply) reply = "Hadi is busy right now. Press Restart to try again.";
    // Scripted replies are instant: show the typing dots briefly so it still reads like a chat.
    await sleep(Math.max(0, 600 - (Date.now() - typingSince)));
    setTyping(false);
    setChat((c) => [...c, { from: "bot", text: reply, at: new Date().toISOString() }]);
    const m = reply.match(/HL-\d{4}/);
    if (m) ref.current = m[0];
    await sleep(400);
  }

  async function runStep(i: number) {
    const s = STEPS[i];
    setRunning(true);
    try {
      if (s.kind === "buyer") for (const line of s.say) await buyerSays(line);
      if (s.kind === "wait-phones") { for (let k = 0; k < 6 && !ref.current; k++) await sleep(500); await refresh(); await sleep(700); }
      if (s.kind === "pay" && ref.current) {
        await sleep(600);
        const r = await fetch("/api/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ref: ref.current, method: "card" }) });
        const j = await r.json().catch(() => ({}));
        setChat((c) => [...c, { from: "me", text: `💳 Paid the deposit on the checkout page`, at: new Date().toISOString() }]);
        await sleep(700);
        setChat((c) => [...c, { from: "bot", text: `Deposit received, thank you! Receipt ${j.receipt ?? ""}.\nThe families on ${ref.current} have been told to start making your boxes.\nوصل العربون، شكراً لكم!`, at: new Date().toISOString() }]);
        await refresh();
        await sleep(500);
      }
      if (s.kind === "producers") {
        for (const [memberId, text] of s.replies) {
          await fetch("/api/phones", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId, text, orderRef: ref.current || undefined }) });
          await refresh();
          await sleep(500);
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
    const t = setTimeout(next, step === 0 ? 2500 : 1800);
    return () => clearTimeout(t);
  }, [auto, running, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = STEPS[step];
  const recent = (p: Phone) => p.messages.filter((m) => m.at >= startAt);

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
        <p className="demo-foot">Live app, dummy data. <a href="/">Home</a> · <a href="/chat">Try the buyer chat yourself</a> · <a href="/phones">Producer phones</a></p>
      </section>

      <section className="demo-buyer">
        <div className="demo-label">Buyer · company gift order</div>
        <div className="phone-frame demo-tall">
          <div className="wa-app">
            <header className="wa-header">
              <div className="wa-avatar hadi-av"><Hadi variant="head" /></div>
              <div className="wa-title"><b>Hadi · Hadaya Liwa</b><small>{typing ? "typing…" : "Al Dhafra gift cooperative"}</small></div>
            </header>
            <div className="wa-body">
              <div className="wa-notice">🔒 Pilot: the deposit checkout is a demo. No money moves.</div>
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
              <div>Total {aed(order.pricing.totalAed)}{order.pricing.discountPct ? ` · ${order.pricing.discountPct}% volume discount` : ""} · deposit {aed(order.pricing.depositAed)} <span className={`pill ${order.depositPaidAt ? "accepted" : "pending"}`}>{order.depositPaidAt ? "paid" : "due"}</span></div>
              <table>
                <tbody>
                  {order.shares.map((x) => (
                    <tr key={x.memberId}><td>{x.memberName}</td><td>{x.boxes} boxes{x.offeredBoxes != null && x.status !== "declined" && <small className="sub"> {x.extra ? `(+${x.boxes - x.offeredBoxes} extra)` : `of ${x.offeredBoxes}`}</small>}</td><td>{x.status === "declined" ? "–" : aed(x.shareAed)}</td><td><span className={`pill ${x.status}`}>{x.status}</span></td></tr>
                  ))}
                </tbody>
              </table>
              <div>
                <b>{order.shares.filter((x) => x.status === "accepted").reduce((n, x) => n + x.boxes, 0)}/{order.pricing.qty} boxes pledged</b>
                {order.openBoxes > 0 ? <> · <span className="pill pending">{order.openBoxes} open</span> offered to the families</> : order.shares.every((x) => x.status !== "pending") ? " · fully covered" : ""}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
