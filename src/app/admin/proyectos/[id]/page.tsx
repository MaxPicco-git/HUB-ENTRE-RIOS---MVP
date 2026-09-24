import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Arrow } from "@/components/brand/mark";
import { DiagnosticReport, StatusBadge, StatusTrack, dateFormat, dateTimeFormat } from "@/components/platform/ui";
import { AssignForm, AssignmentStatus, NoteForm, RerunDiagnostic, StatusControl, TagEditor } from "@/components/admin/project-actions";
import { ProjectEditForm } from "@/components/admin/project-edit-form";
import {
  CUSTOMER_RANGES,
  labelOf,
  LEAD_STATUSES,
  NEED_AREAS,
  PROJECT_STAGES,
  PROJECT_STATUSES,
  REVENUE_RANGES,
  SALES_CHANNELS,
  SECTORS,
  TEAM_SIZES,
  URGENCY,
} from "@/domain/catalog";
import { requireUser } from "@/server/auth/session";
import { getAdminKpis, getProjectDetail, listProfessionalsForAssignment } from "@/server/queries/projects";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = z.uuid().safeParse(id).success ? await getProjectDetail(id) : null;
  return { title: detail?.project.name ?? "Proyecto" };
}

const TABS = [
  { key: "diagnostico", label: "Diagnóstico" },
  { key: "datos", label: "Datos del proyecto" },
  { key: "historial", label: "Historial" },
] as const;

