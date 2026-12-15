import Link from "next/link";
import Hadi from "./Hadi";
import SaduBand from "./SaduBand";

export type Lang = "en" | "ar";
/** Path of the same page in the other language. */
const other = (lang: Lang, path: string) => (lang === "en" ? (path === "/" ? "/ar" : "/ar" + path) : path.replace(/^\/ar/, "") || "/");

export function SiteNav({ lang = "en", path = "/" }: { lang?: Lang; path?: string }) {
  const ar = lang === "ar";
  const home = ar ? "/ar" : "/";
  return (
    <nav className="lx-nav">
      <Link href={home} className="lx-nav-brand">
        <span className="lx-nav-avatar"><Hadi variant="head" /></span>
        {ar ? "هدايا ليوا" : "Hadaya Liwa"}
      </Link>
      <Link href={ar ? "/ar/heritage" : "/heritage"}>{ar ? "تراث الظفرة" : "Heritage"}</Link>
      <Link href={`${home}#how`}>{ar ? "كيف نعمل" : "How it works"}</Link>
      <Link href={`${home}#boxes`}>{ar ? "العلب" : "Boxes"}</Link>
      <Link href={ar ? "/ar/families" : "/families"}>{ar ? "الأسر" : "The families"}</Link>
      <Link href={other(lang, path)} className="lx-lang" lang={ar ? "en" : "ar"}>{ar ? "English" : "عربي"}</Link>
      <Link href="/chat" className="lx-pill">{ar ? "اطلب الآن" : "Order now"}</Link>
    </nav>
  );
}

export function SiteFooter({ lang = "en" }: { lang?: Lang }) {
  const ar = lang === "ar";
  return (
    <>
      <SaduBand className="lx-footer-sadu" />
      <footer className="lx-footer">
        <div className="lx-footer-brand"><span className="lx-nav-avatar"><Hadi variant="head" /></span><span>Hadaya Liwa · <span lang="ar">هدايا ليوا</span></span></div>
        <p>{ar ? "هدايا للشركات تصنعها أسر الظفرة." : "Corporate gifts made by the families of Al Dhafra."}</p>
        <div className="lx-footer-links">
          <Link href="/chat">{ar ? "اطلب" : "Order"}</Link>
          <Link href={ar ? "/ar/families" : "/families"}>{ar ? "الأسر" : "The families"}</Link>
          <Link href={ar ? "/ar/heritage" : "/heritage"}>{ar ? "تراث الظفرة" : "Heritage"}</Link>
          <Link href={ar ? "/ar#boxes" : "/#boxes"}>{ar ? "العلب" : "Boxes"}</Link>
          <Link href="/demo">{ar ? "عرض في دقيقة" : "1-minute demo"}</Link>
        </div>
        <p className="lx-footer-pilot">
          {ar ? "نسخة تجريبية لهاكاثون تطوير 2026" : "Pilot for Tatweer Hackathon 2026"} · <Link href="/phones">{ar ? "هواتف المنتجين" : "Producer phones"}</Link> · <Link href="/admin">{ar ? "لوحة الجمعية" : "Cooperative dashboard"}</Link> · <Link href="/test-log">{ar ? "سجل المختبرين" : "Tester log"}</Link> · <a href="https://github.com/riyashet-hds/al-dhafra-wasl">GitHub</a>
        </p>
      </footer>
    </>
  );
}
