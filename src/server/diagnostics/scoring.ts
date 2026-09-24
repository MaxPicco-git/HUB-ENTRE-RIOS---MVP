import type { BandConfig, CriterionConfig, CriterionScore } from "./types";

/**
 * Total normalizado 0–100:  Σ(score/max · peso) / Σ(peso) · 100
 * Con pesos iguales y máximo 10 equivale a la suma simple de los 10 criterios.
 * Si se agregan criterios o se cambian pesos, la escala sigue siendo 0–100.
 */
export function computeTotal(scores: CriterionScore[], criteria: CriterionConfig[]): number {
  const byKey = new Map(scores.map((s) => [s.key, s.score]));
  let weighted = 0;
  let weights = 0;
  for (const c of criteria) {
    if (c.weight <= 0 || c.maxScore <= 0) continue;
    const raw = byKey.get(c.key) ?? 0;
    const bounded = Math.min(Math.max(raw, 0), c.maxScore);
    weighted += (bounded / c.maxScore) * c.weight;
    weights += c.weight;
  }
  if (weights === 0) return 0;
  return Math.round((weighted / weights) * 100);
}

export function classify(total: number, bands: BandConfig[]): BandConfig {
  const sorted = [...bands].sort((a, b) => a.minScore - b.minScore);
  const match = sorted.find((b) => total >= b.minScore && total <= b.maxScore);
  return match ?? sorted.at(-1) ?? { key: "sin-banda", label: "Sin clasificar", minScore: 0, maxScore: 100 };
}

/** Normaliza los puntajes de un proveedor contra los criterios activos (clamp + redondeo a 0,5). */
export function normalizeScores(scores: CriterionScore[], criteria: CriterionConfig[]): CriterionScore[] {
  const byKey = new Map(scores.map((s) => [s.key, s]));
  return criteria.map((c) => {
    const found = byKey.get(c.key);
    const value = Number.isFinite(found?.score) ? Number(found?.score) : 0;
    return {
      key: c.key,
      score: Math.round(Math.min(Math.max(value, 0), c.maxScore) * 2) / 2,
      rationale: found?.rationale?.slice(0, 600) ?? "Sin fundamento informado.",
    };
  });
}
