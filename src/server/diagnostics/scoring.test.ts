import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, computeTotal, normalizeScores } from "./scoring";

const criteria = Array.from({ length: 10 }, (_, i) => ({
  id: String(i),
  key: `c${i}`,
  name: `Criterio ${i}`,
  description: "",
  guidance: null,
  weight: 1,
  maxScore: 10,
}));

const bands = [
  { key: "inicial", label: "Inicial", minScore: 0, maxScore: 39 },
  { key: "en-desarrollo", label: "En desarrollo", minScore: 40, maxScore: 59 },
  { key: "potencial", label: "Potencial de crecimiento", minScore: 60, maxScore: 79 },
  { key: "alto-potencial", label: "Alto potencial", minScore: 80, maxScore: 100 },
];

test("con pesos iguales el total equivale a la suma de 10 criterios /10", () => {
  const scores = criteria.map((c, i) => ({ key: c.key, score: i % 2 ? 7 : 5, rationale: "" }));
  assert.equal(computeTotal(scores, criteria), 60);
});

test("los pesos modifican el total manteniendo la escala 0–100", () => {
  const weighted = criteria.map((c, i) => ({ ...c, weight: i === 0 ? 9 : 1 }));
  const scores = criteria.map((c, i) => ({ key: c.key, score: i === 0 ? 10 : 0, rationale: "" }));
  assert.equal(computeTotal(scores, weighted), 50);
});

test("clasificación por bandas en los bordes", () => {
  assert.equal(classify(39, bands).key, "inicial");
  assert.equal(classify(40, bands).key, "en-desarrollo");
  assert.equal(classify(79, bands).key, "potencial");
  assert.equal(classify(80, bands).key, "alto-potencial");
  assert.equal(classify(100, bands).key, "alto-potencial");
});

test("normaliza puntajes fuera de rango y criterios faltantes", () => {
  const out = normalizeScores([{ key: "c0", score: 14, rationale: "x" }, { key: "c1", score: 6.3, rationale: "y" }], criteria);
  assert.equal(out[0]?.score, 10);
  assert.equal(out[1]?.score, 6.5);
  assert.equal(out[2]?.score, 0);
  assert.equal(out.length, 10);
});
