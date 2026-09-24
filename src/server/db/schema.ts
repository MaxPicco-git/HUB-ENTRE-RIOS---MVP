/**
 * Esquema de datos — HUB ENTRE RÍOS
 *
 * Principio: el PROYECTO es la unidad central. Todo lo que el HUB hace
 * (diagnosticar, etiquetar, derivar, acompañar) cuelga de `projects`.
 *
 * Los valores de catálogo se guardan como texto (slugs estables de
 * `src/domain/catalog.ts`) y se validan con Zod en el borde. Solo los
 * estados de ciclo de vida que el código consulta usan enums de Postgres.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid().primaryKey().defaultRandom();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ─────────────────────────── Enums ─────────────────────────── */

export const roleEnum = pgEnum("role", ["entrepreneur", "professional", "company", "investor", "institution", "admin"]);
export const projectStatusEnum = pgEnum("project_status", [
  "nuevo",
  "analizado",
  "en-diagnostico",
  "derivado",
  "en-acompanamiento",
  "finalizado",
]);
export const leadTypeEnum = pgEnum("lead_type", ["proyecto", "empresa", "profesional", "inversor", "institucion"]);
export const orgTypeEnum = pgEnum("org_type", ["company", "investor", "institution"]);
export const profileStatusEnum = pgEnum("profile_status", ["pendiente", "aprobado", "pausado", "rechazado"]);
export const diagnosticStatusEnum = pgEnum("diagnostic_status", ["pending", "completed", "failed"]);
export const evaluationSourceEnum = pgEnum("evaluation_source", ["ai", "human"]);

/* ─────────────────────── Identidad y acceso ─────────────────────── */

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text().notNull(),
    passwordHash: text(),
    name: text().notNull(),
    phone: text(),
    role: roleEnum().notNull().default("entrepreneur"),
    isActive: boolean().notNull().default(true),
    lastLoginAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_unique").on(sql`lower(${t.email})`)],
);

/** Sesiones de servidor. `id` es el SHA-256 del token que viaja en la cookie. */
export const sessions = pgTable(
  "sessions",
  {
    id: text().primaryKey(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    userAgent: text(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/* ─────────────────────── Captación / leads ─────────────────────── */

/**
 * Todo contacto que entra por la segmentación, con o sin cuenta.
 * Guarda los insumos de la calificación para poder recalcular el score.
 */
export const leads = pgTable(
  "leads",
  {
    id: id(),
    type: leadTypeEnum().notNull(),
    status: text().notNull().default("nuevo"),
    name: text(),
    email: text(),
    phone: text(),
    organizationName: text(),
    locality: text(),
    intents: text().array().notNull().default(sql`'{}'::text[]`),
    urgency: text(),
    stage: text(),
    message: text(),
    score: smallint().notNull().default(0),
    scoreBreakdown: jsonb().$type<Record<string, number>>(),
    /** utm_source, utm_medium, utm_campaign, utm_content, utm_term, referrer, landing */
    attribution: jsonb().$type<Record<string, string>>(),
    referralCode: text(),
    consentAt: timestamp({ withTimezone: true }),
    userId: uuid().references(() => users.id, { onDelete: "set null" }),
    projectId: uuid(),
    anonymousId: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("leads_type_idx").on(t.type),
    index("leads_email_idx").on(sql`lower(${t.email})`),
    index("leads_created_idx").on(t.createdAt),
  ],
);

/* ─────────────────────────── Taxonomía ─────────────────────────── */

/** Áreas compartidas por necesidades, especialidades y oportunidades. */
export const serviceAreas = pgTable("service_areas", {
  slug: text().primaryKey(),
  label: text().notNull(),
  asNeed: boolean().notNull().default(true),
  asProfessional: boolean().notNull().default(true),
  sortOrder: smallint().notNull().default(0),
  active: boolean().notNull().default(true),
});

/* ─────────────────────────── Proyectos ─────────────────────────── */

export const projects = pgTable(
  "projects",
  {
    id: id(),
    ownerId: uuid().references(() => users.id, { onDelete: "set null" }),
    leadId: uuid().references(() => leads.id, { onDelete: "set null" }),

    // Etapa 1 — datos generales
    name: text().notNull(),
    contactName: text().notNull(),
    contactEmail: text().notNull(),
    contactPhone: text(),
    locality: text().notNull(),
    province: text().notNull().default("Entre Ríos"),
    sector: text().notNull(),
    website: text(),
    socials: text(),

    // Etapa 2 — etapa
    stage: text().notNull(),

    // Etapa 3 — propuesta
    problem: text().notNull(),
    offering: text().notNull(),
    valueProposition: text().notNull(),
    targetCustomer: text().notNull(),
    currentSales: text(),

    // Etapa 4 — negocio
    revenueRange: text(),
    customersRange: text(),
    teamSize: text(),
    resources: text(),
    salesChannels: text().array().notNull().default(sql`'{}'::text[]`),
    challenges: text(),

    // Etapa 6 — objetivo
    goal: text().notNull(),

    // Gestión
    status: projectStatusEnum().notNull().default("nuevo"),
    /** Desnormalizado desde la evaluación vigente para ordenar y filtrar rápido. */
    score: smallint(),
    classification: text(),
    mainNeed: text().references(() => serviceAreas.slug),
    directoryVisible: boolean().notNull().default(false),
    submittedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("projects_status_idx").on(t.status),
    index("projects_owner_idx").on(t.ownerId),
    index("projects_sector_idx").on(t.sector),
    index("projects_score_idx").on(t.score),
    index("projects_created_idx").on(t.createdAt),
  ],
);

export const projectNeeds = pgTable(
  "project_needs",
  {
    projectId: uuid()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    area: text()
      .notNull()
      .references(() => serviceAreas.slug),
    /** 1 = necesidad principal. */
    priority: smallint().notNull().default(2),
    detail: text(),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.area] }), index("project_needs_area_idx").on(t.area)],
);

export const projectStatusHistory = pgTable(
  "project_status_history",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    fromStatus: projectStatusEnum(),
    toStatus: projectStatusEnum().notNull(),
    changedById: uuid().references(() => users.id, { onDelete: "set null" }),
    note: text(),
    createdAt: createdAt(),
  },
  (t) => [index("status_history_project_idx").on(t.projectId)],
);

