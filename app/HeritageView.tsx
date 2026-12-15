import Link from "next/link";
import Reveal from "./Reveal";
import SaduBand from "./SaduBand";
import { Lang, SiteFooter, SiteNav } from "./SiteChrome";
import "./landing.css";

type Block = { tag: string; title: [string, string]; body: string; img?: string; alt?: string };

const T: Record<Lang, {
  tag: string; h1a: string; h1b: string; sub: string; subLang: string; lead: string;
  blocks: Block[]; whyTag: string; whyA: string; whyB: string;
  roles: [string, string, string][];
  model: { tag: string; a: string; b: string; paras: string[]; steps: [string, string, string][] };
  endA: string; endB: string; endLead: string; order: string; families: string; note: string;
}> = {
  en: {
    tag: "Al Dhafra · الظفرة", h1a: "Where the", h1b: " UAE's story began", sub: "حيث بدأت الحكاية", subLang: "ar",
    lead: "Al Dhafra is the western region of Abu Dhabi and its largest: a land of high dunes, palm oases and old forts at the edge of the Empty Quarter. Its families still grow, weave and make what generations before them did.",
    blocks: [
      { tag: "The land", title: ["Dunes, oases", " and the Empty Quarter"], img: "/img/liwa-panorama.webp", alt: "Liwa dunes at sunset with palms, a fort and a camel caravan",
        body: "The Liwa Oasis curves along the northern edge of the Rub' al Khali, the Empty Quarter, one of the largest sand deserts on earth. Villages sit between some of the tallest dunes in the world, such as Moreeb, with date groves fed by wells beneath the sand." },
      { tag: "History", title: ["Where Abu Dhabi", " began"], img: "/img/fort.webp", alt: "A mud-brick fort with a watchtower among palms and dunes in a Liwa oasis",
        body: "The Bani Yas tribes lived in the Liwa oases long before Abu Dhabi city existed, farming dates in summer and moving with their herds in winter. In the 18th century some moved to the coast and founded Abu Dhabi on the island. Mud-brick forts in Liwa still guard the old oasis villages." },
      { tag: "Living crafts", title: ["Dates, Sadu,", " honey and bakhoor"], img: "/img/m3-sadu.webp", alt: "Hands weaving a red and black Sadu textile on a ground loom",
        body: "Khalas and Fard dates from Liwa groves. Al Sadu, Bedouin weaving on a ground loom, listed by UNESCO in 2011 as intangible heritage in need of urgent safeguarding. Sidr honey from desert trees, and bakhoor blended at home. These skills are passed down in families, and they only survive if they earn a living." },
      { tag: "Festivals", title: ["A region that", " celebrates"], img: "/img/m1-dates.webp", alt: "Hands sorting fresh dates on a palm-frond mat in a Liwa grove",
        body: "Every summer the Liwa Date Festival brings growers together to show their harvest, and every winter the Al Dhafra Festival in Madinat Zayed celebrates camels, falconry, Sadu and the crafts of the desert. Visitors come for a few weeks; the families are there all year." },
    ],
    whyTag: "What we do", whyA: "We are the bridge", whyB: " between your business and Al Dhafra's families",
    roles: [
      ["🏢", "Your business", "Orders gift boxes for Ramadan, Eid, National Day or any occasion, on WhatsApp with Hadi."],
      ["🤝", "Hadaya Liwa", "Curates the box, chooses the families, checks quality, packs everything into one gift and delivers it."],
      ["👨‍👩‍👧", "Al Dhafra families", "Make the dates, honey, Sadu and bakhoor by hand, and are paid for every box they make."],
    ],
    model: {
      tag: "The model", a: "Inspired by Amul", b: " and India's White Revolution",
      paras: [
        "In 1946, dairy farmers in Anand, Gujarat, each with only a few buffaloes, formed a cooperative so that middlemen could no longer set their price. That cooperative became Amul. From 1970, Operation Flood, led by Dr Verghese Kurien, spread the model across India's villages, and India became the world's largest milk producer. It became known as the White Revolution.",
        "The idea was simple: one farmer is too small to reach the big buyers, but thousands together are not. The cooperative collects, checks quality, builds the brand and sells; the farmers own it and keep most of what the customer pays.",
        "Hadaya Liwa applies the same idea to Al Dhafra. One family with a palm grove or a loom can't supply a company's 500 Ramadan gifts. Together, with us handling the orders, quality, packing and delivery, they can.",
      ],
      steps: [["🐄", "Amul", "Small dairy farmers pool their milk"], ["🌴", "Hadaya Liwa", "Al Dhafra families pool their dates, honey, Sadu and bakhoor"], ["🏷️", "Both", "One trusted brand sells to big buyers and pays the makers"]],
    },
    endA: "Give a gift", endB: " with a story", endLead: "Every box carries a piece of Al Dhafra, and steady work for the families who keep it alive.",
    order: "Order on WhatsApp with Hadi", families: "Meet the families →",
    note: "Photos are AI-generated illustrations.",
  },
  ar: {
    tag: "الظفرة · Al Dhafra", h1a: "حيث بدأت", h1b: " حكاية الإمارات", sub: "Where the UAE's story began", subLang: "en",
    lead: "الظفرة هي المنطقة الغربية في أبوظبي وأكبر مناطقها: أرض الكثبان العالية والواحات والحصون القديمة على حافة الربع الخالي. وما زالت أسرها تزرع وتنسج وتصنع كما فعل أجدادها.",
    blocks: [
      { tag: "الأرض", title: ["كثبان وواحات", " والربع الخالي"], img: "/img/liwa-panorama.webp", alt: "كثبان ليوا عند الغروب مع النخيل والحصن وقافلة الجمال",
        body: "تمتد واحة ليوا على الحافة الشمالية للربع الخالي، من أكبر الصحاري الرملية في العالم. تقع قراها بين أعلى الكثبان في العالم مثل تل مرعب، وتسقي بساتين نخيلها آبار تحت الرمال." },
      { tag: "التاريخ", title: ["من هنا", " بدأت أبوظبي"], img: "/img/fort.webp", alt: "حصن من الطين ببرج مراقبة بين النخيل والكثبان في واحة ليوا",
        body: "عاشت قبائل بني ياس في واحات ليوا قبل قيام مدينة أبوظبي بزمن طويل، تزرع النخيل صيفاً وترحل مع مواشيها شتاءً. وفي القرن الثامن عشر انتقل بعضهم إلى الساحل وأسسوا أبوظبي على الجزيرة. وما زالت حصون الطين في ليوا تحرس قرى الواحة القديمة." },
      { tag: "حِرف حيّة", title: ["تمور وسدو", " وعسل وبخور"], img: "/img/m3-sadu.webp", alt: "أيدٍ تنسج السدو الأحمر والأسود على النول الأرضي",
        body: "تمور الخلاص والفرض من بساتين ليوا. والسدو، النسيج البدوي على النول الأرضي، أدرجته اليونسكو عام 2011 في قائمة التراث غير المادي الذي يحتاج إلى صون عاجل. وعسل السدر من أشجار الصحراء، والبخور الذي يُخلط في البيوت. تتوارث الأسر هذه المهارات، ولا تبقى إلا إذا كانت مصدر رزق." },
      { tag: "المهرجانات", title: ["منطقة", " تحتفي بتراثها"], img: "/img/m1-dates.webp", alt: "أيدٍ تفرز التمر الطازج على حصير من سعف النخيل",
        body: "كل صيف يجمع مهرجان ليوا للرطب المزارعين لعرض محصولهم، وكل شتاء يحتفي مهرجان الظفرة في مدينة زايد بالإبل والصقور والسدو وحِرف الصحراء. يأتي الزوار لأسابيع، أما الأسر فهنا طوال العام." },
    ],
    whyTag: "ماذا نفعل", whyA: "نحن الجسر", whyB: " بين شركتكم وأسر الظفرة",
    roles: [
      ["🏢", "شركتكم", "تطلب علب الهدايا لرمضان أو العيد أو اليوم الوطني أو أي مناسبة، عبر واتساب مع هادي."],
      ["🤝", "هدايا ليوا", "ننسّق العلبة، ونختار الأسر، ونتحقق من الجودة، ونجمع كل شيء في هدية واحدة ونوصلها."],
      ["👨‍👩‍👧", "أسر الظفرة", "تصنع التمور والعسل والسدو والبخور يدوياً، وتحصل على أجر كل علبة تصنعها."],
    ],
    model: {
      tag: "النموذج", a: "مستوحى من أمول", b: " والثورة البيضاء في الهند",
      paras: [
        "في عام 1946 اجتمع مزارعو الألبان في آناند بولاية غوجارات، ولكل منهم بضع جواميس فقط، في تعاونية حتى لا يحدد الوسطاء أسعارهم. أصبحت تلك التعاونية أمول. ومنذ 1970 نشرت عملية الفيضان، بقيادة الدكتور فيرغيز كورين، النموذج في قرى الهند، فأصبحت الهند أكبر منتج للحليب في العالم. وعُرف ذلك بالثورة البيضاء.",
        "الفكرة بسيطة: المزارع الواحد أصغر من أن يصل إلى كبار المشترين، لكن الآلاف معاً ليسوا كذلك. تجمع التعاونية الإنتاج، وتتحقق من الجودة، وتبني العلامة وتبيع، ويملكها المزارعون ويحصلون على معظم ما يدفعه المستهلك.",
        "تطبّق هدايا ليوا الفكرة نفسها في الظفرة. أسرة واحدة لديها بستان نخيل أو نول لا تستطيع تجهيز 500 هدية رمضانية لشركة. لكنها مع غيرها، ونحن نتولى الطلبات والجودة والتغليف والتوصيل، تستطيع.",
      ],
      steps: [["🐄", "أمول", "مزارعو ألبان صغار يجمعون حليبهم"], ["🌴", "هدايا ليوا", "أسر الظفرة تجمع تمورها وعسلها وسدوها وبخورها"], ["🏷️", "كلاهما", "علامة موثوقة تبيع لكبار المشترين وتدفع للصنّاع"]],
    },
    endA: "قدّموا هدية", endB: " لها حكاية", endLead: "كل علبة تحمل شيئاً من الظفرة، وعملاً ثابتاً للأسر التي تحفظ تراثها.",
    order: "اطلبوا عبر واتساب مع هادي", families: "← تعرّفوا على الأسر",
    note: "الصور توضيحية مولّدة بالذكاء الاصطناعي.",
  },
};

