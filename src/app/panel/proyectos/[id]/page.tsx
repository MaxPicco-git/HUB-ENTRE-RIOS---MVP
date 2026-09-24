import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Arrow } from "@/components/brand/mark";
import { DiagnosticReport, StatusBadge, StatusTrack, dateFormat } from "@/components/platform/ui";
import { labelOf, NEED_AREAS, OPPORTUNITY_TYPES, PROJECT_STAGES, SECTORS } from "@/domain/catalog";
import { requireUser } from "@/server/auth/session";
import { getProjectDetail, matchOpportunities } from "@/server/queries/projects";

export const metadata: Metadata = { title: "Mi proyecto" };

export default async function OwnerProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(undefined, `/panel/proyectos/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();

  const detail = await getProjectDetail(id);
  // Un proyecto ajeno responde igual que uno inexistente (no revela su existencia).
  if (!detail || (detail.project.ownerId !== user.id && user.role !== "admin")) notFound();

  const { project, needs, assignments } = detail;
  const opportunities = await matchOpportunities(project, needs.map((n) => n.area));

  return (
    <div className="grid gap-10">
      <div>
        <Link href="/panel" className="btn btn-quiet btn-sm -ml-3 mb-4">
          <Arrow direction="left" className="size-4" /> Mis proyectos
        </Link>
        <header className="page-head mb-6">
          <div>
            <p className="index-label mb-3">
              {labelOf(SECTORS, project.sector)} · {project.locality} · {labelOf(PROJECT_STAGES, project.stage)}
            </p>
            <h1 className="page-head__title font-display">{project.name}</h1>
          </div>
          <StatusBadge status={project.status} />
        </header>
        <StatusTrack status={project.status} />
      </div>

      <section aria-labelledby="diag-title">
        <h2 id="diag-title" className="mb-4 text-2xl">
          Diagnóstico inicial
        </h2>
        <DiagnosticReport detail={detail} audience="owner" />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-6" aria-labelledby="connections-title">
          <h2 id="connections-title" className="mb-1 text-xl">
            Conexiones
          </h2>
          {assignments.length ? (
            <ul className="mt-4 grid gap-3">
              {assignments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 rounded-lg px-4 py-3 ring-1 ring-line">
                  <span className="grid">
                    <span>{a.professionalName}</span>
                    <span className="text-sm text-text-dim">
                      {a.professionalHeadline} · {labelOf(NEED_AREAS, a.area)}
                    </span>
                  </span>
                  <span className="badge capitalize">{a.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9375rem] text-text-dim">Cuando el equipo del HUB revise tu diagnóstico, acá vas a ver los profesionales asignados a tu proyecto.</p>
          )}
        </section>

        <section className="card p-6" aria-labelledby="opps-title">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 id="opps-title" className="text-xl">
              Oportunidades que podrían interesarte
            </h2>
            <span className="badge">Beta</span>
          </div>
          {opportunities.length ? (
            <ul className="mt-4 grid gap-3">
              {opportunities.map((o) => (
                <li key={o.id} className="grid gap-1 rounded-lg px-4 py-3 ring-1 ring-line">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="badge">{labelOf(OPPORTUNITY_TYPES, o.type)}</span>
                    {o.closesAt ? <span className="text-sm text-text-faint">Cierra el {dateFormat.format(o.closesAt)}</span> : null}
                  </span>
                  <span>{o.title}</span>
                  <span className="text-sm text-text-dim">{o.summary}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9375rem] text-text-dim">Por ahora no hay oportunidades abiertas que coincidan con tu proyecto.</p>
          )}
          <p className="mt-4 text-sm text-text-faint">Sugerencias automáticas según etapa, sector y necesidades. Confirmá requisitos con el equipo del HUB.</p>
        </section>
      </div>

      <details className="card group p-6">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xl">
          La información que enviaste
          <Arrow direction="down" className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <dl className="mt-6 grid gap-4 text-[0.9375rem] md:grid-cols-2">
          {(
            [
              ["Problema", project.problem],
              ["Producto o servicio", project.offering],
              ["Propuesta de valor", project.valueProposition],
              ["Cliente", project.targetCustomer],
              ["Cómo vende", project.currentSales],
              ["Dificultades", project.challenges],
              ["Necesidades", needs.map((n) => labelOf(NEED_AREAS, n.area)).join(", ")],
              ["Objetivo a 6 meses", project.goal],
            ] as const
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt className="index-label mb-1">{k}</dt>
                <dd className="whitespace-pre-line text-text-dim">{v}</dd>
              </div>
            ))}
        </dl>
        <p className="mt-6 text-sm text-text-faint">¿Necesitás corregir algo? Escribile al equipo del HUB y lo actualizamos.</p>
      </details>
    </div>
  );
}
