import { WhatsAppJoinSection } from "./WhatsAppJoin";
import Link from "next/link";
import Hadi from "./Hadi";
import LiwaScene from "./LiwaScene";
import Reveal from "./Reveal";
import SaduBand from "./SaduBand";
import { Lang, SiteFooter, SiteNav } from "./SiteChrome";
import "./landing.css";
import { FAMILIES } from "@/lib/families";
import { allocate, memberShareAed, price, TIERS } from "@/lib/rules";
import { SEED_MEMBERS } from "@/lib/seed";

const aed = (n: number, dp = 0) => n.toLocaleString("en", { minimumFractionDigits: dp, maximumFractionDigits: dp });

// Worked example, computed by the same rules the assistant uses.
const EX_QTY = 250;
const ex = price(EX_QTY, "signature");
const exSplit = allocate(EX_QTY, SEED_MEMBERS).map((a) => {
  const m = SEED_MEMBERS.find((x) => x.id === a.memberId)!;
  return { ...a, m, f: FAMILIES.find((f) => f.memberId === a.memberId)!, share: memberShareAed(a.boxes, ex) };
});

const T = {
  en: {
    tag: "Corporate gifts from Al Dhafra",
    h1a: "Gifts made by", h1b: "the families of Al Dhafra",
    one: "Corporate gifting from the heart of Al Dhafra. Your business orders, we curate each box from the region's family producers, and deliver a gift that carries its heritage.",
    sub: "هدايا الشركات من قلب الظفرة، ننسّقها من أسرها المنتجة", subLang: "ar",
    order: "Order on WhatsApp with Hadi", demo: "Watch the 1-minute demo →",
    bubbleT: "Marhaba, I'm Hadi.", bubble: "I'm the Hadaya Liwa assistant on WhatsApp. Tell me how many gift boxes your company needs, and the families of Al Dhafra will make them.",
    bubbleSub: "مرحباً، أنا هادي. أخبروني كم علبة هدايا تحتاجون.", bubbleSubLang: "ar",
    st1: "Khalas dates from Liwa groves.", st2: " Sadu woven on a ground loom. ", st3: "Bakhoor and Sidr honey from the desert.", st4: " Every box is made by hand, and every order becomes a season's work for a family.",
    howTag: "How it works", howA: "From one message", howB: " to four families",
    flow: [["💬", "1. You message us", "Text Hadi, our WhatsApp assistant: how many gift boxes you need", "buyer"], ["👨‍👩‍👧", "2. Families make them", "Local families in Al Dhafra make the dates, honey and weaving by hand", "fam"], ["🎁", "3. We put the box together", "We check everything and pack it into one gift box", "hadi"], ["🚚", "4. You get your gifts", "Delivered to your office, on your date", "buyer"]],
    loop: <>The money from your order goes to <b>the families who made your gifts</b>.</>,
    steps: [
      ["Message Hadi on WhatsApp", "Hadi is our WhatsApp assistant. Write in Arabic or English. Tell him how many boxes, which box or your budget, the date, the city and your company."],
      ["Get your quote", "Fixed prices per box, 5% off from 200 boxes and 8% from 500, plus VAT. Confirm and pay a 30% deposit to start."],
      ["The families say what they can make", "Your order goes out to the families on WhatsApp. Each replies with how many boxes they can make, and anything left is offered to the others."],
      ["Boxes made by hand, delivered", "Dates, Sadu, bakhoor and honey are packed in Al Dhafra and delivered by your date. The balance is due on delivery."],
    ],
    chat: ["We need 250 Signature boxes for National Day", "Lovely. What date should they arrive?", "28 December, Abu Dhabi", `Total AED ${aed(ex.totalAed, 2)} with ${ex.discountPct}% off and VAT. Shall I confirm?`],
    boxTag: "Gift boxes", boxA: "Three boxes,", boxB: " fixed prices",
    rules: ["5% off from 200 boxes", "8% off from 500", "5% VAT", "30% deposit", "at least 7 days' notice"],
    famTag: "The families", famA: "One order,", famB: " four families",
    famLead: `An order of ${EX_QTY} Signature boxes (AED ${aed(ex.totalAed, 2)}) is offered to the families by how much each has ready. Each replies with how many they can make, and any boxes left are offered to the others. These four are examples; many more families can join.`,
    boxes: "boxes", meet: "Meet the families →", heritage: "Discover Al Dhafra's heritage →",
    whyTag: "For businesses", whyA: "Why companies", whyB: " gift with us",
    why: [
      ["A gift with a story", "Not another generic hamper. Every box carries Liwa dates, Sadu and desert honey, with the story of the family who made it."],
      ["Impact you can report", "Your order pays Al Dhafra families directly. You can see which families made your boxes and what they earned, ready for your CSR or ESG report."],
      ["Proudly Emirati", "Made in the UAE by Emirati families, keeping heritage crafts like Sadu alive, in step with national priorities such as Make it in the Emirates."],
      ["Easy for your team", "One WhatsApp message, fixed prices, volume discounts, one supplier and one invoice, in Arabic or English, for 10 boxes or 1,000."],
    ],
    modelTag: "The model", modelA: "Amul did it", modelB: " for milk. We're doing it for Al Dhafra.",
    modelLead: "India's White Revolution turned millions of small dairy farmers into a cooperative that competes with the biggest brands. We follow the same idea: families make, we pool, brand, sell and deliver.",
    modelLink: "Read the story →",
    endTag: "Ramadan · Eid · National Day", endA: "Ready to", endB: " order?", endLead: "Hadi, our WhatsApp assistant, takes your order in about two minutes, in Arabic or English.",
  },
  ar: {
    tag: "هدايا الشركات من الظفرة",
    h1a: "هدايا تصنعها", h1b: "أسر الظفرة",
    one: "هدايا الشركات من قلب الظفرة. تطلب شركتكم، وننسّق كل علبة من الأسر المنتجة في المنطقة، ونوصل لكم هدية تحمل تراثها.",
    sub: "Corporate gifting from the heart of Al Dhafra", subLang: "en",
    order: "اطلبوا عبر واتساب مع هادي", demo: "← شاهد العرض في دقيقة",
    bubbleT: "مرحباً، أنا هادي.", bubble: "أنا مساعد هدايا ليوا على واتساب. أخبروني كم علبة هدايا تحتاج شركتكم، وستصنعها لكم أسر الظفرة.",
    bubbleSub: "Marhaba, I'm Hadi.", bubbleSubLang: "en",
    st1: "تمور خلاص من بساتين ليوا.", st2: " سدو منسوج على النول الأرضي. ", st3: "بخور وعسل سدر من الصحراء.", st4: " كل علبة مصنوعة يدوياً، وكل طلب يصبح موسم عمل لأسرة.",
    howTag: "كيف نعمل", howA: "من رسالة واحدة", howB: " إلى أربع أسر",
    flow: [["💬", "١. راسلونا", "اكتبوا لهادي، مساعدنا على واتساب: كم علبة هدايا تحتاجون", "buyer"], ["👨‍👩‍👧", "٢. الأسر تصنعها", "أسر محلية في الظفرة تصنع التمور والعسل والسدو يدوياً", "fam"], ["🎁", "٣. نجمع العلبة", "نتأكد من كل شيء ونرتّبه في علبة هدية واحدة", "hadi"], ["🚚", "٤. تصلكم الهدايا", "توصيل إلى مكتبكم في الموعد الذي تحددونه", "buyer"]],
    loop: <>قيمة طلبكم تذهب إلى <b>الأسر التي صنعت هداياكم</b>.</>,
    steps: [
      ["راسلوا هادي على واتساب", "هادي مساعدنا على واتساب. اكتبوا بالعربية أو الإنجليزية. أخبروه بعدد العلب، ونوع العلبة أو ميزانيتكم، والتاريخ، والمدينة، واسم الشركة."],
      ["استلموا عرض السعر", "أسعار ثابتة للعلبة، خصم 5% من 200 علبة و8% من 500، مع ضريبة القيمة المضافة. أكّدوا وادفعوا عربوناً 30% للبدء."],
      ["الأسر تحدد ما تستطيع صنعه", "يصل طلبكم إلى الأسر عبر واتساب. ترد كل أسرة بعدد العلب الذي تستطيع تجهيزه، ويُعرض الباقي على الأسر الأخرى."],
      ["علب يدوية تصلكم", "تُعبأ التمور والسدو والبخور والعسل في الظفرة وتصلكم في موعدكم. يُدفع الباقي عند التسليم."],
    ],
    chat: ["نحتاج 250 علبة مميزة لليوم الوطني", "جميل. متى تريدون التسليم؟", "28 ديسمبر، أبوظبي", `المجموع ${aed(ex.totalAed, 2)} درهم مع خصم ${ex.discountPct}% والضريبة. هل أؤكد الطلب؟`],
    boxTag: "علب الهدايا", boxA: "ثلاث علب،", boxB: " بأسعار ثابتة",
    rules: ["خصم 5% من 200 علبة", "خصم 8% من 500", "ضريبة 5%", "عربون 30%", "إشعار قبل 7 أيام على الأقل"],
    famTag: "الأسر", famA: "طلب واحد،", famB: " أربع أسر",
    famLead: `طلب من ${EX_QTY} علبة مميزة (${aed(ex.totalAed, 2)} درهم) يُعرض على الأسر حسب ما لدى كل منها. ترد كل أسرة بعدد ما تستطيع صنعه، ويُعرض الباقي على الأسر الأخرى. هذه الأسر الأربع أمثلة فقط، ويمكن لأسر أكثر بكثير الانضمام.`,
    boxes: "علبة", meet: "← تعرّفوا على الأسر", heritage: "← اكتشفوا تراث الظفرة",
    whyTag: "للشركات", whyA: "لماذا تختار الشركات", whyB: " هداياها معنا",
    why: [
      ["هدية لها حكاية", "ليست سلة هدايا عادية. كل علبة تحمل تمور ليوا والسدو وعسل الصحراء، مع حكاية الأسرة التي صنعتها."],
      ["أثر يمكنكم قياسه", "يذهب طلبكم مباشرة إلى أسر الظفرة. ترون أي الأسر صنعت علبكم وكم كسبت، جاهزاً لتقارير المسؤولية المجتمعية والاستدامة."],
      ["صناعة إماراتية", "صُنعت في الإمارات بأيدي أسر إماراتية، تحفظ حرفاً تراثية مثل السدو، انسجاماً مع أولويات وطنية مثل اصنع في الإمارات."],
      ["سهلة لفريقكم", "رسالة واتساب واحدة، أسعار ثابتة، خصومات على الكميات، مورّد واحد وفاتورة واحدة، بالعربية أو الإنجليزية، من 10 علب إلى 1000."],
    ],
    modelTag: "النموذج", modelA: "فعلتها أمول", modelB: " مع الحليب، ونفعلها مع الظفرة.",
    modelLead: "حوّلت الثورة البيضاء في الهند ملايين مزارعي الألبان الصغار إلى تعاونية تنافس أكبر العلامات. نتبع الفكرة نفسها: الأسر تصنع، ونحن نجمع ونسوّق ونبيع ونوصل.",
    modelLink: "← اقرأوا القصة",
    endTag: "رمضان · العيد · اليوم الوطني", endA: "جاهزون", endB: " للطلب؟", endLead: "يأخذ هادي، مساعدنا على واتساب، طلبكم في دقيقتين تقريباً، بالعربية أو الإنجليزية.",
  },
} as const;

