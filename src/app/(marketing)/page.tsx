import { SalesHero } from "@/components/home/sales-hero";
import { Pain } from "@/components/home/pain";
import { Audiences } from "@/components/home/audiences";
import { How } from "@/components/home/how";
import { Memberships } from "@/components/home/memberships";
import { Professionals } from "@/components/home/professionals";
import { Faq } from "@/components/home/faq";
import { Closer } from "@/components/home/closer";
import { SITE } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE.url}/#organization`,
      name: SITE.name,
      alternateName: "Start Lab Entre Ríos",
      description: SITE.description,
      slogan: SITE.motto,
      url: SITE.url,
      areaServed: { "@type": "AdministrativeArea", name: "Entre Ríos, Argentina" },
      address: { "@type": "PostalAddress", addressRegion: "Entre Ríos", addressCountry: "AR" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      inLanguage: "es-AR",
      publisher: { "@id": `${SITE.url}/#organization` },
    },
  ],
};

/**
 * Home comercial: promesa, dolor, puertas por público, método, membresías,
 * profesionales, FAQ y cierre. La experiencia animada vive en /como-funciona.
 */
export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SalesHero />
      <Pain />
      <Audiences />
      <How />
      <Memberships />
      <Professionals />
      <Faq />
      <Closer />
    </>
  );
}
