import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreLead } from "./lead-score";

test("un proyecto urgente y avanzado puntúa más que uno exploratorio", () => {
  const hot = scoreLead({ type: "proyecto", urgency: "ahora", stage: "funcionando", intents: ["vender-mas", "financiamiento"], fields: ["a", "b", "c"] });
  const cold = scoreLead({ type: "proyecto", urgency: "explorando", stage: "idea", intents: [], fields: ["", "", ""] });
  assert.ok(hot.score > cold.score);
  assert.ok(hot.score <= 100 && cold.score >= 0);
});

test("los perfiles de red no se penalizan por no tener etapa", () => {
  const pro = scoreLead({ type: "profesional", urgency: "1-3-meses", intents: ["legal"], fields: ["x"] });
  assert.equal(pro.breakdown.etapa, 12);
});

test("guarda el desglose para poder recalcular", () => {
  const { score, breakdown } = scoreLead({ type: "empresa", urgency: "ahora", intents: ["proveer"], fields: ["x", ""] });
  assert.equal(score, Object.values(breakdown).reduce((a, b) => a + b, 0));
});
