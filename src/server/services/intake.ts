import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { hashPassword } from "@/server/auth/password";
import { scoreLead } from "@/domain/lead-score";
import { ROLE_BY_USER_TYPE } from "@/domain/catalog";
import type { NetworkJoin, ProjectSubmission } from "@/domain/schemas";
import { z } from "zod";
import { partialLeadSchema } from "@/domain/schemas";

export class IntakeError extends Error {
  constructor(
    message: string,
    readonly code: "email_taken" | "invalid",
  ) {
    super(message);
  }
}

/** Lead parcial al terminar la etapa 1 del formulario. Idempotente por leadId. */
export async function upsertPartialLead(input: z.infer<typeof partialLeadSchema>) {
  const db = await getDb();
  const { score, breakdown } = scoreLead({
    type: "proyecto",
    urgency: input.urgency,
    intents: input.intents,
    fields: [input.name, input.email, input.phone, input.projectName, input.locality],
  });
  const values = {
    type: "proyecto" as const,
    status: "parcial",
    name: input.name,
    email: input.email,
    phone: input.phone ?? null,
    organizationName: input.projectName ?? null,
    locality: input.locality ?? null,
    intents: input.intents ?? [],
    urgency: input.urgency ?? null,
    score,
    scoreBreakdown: breakdown,
    attribution: input.attribution ?? null,
    anonymousId: input.anonymousId ?? null,
  };

  if (input.leadId) {
    const [updated] = await db
      .update(schema.leads)
      .set(values)
      .where(and(eq(schema.leads.id, input.leadId), eq(schema.leads.status, "parcial")))
      .returning({ id: schema.leads.id });
    if (updated) return updated.id;
  }
  const [created] = await db.insert(schema.leads).values(values).returning({ id: schema.leads.id });
  return created!.id;
}

/**
 * Registra un proyecto completo:
 * usuario (si no hay sesión) → proyecto → necesidades → lead convertido → historial.
 * Todo en una transacción.
 */
export async function createProjectSubmission(data: ProjectSubmission, sessionUserId: string | null) {
  const db = await getDb();

  let ownerId = sessionUserId;
  let createdUserId: string | null = null;

  if (!ownerId) {
    const [existing] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(sql`lower(${schema.users.email}) = ${data.contactEmail.toLowerCase()}`)
      .limit(1);
    if (existing) {
      throw new IntakeError("Ya existe una cuenta con este email. Ingresá para presentar tu proyecto; tu borrador queda guardado.", "email_taken");
    }
    if (!data.access) throw new IntakeError("Creá una contraseña para acceder a tu diagnóstico.", "invalid");
  }

  const passwordHash = data.access && !ownerId ? await hashPassword(data.access.password) : null;
  const { score, breakdown } = scoreLead({
    type: "proyecto",
    urgency: data.urgency,
    stage: data.stage,
    intents: data.intents,
    fields: [data.contactPhone, data.website, data.socials, data.currentSales, data.resources, data.challenges],
  });

  const projectId = await db.transaction(async (tx) => {
    if (!ownerId) {
      const [user] = await tx
        .insert(schema.users)
        .values({
          email: data.contactEmail,
          name: data.contactName,
          phone: data.contactPhone,
          role: ROLE_BY_USER_TYPE.proyecto,
          passwordHash,
        })
        .returning({ id: schema.users.id });
      ownerId = user!.id;
      createdUserId = user!.id;
    }

    const [project] = await tx
      .insert(schema.projects)
      .values({
        ownerId,
        name: data.name,
        contactName: data.contactName,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
        locality: data.locality,
        province: data.province,
        sector: data.sector,
        website: data.website ?? null,
        socials: data.socials ?? null,
        stage: data.stage,
        problem: data.problem,
        offering: data.offering,
        valueProposition: data.valueProposition,
        targetCustomer: data.targetCustomer,
        currentSales: data.currentSales ?? null,
        revenueRange: data.revenueRange,
        customersRange: data.customersRange,
        teamSize: data.teamSize,
        resources: data.resources ?? null,
        salesChannels: data.salesChannels,
        challenges: data.challenges,
        goal: data.goal,
        mainNeed: data.mainNeed,
        submittedAt: new Date(),
      })
      .returning({ id: schema.projects.id });
    const id = project!.id;

    const needs = [...new Set(data.needs)];
    await tx.insert(schema.projectNeeds).values(
      needs.map((area) => ({
        projectId: id,
        area,
        priority: area === data.mainNeed ? 1 : 2,
        detail: area === "otros" ? (data.needsOther ?? null) : null,
      })),
    );

    await tx.insert(schema.projectStatusHistory).values({ projectId: id, toStatus: "nuevo", changedById: ownerId, note: "Proyecto presentado." });

    const leadValues = {
      type: "proyecto" as const,
      status: "convertido",
      name: data.contactName,
      email: data.contactEmail,
      phone: data.contactPhone,
      organizationName: data.name,
      locality: data.locality,
      intents: data.intents ?? [],
      urgency: data.urgency ?? null,
      stage: data.stage,
      score,
      scoreBreakdown: breakdown,
      attribution: data.attribution ?? null,
      anonymousId: data.anonymousId ?? null,
      consentAt: new Date(),
      userId: ownerId,
      projectId: id,
    };
    let leadId: string | undefined;
    if (data.leadId) {
      const [updated] = await tx.update(schema.leads).set(leadValues).where(eq(schema.leads.id, data.leadId)).returning({ id: schema.leads.id });
      leadId = updated?.id;
    }
    if (!leadId) {
      const [created] = await tx.insert(schema.leads).values(leadValues).returning({ id: schema.leads.id });
      leadId = created!.id;
    }
    await tx.update(schema.projects).set({ leadId }).where(eq(schema.projects.id, id));
    return id;
  });

  return { projectId, ownerId: ownerId!, createdUserId };
}