export default function HeritageView({ lang }: { lang: Lang }) {
  const t = T[lang];
  const ar = lang === "ar";
  return (
    <div className="lx" dir={ar ? "rtl" : "ltr"} lang={lang}>
      <SiteNav lang={lang} path={ar ? "/ar/heritage" : "/heritage"} />
      <header className="lx-hero lx-hero-sm her-hero" style={{ backgroundImage: "url(/img/liwa-panorama.webp)" }}>
        <Reveal><span className="tag">{t.tag}</span></Reveal>
        <Reveal delay={80}><h1 className="display"><span className="fade">{t.h1a}</span>{t.h1b}</h1></Reveal>
        <Reveal delay={140}><p className="lx-ar" dir={ar ? "ltr" : "rtl"} lang={t.subLang}>{t.sub}</p></Reveal>
        <Reveal delay={200}><p className="lx-oneliner">{t.lead}</p></Reveal>
      </header>
      <SaduBand />

      {t.blocks.map((b, i) => (
        <section key={b.tag} className={`lx-section her-block ${b.img ? "" : "text-only"} ${i % 2 ? "flip" : ""}`}>
          <Reveal className="her-text">
            <span className="tag">{b.tag}</span>
            <h2 className="display-sm"><span className="fade">{b.title[0]}</span>{b.title[1]}</h2>
            <p>{b.body}</p>
          </Reveal>
          {b.img && <Reveal className="her-img" delay={100}><img src={b.img} alt={b.alt} loading="lazy" /></Reveal>}
        </section>
      ))}

      <section className="lx-section" id="bridge">
        <Reveal className="her-bridge-photo"><img src="/img/packing.webp" alt={lang === "ar" ? "يدان ترتّبان صندوق هدايا فيه تمر وعسل وبخور مع شريط سدو" : "Hands packing a gift box of dates, honey and bakhoor wrapped with a Sadu band"} loading="lazy" /></Reveal>
        <Reveal className="lx-head center"><span className="tag">{t.whyTag}</span><h2 className="display-sm"><span className="fade">{t.whyA}</span>{t.whyB}</h2></Reveal>
        <div className="her-roles">
          {t.roles.map(([icon, title, d], i) => (
            <Reveal key={title} delay={i * 100} className={`her-role ${i === 1 ? "mid" : ""}`}>
              <span className="ico" aria-hidden>{icon}</span>
              <b>{title}</b>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="lx-section her-model" id="model">
        <Reveal className="lx-head"><span className="tag">{t.model.tag}</span><h2 className="display-sm"><span className="fade">{t.model.a}</span>{t.model.b}</h2></Reveal>
        <div className="her-model-grid">
          <Reveal className="her-model-text">{t.model.paras.map((p, i) => <p key={i}>{p}</p>)}</Reveal>
          <Reveal className="her-model-steps" delay={100}>
            {t.model.steps.map(([icon, title, d]) => (
              <div key={title}><span className="ico" aria-hidden>{icon}</span><b>{title}</b><small>{d}</small></div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="lx-final">
        <Reveal delay={80}><h2 className="display"><span className="fade">{t.endA}</span>{t.endB}</h2></Reveal>
        <Reveal delay={140}><p className="lx-lead center">{t.endLead}</p></Reveal>
        <Reveal delay={200}><div className="lx-cta center"><Link href="/chat" className="lx-pill lg">{t.order}</Link><Link href={ar ? "/ar/families" : "/families"} className="lx-link">{t.families}</Link></div></Reveal>
        <p className="fam-note">{t.note}</p>
      </section>
      <SiteFooter lang={lang} />
    </div>
  );
}