export const projectNotes = pgTable(
  "project_notes",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => users.id, { onDelete: "set null" }),
    body: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("project_notes_project_idx").on(t.projectId)],
);

export const tags = pgTable("tags", {
  id: id(),
  name: text().notNull().unique(),
  tone: text().notNull().default("neutral"),
  createdAt: createdAt(),
});

export const projectTags = pgTable(
  "project_tags",
  {
    projectId: uuid()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    tagId: uuid()
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.tagId] })],
);

/* ─────────────────────────── Evaluación ─────────────────────────── */

/** Criterios configurables. Cambiarlos no requiere desplegar. */
export const evaluationCriteria = pgTable("evaluation_criteria", {
  id: id(),
  key: text().notNull().unique(),
  name: text().notNull(),
  description: text().notNull(),
  /** Guía para el evaluador (humano o IA): qué mirar para puntuar alto. */
  guidance: text(),
  weight: numeric({ precision: 5, scale: 2, mode: "number" }).notNull().default(1),
  maxScore: smallint().notNull().default(10),
  active: boolean().notNull().default(true),
  sortOrder: smallint().notNull().default(0),
  updatedAt: updatedAt(),
});

/** Bandas de clasificación configurables (0–39 Inicial, etc.). */
export const scoringBands = pgTable("scoring_bands", {
  key: text().primaryKey(),
  label: text().notNull(),
  minScore: smallint().notNull(),
  maxScore: smallint().notNull(),
  description: text(),
});

export const evaluations = pgTable(
  "evaluations",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    source: evaluationSourceEnum().notNull().default("ai"),
    totalScore: smallint().notNull(),
    classification: text().notNull(),
    classificationLabel: text().notNull(),
    isCurrent: boolean().notNull().default(true),
    createdById: uuid().references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("evaluations_project_idx").on(t.projectId)],
);

export const evaluationScores = pgTable(
  "evaluation_scores",
  {
    evaluationId: uuid()
      .notNull()
      .references(() => evaluations.id, { onDelete: "cascade" }),
    criterionId: uuid().references(() => evaluationCriteria.id, { onDelete: "set null" }),
    // Snapshot del criterio al momento de evaluar (reproducibilidad).
    criterionKey: text().notNull(),
    criterionName: text().notNull(),
    weight: numeric({ precision: 5, scale: 2, mode: "number" }).notNull(),
    maxScore: smallint().notNull(),
    score: numeric({ precision: 4, scale: 1, mode: "number" }).notNull(),
    rationale: text(),
  },
  (t) => [primaryKey({ columns: [t.evaluationId, t.criterionKey] })],
);

export type DiagnosticOutput = {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  risks: string[];
  priorities: string[];
  nextSteps: string[];
};