/** Alta a la red (empresa, profesional, inversor, institución): lead + perfil pendiente de revisión. */
export async function createNetworkJoin(data: NetworkJoin) {
  const db = await getDb();
  const { score, breakdown } = scoreLead({
    type: data.type,
    urgency: data.urgency,
    intents: data.intents,
    fields: [data.organizationName, data.website, data.message, data.phone],
  });

  return db.transaction(async (tx) => {
    const [lead] = await tx
      .insert(schema.leads)
      .values({
        type: data.type,
        status: "nuevo",
        name: data.name,
        email: data.email,
        phone: data.phone,
        organizationName: data.organizationName ?? null,
        locality: data.locality,
        intents: data.intents,
        urgency: data.urgency,
        message: data.message ?? null,
        score,
        scoreBreakdown: breakdown,
        attribution: data.attribution ?? null,
        anonymousId: data.anonymousId ?? null,
        consentAt: new Date(),
      })
      .returning({ id: schema.leads.id });
    const leadId = lead!.id;

    if (data.type === "profesional") {
      const areas = data.intents;
      const [profile] = await tx
        .insert(schema.professionalProfiles)
        .values({
          leadId,
          name: data.name,
          headline: data.organizationName ?? null,
          specialty: areas[0]!,
          locality: data.locality,
          experienceYears: data.experienceYears ?? null,
          email: data.email,
          phone: data.phone,
          website: data.website ?? null,
          description: data.message ?? null,
        })
        .returning({ id: schema.professionalProfiles.id });
      await tx.insert(schema.professionalAreas).values(areas.map((area) => ({ profileId: profile!.id, area })));
    } else {
      const orgType = data.type === "empresa" ? "company" : data.type === "inversor" ? "investor" : "institution";
      await tx.insert(schema.organizations).values({
        type: orgType,
        leadId,
        name: data.organizationName || data.name,
        contactName: data.name,
        email: data.email,
        phone: data.phone,
        locality: data.locality,
        website: data.website ?? null,
        description: data.message ?? null,
        interests: data.intents,
      });
    }
    return { leadId, score };
  });
}
