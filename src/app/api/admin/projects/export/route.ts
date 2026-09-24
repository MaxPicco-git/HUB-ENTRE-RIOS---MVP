import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/session";
import { exportAdminProjects } from "@/server/queries/projects";
import { CUSTOMER_RANGES, labelOf, NEED_AREAS, PROJECT_STAGES, PROJECT_STATUSES, REVENUE_RANGES, SECTORS, TEAM_SIZES } from "@/domain/catalog";

/** Neutraliza fórmulas (CSV injection) y escapa comillas. */
const cell = (value: unknown) => {
  let s = value === null || value === undefined ? "" : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new NextResponse("No autorizado", { status: 403 });

  const sp = new URL(request.url).searchParams;
  const rows = await exportAdminProjects({
    q: sp.get("q") ?? undefined,
    status: sp.get("estado") ?? undefined,
    stage: sp.get("etapa") ?? undefined,
    sector: sp.get("sector") ?? undefined,
    classification: sp.get("clasificacion") ?? undefined,
    need: sp.get("necesidad") ?? undefined,
    locality: sp.get("localidad") ?? undefined,
    tag: sp.get("etiqueta") ?? undefined,
    sort: sp.get("orden") ?? undefined,
  });

  const header = ["ID", "Emprendimiento", "Nombre", "Email", "Teléfono", "Localidad", "Provincia", "Sector", "Etapa", "Facturación", "Clientes", "Equipo", "Puntaje IA", "Clasificación", "Necesidad principal", "Estado", "Objetivo 6 meses", "Ingreso"];
  const lines = rows.map((p) =>
    [
      p.id,
      p.name,
      p.contactName,
      p.contactEmail,
      p.contactPhone,
      p.locality,
      p.province,
      labelOf(SECTORS, p.sector),
      labelOf(PROJECT_STAGES, p.stage),
      p.revenueRange ? labelOf(REVENUE_RANGES, p.revenueRange) : "",
      p.customersRange ? labelOf(CUSTOMER_RANGES, p.customersRange) : "",
      p.teamSize ? labelOf(TEAM_SIZES, p.teamSize) : "",
      p.score,
      p.classification,
      p.mainNeed ? labelOf(NEED_AREAS, p.mainNeed) : "",
      labelOf(PROJECT_STATUSES, p.status),
      p.goal,
      p.createdAt,
    ]
      .map(cell)
      .join(","),
  );

  const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="hub-entre-rios-proyectos-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
