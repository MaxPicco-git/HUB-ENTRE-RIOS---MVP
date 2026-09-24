import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, StatusBadge } from "@/components/platform/ui";
import { labelOf, PROJECT_STAGES, SECTORS, SERVICE_AREAS } from "@/domain/catalog";
import { requireUser } from "@/server/auth/session";
import { searchDirectory, type DirectoryFilters } from "@/server/queries/network";

export const metadata: Metadata = { title: "Directorio" };

const KINDS = [
  { value: "proyecto", label: "Emprendimientos" },
  { value: "empresa", label: "Empresas" },
  { value: "profesional", label: "Profesionales" },
  { value: "inversor", label: "Inversores" },
  { value: "institucion", label: "Instituciones" },
];

const KIND_SINGULAR: Record<string, string> = {
  proyecto: "Emprendimiento",
  empresa: "Empresa",
  profesional: "Profesional",
  inversor: "Inversor",
  institucion: "Institución",
};

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser(["admin"], "/admin/directorio");
  const sp = await searchParams;
  const filters: DirectoryFilters = { q: sp.q, kind: sp.tipo, locality: sp.localidad, sector: sp.sector, area: sp.area, stage: sp.etapa };
  const results = await searchDirectory(filters);

  const select = (name: string, label: string, options: readonly { value: string; label: string }[]) => (
    <label className="grid gap-1">
      <span className="index-label">{label}</span>
      <select name={name} defaultValue={sp[name] ?? ""} className="input !min-h-10 !py-2 text-[0.9375rem]">
        <option value="">Todos</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="grid gap-6">
      <header className="page-head mb-0">
        <div>
          <p className="index-label mb-3">
            <span className="text-acid">Admin</span> · Buscador unificado
          </p>
          <h1 className="page-head__title font-display">Directorio</h1>
        </div>
        <p className="max-w-md text-[0.9375rem] text-text-dim">
          Emprendimientos, empresas y profesionales con los mismos filtros. Es la base del futuro motor de matching.
        </p>
      </header>

      <form method="get" role="search" className="grid gap-3 rounded-2xl p-4 ring-1 ring-line-strong">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-7">
          <label className="col-span-2 grid gap-1 md:col-span-3 xl:col-span-2">
            <span className="index-label">Buscar</span>
            <input type="search" name="q" defaultValue={sp.q ?? ""} className="input !min-h-10 !py-2" placeholder="Nombre, servicio o descripción" />
          </label>
          {select("tipo", "Tipo", KINDS)}
          <label className="grid gap-1">
            <span className="index-label">Localidad</span>
            <input name="localidad" defaultValue={sp.localidad ?? ""} className="input !min-h-10 !py-2" />
          </label>
          {select("sector", "Sector", SECTORS)}
          {select("area", "Necesidad / servicio", SERVICE_AREAS)}
          {select("etapa", "Etapa", PROJECT_STAGES)}
        </div>
        <div className="flex justify-end gap-2">
          <Link href="/admin/directorio" className="btn btn-quiet btn-sm">
            Limpiar
          </Link>
          <button type="submit" className="btn btn-primary btn-sm">
            Buscar
          </button>
        </div>
      </form>

      <p className="text-sm text-text-dim" aria-live="polite">
        {results.length} resultados
      </p>

      {results.length === 0 ? (
        <EmptyState title="Sin resultados" body="Probá con otros filtros. Algunos filtros (etapa, necesidad) solo aplican a ciertos tipos." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {results.map((r) => {
            const content = (
              <>
                <span className="flex items-center justify-between gap-2">
                  <span className="badge">{KIND_SINGULAR[r.kind]}</span>
                  {r.kind === "proyecto" ? <StatusBadge status={r.status} /> : <span className="text-xs text-text-faint capitalize">{r.status}</span>}
                </span>
                <span className="text-lg leading-snug">{r.title}</span>
                {r.subtitle ? <span className="line-clamp-2 text-[0.9375rem] text-text-dim">{r.subtitle}</span> : null}
                <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-2 text-sm text-text-faint">
                  {r.locality ? <span>{r.locality}</span> : null}
                  {r.sector ? <span>{labelOf(SECTORS, r.sector)}</span> : null}
                  {r.stage ? <span>{labelOf(PROJECT_STAGES, r.stage)}</span> : null}
                </span>
                {r.areas.length ? (
                  <span className="flex flex-wrap gap-1">
                    {r.areas.slice(0, 5).map((a) => (
                      <span key={a} className={`badge !text-xs ${filters.area === a ? "!bg-acid !text-acid-ink" : ""}`}>
                        {labelOf(SERVICE_AREAS, a)}
                      </span>
                    ))}
                  </span>
                ) : null}
              </>
            );
            return (
              <li key={`${r.kind}-${r.id}`}>
                {r.href ? (
                  <Link href={r.href} className="card flex h-full flex-col gap-2 p-5 transition-shadow hover:ring-1 hover:ring-acid/40">
                    {content}
                  </Link>
                ) : (
                  <div className="card flex h-full flex-col gap-2 p-5">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
