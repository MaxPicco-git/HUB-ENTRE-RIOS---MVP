"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { NEED_AREAS, PROJECT_STAGES, PROJECT_STATUSES, SECTORS } from "@/domain/catalog";

const CLASSIFICATIONS = [
  { value: "inicial", label: "Inicial" },
  { value: "en-desarrollo", label: "En desarrollo" },
  { value: "potencial", label: "Potencial de crecimiento" },
  { value: "alto-potencial", label: "Alto potencial" },
  { value: "sin-diagnostico", label: "Sin diagnóstico" },
];

const SORTS = [
  { value: "recientes", label: "Más recientes" },
  { value: "puntaje", label: "Mayor puntaje" },
  { value: "puntaje-asc", label: "Menor puntaje" },
  { value: "estado", label: "Estado" },
  { value: "nombre", label: "Nombre (A–Z)" },
  { value: "antiguos", label: "Más antiguos" },
];

/** Filtros persistidos en la URL: se pueden compartir y sobreviven a recargas. */
export function ProjectFilters({ tags }: { tags: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("pagina");
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => update("q", q.trim()), 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo reacciona al texto de búsqueda
  }, [q]);

  const select = (key: string, label: string, options: readonly { value: string; label: string }[]) => (
    <label className="grid gap-1">
      <span className="index-label">{label}</span>
      <select className="input !min-h-10 !py-2 text-[0.9375rem]" value={params.get(key) ?? ""} onChange={(e) => update(key, e.target.value)}>
        <option value="">Todos</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  const active = ["q", "estado", "etapa", "sector", "clasificacion", "necesidad", "localidad", "etiqueta"].filter((k) => params.get(k)).length;

  return (
    <div role="search" className="grid gap-3 rounded-2xl p-4 ring-1 ring-line-strong" aria-busy={pending}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid flex-1 basis-64 gap-1">
          <span className="index-label">Buscar</span>
          <input
            type="search"
            className="input !min-h-10 !py-2"
            placeholder="Proyecto, persona, email o localidad"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <label className="grid basis-44 gap-1">
          <span className="index-label">Ordenar</span>
          <select className="input !min-h-10 !py-2 text-[0.9375rem]" value={params.get("orden") ?? "recientes"} onChange={(e) => update("orden", e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <details open={active > 0} className="group">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-[0.9375rem] text-text-dim">
          <span className="transition-transform group-open:rotate-90" aria-hidden="true">
            ›
          </span>
          Filtros {active ? <span className="badge">{active} activos</span> : null}
          {active ? (
            <button type="button" className="btn btn-quiet btn-sm ml-auto" onClick={() => startTransition(() => router.replace(pathname))}>
              Limpiar
            </button>
          ) : null}
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {select("estado", "Estado", PROJECT_STATUSES)}
          {select("etapa", "Etapa", PROJECT_STAGES)}
          {select("sector", "Sector", SECTORS)}
          {select("clasificacion", "Clasificación", CLASSIFICATIONS)}
          {select("necesidad", "Necesidad", NEED_AREAS)}
          {select("etiqueta", "Etiqueta", tags.map((t) => ({ value: t, label: t })))}
          <label className="grid gap-1">
            <span className="index-label">Localidad</span>
            <input className="input !min-h-10 !py-2" defaultValue={params.get("localidad") ?? ""} onBlur={(e) => update("localidad", e.target.value.trim())} onKeyDown={(e) => e.key === "Enter" && update("localidad", e.currentTarget.value.trim())} />
          </label>
        </div>
      </details>
    </div>
  );
}
