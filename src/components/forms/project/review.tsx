"use client";

import { CUSTOMER_RANGES, labelOf, NEED_AREAS, PROJECT_STAGES, REVENUE_RANGES, SALES_CHANNELS, SECTORS, TEAM_SIZES } from "@/domain/catalog";
import type { Draft } from "./draft";

/** Resumen editable, con una lectura rápida arriba (lo esencial en una línea). */
export function Review({ data, onEdit }: { data: Draft; onEdit: (step: number) => void }) {
  const needs = data.needs.map((n) => labelOf(NEED_AREAS, n));
  const blocks: { step: number; title: string; rows: [string, string | undefined][] }[] = [
    {
      step: 0,
      title: "Datos generales",
      rows: [
        ["Emprendimiento", data.name],
        ["Contacto", `${data.contactName} · ${data.contactEmail} · ${data.contactPhone}`],
        ["Ubicación", `${data.locality}, ${data.province}`],
        ["Sector", labelOf(SECTORS, data.sector)],
        ["Web y redes", [data.website, data.socials].filter(Boolean).join(" · ") || undefined],
      ],
    },
    { step: 1, title: "Etapa", rows: [["Etapa actual", labelOf(PROJECT_STAGES, data.stage)]] },
    {
      step: 2,
      title: "Propuesta",
      rows: [
        ["Problema", data.problem],
        ["Producto o servicio", data.offering],
        ["Propuesta de valor", data.valueProposition],
        ["Cliente", data.targetCustomer],
        ["Cómo vende", data.currentSales || undefined],
      ],
    },
    {
      step: 3,
      title: "Negocio",
      rows: [
        ["Facturación", labelOf(REVENUE_RANGES, data.revenueRange)],
        ["Clientes", labelOf(CUSTOMER_RANGES, data.customersRange)],
        ["Equipo", labelOf(TEAM_SIZES, data.teamSize)],
        ["Canales", data.salesChannels.map((c) => labelOf(SALES_CHANNELS, c)).join(", ") || undefined],
        ["Recursos", data.resources || undefined],
        ["Dificultades", data.challenges],
      ],
    },
    {
      step: 4,
      title: "Necesidades",
      rows: [
        ["Principal", labelOf(NEED_AREAS, data.mainNeed)],
        ["Todas", needs.join(", ")],
        ["Otra", data.needsOther || undefined],
      ],
    },
    { step: 5, title: "Objetivo a 6 meses", rows: [["Objetivo", data.goal]] },
  ];

  return (
    <div className="grid gap-4">
      <div className="rounded-2xl bg-acid/[0.07] p-5 ring-1 ring-acid/30">
        <p className="index-label mb-2 text-acid">Lectura rápida</p>
        <p className="text-lg leading-snug">
          <strong className="font-normal text-acid">{data.name || "Tu proyecto"}</strong> · {labelOf(SECTORS, data.sector)} en {data.locality || "—"} · etapa{" "}
          {labelOf(PROJECT_STAGES, data.stage).toLowerCase()} · {needs.length} {needs.length === 1 ? "necesidad" : "necesidades"}, la principal:{" "}
          {labelOf(NEED_AREAS, data.mainNeed).toLowerCase()}.
        </p>
      </div>

      {blocks.map((b) => (
        <section key={b.title} className="review-block p-5" aria-labelledby={`review-${b.step}`}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={`review-${b.step}`} className="text-lg">
              {b.title}
            </h2>
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => onEdit(b.step)} aria-label={`Editar ${b.title}`}>
              Editar
            </button>
          </div>
          <dl className="grid gap-3">
            {b.rows
              .filter(([, v]) => v && v !== "—")
              .map(([k, v]) => (
                <div key={k} className="grid gap-0.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt>{k}</dt>
                  <dd className="text-[0.9375rem]">{v}</dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
