"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="contenido" className="grid min-h-svh place-items-center bg-ink-900 px-[var(--gutter)] py-16">
      <div className="grid max-w-lg gap-6">
        <p className="index-label">
          <span className="text-danger">Error</span> · {error.digest ?? "inesperado"}
        </p>
        <h1 className="font-display text-[clamp(2.25rem,1.5rem+3vw,4rem)]">Algo se desconectó.</h1>
        <p className="text-text-dim">Tuvimos un problema al cargar esta página. Tus datos guardados no se perdieron.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            Reintentar
          </button>
          <Link href="/" className="btn btn-ghost">
            Ir al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
