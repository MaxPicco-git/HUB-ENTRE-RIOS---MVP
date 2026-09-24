import Link from "next/link";
import { Wordmark } from "@/components/brand/mark";

export default function NotFound() {
  return (
    <main id="contenido" className="grid min-h-svh place-items-center bg-ink-900 px-[var(--gutter)] py-16">
      <div className="grid max-w-lg justify-items-start gap-6">
        <Link href="/" aria-label="HUB ENTRE RÍOS — inicio">
          <Wordmark />
        </Link>
        <p className="index-label">
          <span className="text-acid">404</span> · Nodo no encontrado
        </p>
        <h1 className="font-display text-[clamp(2.5rem,1.5rem+4vw,5rem)]">Esta conexión no existe.</h1>
        <p className="text-text-dim">La página que buscás se movió o nunca estuvo en la trama. Volvé al inicio o presentá tu proyecto.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="btn btn-ghost">
            Ir al inicio
          </Link>
          <Link href="/comenzar?perfil=proyecto" className="btn btn-primary">
            Presentar mi proyecto
          </Link>
        </div>
      </div>
    </main>
  );
}
