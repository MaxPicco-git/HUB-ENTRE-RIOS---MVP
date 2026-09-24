import Link from "next/link";
import { Wordmark } from "@/components/brand/mark";
import "@/components/forms/flow.css";

/** Experiencia enfocada: sin navegación que distraiga, con salida siempre visible. */
export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flow">
      <header className="flow__header">
        <div className="container-x flex h-[var(--nav-h)] items-center justify-between">
          <Link href="/" aria-label="HUB ENTRE RÍOS — volver al inicio" className="rounded-md">
            <Wordmark />
          </Link>
          <Link href="/" className="btn btn-quiet btn-sm">
            Salir
          </Link>
        </div>
      </header>
      <main id="contenido" className="flow__main">
        {children}
      </main>
    </div>
  );
}
