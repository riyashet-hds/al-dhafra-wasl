import Link from "next/link";
import CraftArt from "./CraftArt";
import LiwaScene from "./LiwaScene";
import Reveal from "./Reveal";
import { Lang, SiteFooter, SiteNav } from "./SiteChrome";
import "./landing.css";
import { FAMILIES } from "@/lib/families";
import { TIERS } from "@/lib/rules";
import { SEED_MEMBERS } from "@/lib/seed";

const T = {
  en: {
    tag: "The makers", h1a: "Meet the", h1b: " families", sub: "تعرّفوا على الأسر التي تصنع هداياكم", subLang: "ar",
    lead: "Every box is filled by families across Al Dhafra: dates from Liwa groves, Sadu from a ground loom, honey from desert Sidr trees. When your company orders, they share the work. These four families are examples: the network is built to grow to many more families across the region.",
    makes: "Makes", inBoxes: "In the boxes", ready: "Ready this season", boxes: "boxes",
    endTag: "Order", endA: "Gift their", endB: " work", endLead: "Tell Hadi how many boxes you need. Your order is shared between these families.", order: "Order from Hadi",
    note: "Family profiles and photos are illustrative for this pilot (AI-generated images).",
  },
  ar: {
    tag: "الصنّاع", h1a: "تعرّفوا على", h1b: " الأسر", sub: "Meet the families", subLang: "en",
    lead: "كل علبة تملؤها أسر من أنحاء الظفرة: تمور من بساتين ليوا، وسدو من النول الأرضي، وعسل من أشجار السدر. عندما تطلب شركتكم، تتقاسم هذه الأسر العمل. هذه الأسر الأربع مجرد أمثلة، والشبكة مصممة لتضم أسرًا أكثر بكثير من أنحاء المنطقة.",
    makes: "تصنع", inBoxes: "في العلب", ready: "جاهز هذا الموسم", boxes: "علبة",
    endTag: "اطلب", endA: "أهدوا", endB: " صنعتهم", endLead: "أخبروا هادي كم علبة تحتاجون، ويُوزَّع طلبكم على هذه الأسر.", order: "اطلب من هادي",
    note: "ملفات الأسر والصور توضيحية لهذه النسخة التجريبية (صور مولّدة بالذكاء الاصطناعي).",
  },
} as const;

export default function FamiliesView({ lang }: { lang: Lang }) {
  const t = T[lang];
  const ar = lang === "ar";
  return (
    <div className="lx" dir={ar ? "rtl" : "ltr"} lang={lang}>
      <SiteNav lang={lang} path={ar ? "/ar/families" : "/families"} />
      <header className="lx-hero lx-hero-sm">
        <Reveal><span className="tag">{t.tag}</span></Reveal>
        <Reveal delay={80}><h1 className="display"><span className="fade">{t.h1a}</span>{t.h1b}</h1></Reveal>
        <Reveal delay={140}><p className="lx-ar" dir={ar ? "ltr" : "rtl"} lang={t.subLang}>{t.sub}</p></Reveal>
        <Reveal delay={200}><p className="lx-lead center">{t.lead}</p></Reveal>
        <LiwaScene className="lx-hero-scene short" />
      </header>

      {FAMILIES.map((f, i) => {
        const m = SEED_MEMBERS.find((x) => x.id === f.memberId)!;
        return (
          <section key={f.memberId} className={`lx-section fam ${i % 2 ? "flip" : ""}`} id={f.memberId}>
            <Reveal className="fam-art fam-photo">
              <img src={f.photo} alt={ar ? f.taglineAr : f.taglineEn} width={1200} height={800} loading="lazy" />
              <span className="fam-badge"><CraftArt craft={f.craft} /></span>
            </Reveal>
            <Reveal className="fam-text" delay={100}>
              <span className="tag">{ar ? f.placeAr : f.placeEn} · <span lang={ar ? "en" : "ar"}>{ar ? f.placeEn : f.placeAr}</span></span>
              <h2 className="display-sm">{ar ? m.nameAr : m.nameEn}</h2>
              <p className="fam-ar" lang={ar ? "en" : "ar"} dir={ar ? "ltr" : "rtl"}>{ar ? m.nameEn : m.nameAr}</p>
              <p className="fam-tagline">{ar ? f.taglineAr : f.taglineEn}</p>
              <p className="fam-story">{ar ? f.storyAr : f.storyEn}</p>
              <p className="fam-story ar" lang={ar ? "en" : "ar"} dir={ar ? "ltr" : "rtl"}>{ar ? f.storyEn : f.storyAr}</p>
              <dl className="fam-facts">
                <div><dt>{t.makes}</dt><dd>{(ar ? f.makesAr : f.makesEn).join(" · ")}</dd></div>
                <div><dt>{t.inBoxes}</dt><dd>{f.inBoxes.map((id) => { const x = TIERS[id as keyof typeof TIERS]; return ar ? x.nameAr : x.nameEn; }).join(" · ")}</dd></div>
                <div><dt>{t.ready}</dt><dd>{m.stockBoxes} {t.boxes}</dd></div>
              </dl>
            </Reveal>
          </section>
        );
      })}

      <section className="lx-final">
        <Reveal><span className="tag">{t.endTag}</span></Reveal>
        <Reveal delay={80}><h2 className="display"><span className="fade">{t.endA}</span>{t.endB}</h2></Reveal>
        <Reveal delay={140}><p className="lx-lead center">{t.endLead}</p></Reveal>
        <Reveal delay={200}><div className="lx-cta center"><Link href="/chat" className="lx-pill lg">{t.order}</Link></div></Reveal>
        <p className="fam-note">{t.note}</p>
      </section>
      <SiteFooter lang={lang} />
    </div>
  );
}
