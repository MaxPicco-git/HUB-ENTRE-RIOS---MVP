import type { Metadata } from "next";
import { ProjectForm } from "@/components/forms/project/project-form";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Presentar mi proyecto",
  description: "Presentá tu proyecto en 6 etapas cortas y recibí un diagnóstico inicial con fortalezas, riesgos y próximos pasos.",
  alternates: { canonical: "/presentar-proyecto" },
};

export default async function PresentarProyectoPage() {
  const user = await getCurrentUser();
  return <ProjectForm session={user ? { name: user.name, email: user.email } : null} />;
}