export const aiDiagnostics = pgTable(
  "ai_diagnostics",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    evaluationId: uuid().references(() => evaluations.id, { onDelete: "set null" }),
    status: diagnosticStatusEnum().notNull().default("pending"),
    provider: text().notNull(),
    model: text(),
    promptVersion: text().notNull(),
    input: jsonb().$type<unknown>(),
    output: jsonb().$type<DiagnosticOutput>(),
    error: text(),
    latencyMs: integer(),
    createdAt: createdAt(),
    completedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index("ai_diagnostics_project_idx").on(t.projectId)],
);

/* ─────────────────────────── Red ─────────────────────────── */

export const professionalProfiles = pgTable(
  "professional_profiles",
  {
    id: id(),
    userId: uuid().references(() => users.id, { onDelete: "set null" }),
    leadId: uuid().references(() => leads.id, { onDelete: "set null" }),
    name: text().notNull(),
    headline: text(),
    specialty: text()
      .notNull()
      .references(() => serviceAreas.slug),
    locality: text(),
    experienceYears: smallint(),
    services: text(),
    sectors: text().array().notNull().default(sql`'{}'::text[]`),
    email: text(),
    phone: text(),
    website: text(),
    description: text(),
    status: profileStatusEnum().notNull().default("pendiente"),
    /** Red de Especialistas Certificados (Etapa 5). */
    verified: boolean().notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("pro_profiles_specialty_idx").on(t.specialty), index("pro_profiles_status_idx").on(t.status)],
);

export const professionalAreas = pgTable(
  "professional_areas",
  {
    profileId: uuid()
      .notNull()
      .references(() => professionalProfiles.id, { onDelete: "cascade" }),
    area: text()
      .notNull()
      .references(() => serviceAreas.slug),
  },
  (t) => [primaryKey({ columns: [t.profileId, t.area] }), index("professional_areas_area_idx").on(t.area)],
);

export const professionalAssignments = pgTable(
  "professional_assignments",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    professionalId: uuid()
      .notNull()
      .references(() => professionalProfiles.id, { onDelete: "cascade" }),
    area: text().references(() => serviceAreas.slug),
    status: text().notNull().default("propuesto"),
    note: text(),
    assignedById: uuid().references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("assignments_project_idx").on(t.projectId),
    uniqueIndex("assignments_unique").on(t.projectId, t.professionalId, t.area),
  ],
);

/** Empresas, inversores e instituciones: misma forma, distinto `type`. */
export const organizations = pgTable(
  "organizations",
  {
    id: id(),
    type: orgTypeEnum().notNull(),
    ownerId: uuid().references(() => users.id, { onDelete: "set null" }),
    leadId: uuid().references(() => leads.id, { onDelete: "set null" }),
    name: text().notNull(),
    contactName: text(),
    email: text(),
    phone: text(),
    locality: text(),
    sector: text(),
    website: text(),
    description: text(),
    capabilities: text().array().notNull().default(sql`'{}'::text[]`),
    interests: text().array().notNull().default(sql`'{}'::text[]`),
    status: profileStatusEnum().notNull().default("pendiente"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("organizations_type_idx").on(t.type)],
);

/** Oportunidades: mismas dimensiones que el proyecto para cruzarlas después. */
export const opportunities = pgTable(
  "opportunities",
  {
    id: id(),
    type: text().notNull(),
    title: text().notNull(),
    organizationId: uuid().references(() => organizations.id, { onDelete: "set null" }),
    providerName: text(),
    summary: text().notNull(),
    url: text(),
    opensAt: timestamp({ withTimezone: true }),
    closesAt: timestamp({ withTimezone: true }),
    stages: text().array().notNull().default(sql`'{}'::text[]`),
    sectors: text().array().notNull().default(sql`'{}'::text[]`),
    areas: text().array().notNull().default(sql`'{}'::text[]`),
    scope: text().notNull().default("provincial"),
    published: boolean().notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("opportunities_type_idx").on(t.type)],
);

/* ─────────────────────────── Analítica ─────────────────────────── */

/** Eventos first-party. Sin datos personales en `props`. */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: id(),
    name: text().notNull(),
    anonymousId: text(),
    userId: uuid().references(() => users.id, { onDelete: "set null" }),
    path: text(),
    props: jsonb().$type<Record<string, unknown>>(),
    attribution: jsonb().$type<Record<string, string>>(),
    createdAt: createdAt(),
  },
  (t) => [index("analytics_events_name_idx").on(t.name, t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type EvaluationCriterion = typeof evaluationCriteria.$inferSelect;
export type ScoringBand = typeof scoringBands.$inferSelect;
export type ProfessionalProfile = typeof professionalProfiles.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type Opportunity = typeof opportunities.$inferSelect;
