import "server-only";
import { and, arrayOverlaps, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

export async function listLeads(filters: { type?: string; status?: string }) {
  const db = await getDb();
  const conditions: SQL[] = [];
  if (filters.type) conditions.push(sql`${schema.leads.type} = ${filters.type}`);
  if (filters.status) conditions.push(eq(schema.leads.status, filters.status));
  return db
    .select()
    .from(schema.leads)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.leads.createdAt))
    .limit(200);
}

export async function listNetworkProfiles() {
  const db = await getDb();
  const [pros, areas, orgs] = await Promise.all([
    db.select().from(schema.professionalProfiles).orderBy(desc(schema.professionalProfiles.createdAt)),
    db.select().from(schema.professionalAreas),
    db.select().from(schema.organizations).orderBy(desc(schema.organizations.createdAt)),
  ]);
  const by = new Map<string, string[]>();
  for (const a of areas) by.set(a.profileId, [...(by.get(a.profileId) ?? []), a.area]);
  return { professionals: pros.map((p) => ({ ...p, areas: by.get(p.id) ?? [] })), organizations: orgs };
}

export type DirectoryFilters = { q?: string; kind?: string; locality?: string; sector?: string; area?: string; stage?: string };

export type DirectoryItem = {
  kind: "proyecto" | "profesional" | "empresa" | "inversor" | "institucion";
  id: string;
  title: string;
  subtitle: string | null;
  locality: string | null;
  sector: string | null;
  areas: string[];
  stage: string | null;
  status: string;
  href: string | null;
};

/**
 * Buscador unificado. Hoy: coincidencia por filtros compartidos.
 * Mañana: el mismo contrato puede devolver resultados ordenados por un motor de matching.
 * `viewer: "admin"` ve todo; un futuro `viewer: "member"` verá solo perfiles aprobados y proyectos visibles.
 */
export async function searchDirectory(filters: DirectoryFilters, viewer: "admin" = "admin"): Promise<DirectoryItem[]> {
  const db = await getDb();
  const term = filters.q ? `%${filters.q.replace(/[%_]/g, "")}%` : null;
  const loc = filters.locality ? `%${filters.locality.replace(/[%_]/g, "")}%` : null;
  const want = (k: DirectoryItem["kind"]) => !filters.kind || filters.kind === k;
  const out: DirectoryItem[] = [];

  if (want("proyecto")) {
    const c: SQL[] = [];
    if (term) c.push(or(ilike(schema.projects.name, term), ilike(schema.projects.offering, term), ilike(schema.projects.problem, term))!);
    if (loc) c.push(ilike(schema.projects.locality, loc));
    if (filters.sector) c.push(eq(schema.projects.sector, filters.sector));
    if (filters.stage) c.push(eq(schema.projects.stage, filters.stage));
    if (filters.area) c.push(sql`exists (select 1 from ${schema.projectNeeds} pn where pn.project_id = ${schema.projects.id} and pn.area = ${filters.area})`);
    if (viewer !== "admin") c.push(eq(schema.projects.directoryVisible, true));
    const rows = await db
      .select({
        id: schema.projects.id,
        name: schema.projects.name,
        offering: schema.projects.offering,
        locality: schema.projects.locality,
        sector: schema.projects.sector,
        stage: schema.projects.stage,
        status: schema.projects.status,
        needs: sql<string[]>`coalesce((select array_agg(pn.area) from ${schema.projectNeeds} pn where pn.project_id = ${schema.projects.id}), '{}')`,
      })
      .from(schema.projects)
      .where(c.length ? and(...c) : undefined)
      .orderBy(asc(schema.projects.name))
      .limit(100);
    out.push(
      ...rows.map((r) => ({
        kind: "proyecto" as const,
        id: r.id,
        title: r.name,
        subtitle: r.offering.slice(0, 140),
        locality: r.locality,
        sector: r.sector,
        areas: r.needs,
        stage: r.stage,
        status: r.status,
        href: `/admin/proyectos/${r.id}`,
      })),
    );
  }

  if (want("profesional") && !filters.stage) {
    const c: SQL[] = [];
    if (term) c.push(or(ilike(schema.professionalProfiles.name, term), ilike(schema.professionalProfiles.services, term), ilike(schema.professionalProfiles.headline, term))!);
    if (loc) c.push(ilike(schema.professionalProfiles.locality, loc));
    if (filters.sector) c.push(arrayOverlaps(schema.professionalProfiles.sectors, [filters.sector]));
    if (filters.area) c.push(sql`exists (select 1 from ${schema.professionalAreas} pa where pa.profile_id = ${schema.professionalProfiles.id} and pa.area = ${filters.area})`);
    const rows = await db
      .select({
        id: schema.professionalProfiles.id,
        name: schema.professionalProfiles.name,
        headline: schema.professionalProfiles.headline,
        locality: schema.professionalProfiles.locality,
        status: schema.professionalProfiles.status,
        areas: sql<string[]>`coalesce((select array_agg(pa.area) from ${schema.professionalAreas} pa where pa.profile_id = ${schema.professionalProfiles.id}), '{}')`,
      })
      .from(schema.professionalProfiles)
      .where(c.length ? and(...c) : undefined)
      .orderBy(asc(schema.professionalProfiles.name))
      .limit(100);
    out.push(
      ...rows.map((r) => ({
        kind: "profesional" as const,
        id: r.id,
        title: r.name,
        subtitle: r.headline,
        locality: r.locality,
        sector: null,
        areas: r.areas,
        stage: null,
        status: r.status,
        href: null,
      })),
    );
  }

  const orgKinds = { empresa: "company", inversor: "investor", institucion: "institution" } as const;
  const wantedOrgs = (Object.keys(orgKinds) as (keyof typeof orgKinds)[]).filter((k) => want(k));
  if (wantedOrgs.length && !filters.stage && !filters.area) {
    const c: SQL[] = [sql`${schema.organizations.type} in (${sql.join(wantedOrgs.map((k) => sql`${orgKinds[k]}`), sql`, `)})`];
    if (term) c.push(or(ilike(schema.organizations.name, term), ilike(schema.organizations.description, term))!);
    if (loc) c.push(ilike(schema.organizations.locality, loc));
    if (filters.sector) c.push(eq(schema.organizations.sector, filters.sector));
    const rows = await db.select().from(schema.organizations).where(and(...c)).orderBy(asc(schema.organizations.name)).limit(100);
    const kindOf = { company: "empresa", investor: "inversor", institution: "institucion" } as const;
    out.push(
      ...rows.map((r) => ({
        kind: kindOf[r.type],
        id: r.id,
        title: r.name,
        subtitle: r.description?.slice(0, 140) ?? null,
        locality: r.locality,
        sector: r.sector,
        areas: [],
        stage: null,
        status: r.status,
        href: null,
      })),
    );
  }

  return out;
}
