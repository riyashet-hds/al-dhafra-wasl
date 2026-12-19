"use client";
// How to reach Hadi on real WhatsApp (Twilio sandbox): the number, the join code and a QR code.
// Details come from GET /api/whatsapp, so they can change in Vercel without a rebuild.
import Link from "next/link";
import { useEffect, useState } from "react";
import "./whatsapp-join.css";

type Info = { live: false } | { live: true; number: string; join: string; link: string; qr: string };
type Lang = "en" | "ar";

const T = {
  en: {
    tag: "On WhatsApp", title: ["Talk to Hadi", " on WhatsApp"],
    lead: "Our pilot uses a WhatsApp test number from Twilio. Join it once, then order the way you'd message a colleague.",
    s1: "Save this number in your phone", s2: "Send this message to join our pilot", s3: "Say hello to Hadi, e.g. “We need 150 gift boxes for National Day”",
    scan: "Or scan with your phone camera", open: "Open WhatsApp", copy: "Copy", copied: "Copied",
    noWa: "No WhatsApp? Use the web chat", noWaHere: "No WhatsApp? Just keep chatting here.",
    soon: "Our WhatsApp number is being connected. For now, order in the web chat: it's the same Hadi.",
    toggle: "Use real WhatsApp", hide: "Hide",
  },
  ar: {
    tag: "على واتساب", title: ["تحدّث مع هادي", " على واتساب"],
    lead: "نستخدم في التجربة رقم واتساب تجريبياً من Twilio. انضم مرة واحدة، ثم اطلب كما تراسل زميلاً.",
    s1: "احفظ هذا الرقم في هاتفك", s2: "أرسل هذه الرسالة للانضمام إلى التجربة", s3: "قل مرحباً لهادي، مثلاً: «نحتاج 150 علبة هدايا لليوم الوطني»",
    scan: "أو امسح الرمز بكاميرا الهاتف", open: "افتح واتساب", copy: "نسخ", copied: "تم النسخ",
    noWa: "لا تستخدم واتساب؟ استخدم المحادثة على الموقع", noWaHere: "لا تستخدم واتساب؟ تابع المحادثة هنا.",
    soon: "نعمل على ربط رقم واتساب. حالياً اطلب عبر المحادثة على الموقع، إنه هادي نفسه.",
    toggle: "استخدم واتساب", hide: "إخفاء",
  },
};

function useInfo() {
  const [info, setInfo] = useState<Info | null>(null);
  useEffect(() => { fetch("/api/whatsapp").then((r) => r.json()).then(setInfo).catch(() => setInfo({ live: false })); }, []);
  return info;
}

function Copy({ text, t }: { text: string; t: (typeof T)["en"] }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="wj-copy" onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}>
      {done ? t.copied : t.copy}
    </button>
  );
}

function Steps({ info, t }: { info: Extract<Info, { live: true }>; t: (typeof T)["en"] }) {
  return (
    <div className="wj-grid">
      <ol className="wj-steps">
        <li><span className="wj-n">1</span><div><p>{t.s1}</p><code dir="ltr">{info.number}</code> <Copy text={info.number.replace(/\s/g, "")} t={t} /></div></li>
        <li><span className="wj-n">2</span><div><p>{t.s2}</p><code dir="ltr">{info.join}</code> <Copy text={info.join} t={t} /></div></li>
        <li><span className="wj-n">3</span><div><p>{t.s3}</p></div></li>
      </ol>
      <div className="wj-qr">
        <div className="wj-qr-img" dangerouslySetInnerHTML={{ __html: info.qr }} aria-label="QR code that opens WhatsApp with the join message" role="img" />
        <small>{t.scan}</small>
        <a className="wj-open" href={info.link} target="_blank" rel="noopener noreferrer">{t.open}</a>
      </div>
    </div>
  );
}

/** Home page section. */
export function WhatsAppJoinSection({ lang }: { lang: Lang }) {
  const t = T[lang];
  const info = useInfo();
  return (
    <section className="lx-section wj" id="whatsapp">
      <div className="lx-head">
        <span className="tag">{t.tag}</span>
        <h2 className="display-sm"><span className="fade">{t.title[0]}</span>{t.title[1]}</h2>
        <p className="lx-lead">{t.lead}</p>
      </div>
      {info?.live ? <Steps info={info} t={t} /> : <p className="wj-soon">{info ? t.soon : "…"}</p>}
      <Link href="/chat" className="lx-link wj-web">{t.noWa} {lang === "ar" ? "←" : "→"}</Link>
    </section>
  );
}

/** Collapsible panel inside /chat. Hidden until the sandbox is configured. */
export function WhatsAppJoinPanel() {
  const info = useInfo();
  const [open, setOpen] = useState(false);
  if (!info?.live) return null;
  const t = T.en, a = T.ar;
  return (
    <div className="wj-panel">
      <button type="button" className="wj-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        📱 {open ? `${t.hide} · ${a.hide}` : `${t.toggle} · ${a.toggle}`}
      </button>
      {open && (
        <div className="wj-panel-body">
          <Steps info={info} t={t} />
          <p className="wj-here">{t.noWaHere}<br />{a.noWaHere}</p>
        </div>
      )}
    </div>
  );
}