export default function LandingView({ lang }: { lang: Lang }) {
  const t = T[lang];
  const ar = lang === "ar";
  const fam = ar ? "/ar/families" : "/families";
  return (
    <div className="lx" dir={ar ? "rtl" : "ltr"} lang={lang}>
      <SiteNav lang={lang} path={ar ? "/ar" : "/"} />

      <header className="lx-hero">
        <Reveal><span className="tag">{t.tag}</span></Reveal>
        <Reveal delay={80}><h1 className="display"><span className="fade">{t.h1a}</span> {t.h1b}</h1></Reveal>
        <Reveal delay={120}><p className="lx-oneliner">{t.one}</p></Reveal>
        <Reveal delay={160}><p className="lx-ar" dir={ar ? "ltr" : "rtl"} lang={t.subLang}>{t.sub}</p></Reveal>
        <Reveal delay={220}>
          <div className="lx-cta">
            <Link href="/chat" className="lx-pill lg">{t.order}</Link>
            <Link href="/demo" className="lx-link">{t.demo}</Link>
          </div>
        </Reveal>
        <Reveal delay={300} className="lx-hero-stage">
          <div className="lx-bubble">
            <b>{t.bubbleT}</b>
            <span>{t.bubble}</span>
            <span dir={ar ? "ltr" : "rtl"} lang={t.bubbleSubLang} className="lx-bubble-ar">{t.bubbleSub}</span>
          </div>
          <Hadi className="lx-hadi" />
        </Reveal>
        <LiwaScene className="lx-hero-scene" />
      </header>
      <SaduBand />

      <section className="lx-statement lx-photo-band" style={{ backgroundImage: "url(/img/liwa-panorama.webp)" }}>
        <Reveal><p className="display-md"><span className="fade">{t.st1}</span>{t.st2}<span className="fade">{t.st3}</span>{t.st4}</p></Reveal>
        <Reveal delay={120}><div className="lx-cta center"><Link href={ar ? "/ar/heritage" : "/heritage"} className="lx-link">{t.heritage}</Link></div></Reveal>
      </section>

      <section className="lx-section" id="how">
        <Reveal className="lx-head"><span className="tag">{t.howTag}</span><h2 className="display-sm"><span className="fade">{t.howA}</span>{t.howB}</h2></Reveal>
        <Reveal className="lx-flow" delay={60}>
          <ol>
            {t.flow.map(([icon, title, d, kind], i) => (
              <li key={title} className={kind}>
                <span className="ico" aria-hidden>{icon}</span>
                <b>{title}</b>
                <small>{d}</small>
                {i < t.flow.length - 1 && <span className="arrow" aria-hidden />}
              </li>
            ))}
          </ol>
          <p className="lx-flow-loop"><span aria-hidden>♥</span> {t.loop}</p>
        </Reveal>
        <div className="lx-how">
          <ol className="lx-steps">
            {t.steps.map(([title, d], i) => (
              <Reveal as="li" key={title} delay={i * 90}>
                <span className="num">0{i + 1}</span>
                <div><b>{title}</b><p>{d}</p></div>
              </Reveal>
            ))}
          </ol>
          <Reveal className="lx-how-visual" delay={120}>
            <div className="lx-mini-chat">
              {t.chat.map((m, i) => <div key={i} className={`m ${i % 2 ? "in" : "out"}`}>{m}</div>)}
            </div>
            <div className="lx-mini-hadi"><Hadi variant="head" /></div>
          </Reveal>
        </div>
      </section>

      <WhatsAppJoinSection lang={lang} />

      <section className="lx-section" id="boxes">
        <Reveal className="lx-head center"><span className="tag">{t.boxTag}</span><h2 className="display-sm"><span className="fade">{t.boxA}</span>{t.boxB}</h2></Reveal>
        <Reveal className="lx-box-photo">
          <img src="/img/gift-box.webp" alt={ar ? "علبة هدايا بشريط سدو فيها تمور وعسل وكيس بخور" : "A gift box with a Sadu band, holding dates, honey and a bakhoor pouch"} width={1200} height={800} loading="lazy" />
        </Reveal>
        <div className="lx-tiers">
          {Object.values(TIERS).map((tier, i) => (
            <Reveal key={tier.id} delay={i * 100} className={`lx-tier ${tier.id === "signature" ? "hi" : ""}`}>
              <span className="lx-tier-name">{ar ? tier.nameAr : tier.nameEn} <span lang={ar ? "en" : "ar"}>{ar ? tier.nameEn : tier.nameAr}</span></span>
              <span className="lx-tier-price" dir="ltr"><small>AED</small>{tier.priceAed}</span>
              <p>{ar ? tier.contentsAr : tier.contentsEn}</p>
              <p dir={ar ? "ltr" : "rtl"} lang={ar ? "en" : "ar"} className="ar">{ar ? tier.contentsEn : tier.contentsAr}</p>
              {tier.id === "signature" && <span className="lx-tier-glow" />}
            </Reveal>
          ))}
        </div>
        <Reveal><p className="lx-rules">{t.rules.map((r, i) => <span key={r}>{i > 0 && <i />} {r}</span>)}</p></Reveal>
      </section>

      <section className="lx-section" id="families">
        <Reveal className="lx-head"><span className="tag">{t.famTag}</span><h2 className="display-sm"><span className="fade">{t.famA}</span>{t.famB}</h2></Reveal>
        <Reveal><p className="lx-lead">{t.famLead}</p></Reveal>
        <div className="lx-split">
          {exSplit.map((a, i) => (
            <Reveal key={a.memberId} delay={i * 80} className="lx-split-row">
              <Link href={`${fam}#${a.memberId}`} className="who">
                <img src={a.f.photo} alt="" className="who-art who-photo" width={46} height={46} loading="lazy" />
                <span><b>{ar ? a.m.nameAr : a.m.nameEn}</b><small>{ar ? a.f.placeAr : a.f.placeEn} · {ar ? a.m.productAr : a.m.productEn}</small></span>
              </Link>
              <span className="bar"><i style={{ width: `${(a.boxes / exSplit[0].boxes) * 100}%` }} /></span>
              <span className="n"><b>{a.boxes}</b> {t.boxes}</span>
              <span className="aed" dir="ltr">AED {aed(a.share, 2)}</span>
            </Reveal>
          ))}
        </div>
        <Reveal><div className="lx-cta left"><Link href={fam} className="lx-link">{t.meet}</Link></div></Reveal>
      </section>

      <section className="lx-section" id="why">
        <Reveal className="lx-head"><span className="tag">{t.whyTag}</span><h2 className="display-sm"><span className="fade">{t.whyA}</span>{t.whyB}</h2></Reveal>
        <ol className="lx-why">
          {t.why.map(([title, d], i) => (
            <Reveal as="li" key={title} delay={i * 80}>
              <span className="num">0{i + 1}</span>
              <b>{title}</b>
              <p>{d}</p>
            </Reveal>
          ))}
        </ol>
        <Reveal className="lx-model">
          <span className="tag">{t.modelTag}</span>
          <p className="display-sm"><span className="fade">{t.modelA}</span>{t.modelB}</p>
          <p className="lx-lead">{t.modelLead}</p>
          <Link href={ar ? "/ar/heritage#model" : "/heritage#model"} className="lx-link">{t.modelLink}</Link>
        </Reveal>
      </section>

      <section className="lx-final">
        <Reveal><span className="tag">{t.endTag}</span></Reveal>
        <Reveal delay={80}><h2 className="display"><span className="fade">{t.endA}</span>{t.endB}</h2></Reveal>
        <Reveal delay={140}><p className="lx-lead center">{t.endLead}</p></Reveal>
        <Reveal delay={200}><div className="lx-cta center"><Link href="/chat" className="lx-pill lg">{t.order}</Link><Link href={fam} className="lx-link">{t.meet}</Link></div></Reveal>
        <div className="lx-final-hadi"><Hadi variant="head" /></div>
      </section>

      <SiteFooter lang={lang} />
    </div>
  );
}
