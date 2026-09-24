import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, ScorePill, StatusBadge, dateFormat } from "@/components/platform/ui";
import { ProjectFilters } from "@/components/admin/project-filters";
import { labelOf, NEED_AREAS, PROJECT_STAGES, SECTORS } from "@/domain/catalog";
import { getAdminKpis, listAdminProjects, type AdminProjectFilters } from "@/server/queries/projects";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Proyectos" };

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function AdminProjectsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser(["admin"], "/admin");
  const sp = await searchParams;
  const filters: AdminProjectFilters = {
    q: one(sp.q),
    status: one(sp.estado),
    stage: one(sp.etapa),
    sector: one(sp.sector),
    classification: one(sp.clasificacion),
    need: one(sp.necesidad),
    locality: one(sp.localidad),
    tag: one(sp.etiqueta),
    sort: one(sp.orden),
    page: Number(one(sp.pagina) ?? 1) || 1,
  };

  const [kpis, { rows, total, page, pageSize }] = await Promise.all([getAdminKpis(), listAdminProjects(filters)]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const exportParams = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" && v ? [[k, v]] : [])));
  const pageHref = (n: number) => {
    const p = new URLSearchParams(exportParams);
    p.set("pagina", String(n));
    return `/admin?${p.toString()}`;
  };
  const conversion = kpis.funnel.form_started ? Math.round(((kpis.funnel.project_submitted ?? 0) / kpis.funnel.form_started) * 100) : null;

  return (
    <div className="grid gap-6">
      <header className="page-head mb-0">
        <div>
          <p className="index-label mb-3">
            <span className="text-acid">Admin</span> · Proyectos
          </p>
          <h1 className="page-head__title font-display">Proyectos</h1>
        </div>
        <a href={`/api/admin/projects/export?${exportParams.toString()}`} className="btn btn-ghost btn-sm" download>
          Exportar CSV
        </a>
      </header>

      <section aria-label="Indicadores" className="kpis">
        <div className="kpi">
          <span className="kpi__value">{kpis.statusCount.nuevo ?? 0}</span>
          <span className="kpi__label">Nuevos sin revisar</span>
        </div>
        <div className="kpi">
          <span className="kpi__value">{kpis.statusCount.analizado ?? 0}</span>
          <span className="kpi__label">Analizados por IA</span>
        </div>
        <div className="kpi">
          <span className="kpi__value">{(kpis.statusCount["en-acompanamiento"] ?? 0) + (kpis.statusCount.derivado ?? 0)}</span>
          <span className="kpi__label">Derivados o en acompañamiento</span>
        </div>
        <div className="kpi">
          <span className="kpi__value">{kpis.averageScore}</span>
          <span className="kpi__label">Puntaje promedio · {kpis.total} proyectos</span>
        </div>
        <div className="kpi col-span-2 lg:col-span-1">
          <span className="kpi__value">{conversion !== null ? `${conversion}%` : "—"}</span>
          <span className="kpi__label">Formularios iniciados → enviados (30 días)</span>
        </div>
      </section>

      <ProjectFilters tags={kpis.tags} />

      <p className="text-sm text-text-dim" aria-live="polite">
        {total === 1 ? "1 proyecto" : `${total} proyectos`}
        {pages > 1 ? ` · página ${page} de ${pages}` : ""}
      </p>

      {rows.length === 0 ? (
        <EmptyState title="No hay proyectos con estos filtros" body="Probá quitar algún filtro o buscar por otro término." action={<Link href="/admin" className="btn btn-ghost btn-sm">Limpiar filtros</Link>} />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="sr-only">Proyectos presentados</caption>
            <thead>
              <tr>
                <th scope="col">Emprendimiento</th>
                <th scope="col">Nombre</th>
                <th scope="col">Localidad</th>
                <th scope="col">Sector</th>
                <th scope="col">Etapa</th>
                <th scope="col">Puntaje IA</th>
                <th scope="col">Necesidad principal</th>
                <th scope="col">Estado</th>
                <th scope="col">Ingreso</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="min-w-[14rem]">
                    <Link href={`/admin/proyectos/${r.id}`} className="text-text underline-offset-4 hover:text-acid hover:underline">
                      {r.name}
                    </Link>
                    {r.tags.length ? (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {r.tags.map((t) => (
                          <span key={t} className="badge !py-0 !text-xs">
                            {t}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap text-text-dim">{r.contactName}</td>
                  <td className="whitespace-nowrap text-text-dim">{r.locality}</td>
                  <td className="whitespace-nowrap text-text-dim">{labelOf(SECTORS, r.sector)}</td>
                  <td className="whitespace-nowrap text-text-dim">{labelOf(PROJECT_STAGES, r.stage)}</td>
                  <td className="whitespace-nowrap">
                    <ScorePill score={r.score} />
                  </td>
                  <td className="whitespace-nowrap text-text-dim">{labelOf(NEED_AREAS, r.mainNeed)}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="whitespace-nowrap text-text-faint tabular-nums">{dateFormat.format(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 ? (
        <nav aria-label="Paginación" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="btn btn-ghost btn-sm">
              Anterior
            </Link>
          ) : (
            <span />
          )}
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="btn btn-ghost btn-sm">
              Siguiente
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
