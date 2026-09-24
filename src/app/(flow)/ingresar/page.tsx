import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Ingresar",
  robots: { index: false },
};

export default async function IngresarPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/panel");

  return (
    <div className="flow-col grid min-h-[calc(100svh-var(--nav-h))] content-center py-12">
      <section className="step mx-auto w-full max-w-md" aria-labelledby="login-title">
        <p className="index-label mb-4">
          <span className="text-acid">Acceso</span> · Plataforma
        </p>
        <h1 id="login-title" className="step__title font-display">
          Ingresá a tu panel
        </h1>
        <p className="step__lead mt-3 mb-8">Seguí el estado de tu proyecto y tu diagnóstico.</p>
        <LoginForm next={next} />
        <p className="mt-8 text-[0.9375rem] text-text-dim">
          ¿Todavía no presentaste tu proyecto?{" "}
          <Link href="/comenzar?perfil=proyecto" className="text-acid underline underline-offset-4">
            Empezá acá
          </Link>
        </p>
      </section>
    </div>
  );
}
