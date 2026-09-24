/**
 * Proveedor heurístico (sin red, sin costo).
 *
 * Reglas determinísticas sobre los datos estructurados del proyecto.
 * Sirve para operar desde el día uno, como fallback si falla un LLM y
 * como línea de base para comparar la calidad de proveedores de IA.
 */
import { labelOf, NEED_AREAS } from "@/domain/catalog";
import type { CriterionConfig, CriterionScore, DiagnosticInput, DiagnosticProvider, ProviderResult } from "./types";

const STAGE_INDEX: Record<string, number> = { idea: 0, desarrollo: 1, "primeras-ventas": 2, funcionando: 3, expansion: 4 };
const REVENUE_INDEX: Record<string, number> = { "sin-facturacion": 0, "hasta-1m": 1, "1m-5m": 2, "5m-20m": 3, "mas-20m": 4 };
const CUSTOMERS_INDEX: Record<string, number> = { "0": 0, "1-10": 1, "11-50": 2, "51-200": 3, "mas-200": 4 };
const TEAM_INDEX: Record<string, number> = { solo: 0, "2-3": 1, "4-10": 2, "mas-10": 3 };

const GENERIC = /\b(todo el mundo|todos|cualquier(a)?|la gente|el público en general|varios)\b/i;
const CONCRETE = /(\d|%|\$|km|kg|litros|hect[aá]reas|toneladas|clientes|mes(es)?|semanas?|horas?)/i;
const DIFFERENTIATION = /(diferencia|únic|primer|sin intermediarios|m[aá]s r[aá]pido|menor costo|m[aá]s barato|certificad|trazab|local|artesanal|a medida|garant|premium|origen)/gi;
const INNOVATION = /(tecnolog|app|plataforma|software|\bia\b|inteligencia artificial|automatiz|sensor|biotec|patente|dato|digital|sustentab|reciclad|energ[ií]a solar|biomasa|nuevo proceso|innovador)/gi;
const TECH = /(software|app|web|online|e-?commerce|tienda online|\bia\b|automatiz|sistema|digital|sensor|plataforma|crm|erp|mercado ?libre|instagram|tiendanube)/gi;
const TEAM_SIGNALS = /(soci[oa]s?|equipo|ingenier|contador|licenciad|t[eé]cnic|empleados|colaborador|familia)/i;

const words = (text: string | null | undefined) => (text ?? "").trim().split(/\s+/).filter(Boolean).length;

/** 0..1 según extensión y especificidad de una respuesta abierta. */
function quality(text: string | null | undefined): number {
  if (!text) return 0;
  const w = words(text);
  let q = Math.min(w / 45, 1) * 0.7;
  if (CONCRETE.test(text)) q += 0.2;
  if (w >= 12 && !GENERIC.test(text)) q += 0.1;
  return Math.min(q, 1);
}

const hits = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const clamp = (n: number) => Math.round(Math.min(Math.max(n, 1), 9.5) * 2) / 2;

type Signals = ReturnType<typeof readSignals>;

