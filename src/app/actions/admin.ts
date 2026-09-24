"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/server/db";
import { assertRole, AuthorizationError } from "@/server/auth/session";
import { runDiagnostic } from "@/server/diagnostics/service";
import {
  assignmentSchema,
  assignmentStatusSchema,
  bandEditSchema,
  criterionEditSchema,
  fieldErrors,
  leadStatusSchema,
  noteSchema,
  projectEditSchema,
  statusChangeSchema,
  tagSchema,
} from "@/domain/schemas";

export type AdminResult = { ok: true; message?: string } | { ok: false; message: string; errors?: Record<string, string> };

/** Envoltorio común: autoriza (solo admin), valida y traduce errores. */
async function adminAction<S extends z.ZodType>(
  schemaDef: S,
  input: unknown,
  run: (data: z.infer<S>, actorId: string) => Promise<AdminResult | void>,
): Promise<AdminResult> {
  try {
    const actor = await assertRole(["admin"]);
    const parsed = schemaDef.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Revisá los datos.", errors: fieldErrors(parsed.error) };
    return (await run(parsed.data, actor.id)) ?? { ok: true };
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, message: error.message };
    console.error("[admin]", error);
    return { ok: false, message: "No se pudo completar la acción." };
  }
}

const refreshProject = (projectId: string) => {
  revalidatePath(`/admin/proyectos/${projectId}`);
  revalidatePath("/admin");
};

export async function changeStatusAction(input: unknown) {
  return adminAction(statusChangeSchema, input, async ({ projectId, status, note }, actorId) => {
    const db = await getDb();
    const [current] = await db.select({ status: schema.projects.status }).from(schema.projects).where(eq(schema.projects.id, projectId));
    if (!current) return { ok: false, message: "Proyecto inexistente." };
    if (current.status === status) return { ok: true };
    await db.transaction(async (tx) => {
      await tx.update(schema.projects).set({ status }).where(eq(schema.projects.id, projectId));
      await tx.insert(schema.projectStatusHistory).values({ projectId, fromStatus: current.status, toStatus: status, changedById: actorId, note: note ?? null });
    });
    refreshProject(projectId);
    return { ok: true, message: "Estado actualizado." };
  });
}

export async function addNoteAction(input: unknown) {
  return adminAction(noteSchema, input, async ({ projectId, body }, actorId) => {
    const db = await getDb();
    await db.insert(schema.projectNotes).values({ projectId, body, authorId: actorId });
    refreshProject(projectId);
    return { ok: true, message: "Observación agregada." };
  });
}

export async function addTagAction(input: unknown) {
  return adminAction(tagSchema, input, async ({ projectId, name }) => {
    const db = await getDb();
    const [tag] = await db
      .insert(schema.tags)
      .values({ name })
      .onConflictDoUpdate({ target: schema.tags.name, set: { name } })
      .returning({ id: schema.tags.id });
    await db.insert(schema.projectTags).values({ projectId, tagId: tag!.id }).onConflictDoNothing();
    refreshProject(projectId);
  });
}

export async function removeTagAction(input: unknown) {
  return adminAction(z.object({ projectId: z.uuid(), tagId: z.uuid() }), input, async ({ projectId, tagId }) => {
    const db = await getDb();
    await db.delete(schema.projectTags).where(and(eq(schema.projectTags.projectId, projectId), eq(schema.projectTags.tagId, tagId)));
    refreshProject(projectId);
  });
}

export async function assignProfessionalAction(input: unknown) {
  return adminAction(assignmentSchema, input, async ({ projectId, professionalId, area, note }, actorId) => {
    const db = await getDb();
    const inserted = await db
      .insert(schema.professionalAssignments)
      .values({ projectId, professionalId, area: area ?? null, note: note ?? null, assignedById: actorId })
      .onConflictDoNothing()
      .returning({ id: schema.professionalAssignments.id });
    if (!inserted.length) return { ok: false, message: "Ese profesional ya está asignado para esa área." };
    refreshProject(projectId);
    return { ok: true, message: "Profesional asignado." };
  });
}

export async function updateAssignmentStatusAction(input: unknown) {
  return adminAction(assignmentStatusSchema, input, async ({ assignmentId, status }) => {
    const db = await getDb();
    const [row] = await db
      .update(schema.professionalAssignments)
      .set({ status })
      .where(eq(schema.professionalAssignments.id, assignmentId))
      .returning({ projectId: schema.professionalAssignments.projectId });
    if (row) refreshProject(row.projectId);
  });
}

export async function updateProjectAction(input: unknown) {
  return adminAction(projectEditSchema, input, async ({ projectId, ...data }) => {
    const db = await getDb();
    await db
      .update(schema.projects)
      .set({
        ...data,
        website: data.website ?? null,
        socials: data.socials ?? null,
        currentSales: data.currentSales ?? null,
        resources: data.resources ?? null,
      })
      .where(eq(schema.projects.id, projectId));
    refreshProject(projectId);
    return { ok: true, message: "Datos guardados." };
  });
}

export async function rerunDiagnosticAction(input: unknown) {
  return adminAction(z.object({ projectId: z.uuid() }), input, async ({ projectId }, actorId) => {
    const result = await runDiagnostic(projectId, { actorId });
    refreshProject(projectId);
    return { ok: true, message: `Diagnóstico regenerado: ${result.total}/100 (${result.classification.label}).` };
  });
}

export async function updateCriterionAction(input: unknown) {
  return adminAction(criterionEditSchema, input, async ({ id, ...data }) => {
    const db = await getDb();
    await db
      .update(schema.evaluationCriteria)
      .set({ ...data, guidance: data.guidance ?? null })
      .where(eq(schema.evaluationCriteria.id, id));
    revalidatePath("/admin/metodologia");
    return { ok: true, message: "Criterio actualizado. Aplica a los próximos diagnósticos." };
  });
}

export async function updateBandAction(input: unknown) {
  return adminAction(
    bandEditSchema.refine((b) => b.minScore <= b.maxScore, { path: ["maxScore"], message: "El máximo debe ser mayor o igual al mínimo." }),
    input,
    async ({ key, ...data }) => {
      const db = await getDb();
      await db.update(schema.scoringBands).set(data).where(eq(schema.scoringBands.key, key));
      revalidatePath("/admin/metodologia");
      return { ok: true, message: "Banda actualizada." };
    },
  );
}

export async function updateLeadStatusAction(input: unknown) {
  return adminAction(leadStatusSchema, input, async ({ leadId, status }) => {
    const db = await getDb();
    await db.update(schema.leads).set({ status }).where(eq(schema.leads.id, leadId));
    revalidatePath("/admin/red");
  });
}

export async function updateProfileStatusAction(input: unknown) {
  return adminAction(
    z.object({ kind: z.enum(["professional", "organization"]), id: z.uuid(), status: z.enum(["pendiente", "aprobado", "pausado", "rechazado"]) }),
    input,
    async ({ kind, id, status }) => {
      const db = await getDb();
      if (kind === "professional") await db.update(schema.professionalProfiles).set({ status }).where(eq(schema.professionalProfiles.id, id));
      else await db.update(schema.organizations).set({ status }).where(eq(schema.organizations.id, id));
      revalidatePath("/admin/red");
    },
  );
}

export async function toggleVerifiedAction(input: unknown) {
  return adminAction(z.object({ id: z.uuid() }), input, async ({ id }) => {
    const db = await getDb();
    await db
      .update(schema.professionalProfiles)
      .set({ verified: sql`not ${schema.professionalProfiles.verified}` })
      .where(eq(schema.professionalProfiles.id, id));
    revalidatePath("/admin/red");
  });
}
