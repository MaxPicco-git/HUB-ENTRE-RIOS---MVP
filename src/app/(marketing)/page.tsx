import { Hero } from "@/components/marketing/hero";
import { Paths } from "@/components/marketing/paths";
import { Problem } from "@/components/marketing/problem";
import { SystemSequence } from "@/components/marketing/system";
import { ProjectCore } from "@/components/marketing/project-core";
import { Ecosystem } from "@/components/marketing/ecosystem";
import { Vision } from "@/components/marketing/vision";
import { FinalCta } from "@/components/marketing/final-cta";
import { HomeChoreography, type SceneMeta } from "@/components/marketing/choreography";
import { Scene } from "@/components/motion/scene";
import { SITE } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE.url}/#organization`,
      name: SITE.name,
      alternateName: "HUB ER",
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

const SCENES: SceneMeta[] = [
  { id: "inicio", index: "00", label: "Inicio" },
  { id: "caminos", index: "01", label: "Caminos" },
  { id: "problema", index: "02", label: "El problema" },
  { id: "sistema", index: "03", label: "El sistema" },
  { id: "unidad", index: "04", label: "Unidad central" },
  { id: "ecosistema", index: "05", label: "Ecosistema" },
  { id: "vision", index: "06", label: "Visión" },
  { id: "empezar", index: "07", label: "Empezá" },
];

const meta = (id: string) => SCENES.find((s) => s.id === id)!;

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Scene {...meta("inicio")} z={1} holdTarget=".hero__stage">
        <Hero />
      </Scene>
      <Scene {...meta("caminos")} z={2} cover hold>
        <Paths />
      </Scene>
      <Scene {...meta("problema")} z={3} cover holdTarget=".problem__stage">
        <Problem />
      </Scene>
      <Scene {...meta("sistema")} z={4} cover holdTarget=".system__stage">
        <SystemSequence />
      </Scene>
      <Scene {...meta("unidad")} z={5} cover hold>
        <ProjectCore />
      </Scene>
      <Scene {...meta("ecosistema")} z={6} cover hold>
        <Ecosystem />
      </Scene>
      <Scene {...meta("vision")} z={7} cover holdTarget=".vision__stage">
        <Vision />
      </Scene>
      <Scene {...meta("empezar")} z={8} cover>
        <FinalCta />
      </Scene>
      <HomeChoreography scenes={SCENES} />
    </>
  );
}
