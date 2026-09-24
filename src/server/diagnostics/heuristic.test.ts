import { test } from "node:test";
import assert from "node:assert/strict";
import { heuristicProvider } from "./heuristic";
import { computeTotal, normalizeScores } from "./scoring";
import type { CriterionConfig, DiagnosticInput } from "./types";

const KEYS = ["problema", "propuesta_valor", "mercado", "modelo_negocio", "ventas", "finanzas", "equipo", "innovacion", "tecnologia", "crecimiento"];
const criteria: CriterionConfig[] = KEYS.map((key, i) => ({ id: String(i), key, name: key, description: "", guidance: null, weight: 1, maxScore: 10 }));

const base = (overrides: Partial<DiagnosticInput["project"]>): DiagnosticInput => ({
  project: {
    name: "Proyecto",
    locality: "Paraná",
    province: "Entre Ríos",
    sector: "alimentos",
    sectorLabel: "Alimentos y bebidas",
    stage: "idea",
    stageLabel: "Idea",
    problem: "Algo",
    offering: "Algo",
    valueProposition: "Algo",
    targetCustomer: "Todos",
    currentSales: null,
    revenueRange: "sin-facturacion",
    revenueLabel: null,
    customersRange: "0",
    customersLabel: null,
    teamSize: "solo",
    teamLabel: null,
    resources: null,
    salesChannels: [],
    salesChannelLabels: [],
    challenges: "Todo",
    goal: "Crecer",
    hasWebsite: false,
    hasSocials: false,
    ...overrides,
  },
  needs: [{ area: "financiamiento", label: "Financiamiento", priority: 1, detail: null }],
  mainNeed: "financiamiento",
});

test("un negocio en expansión con tracción puntúa más que una idea sin detalle", async () => {
  const idea = await heuristicProvider.run(base({}), criteria);
  const mature = await heuristicProvider.run(
    base({
      stage: "expansion",
      stageLabel: "Expansión",
      problem: "Los productores pierden el 30% de la fruta de descarte porque no hay industria local que la procese a tiempo y se vende a precio de desecho.",
      valueProposition: "Jugo exprimido en origen el mismo día, sin intermediarios, con trazabilidad por lote y 21 días de vida útil.",
      targetCustomer: "Cadenas regionales de supermercados y 60 cafeterías del Litoral.",
      currentSales: "9.000 litros por mes a 3 cadenas y 60 cafeterías.",
      revenueRange: "mas-20m",
      customersRange: "51-200",
      teamSize: "mas-10",
      salesChannels: ["b2b", "revendedores", "redes"],
      goal: "Duplicar la capacidad y entrar a una cadena nacional con distribución en AMBA en 6 meses.",
    }),
    criteria,
  );
  const total = (r: Awaited<ReturnType<typeof heuristicProvider.run>>) => computeTotal(normalizeScores(r.scores, criteria), criteria);
  assert.ok(total(mature) > total(idea) + 15, `mature=${total(mature)} idea=${total(idea)}`);
});

test("devuelve todas las secciones del diagnóstico y un puntaje por criterio", async () => {
  const r = await heuristicProvider.run(base({}), criteria);
  assert.equal(r.scores.length, criteria.length);
  for (const key of ["strengths", "weaknesses", "opportunities", "risks", "priorities", "nextSteps"] as const) {
    assert.ok(r.output[key].length > 0, key);
  }
  assert.ok(r.output.summary.length > 40);
});

test("criterios nuevos sin regla reciben un valor neutro (metodología configurable)", async () => {
  const extended = [...criteria, { id: "x", key: "sostenibilidad", name: "Sostenibilidad", description: "", guidance: null, weight: 1, maxScore: 10 }];
  const r = await heuristicProvider.run(base({}), extended);
  assert.equal(r.scores.find((s) => s.key === "sostenibilidad")?.score, 5);
});