export default async function AdminProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; editar?: string }> }) {
  const { id } = await params;
  const { tab: tabParam, editar } = await searchParams;
  await requireUser(["admin"], `/admin/proyectos/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();

  const [detail, professionals, kpis] = await Promise.all([getProjectDetail(id), listProfessionalsForAssignment(), getAdminKpis()]);
  if (!detail) notFound();
  const { project, needs, notes, tags, history, assignments, lead } = detail;
  const tab = TABS.some((t) => t.key === tabParam) ? tabParam : "diagnostico";

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/admin" className="btn btn-quiet btn-sm -ml-3 mb-3">
          <Arrow direction="left" className="size-4" /> Proyectos
        </Link>
        <header className="page-head mb-5">
          <div className="grid gap-2">
            <p className="index-label">
              {labelOf(SECTORS, project.sector)} · {project.locality}, {project.province} · {labelOf(PROJECT_STAGES, project.stage)} · ingresó el{" "}
              {dateFormat.format(project.createdAt)}
            </p>
            <h1 className="page-head__title font-display">{project.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={project.status} />
            <Link href={`/admin/proyectos/${project.id}/ficha`} className="btn btn-ghost btn-sm">
              Ficha PDF
            </Link>
          </div>
        </header>
        <StatusTrack status={project.status} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Columna lateral: primero en mobile porque concentra las acciones */}
        <aside className="grid content-start gap-4 xl:order-2" aria-label="Gestión del proyecto">
          <section className="card grid gap-4 p-5">
            <StatusControl key={project.status} projectId={project.id} status={project.status} />
          </section>

          <section className="card grid gap-2 p-5" aria-labelledby="contact-title">
            <h2 id="contact-title" className="index-label">
              Contacto
            </h2>
            <p className="text-lg">{project.contactName}</p>
            <a href={`mailto:${project.contactEmail}`} className="text-[0.9375rem] text-acid underline-offset-4 hover:underline">
              {project.contactEmail}
            </a>
            {project.contactPhone ? (
              <a href={`https://wa.me/${project.contactPhone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="text-[0.9375rem] text-text-dim hover:text-text">
                {project.contactPhone} · WhatsApp
              </a>
            ) : null}
            {lead ? (
              <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3 text-sm">
                <div>
                  <dt className="text-text-faint">Lead score</dt>
                  <dd>{lead.score}/100</dd>
                </div>
                <div>
                  <dt className="text-text-faint">Urgencia</dt>
                  <dd>{lead.urgency ? labelOf(URGENCY, lead.urgency) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-text-faint">Origen</dt>
                  <dd>{lead.attribution?.utm_source ?? lead.attribution?.referrer ?? "directo"}</dd>
                </div>
                <div>
                  <dt className="text-text-faint">Lead</dt>
                  <dd>{labelOf(LEAD_STATUSES, lead.status)}</dd>
                </div>
              </dl>
            ) : null}
          </section>

          <section className="card grid gap-3 p-5" aria-labelledby="tags-title">
            <h2 id="tags-title" className="index-label">
              Etiquetas
            </h2>
            <TagEditor projectId={project.id} tags={tags} suggestions={kpis.tags} />
          </section>

          <section className="card grid gap-3 p-5" aria-labelledby="assign-title">
            <h2 id="assign-title" className="index-label">
              Profesionales asignados
            </h2>
            {assignments.length ? (
              <ul className="grid gap-2">
                {assignments.map((a) => (
                  <li key={a.id} className="grid gap-1.5 rounded-lg p-3 ring-1 ring-line">
                    <span className="flex items-center justify-between gap-2">
                      <span>
                        {a.professionalName}
                        {a.professionalVerified ? <span className="ml-1.5 text-xs text-acid">verificado</span> : null}
                      </span>
                      <AssignmentStatus assignmentId={a.id} status={a.status} />
                    </span>
                    <span className="text-sm text-text-dim">
                      {labelOf(NEED_AREAS, a.area)} · {dateFormat.format(a.createdAt)}
                    </span>
                    {a.note ? <span className="text-sm text-text-faint">{a.note}</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-text-faint">Todavía no hay derivaciones.</p>
            )}
            <AssignForm projectId={project.id} professionals={professionals} needs={needs.map((n) => n.area)} />
          </section>

          <section className="card grid gap-3 p-5" aria-labelledby="notes-title">
            <h2 id="notes-title" className="index-label">
              Observaciones
            </h2>
            <NoteForm projectId={project.id} />
            <ul className="grid gap-2">
              {notes.map((n) => (
                <li key={n.id} className="rounded-lg bg-white/[0.03] p-3 text-[0.9375rem]">
                  <p className="whitespace-pre-line">{n.body}</p>
                  <p className="mt-1.5 text-xs text-text-faint">
                    {n.author ?? "Equipo"} · {dateTimeFormat.format(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <div className="grid min-w-0 content-start gap-5 xl:order-1">
          <nav aria-label="Vistas del proyecto" className="flex gap-1 overflow-x-auto border-b border-line">
            {TABS.map((t) => (
              <Link
                key={t.key}
                href={`/admin/proyectos/${project.id}?tab=${t.key}`}
                aria-current={tab === t.key ? "page" : undefined}
                className={`relative -mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[0.9375rem] transition-colors ${tab === t.key ? "border-acid text-text" : "border-transparent text-text-dim hover:text-text"}`}
                scroll={false}
              >
                {t.label}
              </Link>
            ))}
          </nav>

          {tab === "diagnostico" ? (
            <section aria-label="Diagnóstico" className="grid gap-4">
              <div className="flex justify-end">
                <RerunDiagnostic projectId={project.id} />
              </div>
              <DiagnosticReport detail={detail} audience="admin" />
            </section>
          ) : null}

          {tab === "datos" ? (
            editar ? (
              <ProjectEditForm project={project} />
            ) : (
              <section aria-label="Datos del proyecto" className="card grid gap-6 p-6">
                <div className="flex justify-end">
                  <Link href={`/admin/proyectos/${project.id}?tab=datos&editar=1`} className="btn btn-ghost btn-sm" scroll={false}>
                    Editar información
                  </Link>
                </div>
                <dl className="grid gap-5 text-[0.9375rem] md:grid-cols-2">
                  {(
                    [
                      ["Problema", project.problem],
                      ["Producto o servicio", project.offering],
                      ["Propuesta de valor", project.valueProposition],
                      ["Cliente", project.targetCustomer],
                      ["Cómo vende", project.currentSales],
                      ["Canales", project.salesChannels.map((c) => labelOf(SALES_CHANNELS, c)).join(", ")],
                      ["Facturación", project.revenueRange ? labelOf(REVENUE_RANGES, project.revenueRange) : null],
                      ["Clientes", project.customersRange ? labelOf(CUSTOMER_RANGES, project.customersRange) : null],
                      ["Equipo", project.teamSize ? labelOf(TEAM_SIZES, project.teamSize) : null],
                      ["Recursos", project.resources],
                      ["Dificultades", project.challenges],
                      ["Necesidades", needs.map((n) => `${labelOf(NEED_AREAS, n.area)}${n.priority === 1 ? " (principal)" : ""}${n.detail ? `: ${n.detail}` : ""}`).join(", ")],
                      ["Objetivo a 6 meses", project.goal],
                      ["Web", project.website],
                      ["Redes", project.socials],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className={k === "Objetivo a 6 meses" ? "md:col-span-2" : undefined}>
                      <dt className="index-label mb-1">{k}</dt>
                      <dd className={`whitespace-pre-line ${k === "Objetivo a 6 meses" ? "text-lg text-acid" : "text-text-dim"}`}>{v || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )
          ) : null}

          {tab === "historial" ? (
            <section aria-label="Historial de estados" className="card p-6">
              <ol className="relative grid gap-5 border-l border-line-strong pl-6">
                {history.map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute top-1.5 -left-[1.72rem] size-2.5 rounded-full bg-acid" aria-hidden="true" />
                    <p>
                      {h.fromStatus ? `${labelOf(PROJECT_STATUSES, h.fromStatus)} → ` : ""}
                      <span className="text-acid">{labelOf(PROJECT_STATUSES, h.toStatus)}</span>
                    </p>
                    <p className="text-sm text-text-faint">
                      {h.author ?? "Sistema"} · {dateTimeFormat.format(h.createdAt)}
                    </p>
                    {h.note ? <p className="mt-1 text-[0.9375rem] text-text-dim">{h.note}</p> : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
