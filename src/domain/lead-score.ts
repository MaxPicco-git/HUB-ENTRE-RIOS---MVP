/**
 * Lead score v1 (0–100). Se guardan los componentes para recalcular si cambia la fórmula.
 *   perfil (0–25) + urgencia (0–25) + etapa (0–20) + completitud (0–20) + intención (0–10)
 */
import type { UserType } from "./catalog";

const PROFILE: Record<UserType, number> = { proyecto: 22, empresa: 25, inversor: 25, institucion: 20, profesional: 15 };
const URGENCY: Record<string, number> = { ahora: 25, "1-3-meses": 18, "3-6-meses": 10, explorando: 4 };
const STAGE: Record<string, number> = { idea: 6, desarrollo: 10, "primeras-ventas": 16, funcionando: 20, expansion: 20 };

export type LeadScoreInput = {
  type: UserType;
  urgency?: string | null;
  stage?: string | null;
  intents?: string[];
  fields: Array<string | null | undefined>;
};

export function scoreLead(input: LeadScoreInput) {
  const filled = input.fields.filter((f) => typeof f === "string" && f.trim().length > 0).length;
  const breakdown = {
    perfil: PROFILE[input.type],
    urgencia: URGENCY[input.urgency ?? ""] ?? 0,
    // Los perfiles de red no tienen etapa: se asigna un valor medio para no penalizarlos.
    etapa: input.type === "proyecto" ? (STAGE[input.stage ?? ""] ?? 0) : 12,
    completitud: input.fields.length ? Math.round((filled / input.fields.length) * 20) : 0,
    intencion: Math.min((input.intents?.length ?? 0) * 4, 10),
  };
  const score = Math.min(Object.values(breakdown).reduce((a, b) => a + b, 0), 100);
  return { score, breakdown };
}
