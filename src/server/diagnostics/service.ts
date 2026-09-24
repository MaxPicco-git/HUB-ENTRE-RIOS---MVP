import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { CUSTOMER_RANGES, labelOf, PROJECT_STAGES, REVENUE_RANGES, SALES_CHANNELS, SECTORS, SERVICE_AREAS, TEAM_SIZES } from "@/domain/catalog";
import { heuristicProvider } from "./heuristic";
import { createAnthropicProvider } from "./anthropic";
import { classify, computeTotal, normalizeScores } from "./scoring";
import type { BandConfig, CriterionConfig, DiagnosticInput, DiagnosticProvider } from "./types";

export function getConfiguredProvider(): DiagnosticProvider {
  const provider = process.env.AI_PROVIDER ?? "heuristic";
  if (provider === "anthropic") {
    return createAnthropicProvider({ model: process.env.AI_MODEL || "claude-opus-5", apiKey: process.env.ANTHROPIC_API_KEY || undefined });
  }
  return heuristicProvider;
}

export async function loadMethodology(): Promise<{ criteria: CriterionConfig[]; bands: BandConfig[] }> {
  const db = await getDb();
  const [criteria, bands] = await Promise.all([
    db
      .select()
      .from(schema.evaluationCriteria)
      .where(eq(schema.evaluationCriteria.active, true))
      .orderBy(asc(schema.evaluationCriteria.sortOrder)),
    db.select().from(schema.scoringBands).orderBy(asc(schema.scoringBands.minScore)),
  ]);
  return {
    criteria: criteria.map((c) => ({
      id: c.id,
      key: c.key,
      name: c.name,
      description: c.description,
      guidance: c.guidance,
      weight: Number(c.weight),
      maxScore: c.maxScore,
    })),
    bands,
  };
}

async function buildInput(projectId: string): Promise<DiagnosticInput | null> {
  const db = await getDb();
  const [project] = await db.select().from(schema.projects).where(eq(schema.projects.id, projectId)).limit(1);
  if (!project) return null;
  const needs = await db.select().from(schema.projectNeeds).where(eq(schema.projectNeeds.projectId, projectId));

  // Solo datos de negocio: el contacto (email, teléfono) nunca se envía al proveedor de IA.
  return {
    project: {
      name: project.name,
      locality: project.locality,
      province: project.province,
      sector: project.sector,
      sectorLabel: labelOf(SECTORS, project.sector),
      stage: project.stage,
      stageLabel: labelOf(PROJECT_STAGES, project.stage),
      problem: project.problem,
      offering: project.offering,
      valueProposition: project.valueProposition,
      targetCustomer: project.targetCustomer,
      currentSales: project.currentSales,
      revenueRange: project.revenueRange,
      revenueLabel: project.revenueRange ? labelOf(REVENUE_RANGES, project.revenueRange) : null,
      customersRange: project.customersRange,
      customersLabel: project.customersRange ? labelOf(CUSTOMER_RANGES, project.customersRange) : null,
      teamSize: project.teamSize,
      teamLabel: project.teamSize ? labelOf(TEAM_SIZES, project.teamSize) : null,
      resources: project.resources,
      salesChannels: project.salesChannels,
      salesChannelLabels: project.salesChannels.map((c) => labelOf(SALES_CHANNELS, c)),
      challenges: project.challenges,
      goal: project.goal,
      hasWebsite: !!project.website,
      hasSocials: !!project.socials,
    },
    needs: needs
      .sort((a, b) => a.priority - b.priority)
      .map((n) => ({ area: n.area, label: labelOf(SERVICE_AREAS, n.area), priority: n.priority, detail: n.detail })),
    mainNeed: project.mainNeed,
  };
}

/**
 * Genera y persiste un diagnóstico completo:
 * ai_diagnostics (pending → completed/failed) → evaluations + evaluation_scores
 * → desnormaliza puntaje/clasificación en projects → estado "analizado".
 */
export async function runDiagnostic(projectId: string, options: { actorId?: string | null } = {}) {
  const db = await getDb();
  const input = await buildInput(projectId);
  if (!input) throw new Error("Proyecto inexistente");

  const { criteria, bands } = await loadMethodology();
  let provider = getConfiguredProvider();

  const [diagnostic] = await db
    .insert(schema.aiDiagnostics)
    .values({ projectId, provider: provider.id, promptVersion: provider.promptVersion, input, status: "pending" })
    .returning({ id: schema.aiDiagnostics.id });
  if (!diagnostic) throw new Error("No se pudo registrar el diagnóstico");

  const started = Date.now();
  let result;
  let fallbackReason: string | null = null;
  try {
    result = await provider.run(input, criteria);
  } catch (error) {
    if (provider.id === heuristicProvider.id) {
      await db
        .update(schema.aiDiagnostics)
        .set({ status: "failed", error: String(error).slice(0, 1000), latencyMs: Date.now() - started })
        .where(eq(schema.aiDiagnostics.id, diagnostic.id));
      throw error;
    }
    // Si falla el proveedor externo, el proyecto igual recibe diagnóstico (y queda registrado).
    console.error(`[diagnostics] ${provider.id} falló, se usa heurístico:`, error);
    fallbackReason = `${provider.id}: ${String(error).slice(0, 500)}`;
    provider = heuristicProvider;
    result = await provider.run(input, criteria);
  }

  const scores = normalizeScores(result.scores, criteria);
  const total = computeTotal(scores, criteria);
  const band = classify(total, bands);

  await db.transaction(async (tx) => {
    await tx
      .update(schema.evaluations)
      .set({ isCurrent: false })
      .where(and(eq(schema.evaluations.projectId, projectId), eq(schema.evaluations.isCurrent, true)));

    const [evaluation] = await tx
      .insert(schema.evaluations)
      .values({
        projectId,
        source: "ai",
        totalScore: total,
        classification: band.key,
        classificationLabel: band.label,
        createdById: options.actorId ?? null,
      })
      .returning({ id: schema.evaluations.id });
    if (!evaluation) throw new Error("No se pudo guardar la evaluación");

    await tx.insert(schema.evaluationScores).values(
      scores.map((s) => {
        const c = criteria.find((cr) => cr.key === s.key)!;
        return {
          evaluationId: evaluation.id,
          criterionId: c.id,
          criterionKey: c.key,
          criterionName: c.name,
          weight: c.weight,
          maxScore: c.maxScore,
          score: s.score,
          rationale: s.rationale,
        };
      }),
    );

    await tx
      .update(schema.aiDiagnostics)
      .set({
        status: "completed",
        evaluationId: evaluation.id,
        provider: provider.id,
        promptVersion: provider.promptVersion,
        model: result.model,
        output: result.output,
        error: fallbackReason,
        latencyMs: Date.now() - started,
        completedAt: new Date(),
      })
      .where(eq(schema.aiDiagnostics.id, diagnostic.id));

    const [current] = await tx
      .select({ status: schema.projects.status })
      .from(schema.projects)
      .where(eq(schema.projects.id, projectId));

    await tx
      .update(schema.projects)
      .set({ score: total, classification: band.key, ...(current?.status === "nuevo" ? { status: "analizado" as const } : {}) })
      .where(eq(schema.projects.id, projectId));

    if (current?.status === "nuevo") {
      await tx.insert(schema.projectStatusHistory).values({
        projectId,
        fromStatus: "nuevo",
        toStatus: "analizado",
        changedById: options.actorId ?? null,
        note: "Diagnóstico inicial generado automáticamente.",
      });
    }
  });

  return { diagnosticId: diagnostic.id, total, classification: band, provider: provider.id };
}
