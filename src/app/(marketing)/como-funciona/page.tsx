import type { Metadata } from "next";
import { Hero } from "@/components/marketing/hero";
import { Problem } from "@/components/marketing/problem";
import { SystemSequence } from "@/components/marketing/system";
import { ProjectCore } from "@/components/marketing/project-core";
import { Ecosystem } from "@/components/marketing/ecosystem";
import { Vision } from "@/components/marketing/vision";
import { FinalCta } from "@/components/marketing/final-cta";
import { HomeChoreography, type SceneMeta } from "@/components/marketing/choreography";
import { Scene } from "@/components/motion/scene";

export const metadata: Metadata = {
  title: "Cómo funciona",
  description:
    "Detectamos, diagnosticamos, conectamos y potenciamos. Así ordena HUB ENTRE RÍOS un proyecto trabado para que vuelva a crecer.",
  alternates: { canonical: "/como-funciona" },
};

/**
 * La experiencia narrativa completa (scrollytelling con GSAP + Lenis).
 * Vive acá, separada de la Home, que ahora es una página comercial directa.
 */
const SCENES: SceneMeta[] = [
  { id: "inicio", index: "00", label: "El método" },
  { id: "problema", index: "01", label: "El problema" },
  { id: "sistema", index: "02", label: "El sistema" },
  { id: "unidad", index: "03", label: "Unidad central" },
  { id: "ecosistema", index: "04", label: "Ecosistema" },
  { id: "vision", index: "05", label: "Visión" },
  { id: "empezar", index: "06", label: "Empezá" },
];

const meta = (id: string) => SCENES.find((s) => s.id === id)!;

export default function ComoFuncionaPage() {
  return (
    <>
      <Scene {...meta("inicio")} z={1} holdTarget=".hero__stage">
        <Hero />
      </Scene>
      <Scene {...meta("problema")} z={2} cover holdTarget=".problem__stage">
        <Problem />
      </Scene>
      <Scene {...meta("sistema")} z={3} cover holdTarget=".system__stage">
        <SystemSequence />
      </Scene>
      <Scene {...meta("unidad")} z={4} cover hold>
        <ProjectCore />
      </Scene>
      <Scene {...meta("ecosistema")} z={5} cover hold>
        <Ecosystem />
      </Scene>
      <Scene {...meta("vision")} z={6} cover holdTarget=".vision__stage">
        <Vision />
      </Scene>
      <Scene {...meta("empezar")} z={7} cover>
        <FinalCta />
      </Scene>
      <HomeChoreography scenes={SCENES} />
    </>
  );
}
