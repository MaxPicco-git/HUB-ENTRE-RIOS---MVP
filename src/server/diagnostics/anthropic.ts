/**
 * Proveedor Claude (Anthropic).
 *
 * Recibe el proyecto como JSON estructurado + los criterios activos leídos
 * de la base, y devuelve una salida validada con Zod (structured outputs).
 * Otros proveedores (OpenAI, Gemini) se agregan implementando DiagnosticProvider.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import type { CriterionConfig, DiagnosticInput, DiagnosticProvider, ProviderResult } from "./types";

const PROMPT_VERSION = "claude-2026.09";

const OutputSchema = z.object({
  scores: z.array(z.object({ key: z.string(), score: z.number(), rationale: z.string() })),
  summary: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  opportunities: z.array(z.string()),
  risks: z.array(z.string()),
  priorities: z.array(z.string()),
  nextSteps: z.array(z.string()),
});

const SYSTEM_PROMPT = `Sos analista de proyectos productivos de HUB ENTRE RÍOS, un entramado que acompaña emprendimientos y PyMEs de la provincia de Entre Ríos (Argentina) desde la idea hasta su consolidación.

Tu tarea es producir un DIAGNÓSTICO PRELIMINAR de un proyecto a partir de los datos que cargó su responsable.

Cómo evaluar:
- Puntuá cada criterio que se te entrega, usando exactamente su "key", con un número entre 0 y su "maxScore" (se admiten medios puntos). Seguí la descripción y la guía de cada criterio.
- Basate solo en la información provista. Si falta información para un criterio, puntuá de forma conservadora y decilo en el fundamento.
- Considerá la etapa del proyecto: no penalices a una idea por no tener ventas, pero sí reflejá el nivel real de validación.
- Cada fundamento: una o dos oraciones concretas, referidas a lo que dijo el proyecto.

Cómo redactar:
- Español rioplatense, tratamiento de "vos", tono profesional, cercano y constructivo. Sin jerga innecesaria.
- summary: 2 a 3 oraciones.
- strengths, weaknesses, opportunities, risks: 3 a 5 ítems cada uno, específicos para este proyecto y su territorio.
- priorities: 3 o 4 ítems ordenados por importancia.
- nextSteps: 4 o 5 acciones concretas y realizables en las próximas semanas.
- No inventes datos, cifras, programas ni organismos puntuales. No prometas financiamiento ni resultados.`;

export function createAnthropicProvider(options: { model: string; apiKey?: string }): DiagnosticProvider {
  const client = new Anthropic({ apiKey: options.apiKey, maxRetries: 2, timeout: 120_000 });

  return {
    id: "anthropic",
    promptVersion: PROMPT_VERSION,
    async run(input: DiagnosticInput, criteria: CriterionConfig[]): Promise<ProviderResult> {
      const payload = {
        criteria: criteria.map(({ key, name, description, guidance, maxScore }) => ({ key, name, description, guidance, maxScore })),
        project: input.project,
        needs: input.needs,
        mainNeed: input.mainNeed,
      };

      const response = await client.beta.messages.parse({
        model: options.model,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: "high", format: betaZodOutputFormat(OutputSchema) },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `Datos del proyecto y criterios de evaluación (JSON):\n\n${JSON.stringify(payload, null, 2)}`,
          },
        ],
      });

      if (response.stop_reason === "refusal") {
        throw new Error("El modelo declinó generar el diagnóstico para este proyecto.");
      }
      const parsed = response.parsed_output;
      if (!parsed) throw new Error(`Respuesta sin salida estructurada (stop_reason: ${response.stop_reason}).`);

      const { scores, ...output } = parsed;
      return { scores, output, model: response.model };
    },
  };
}
