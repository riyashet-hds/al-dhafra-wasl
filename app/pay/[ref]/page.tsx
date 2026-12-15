"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import Hadi from "../../Hadi";
import SaduBand from "../../SaduBand";
import "../../landing.css";
import "./pay.css";

type View = {
  ref: string; company: string; city: string; deliverBy: string; createdAt: string;
  tierEn: string; tierAr: string; contentsEn: string; depositPaidAt: string | null; receipt: string | null;
  pricing: { qty: number; unitPriceAed: number; subtotalAed: number; discountPct: number; discountAed: number; netAed: number; vatAed: number; totalAed: number; depositAed: number; balanceAed: number };
};

const aed = (n: number) => "AED " + n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (iso: string) => new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function Pay({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = use(params);
  const [v, setV] = useState<View | null>(null);
  const [missing, setMissing] = useState(false);
  const [method, setMethod] = useState<"card" | "bank">("card");
  const [state, setState] = useState<"idle" | "paying" | "paid">("idle");
  const [receipt, setReceipt] = useState("");

  useEffect(() => {
    fetch(`/api/pay?ref=${encodeURIComponent(ref)}`, { cache: "no-store" }).then(async (r) => {
      if (!r.ok) return setMissing(true);
      const j: View = await r.json();
      setV(j);
      if (j.depositPaidAt) { setState("paid"); setReceipt(j.receipt ?? ""); }
    });
  }, [ref]);

  async function pay() {
    setState("paying");
    await new Promise((r) => setTimeout(r, 1400));
    const r = await fetch("/api/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ref, method }) });
    const j = await r.json();
    if (r.ok) { setReceipt(j.receipt); setState("paid"); } else setState("idle");
  }

  return (
    <div className="lx pay">
      <header className="pay-top">
        <Link href="/" className="lx-nav-brand"><span className="lx-nav-avatar"><Hadi variant="head" /></span>Hadaya Liwa</Link>
        <span className="pay-secure">🔒 Checkout</span>
      </header>
      <SaduBand />

      {missing && <main className="pay-main"><h1 className="display-sm">We couldn&apos;t find order {ref}</h1><p className="lx-lead">Check the link Hadi sent you, or <Link href="/chat">ask Hadi</Link>.</p></main>}
      {!missing && !v && <main className="pay-main"><p className="lx-lead">Loading your order…</p></main>}

      {v && (
        <main className="pay-main">
          <div className="pay-invoice">
            <span className="tag">Order {v.ref}</span>
            <h1 className="display-sm"><span className="fade">Deposit for</span> {v.company}</h1>
            <p className="pay-sub">{v.pricing.qty} × {v.tierEn} box <span lang="ar">({v.tierAr})</span> · deliver by {day(v.deliverBy)}, {v.city}</p>
            <p className="pay-contents">{v.contentsEn}</p>
            <dl className="pay-lines">
              <div><dt>{v.pricing.qty} × AED {v.pricing.unitPriceAed}</dt><dd>{aed(v.pricing.subtotalAed)}</dd></div>
              {v.pricing.discountPct > 0 && <div><dt>Volume discount ({v.pricing.discountPct}%)</dt><dd>− {aed(v.pricing.discountAed)}</dd></div>}
              <div><dt>VAT 5%</dt><dd>{aed(v.pricing.vatAed)}</dd></div>
              <div className="total"><dt>Order total</dt><dd>{aed(v.pricing.totalAed)}</dd></div>
              <div className="due"><dt>Due now: 30% deposit</dt><dd>{aed(v.pricing.depositAed)}</dd></div>
              <div><dt>Balance on delivery</dt><dd>{aed(v.pricing.balanceAed)}</dd></div>
            </dl>
          </div>

          <div className="pay-box">
            {state !== "paid" ? (
              <>
                <div className="pay-methods" role="tablist">
                  <button role="tab" aria-selected={method === "card"} className={method === "card" ? "on" : ""} onClick={() => setMethod("card")}>Card</button>
                  <button role="tab" aria-selected={method === "bank"} className={method === "bank" ? "on" : ""} onClick={() => setMethod("bank")}>Bank transfer</button>
                </div>
                {method === "card" ? (
                  <div className="pay-card" aria-label="Saved company card">
                    <span className="chip" />
                    <span className="num">•••• •••• •••• 4242</span>
                    <span className="row"><span>{v.company}</span><span>12/29</span></span>
                  </div>
                ) : (
                  <dl className="pay-bank">
                    <div><dt>Account name</dt><dd>Hadaya Liwa Cooperative</dd></div>
                    <div><dt>IBAN</dt><dd>AE00 0000 0000 0000 0000 000</dd></div>
                    <div><dt>Reference</dt><dd>{v.ref}</dd></div>
                  </dl>
                )}
                <button className="lx-pill lg pay-btn" onClick={pay} disabled={state === "paying"}>
                  {state === "paying" ? "Processing…" : method === "card" ? `Pay ${aed(v.pricing.depositAed)}` : "I've sent the transfer"}
                </button>
                <p className="pay-note">Pilot checkout: no money moves and no card details are collected.</p>
              </>
            ) : (
              <div className="pay-done">
                <div className="pay-check" aria-hidden>✓</div>
                <h2 className="display-sm">Deposit received</h2>
                <p>{aed(v.pricing.depositAed)} · receipt {receipt}</p>
                <ol className="pay-next">
                  <li><b>Now</b> The families on your order are told to start preparing.</li>
                  <li><b>Before {day(v.deliverBy)}</b> Boxes are packed and delivered to {v.city}.</li>
                  <li><b>On delivery</b> Balance of {aed(v.pricing.balanceAed)}.</li>
                </ol>
                <div className="pay-hadi"><Hadi variant="head" /><span>Shukran! I&apos;ll keep you posted on WhatsApp.</span></div>
                <p className="pay-note">Pilot checkout: no money moved.</p>
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
