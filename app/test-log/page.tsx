"use client";
import { useState } from "react";

const nowLocal = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

export default function TestLog() {
  const [f, setF] = useState({ name: "", role: "buyer", start: nowLocal(), end: nowLocal(), rating: "", quote: "", wouldUse: "" });
  const [status, setStatus] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("Saving…");
    const r = await fetch("/api/test-log", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    const j = await r.json();
    setStatus(r.ok ? "Saved. Thank you! / شكراً لك!" : j.error);
    if (r.ok) setF({ ...f, name: "", rating: "", quote: "", wouldUse: "" });
  }

  return (
    <main>
      <h1>Tester log · سجل الاختبار</h1>
      <p className="sub">One entry per tester session.</p>
      <form onSubmit={submit}>
        <label>Tester name · الاسم</label>
        <input required value={f.name} onChange={set("name")} />
        <label>Role · الدور</label>
        <select value={f.role} onChange={set("role")}>
          <option value="buyer">Buyer (company) · مشتري</option>
          <option value="producer">Producer (member) · منتج</option>
          <option value="other">Other · أخرى</option>
        </select>
        <label>Start time · وقت البدء</label>
        <input required type="datetime-local" value={f.start} onChange={set("start")} />
        <label>End time · وقت الانتهاء</label>
        <input required type="datetime-local" value={f.end} onChange={set("end")} />
        <label>Rating (1–5) · التقييم</label>
        <select required value={f.rating} onChange={set("rating")}>
          <option value="">Choose…</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <label>One quote, in their words · اقتباس</label>
        <textarea rows={3} value={f.quote} onChange={set("quote")} dir="auto" />
        <label>Would use it? · هل ستستخدمه؟</label>
        <select required value={f.wouldUse} onChange={set("wouldUse")}>
          <option value="">Choose…</option>
          <option value="y">Yes · نعم</option>
          <option value="n">No · لا</option>
        </select>
        <p><button>Save</button> {status}</p>
      </form>
      <p><a href="/">← Home</a> · <a href="/chat">Buyer chat</a></p>
    </main>
  );
}
