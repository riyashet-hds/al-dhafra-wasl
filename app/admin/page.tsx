"use client";
import { useCallback, useEffect, useState } from "react";

type Member = { id: string; nameEn: string; nameAr: string; productEn: string; phone: string; stockBoxes: number; seasonEarningsAed: number };
type Alloc = { id: string; orderId: string; memberName: string; phone: string; boxes: number; shareAed: number; status: string; notified: string; respondedAt?: string; offeredBoxes?: number; extra?: boolean };
type Order = { id: string; ref: string; createdAt: string; channel: string; company: string; city: string; deliverBy: string; openBoxes?: number; depositPaidAt?: string; pricing: { tier: string; qty: number; totalAed: number; depositAed: number; discountPct: number } };
type TestLog = { id: string; name: string; role: string; start: string; end: string; rating: number; quote: string; wouldUse: string };
type Data = { mode: { ai: string; storage: string; whatsapp: string }; members: Member[]; orders: Order[]; allocations: Alloc[]; testLogs: TestLog[] };

const aed = (n: number) => "AED " + n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Admin() {
  const [pw, setPw] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [updated, setUpdated] = useState("");

  const load = useCallback(async (p: string) => {
    const r = await fetch("/api/admin", { headers: { "x-admin-password": p }, cache: "no-store" });
    if (r.status === 401) { setErr("Wrong password"); setData(null); sessionStorage.removeItem("hadaya_pw"); return; }
    if (!r.ok) { setErr("Load failed"); return; }
    setErr(""); setData(await r.json()); setUpdated(new Date().toLocaleTimeString());
  }, []);

  useEffect(() => { const p = sessionStorage.getItem("hadaya_pw"); if (p) setPw(p); }, []);
  useEffect(() => {
    if (!pw || !sessionStorage.getItem("hadaya_pw")) return;
    load(pw);
    const t = setInterval(() => load(pw), 5000);
    return () => clearInterval(t);
  }, [pw, data === null, load]); // eslint-disable-line react-hooks/exhaustive-deps

  async function post(body: object) {
    await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json", "x-admin-password": pw }, body: JSON.stringify(body) });
    load(pw);
  }

  if (!data) {
    return (
      <main>
        <h1>Hadaya Liwa admin</h1>
        <form onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem("hadaya_pw", pw); load(pw); }}>
          <label>Password</label>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <p><button>Open dashboard</button></p>
          {err && <p style={{ color: "var(--bad)" }}>{err}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="wide">
      <h1>Hadaya Liwa admin</h1>
      <p className="sub">Refreshes every 5 s · last update {updated}. Payments, VAT and deposits are simulated.</p>
      <div className="banner">Mode · assistant: <b>{data.mode.ai}</b> · storage: <b>{data.mode.storage}</b> · WhatsApp: <b>{data.mode.whatsapp}</b> · <a href="/phones">producer phones</a>{" "}
        <button className="ghost" onClick={() => { if (confirm("Delete all orders, chats and simulated messages, and restore member stock? Tester logs and member phones are kept.")) post({ action: "reset" }); }}>Reset demo data</button></div>

      <h2>Orders ({data.orders.length})</h2>
      {data.orders.length === 0 && <p className="sub">No orders yet.</p>}
      {data.orders.map((o) => {
        const allocs = data.allocations.filter((a) => a.orderId === o.id);
        const acc = allocs.filter((a) => a.status === "accepted").length;
        return (
          <div key={o.id} style={{ marginBottom: 18 }}>
            <b>{o.ref}</b> · {o.company} · {o.pricing.qty} × {o.pricing.tier} · {aed(o.pricing.totalAed)} (deposit {aed(o.pricing.depositAed)}, {o.depositPaidAt ? "paid (demo checkout)" : "due"}) · deliver by {o.deliverBy}, {o.city} · via {o.channel} · {new Date(o.createdAt).toLocaleString()} · <b>{acc}/{allocs.length} accepted</b>{(o.openBoxes ?? 0) > 0 && <> · <span className="pill pending">{o.openBoxes} boxes open</span></>}
            <table>
              <thead><tr><th>Producer</th><th>Boxes</th><th>Share</th><th>Status</th><th>WhatsApp</th><th></th></tr></thead>
              <tbody>
                {allocs.map((a) => (
                  <tr key={a.id}>
                    <td>{a.memberName}<br /><small>{a.phone || "no phone"}</small></td>
                    <td>{a.boxes}{a.offeredBoxes != null && <small> {a.extra ? `(+${a.boxes - a.offeredBoxes} extra)` : `of ${a.offeredBoxes}`}</small>}</td>
                    <td>{aed(a.shareAed)}</td>
                    <td><span className={`pill ${a.status}`}>{a.status}</span>{a.respondedAt && <><br /><small>{new Date(a.respondedAt).toLocaleTimeString()}</small></>}</td>
                    <td><small>{a.notified.startsWith("not-sent") ? a.notified : a.notified === "simulated" ? "simulated" : "sent"}</small></td>
                    <td>
                      <button className="ghost" onClick={() => post({ action: "allocation", id: a.id, status: "accepted" })}>accept</button>{" "}
                      <button className="ghost" onClick={() => post({ action: "allocation", id: a.id, status: "declined" })}>decline</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}

      <h2>Members</h2>
      <table>
        <thead><tr><th>Member</th><th>Product</th><th>Stock</th><th>Season earnings</th><th>WhatsApp phone</th></tr></thead>
        <tbody>
          {data.members.map((m) => (
            <tr key={m.id}>
              <td>{m.nameEn}<br /><small dir="rtl">{m.nameAr}</small></td>
              <td>{m.productEn}</td>
              <td>{m.stockBoxes}</td>
              <td>{aed(m.seasonEarningsAed)}</td>
              <td>
                <form onSubmit={(e) => { e.preventDefault(); const v = (e.currentTarget.elements.namedItem("p") as HTMLInputElement).value; post({ action: "member", id: m.id, phone: v }); }} style={{ display: "flex", gap: 4 }}>
                  <input name="p" defaultValue={m.phone} placeholder="+9715…" style={{ padding: 4 }} />
                  <button className="ghost">save</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Test log ({data.testLogs.length})</h2>
      <table>
        <thead><tr><th>Name</th><th>Role</th><th>Start → end</th><th>Rating</th><th>Would use</th><th>Quote</th></tr></thead>
        <tbody>
          {data.testLogs.map((t) => (
            <tr key={t.id}><td>{t.name}</td><td>{t.role}</td><td>{t.start} → {t.end}</td><td>{t.rating}/5</td><td>{t.wouldUse}</td><td>{t.quote}</td></tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
