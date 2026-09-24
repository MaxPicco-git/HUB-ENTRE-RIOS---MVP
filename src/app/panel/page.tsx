import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/brand/mark";
import { EmptyState, ScorePill, StatusBadge, StatusTrack, dateFormat } from "@/components/platform/ui";
import { labelOf, NEED_AREAS, PROJECT_STAGES, SECTORS } from "@/domain/catalog";
import { requireUser } from "@/server/auth/session";
import { listOwnerProjects } from "@/server/queries/projects";

export const metadata: Metadata = { title: "Mi panel" };

const COMING = [
  { title: "Plan de acción", body: "Tus prioridades convertidas en tareas con fechas y responsables." },
  { title: "Profesionales sugeridos", body: "Especialistas de la red según las necesidades de tu proyecto." },
  { title: "Evolución", body: "Cómo cambia tu diagnóstico a medida que el proyecto avanza." },
];

export default async function PanelPage() {
  const user = await requireUser(undefined, "/panel");
  const projects = await listOwnerProjects(user.id);
  const firstName = user.name.split(" ")[0];

  return (
    <div className="grid gap-10">
      <header className="page-head">
        <div>
          <p className="index-label mb-3">
            <span className="text-acid">Panel</span> · {user.email}
          </p>
          <h1 className="page-head__title font-display">Hola, {firstName}.</h1>
        </div>
        {projects.length ? (
          <Link href="/presentar-proyecto" className="btn btn-ghost">
            Presentar otro proyecto
          </Link>
        ) : null}
      </header>

      {projects.length === 0 ? (
        <EmptyState
          title="Todavía no presentaste un proyecto"
          body="Contanos en qué estás y recibí un diagnóstico inicial con fortalezas, riesgos y próximos pasos."
          action={
            <Link href="/presentar-proyecto" className="btn btn-primary mt-2">
              Presentar mi proyecto <Arrow className="size-4" />
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-4">
          {projects.map((p) => (
            <li key={p.id} className="card grid gap-5 p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="grid gap-1.5">
                  <h2 className="text-2xl">{p.name}</h2>
                  <p className="text-[0.9375rem] text-text-dim">
                    {labelOf(SECTORS, p.sector)} · {p.locality} · {labelOf(PROJECT_STAGES, p.stage)} · presentado el {dateFormat.format(p.createdAt)}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <StatusTrack status={p.status} />
              <div className="flex flex-wrap items-center justify-between gap-4">
                <dl className="flex flex-wrap gap-x-8 gap-y-2 text-[0.9375rem]">
                  <div>
                    <dt className="index-label mb-1">Puntaje inicial</dt>
                    <dd>
                      <ScorePill score={p.score} />
                    </dd>
                  </div>
                  <div>
                    <dt className="index-label mb-1">Necesidad principal</dt>
                    <dd>{labelOf(NEED_AREAS, p.mainNeed)}</dd>
                  </div>
                </dl>
                <Link href={`/panel/proyectos/${p.id}`} className="btn btn-primary">
                  {p.score !== null ? "Ver diagnóstico" : "Ver proyecto"} <Arrow className="size-4" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="coming-title">
        <h2 id="coming-title" className="index-label mb-4">
          Próximamente en tu panel
        </h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {COMING.map((c) => (
            <li key={c.title} className="rounded-xl p-5 ring-1 ring-line ring-inset">
              <span className="badge mb-3">Próximamente</span>
              <h3 className="text-lg">{c.title}</h3>
              <p className="mt-1 text-[0.9375rem] text-text-dim">{c.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
