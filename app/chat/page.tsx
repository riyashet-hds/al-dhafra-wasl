"use client";
import { WhatsAppJoinPanel } from "../WhatsAppJoin";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bubble, SendIcon, Typing } from "../WaParts";
import Hadi from "../Hadi";

type Msg = { from: "me" | "bot"; text: string; at: string };
const GREETING =
  "Marhaba, I'm Hadi! I can put together corporate gift boxes from Al Dhafra producers.\nHow many boxes do you need?\n\nمرحباً، أنا هادي! نجهّز لكم علب هدايا للشركات من منتجي الظفرة.\nكم علبة تحتاجون؟";
const QUICK = ["250 Signature boxes", "Our budget is AED 100 per box", "نحتاج 150 علبة هدايا", "new order"];

export default function Home() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sid, setSid] = useState("");
  const [menu, setMenu] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id = localStorage.getItem("hadaya_sid");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("hadaya_sid", id); }
    setSid(id);
    const saved = localStorage.getItem("hadaya_msgs_" + id);
    setMsgs(saved ? JSON.parse(saved) : [{ from: "bot", text: GREETING, at: new Date().toISOString() }]);
  }, []);
  useEffect(() => {
    if (sid && msgs.length) localStorage.setItem("hadaya_msgs_" + sid, JSON.stringify(msgs.slice(-80)));
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, sid]);

  async function send(raw: string) {
    const t = raw.trim();
    if (!t || busy || !sid) return;
    setMsgs((m) => [...m, { from: "me", text: t, at: new Date().toISOString() }]);
    setText("");
    setBusy(true);
    try {
      const send = () => fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessionId: sid, message: t }) });
      let r = await send();
      if (r.status >= 500) { await new Promise((ok) => setTimeout(ok, 1500)); r = await send(); } // AI briefly overloaded
      const j = await r.json();
      setMsgs((m) => [...m, { from: "bot", text: j.reply ?? j.error ?? "Error", at: new Date().toISOString() }]);
    } catch {
      setMsgs((m) => [...m, { from: "bot", text: "Network error, please try again. / خطأ في الشبكة، حاول مرة أخرى.", at: new Date().toISOString() }]);
    } finally { setBusy(false); }
  }

  function newOrder() {
    const id = crypto.randomUUID();
    localStorage.setItem("hadaya_sid", id);
    setSid(id);
    setMsgs([{ from: "bot", text: GREETING, at: new Date().toISOString() }]);
    setMenu(false);
  }

  return (
    <div className="wa-app">
      <header className="wa-header">
        <Link href="/" className="wa-back" aria-label="Back to home">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z" /></svg>
        </Link>
        <div className="wa-avatar hadi-av"><Hadi variant="head" /></div>
        <div className="wa-title">
          <b>Hadi · Hadaya Liwa</b>
          <small>{busy ? "typing…" : "Al Dhafra gift cooperative"}</small>
        </div>
        <div className="wa-menu">
          <button aria-label="Menu" onClick={() => setMenu(!menu)}>⋮</button>
          {menu && (
            <div className="wa-menu-list" onMouseLeave={() => setMenu(false)}>
              <button onClick={newOrder}>New order · طلب جديد</button>
              <a href="/">Home</a>
              <a href="/demo">Guided demo walkthrough</a>
              <a href="/phones">Producer phones (demo)</a>
              <a href="/test-log">Tester feedback form</a>
              <a href="/admin">Admin</a>
            </div>
          )}
        </div>
      </header>

      <div className="wa-body">
        <div className="wa-day">Today</div>
        <div className="wa-notice">🔒 Pilot: payments, VAT invoices and deposits are simulated. No money is collected.<br />تجربة: الدفع والفواتير والعربون محاكاة، ولا يُحصّل أي مبلغ.</div>
        <WhatsAppJoinPanel />
        {msgs.map((m, i) => (
          <Bubble key={i} out={m.from === "me"} first={i === 0 || msgs[i - 1].from !== m.from} text={m.text} at={m.at} read />
        ))}
        {busy && <Typing />}
        <div ref={end} />
      </div>

      {msgs.length <= 1 && (
        <div className="wa-quick">{QUICK.map((q) => <button key={q} onClick={() => send(q)} dir="auto">{q}</button>)}</div>
      )}
      <form className="wa-footer" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <div className="wa-input">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message · اكتب رسالة" dir="auto" enterKeyHint="send" />
        </div>
        <button className="wa-send" aria-label="Send" disabled={busy || !text.trim()}><SendIcon /></button>
      </form>
    </div>
  );
}
