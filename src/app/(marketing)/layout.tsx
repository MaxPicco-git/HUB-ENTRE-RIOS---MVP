import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/final-cta";
import { FieldCanvas } from "@/components/motion/field-canvas";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import "@/components/marketing/marketing.css";
import "@/components/marketing/sections.css";
import "@/components/motion/scenes.css";
import "@/components/home/home.css";

/** Sin lecturas de sesión en el servidor: las páginas públicas se sirven estáticas desde la CDN. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="marketing">
      <SmoothScroll />
      <FieldCanvas originSelector="#hero-portal" />
      <SiteNav />
      <main id="contenido">{children}</main>
      <SiteFooter />
    </div>
  );
}
