import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PrintButton } from "@/components/admin/project-actions";
import { dateFormat } from "@/components/platform/ui";
import { CUSTOMER_RANGES, labelOf, NEED_AREAS, PROJECT_STAGES, PROJECT_STATUSES, REVENUE_RANGES, SALES_CHANNELS, SECTORS, TEAM_SIZES } from "@/domain/catalog";
import { requireUser } from "@/server/auth/session";
import { getProjectDetail } from "@/server/queries/projects";
import { DIAGNOSTIC_DISCLAIMER } from "@/server/diagnostics/types";
import "./ficha.css";

export const metadata: Metadata = { title: "Ficha del proyecto" };

/** Ficha imprimible (el navegador la guarda como PDF). Diseñada para A4. */
export default async function FichaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(["admin"], `/admin/proyectos/${id}/ficha`);
  if (!z.uuid().safeParse(id).success) notFound();
  const detail = await getProjectDetail(id);
  if (!detail) notFound();
  const { project, needs, evaluation, scores, diagnostic, notes, assignments } = detail;
  const out = diagnostic?.status === "completed" ? diagnostic.output : null;

  return (
    <div className="ficha-wrap">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/admin/proyectos/${id}`} className="btn btn-quiet btn-sm -ml-3">
          ← Volver al proyecto
        </Link>
        <PrintButton />
      </div>

      <article className="ficha">
        <header className="ficha__head">
          <div>
            <p className="ficha__eyebrow">HUB ENTRE RÍOS · Ficha de proyecto</p>
            <h1>{project.name}</h1>
            <p className="ficha__meta">
              {labelOf(SECTORS, project.sector)} · {project.locality}, {project.province} · {labelOf(PROJECT_STAGES, project.stage)}
            </p>
          </div>
          <div className="ficha__score">
            <strong>{evaluation?.totalScore ?? "—"}</strong>
            <span>/100</span>
            <em>{evaluation?.classificationLabel ?? "Sin diagnóstico"}</em>
          </div>
        </header>

        <section className="ficha__grid">
          <dl>
            <dt>Contacto</dt>
            <dd>
              {project.contactName} · {project.contactEmail} · {project.contactPhone}
            </dd>
            <dt>Estado</dt>
            <dd>{labelOf(PROJECT_STATUSES, project.status)}</dd>
            <dt>Ingreso</dt>
            <dd>{dateFormat.format(project.createdAt)}</dd>
            <dt>Negocio</dt>
            <dd>
              {[
                project.revenueRange && labelOf(REVENUE_RANGES, project.revenueRange),
                project.customersRange && `${labelOf(CUSTOMER_RANGES, project.customersRange)} clientes`,
                project.teamSize && labelOf(TEAM_SIZES, project.teamSize),
              ]
                .filter(Boolean)
                .join(" · ")}
            </dd>
            <dt>Canales</dt>
            <dd>{project.salesChannels.map((c) => labelOf(SALES_CHANNELS, c)).join(", ") || "—"}</dd>
            <dt>Necesidades</dt>
            <dd>{needs.map((n) => `${labelOf(NEED_AREAS, n.area)}${n.priority === 1 ? " (principal)" : ""}`).join(", ")}</dd>
          </dl>
          {scores.length ? (
            <table>
              <tbody>
                {scores.map((s) => (
                  <tr key={s.criterionKey}>
                    <td>{s.criterionName}</td>
                    <td className="ficha__bar">
                      <span style={{ width: `${(Number(s.score) / s.maxScore) * 100}%` }} />
                    </td>
                    <td>
                      {Number(s.score).toLocaleString("es-AR")}/{s.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </section>

        <section>
          <h2>Propuesta</h2>
          <p>
            <b>Problema:</b> {project.problem}
          </p>
          <p>
            <b>Solución:</b> {project.offering}
          </p>
          <p>
            <b>Propuesta de valor:</b> {project.valueProposition}
          </p>
          <p>
            <b>Cliente:</b> {project.targetCustomer}
          </p>
          <p>
            <b>Dificultades:</b> {project.challenges}
          </p>
          <p className="ficha__goal">
            <b>Objetivo a 6 meses:</b> {project.goal}
          </p>
        </section>

        {out ? (
          <section>
            <h2>Diagnóstico preliminar</h2>
            <p>{out.summary}</p>
            <div className="ficha__cols">
              {(
                [
                  ["Fortalezas", out.strengths],
                  ["Debilidades", out.weaknesses],
                  ["Oportunidades", out.opportunities],
                  ["Riesgos", out.risks],
                  ["Prioridades", out.priorities],
                  ["Próximos pasos", out.nextSteps],
                ] as const
              ).map(([title, items]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  <ul>
                    {items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="ficha__disclaimer">{DIAGNOSTIC_DISCLAIMER}</p>
          </section>
        ) : null}

        {assignments.length || notes.length ? (
          <section>
            <h2>Gestión</h2>
            {assignments.map((a) => (
              <p key={a.id}>
                <b>{a.professionalName}</b> · {labelOf(NEED_AREAS, a.area)} · {a.status}
              </p>
            ))}
            {notes.slice(0, 5).map((n) => (
              <p key={n.id} className="ficha__note">
                {dateFormat.format(n.createdAt)} — {n.body}
              </p>
            ))}
          </section>
        ) : null}

        <footer className="ficha__foot">Documento interno · Generado el {dateFormat.format(new Date())} · Contiene datos personales: no compartir sin autorización.</footer>
      </article>
    </div>
  );
}
