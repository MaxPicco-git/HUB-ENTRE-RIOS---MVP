import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/forms/onboarding-flow";
import { USER_TYPE_VALUES, type UserType } from "@/domain/catalog";

export const metadata: Metadata = {
  title: "Elegí tu camino",
  description: "Contanos quién sos y qué buscás. HUB ENTRE RÍOS te guía al camino adecuado: presentar un proyecto o sumarte a la red.",
  alternates: { canonical: "/comenzar" },
};

export default async function ComenzarPage({ searchParams }: { searchParams: Promise<{ perfil?: string }> }) {
  const { perfil } = await searchParams;
  const initialType = (USER_TYPE_VALUES as readonly string[]).includes(perfil ?? "") ? (perfil as UserType) : undefined;
  return <OnboardingFlow initialType={initialType} />;
}
