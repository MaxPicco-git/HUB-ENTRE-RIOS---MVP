"use server";

import { after } from "next/server";
import { fieldErrors, networkJoinSchema, partialLeadSchema, projectSubmissionSchema } from "@/domain/schemas";
import { PRO_AREAS } from "@/domain/catalog";
import { createNetworkJoin, createProjectSubmission, IntakeError, upsertPartialLead } from "@/server/services/intake";
import { runDiagnostic } from "@/server/diagnostics/service";
import { clientKey, looksLikeBot, rateLimit } from "@/server/security";
import { createSession, getCurrentUser } from "@/server/auth/session";
import { recordServerEvent } from "@/server/services/events";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string; errors?: Record<string, string>; code?: string };

const TOO_MANY = { ok: false as const, message: "Demasiados intentos seguidos. Esperá un minuto y volvé a intentar." };

export async function savePartialLeadAction(input: unknown): Promise<ActionResult<{ leadId: string }>> {
  const limit = rateLimit(`partial:${await clientKey()}`, 20, 60_000);
  if (!limit.ok) return TOO_MANY;
  const parsed = partialLeadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Datos incompletos.", errors: fieldErrors(parsed.error) };
  try {
    const leadId = await upsertPartialLead(parsed.data);
    return { ok: true, data: { leadId } };
  } catch (error) {
    console.error("[intake] lead parcial", error);
    return { ok: false, message: "No pudimos guardar el avance, pero podés seguir." };
  }
}

export async function submitProjectAction(input: unknown): Promise<ActionResult<{ projectId: string; newAccount: boolean }>> {
  const limit = rateLimit(`submit:${await clientKey()}`, 5, 60_000);
  if (!limit.ok) return TOO_MANY;

  const user = await getCurrentUser();
  const schema = user ? projectSubmissionSchema : projectSubmissionSchema.refine((v) => !!v.access, { path: ["access.password"], message: "Creá una contraseña." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Hay datos para revisar antes de enviar.", errors: fieldErrors(parsed.error) };
  }
  if (looksLikeBot(parsed.data, 20_000)) {
    return { ok: false, message: "No pudimos validar el envío. Revisá los datos y volvé a intentar." };
  }
  if (user && user.role !== "entrepreneur" && user.role !== "admin") {
    return { ok: false, message: "Tu cuenta no es de emprendedor. Escribinos para sumar un proyecto." };
  }

  try {
    const result = await createProjectSubmission(parsed.data, user?.id ?? null);
    if (result.createdUserId) await createSession(result.createdUserId);

    await recordServerEvent("project_submitted", {
      userId: result.ownerId,
      anonymousId: parsed.data.anonymousId,
      attribution: parsed.data.attribution,
      props: { stage: parsed.data.stage, needs_count: parsed.data.needs.length, main_need: parsed.data.mainNeed, sector: parsed.data.sector },
    });
    if (result.createdUserId) {
      await recordServerEvent("registration_completed", { userId: result.createdUserId, anonymousId: parsed.data.anonymousId, props: { role: "entrepreneur" } });
    }

    // El diagnóstico se genera después de responder: la persona ve la confirmación al instante.
    after(async () => {
      try {
        const diagnostic = await runDiagnostic(result.projectId);
        await recordServerEvent("diagnostic_generated", {
          userId: result.ownerId,
          props: { score: diagnostic.total, classification: diagnostic.classification.key, provider: diagnostic.provider },
        });
      } catch (error) {
        console.error("[diagnostics] no se pudo generar", error);
      }
    });

    return { ok: true, data: { projectId: result.projectId, newAccount: !!result.createdUserId } };
  } catch (error) {
    if (error instanceof IntakeError) return { ok: false, message: error.message, code: error.code };
    console.error("[intake] envío de proyecto", error);
    return { ok: false, message: "No pudimos guardar el proyecto por un problema nuestro. Tu borrador sigue guardado; probá de nuevo en unos minutos." };
  }
}

const proAreaValues = new Set<string>(PRO_AREAS.map((a) => a.value));

export async function joinNetworkAction(input: unknown): Promise<ActionResult<{ leadId: string }>> {
  const limit = rateLimit(`join:${await clientKey()}`, 5, 60_000);
  if (!limit.ok) return TOO_MANY;

  const schema = networkJoinSchema
    .refine((v) => v.type !== "profesional" || v.intents.every((i) => proAreaValues.has(i)), { path: ["intents"], message: "Elegí especialidades de la lista." })
    .refine((v) => v.type === "profesional" || !!v.organizationName, { path: ["organizationName"], message: "Ingresá el nombre de la organización." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Hay datos para revisar.", errors: fieldErrors(parsed.error) };
  if (looksLikeBot(parsed.data, 4_000)) return { ok: false, message: "No pudimos validar el envío. Volvé a intentar." };

  try {
    const { leadId } = await createNetworkJoin(parsed.data);
    await recordServerEvent("registration_completed", {
      anonymousId: parsed.data.anonymousId,
      attribution: parsed.data.attribution,
      props: { role: parsed.data.type, urgency: parsed.data.urgency },
    });
    return { ok: true, data: { leadId } };
  } catch (error) {
    console.error("[intake] alta de red", error);
    return { ok: false, message: "No pudimos registrar tus datos. Probá de nuevo en unos minutos." };
  }
}