function readSignals(input: DiagnosticInput) {
  const p = input.project;
  const all = [p.problem, p.offering, p.valueProposition, p.targetCustomer, p.currentSales, p.resources, p.goal]
    .filter(Boolean)
    .join(" ");
  const revenueKnown = p.revenueRange !== null && p.revenueRange !== "prefiero-no-decir";
  return {
    stage: STAGE_INDEX[p.stage] ?? 0,
    revenue: revenueKnown ? (REVENUE_INDEX[p.revenueRange ?? ""] ?? 0) : null,
    customers: CUSTOMERS_INDEX[p.customersRange ?? ""] ?? 0,
    team: TEAM_INDEX[p.teamSize ?? ""] ?? 0,
    channels: p.salesChannels.length,
    digitalChannel: p.salesChannels.some((c) => ["web", "marketplace", "redes"].includes(c)),
    exports: p.salesChannels.includes("exportacion"),
    b2b: p.salesChannels.some((c) => ["b2b", "estado", "revendedores"].includes(c)),
    qProblem: quality(p.problem),
    qOffering: quality(p.offering),
    qValue: quality(p.valueProposition),
    qCustomer: quality(p.targetCustomer),
    qSales: quality(p.currentSales),
    qResources: quality(p.resources),
    qGoal: quality(p.goal),
    goalHasNumber: /\d/.test(p.goal),
    differentiation: Math.min(hits(p.valueProposition + " " + p.offering, DIFFERENTIATION), 3),
    innovation: Math.min(hits(all, INNOVATION), 4),
    tech: Math.min(hits(all, TECH), 4),
    teamSignals: TEAM_SIGNALS.test(`${p.resources ?? ""} ${p.challenges ?? ""}`),
    knowledgeSector: p.sector === "economia-conocimiento",
    needs: new Set(input.needs.map((n) => n.area)),
    mainNeed: input.mainNeed,
    hasWebsite: p.hasWebsite,
  };
}

type RuleResult = { score: number; good: string; gap: string };
type Rule = (s: Signals, input: DiagnosticInput) => RuleResult;

const RULES: Record<string, Rule> = {
  problema: (s) => ({
    score: 3 + s.qProblem * 5 + s.qCustomer * 1.5,
    good: "El problema está descrito con claridad y con un destinatario identificable.",
    gap: "Falta precisión sobre el problema: a quién le pasa, con qué frecuencia y cuánto le cuesta.",
  }),
  propuesta_valor: (s) => ({
    score: 3 + s.qValue * 4 + s.qOffering * 1 + s.differentiation * 0.6,
    good: "La propuesta muestra diferenciales concretos frente a las alternativas existentes.",
    gap: "La propuesta describe el producto, pero no explicita por qué elegirlo frente a otras opciones.",
  }),
  mercado: (s) => ({
    score: 2.5 + s.qCustomer * 4 + s.customers * 0.7 + (s.exports || s.b2b ? 0.8 : 0),
    good: "El cliente objetivo está identificado y hay un mercado accesible para crecer.",
    gap: "El cliente objetivo es amplio; conviene segmentarlo para enfocar el esfuerzo comercial.",
  }),
  modelo_negocio: (s) => ({
    score: 2 + s.stage * 1 + (s.revenue ?? 1) * 0.7 + s.qSales * 1.2 + (s.channels >= 2 ? 0.5 : 0),
    good: "Hay un modelo de ingresos validado con ventas reales que puede optimizarse.",
    gap: "El modelo de ingresos está en validación: falta confirmar precio, margen y frecuencia de compra.",
  }),
  ventas: (s) => ({
    score: 1.5 + s.customers * 1.3 + Math.min(s.channels, 4) * 0.5 + s.qSales * 1.2,
    good: `Hay tracción comercial verificable con ${s.channels} canal(es) de venta activos.`,
    gap: s.customers <= 1 ? "La tracción comercial es incipiente: el foco está en lograr clientes recurrentes." : "Las ventas dependen de pocos canales; hay margen para diversificar y ordenar el proceso comercial.",
  }),
  finanzas: (s) => ({
    score: 2 + (s.revenue === null ? 1.5 : s.revenue * 1.6) + s.qResources * 1.5 - (s.mainNeed === "financiamiento" ? 0.5 : 0),
    good: "El nivel de facturación y los recursos disponibles permiten planificar inversiones.",
    gap: s.revenue === null ? "No se informó facturación: la lectura financiera queda limitada." : "La base financiera es acotada; ordenar costos y flujo de caja es prioritario.",
  }),
  equipo: (s) => ({
    score: 2.5 + s.team * 1.7 + (s.teamSignals ? 1 : 0),
    good: "El equipo cubre varias funciones y reduce la dependencia de una sola persona.",
    gap: s.team === 0 ? "El proyecto depende de una sola persona: es un riesgo operativo y un límite para crecer." : "El equipo es chico para las metas planteadas; conviene definir qué capacidades sumar primero.",
  }),
  innovacion: (s) => ({
    score: 3 + s.qValue * 2 + s.innovation * 0.8,
    good: "Se identifican componentes innovadores en producto, proceso o modelo.",
    gap: "La innovación es principalmente incremental; hay espacio para diferenciarse en proceso o experiencia.",
  }),
  tecnologia: (s) => ({
    score: 2 + (s.digitalChannel ? 1 : 0) + (s.hasWebsite ? 0.8 : 0) + s.tech * 0.7 + (s.knowledgeSector ? 2 : 0) + (s.needs.has("ia") || s.needs.has("tecnologia") ? 0.5 : 0),
    good: "La tecnología ya forma parte de la operación o del producto.",
    gap: "El uso de tecnología es bajo; herramientas digitales e IA pueden liberar tiempo y mejorar ventas.",
  }),
  crecimiento: (s) => ({
    score: 3 + s.stage * 0.7 + s.qGoal * 2.5 + (s.goalHasNumber ? 1 : 0) + (s.exports ? 0.5 : 0),
    good: "El objetivo a 6 meses es ambicioso y medible, lo que facilita planificar y hacer seguimiento.",
    gap: "El objetivo es valioso, pero conviene expresarlo con una meta medible (cantidad, monto o fecha).",
  }),
};

