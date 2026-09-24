import "server-only";
import { and, arrayOverlaps, asc, count, desc, eq, gte, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { PROJECT_STATUS_VALUES, type ProjectStatus } from "@/domain/catalog";

export async function getProjectDetail(id: string) {
  const db = await getDb();
  const [project] = await db.select().from(schema.projects).where(eq(schema.projects.id, id)).limit(1);
  if (!project) return null;

  const [needs, evaluation, diagnostic, notes, tags, history, assignments, lead] = await Promise.all([
    db.select().from(schema.projectNeeds).where(eq(schema.projectNeeds.projectId, id)).orderBy(asc(schema.projectNeeds.priority)),
    db
      .select()
      .from(schema.evaluations)
      .where(and(eq(schema.evaluations.projectId, id), eq(schema.evaluations.isCurrent, true)))
      .orderBy(desc(schema.evaluations.createdAt))
      .limit(1)
      .then((r) => r[0] ?? null),
    db
      .select()
      .from(schema.aiDiagnostics)
      .where(eq(schema.aiDiagnostics.projectId, id))
      .orderBy(desc(schema.aiDiagnostics.createdAt))
      .limit(1)
      .then((r) => r[0] ?? null),
    db
      .select({ id: schema.projectNotes.id, body: schema.projectNotes.body, createdAt: schema.projectNotes.createdAt, author: schema.users.name })
      .from(schema.projectNotes)
      .leftJoin(schema.users, eq(schema.users.id, schema.projectNotes.authorId))
      .where(eq(schema.projectNotes.projectId, id))
      .orderBy(desc(schema.projectNotes.createdAt)),
    db
      .select({ id: schema.tags.id, name: schema.tags.name })
      .from(schema.projectTags)
      .innerJoin(schema.tags, eq(schema.tags.id, schema.projectTags.tagId))
      .where(eq(schema.projectTags.projectId, id))
      .orderBy(asc(schema.tags.name)),
    db
      .select({
        id: schema.projectStatusHistory.id,
        fromStatus: schema.projectStatusHistory.fromStatus,
        toStatus: schema.projectStatusHistory.toStatus,
        note: schema.projectStatusHistory.note,
        createdAt: schema.projectStatusHistory.createdAt,
        author: schema.users.name,
      })
      .from(schema.projectStatusHistory)
      .leftJoin(schema.users, eq(schema.users.id, schema.projectStatusHistory.changedById))
      .where(eq(schema.projectStatusHistory.projectId, id))
      .orderBy(desc(schema.projectStatusHistory.createdAt)),
    db
      .select({
        id: schema.professionalAssignments.id,
        status: schema.professionalAssignments.status,
        area: schema.professionalAssignments.area,
        note: schema.professionalAssignments.note,
        createdAt: schema.professionalAssignments.createdAt,
        professionalId: schema.professionalProfiles.id,
        professionalName: schema.professionalProfiles.name,
        professionalHeadline: schema.professionalProfiles.headline,
        professionalEmail: schema.professionalProfiles.email,
        professionalVerified: schema.professionalProfiles.verified,
      })
      .from(schema.professionalAssignments)
      .innerJoin(schema.professionalProfiles, eq(schema.professionalProfiles.id, schema.professionalAssignments.professionalId))
      .where(eq(schema.professionalAssignments.projectId, id))
      .orderBy(desc(schema.professionalAssignments.createdAt)),
    project.leadId
      ? db
          .select()
          .from(schema.leads)
          .where(eq(schema.leads.id, project.leadId))
          .then((r) => r[0] ?? null)
      : Promise.resolve(null),
  ]);

  const scores = evaluation
    ? await db.select().from(schema.evaluationScores).where(eq(schema.evaluationScores.evaluationId, evaluation.id))
    : [];
  const criteriaOrder = await db.select({ key: schema.evaluationCriteria.key, sortOrder: schema.evaluationCriteria.sortOrder }).from(schema.evaluationCriteria);
  const order = new Map(criteriaOrder.map((c) => [c.key, c.sortOrder]));
  scores.sort((a, b) => (order.get(a.criterionKey) ?? 99) - (order.get(b.criterionKey) ?? 99));

  return { project, needs, evaluation, scores, diagnostic, notes, tags, history, assignments, lead };
}

export type ProjectDetail = NonNullable<Awaited<ReturnType<typeof getProjectDetail>>>;

export async function listOwnerProjects(ownerId: string) {
  const db = await getDb();
  return db
    .select({
      id: schema.projects.id,
      name: schema.projects.name,
      status: schema.projects.status,
      stage: schema.projects.stage,
      sector: schema.projects.sector,
      locality: schema.projects.locality,
      score: schema.projects.score,
      classification: schema.projects.classification,
      mainNeed: schema.projects.mainNeed,
      createdAt: schema.projects.createdAt,
    })
    .from(schema.projects)
    .where(eq(schema.projects.ownerId, ownerId))
    .orderBy(desc(schema.projects.createdAt));
}

export type AdminProjectFilters = {
  q?: string;
  status?: string;
  stage?: string;
  sector?: string;
  classification?: string;
  need?: string;
  locality?: string;
  tag?: string;
  sort?: string;
  page?: number;
};

export const ADMIN_PAGE_SIZE = 25;

const SORTS: Record<string, SQL[]> = {
  recientes: [desc(schema.projects.createdAt)],
  antiguos: [asc(schema.projects.createdAt)],
  puntaje: [sql`${schema.projects.score} desc nulls last`, desc(schema.projects.createdAt)],
  "puntaje-asc": [sql`${schema.projects.score} asc nulls last`],
  nombre: [asc(schema.projects.name)],
  estado: [asc(schema.projects.status), desc(schema.projects.createdAt)],
};

function adminWhere(f: AdminProjectFilters) {
  const conditions: SQL[] = [];
  if (f.q) {
    const term = `%${f.q.replace(/[%_]/g, "")}%`;
    conditions.push(
      or(ilike(schema.projects.name, term), ilike(schema.projects.contactName, term), ilike(schema.projects.contactEmail, term), ilike(schema.projects.locality, term))!,
    );
  }
  if (f.status && (PROJECT_STATUS_VALUES as readonly string[]).includes(f.status)) conditions.push(eq(schema.projects.status, f.status as ProjectStatus));
  if (f.stage) conditions.push(eq(schema.projects.stage, f.stage));
  if (f.sector) conditions.push(eq(schema.projects.sector, f.sector));
  if (f.classification === "sin-diagnostico") conditions.push(sql`${schema.projects.classification} is null`);
  else if (f.classification) conditions.push(eq(schema.projects.classification, f.classification));
  if (f.locality) conditions.push(ilike(schema.projects.locality, `%${f.locality.replace(/[%_]/g, "")}%`));
  if (f.need) {
    conditions.push(sql`exists (select 1 from ${schema.projectNeeds} pn where pn.project_id = ${schema.projects.id} and pn.area = ${f.need})`);
  }
  if (f.tag) {
    conditions.push(
      sql`exists (select 1 from ${schema.projectTags} pt join ${schema.tags} t on t.id = pt.tag_id where pt.project_id = ${schema.projects.id} and t.name = ${f.tag})`,
    );
  }
  return conditions.length ? and(...conditions) : undefined;
}

export async function listAdminProjects(filters: AdminProjectFilters) {
  const db = await getDb();
  const where = adminWhere(filters);
  const page = Math.max(1, filters.page ?? 1);
  const [rows, [{ total } = { total: 0 }]] = await Promise.all([
    db
      .select({
        id: schema.projects.id,
        name: schema.projects.name,
        contactName: schema.projects.contactName,
        contactEmail: schema.projects.contactEmail,
        contactPhone: schema.projects.contactPhone,
        locality: schema.projects.locality,
        sector: schema.projects.sector,
        stage: schema.projects.stage,
        score: schema.projects.score,
        classification: schema.projects.classification,
        mainNeed: schema.projects.mainNeed,
        status: schema.projects.status,
        createdAt: schema.projects.createdAt,
      })
      .from(schema.projects)
      .where(where)
      .orderBy(...(SORTS[filters.sort ?? ""] ?? SORTS.recientes!))
      .limit(ADMIN_PAGE_SIZE)
      .offset((page - 1) * ADMIN_PAGE_SIZE),
    db.select({ total: count() }).from(schema.projects).where(where),
  ]);

  const ids = rows.map((r) => r.id);
  const tagRows = ids.length
    ? await db
        .select({ projectId: schema.projectTags.projectId, name: schema.tags.name })
        .from(schema.projectTags)
        .innerJoin(schema.tags, eq(schema.tags.id, schema.projectTags.tagId))
        .where(inArray(schema.projectTags.projectId, ids))
    : [];
  const tagsBy = new Map<string, string[]>();
  for (const t of tagRows) tagsBy.set(t.projectId, [...(tagsBy.get(t.projectId) ?? []), t.name]);

  return { rows: rows.map((r) => ({ ...r, tags: tagsBy.get(r.id) ?? [] })), total, page, pageSize: ADMIN_PAGE_SIZE };
}

/** Todas las filas filtradas (para exportar CSV). */
export async function exportAdminProjects(filters: AdminProjectFilters) {
  const db = await getDb();
  return db
    .select()
    .from(schema.projects)
    .where(adminWhere(filters))
    .orderBy(...(SORTS[filters.sort ?? ""] ?? SORTS.recientes!))
    .limit(5000);
}

export async function getAdminKpis() {
  const db = await getDb();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [byStatus, [recent], [avg], [leads30], funnel, allTags] = await Promise.all([
    db.select({ status: schema.projects.status, n: count() }).from(schema.projects).groupBy(schema.projects.status),
    db.select({ n: count() }).from(schema.projects).where(gte(schema.projects.createdAt, since)),
    db.select({ avg: sql<number>`coalesce(round(avg(${schema.projects.score})), 0)::int` }).from(schema.projects),
    db.select({ n: count() }).from(schema.leads).where(and(gte(schema.leads.createdAt, since), sql`${schema.leads.type} <> 'proyecto'`)),
    db
      .select({ name: schema.analyticsEvents.name, n: count() })
      .from(schema.analyticsEvents)
      .where(and(gte(schema.analyticsEvents.createdAt, since), inArray(schema.analyticsEvents.name, ["page_view", "user_type_selected", "form_started", "project_submitted"])))
      .groupBy(schema.analyticsEvents.name),
    db.select({ name: schema.tags.name }).from(schema.tags).orderBy(asc(schema.tags.name)),
  ]);
  const statusCount = Object.fromEntries(byStatus.map((s) => [s.status, s.n])) as Partial<Record<ProjectStatus, number>>;
  const funnelCount = Object.fromEntries(funnel.map((f) => [f.name, f.n])) as Record<string, number>;
  return {
    total: byStatus.reduce((a, s) => a + s.n, 0),
    statusCount,
    recent: recent?.n ?? 0,
    averageScore: avg?.avg ?? 0,
    networkLeads30: leads30?.n ?? 0,
    funnel: funnelCount,
    tags: allTags.map((t) => t.name),
  };
}

export async function listProfessionalsForAssignment() {
  const db = await getDb();
  const profiles = await db
    .select({
      id: schema.professionalProfiles.id,
      name: schema.professionalProfiles.name,
      headline: schema.professionalProfiles.headline,
      specialty: schema.professionalProfiles.specialty,
      locality: schema.professionalProfiles.locality,
      verified: schema.professionalProfiles.verified,
    })
    .from(schema.professionalProfiles)
    .where(eq(schema.professionalProfiles.status, "aprobado"))
    .orderBy(asc(schema.professionalProfiles.name));
  const areas = await db.select().from(schema.professionalAreas);
  const by = new Map<string, string[]>();
  for (const a of areas) by.set(a.profileId, [...(by.get(a.profileId) ?? []), a.area]);
  return profiles.map((p) => ({ ...p, areas: by.get(p.id) ?? [p.specialty] }));
}

/** Coincidencia simple por dimensiones compartidas (base del matching futuro). */
export async function matchOpportunities(project: { stage: string; sector: string }, needAreas: string[]) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.opportunities)
    .where(
      and(
        eq(schema.opportunities.published, true),
        or(sql`${schema.opportunities.closesAt} is null`, gte(schema.opportunities.closesAt, new Date())),
        or(sql`cardinality(${schema.opportunities.stages}) = 0`, arrayOverlaps(schema.opportunities.stages, [project.stage])),
        or(sql`cardinality(${schema.opportunities.sectors}) = 0`, arrayOverlaps(schema.opportunities.sectors, [project.sector])),
      ),
    );
  return rows
    .map((o) => ({ ...o, overlap: o.areas.filter((a) => needAreas.includes(a)).length + (o.sectors.includes(project.sector) ? 1 : 0) }))
    .filter((o) => o.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 3);
}
