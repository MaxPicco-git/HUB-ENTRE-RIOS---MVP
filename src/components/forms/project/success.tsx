"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Arrow, Check } from "@/components/brand/mark";
import { WeaveGlyph } from "@/components/marketing/weave-glyph";

type Status = { status: "pending" | "completed" | "failed" | "none"; score?: number; classification?: string };

/** Confirmación clara + diagnóstico en vivo (consulta el estado hasta que está listo). */
export function SubmissionSuccess({ projectId, projectName }: { projectId: string; projectName: string }) {
  const [state, setState] = useState<Status>({ status: "pending" });

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    const poll = async () => {
      attempts++;
      try {
        const res = await fetch(`/api/projects/${projectId}/diagnostic`, { cache: "no-store" });
        if (res.ok) {
          const json = (await res.json()) as Status;
          if (cancelled) return;
          if (json.status === "completed" || json.status === "failed") {
            setState(json);
            return;
          }
        }
      } catch {}
      if (!cancelled && attempts < 40) window.setTimeout(poll, attempts < 5 ? 1200 : 3000);
      else if (!cancelled) setState({ status: "failed" });
    };
    poll();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const ready = state.status === "completed";

  return (
    <div className="flow-col pt-12 md:pt-20">
      <section className="step text-center" aria-labelledby="done-title">
        <div className="mx-auto mb-8 grid size-16 place-items-center rounded-full bg-acid text-acid-ink">
          <Check className="size-7" />
        </div>
        <p className="index-label mb-4">{projectName}</p>
        <h1 id="done-title" className="step__title font-display">
          Proyecto recibido.
        </h1>

        <div className="mx-auto mt-10 max-w-md rounded-2xl p-6 ring-1 ring-line-strong" aria-live="polite">
          {ready ? (
            <div className="grid justify-items-center gap-3">
              <p className="index-label text-acid">Diagnóstico inicial listo</p>
              <p className="font-display text-7xl">
                {state.score}
                <span className="text-2xl text-text-faint">/100</span>
              </p>
              <p className="text-lg">{state.classification}</p>
              <Link href={`/panel/proyectos/${projectId}`} className="btn btn-primary mt-3 w-full">
                Ver mi diagnóstico <Arrow className="size-4" />
              </Link>
            </div>
          ) : state.status === "failed" ? (
            <div className="grid gap-3">
              <p>Tu proyecto quedó guardado. El diagnóstico está tardando más de lo habitual: vas a verlo en tu panel en cuanto esté listo.</p>
              <Link href="/panel" className="btn btn-ghost">
                Ir a mi panel
              </Link>
            </div>
          ) : (
            <div className="grid justify-items-center gap-4">
              <div className="processing">
                <WeaveGlyph busy />
              </div>
              <p className="text-lg">Estamos procesando la información para generar un diagnóstico inicial.</p>
              <p className="text-sm text-text-faint">Suele tardar unos segundos.</p>
            </div>
          )}
        </div>

        <h2 className="mt-14 mb-5 text-xl">Qué pasa ahora</h2>
        <ol className="mx-auto grid max-w-lg gap-3 text-left">
          {[
            ["Ahora", "Recibís un diagnóstico inicial con fortalezas, riesgos y próximos pasos."],
            ["Próximos días", "El equipo del HUB revisa tu proyecto y el diagnóstico."],
            ["Después", "Te contactamos para definir el acompañamiento y las conexiones que tu proyecto necesita."],
          ].map(([when, what], i) => (
            <li key={when} className="card flex gap-4 px-5 py-4">
              <span className="index-label w-6 pt-1">0{i + 1}</span>
              <span className="grid gap-0.5">
                <span className="text-acid">{when}</span>
                <span className="text-[0.9375rem] text-text-dim">{what}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