type Detail = CriterionScore & { name: string; ratio: number; good: string; gap: string };

function buildNarrative(input: DiagnosticInput, details: Detail[], s: Signals) {
  const p = input.project;
  const ranked = [...details].sort((a, b) => b.ratio - a.ratio);
  const mainNeedLabel = input.mainNeed ? labelOf(NEED_AREAS, input.mainNeed) : null;

  const strong = ranked.filter((d) => d.ratio >= 0.6).slice(0, 3);
  const strengths = (strong.length ? strong : ranked.slice(0, 1)).map((d) =>
    d.ratio >= 0.6 ? `${d.name}: ${d.good}` : `${d.name}: es el aspecto más avanzado del proyecto y la base para construir.`,
  );
  const weak = [...ranked].reverse().filter((d) => d.ratio < 0.65).slice(0, 3);
  const weaknesses = (weak.length ? weak : ranked.slice(-1)).map((d) => `${d.name}: ${d.gap}`);
  const bottom = [...ranked].reverse();

  const opportunities: string[] = [];
  if (!s.digitalChannel) opportunities.push("Sumar un canal digital (catálogo en WhatsApp Business, redes o tienda online) para ampliar el alcance sin grandes costos.");
  if (s.stage >= 3 && !s.exports) opportunities.push("Explorar mercados fuera de la provincia o exportación con programas de apoyo a PyMEs exportadoras.");
  if (s.b2b || p.sector === "alimentos" || p.sector === "agroindustria") opportunities.push("Integrarse como proveedor de empresas de la región: las cadenas productivas entrerrianas demandan proveedores locales.");
  if (s.needs.has("financiamiento")) opportunities.push("Relevar líneas de crédito y programas públicos para proyectos productivos acordes a la etapa del proyecto.");
  if (s.tech < 2) opportunities.push("Incorporar herramientas de IA para tareas repetitivas (atención, contenidos, presupuestos) y liberar tiempo del equipo.");
  if (s.needs.has("socios")) opportunities.push("Conectar con socios estratégicos que aporten capacidades complementarias en lugar de desarrollarlas desde cero.");
  opportunities.push(`Aprovechar la red de HUB ENTRE RÍOS para acceder a profesionales de ${mainNeedLabel?.toLowerCase() ?? "las áreas prioritarias"} con acompañamiento.`);

  const risks: string[] = [];
  if (s.team === 0) risks.push("Dependencia de una sola persona para producir, vender y administrar.");
  if (s.customers <= 1) risks.push("Base de clientes reducida: la pérdida de un cliente impacta fuerte en los ingresos.");
  if (s.revenue === 0 && s.stage >= 2) risks.push("Actividad comercial sin facturación formal: limita el acceso a crédito y a clientes empresariales.");
  if (s.channels <= 1) risks.push("Concentración en un único canal de venta.");
  if (p.challenges) risks.push(`Dificultad declarada: "${truncate(p.challenges, 140)}"`);
  if (risks.length < 2) risks.push("Crecer más rápido que la capacidad de gestión y control de costos.");

  const priorities: string[] = [];
  if (mainNeedLabel) priorities.push(`Resolver la necesidad principal declarada: ${mainNeedLabel}.`);
  for (const b of bottom.slice(0, 2)) priorities.push(`Fortalecer el criterio "${b.name}".`);
  priorities.push("Traducir el objetivo a 6 meses en 2 o 3 metas medibles con responsables y fechas.");

  const nextSteps: string[] = [];
  if (s.stage <= 1) nextSteps.push("Validar la propuesta con 10 clientes potenciales antes de invertir más en desarrollo.");
  if (s.stage >= 2 && s.customers <= 1) nextSteps.push("Definir un proceso comercial simple y medir cuántos contactos se convierten en ventas.");
  if (s.revenue !== null && s.revenue <= 1) nextSteps.push("Armar un tablero básico de ingresos, costos y margen por producto.");
  if (s.team === 0) nextSteps.push("Identificar qué tareas delegar o tercerizar primero.");
  if (s.needs.has("legal") || s.needs.has("contabilidad")) nextSteps.push("Revisar con un profesional la situación fiscal y la forma jurídica más conveniente.");
  if (s.needs.has("branding") || s.needs.has("marketing")) nextSteps.push("Definir el mensaje central de la marca y un plan de contenidos de 30 días.");
  nextSteps.push("Coordinar con el equipo de HUB ENTRE RÍOS una revisión del diagnóstico para definir el acompañamiento adecuado.");

  const average = details.reduce((acc, d) => acc + d.ratio, 0) / Math.max(details.length, 1);
  const summary = `${p.name} es un proyecto de ${p.sectorLabel.toLowerCase()} en ${p.locality} que se encuentra en etapa de ${p.stageLabel.toLowerCase()}. ${
    average >= 0.6
      ? "Muestra bases sólidas para crecer si ordena sus prioridades y suma capacidades específicas."
      : "Tiene una base para construir; el mayor valor está en validar, ordenar y enfocar los próximos pasos."
  }${mainNeedLabel ? ` Su necesidad más urgente es ${mainNeedLabel.toLowerCase()}.` : ""}`;

  return {
    summary,
    strengths,
    weaknesses,
    opportunities: opportunities.slice(0, 5),
    risks: risks.slice(0, 5),
    priorities: priorities.slice(0, 4),
    nextSteps: nextSteps.slice(0, 5),
  };
}

const truncate = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

export const heuristicProvider: DiagnosticProvider = {
  id: "heuristic",
  promptVersion: "heuristic-2026.09",
  async run(input: DiagnosticInput, criteria: CriterionConfig[]): Promise<ProviderResult> {
    const signals = readSignals(input);
    const details: Detail[] = criteria.map((c) => {
      const rule = RULES[c.key];
      if (!rule) {
        const neutral = "Criterio sin regla automática: se asigna un valor neutro hasta la revisión del equipo.";
        return { key: c.key, name: c.name, score: c.maxScore / 2, ratio: 0.5, rationale: neutral, good: neutral, gap: neutral };
      }
      const { score, good, gap } = rule(signals, input);
      const bounded = clamp(score);
      return { key: c.key, name: c.name, score: (bounded * c.maxScore) / 10, ratio: bounded / 10, rationale: bounded >= 6 ? good : gap, good, gap };
    });
    const scores = details.map(({ key, score, rationale }) => ({ key, score, rationale }));
    return { scores, output: buildNarrative(input, details, signals), model: null };
  },
};
