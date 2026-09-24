/**
 * Validaciones compartidas (cliente y servidor).
 * El servidor SIEMPRE vuelve a validar con estos mismos esquemas.
 */
import { z } from "zod";
import {
  CUSTOMER_RANGE_VALUES,
  LEAD_STATUS_VALUES,
  PROJECT_STAGE_VALUES,
  PROJECT_STATUS_VALUES,
  REVENUE_RANGE_VALUES,
  SALES_CHANNEL_VALUES,
  SECTOR_VALUES,
  SERVICE_AREA_VALUES,
  TEAM_SIZE_VALUES,
  URGENCY_VALUES,
  USER_TYPE_VALUES,
  ASSIGNMENT_STATUS_VALUES,
} from "./catalog";

/** Recorta, colapsa espacios y quita caracteres de control. */
const isStrippedControl = (code: number) => (code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127;

const clean = (value: string) =>
  Array.from(value)
    .filter((char) => !isStrippedControl(char.charCodeAt(0)))
    .join("")
    .replace(/[ ]{2,}/g, " ")
    .trim();

const text = (min: number, max: number, message?: string) =>
  z
    .string({ error: "Este campo es obligatorio." })
    .transform(clean)
    .pipe(
      z
        .string()
        .min(min, message ?? (min <= 1 ? "Este campo es obligatorio." : `Contanos un poco más (mínimo ${min} caracteres).`))
        .max(max, `Máximo ${max} caracteres.`),
    );

const optionalText = (max: number) =>
  z
    .string()
    .transform(clean)
    .pipe(z.string().max(max, `Máximo ${max} caracteres.`))
    .optional()
    .or(z.literal("").transform(() => undefined));

export const emailField = z
  .string({ error: "Ingresá tu email." })
  .transform((v) => clean(v).toLowerCase())
  .pipe(z.string().min(1, "Ingresá tu email."))
  .pipe(z.email("Revisá el email: parece incompleto.").max(160));

const phoneField = z
  .string()
  .transform(clean)
  .pipe(
    z
      .string()
      .max(30)
      .regex(/^[+()\d\s-]{6,}$/, "Usá solo números, espacios, guiones o +."),
  );

const urlField = z
  .string()
  .transform((v) => {
    const t = clean(v);
    if (!t) return "";
    return /^https?:\/\//i.test(t) ? t : `https://${t}`;
  })
  .pipe(z.union([z.literal(""), z.url("Revisá la dirección web.").max(200)]))
  .optional()
  .transform((v) => v || undefined);

/* ─────────────────────── Formulario de proyecto ─────────────────────── */

export const projectStep1 = z.object({
  contactName: text(2, 80, "Ingresá tu nombre."),
  name: text(2, 90, "Ingresá el nombre del emprendimiento."),
  locality: text(2, 80, "Ingresá la localidad."),
  province: text(2, 40),
  contactEmail: emailField,
  contactPhone: phoneField,
  socials: optionalText(200),
  website: urlField,
  sector: z.enum(SECTOR_VALUES, { error: "Elegí un sector." }),
});

export const projectStep2 = z.object({
  stage: z.enum(PROJECT_STAGE_VALUES, { error: "Elegí la etapa de tu proyecto." }),
});

export const projectStep3 = z.object({
  problem: text(20, 1200),
  offering: text(15, 1200),
  valueProposition: text(15, 1200),
  targetCustomer: text(10, 800),
  currentSales: optionalText(800),
});

export const projectStep4 = z.object({
  revenueRange: z.enum(REVENUE_RANGE_VALUES, { error: "Elegí un rango aproximado." }),
  customersRange: z.enum(CUSTOMER_RANGE_VALUES, { error: "Elegí una opción." }),
  teamSize: z.enum(TEAM_SIZE_VALUES, { error: "Elegí una opción." }),
  resources: optionalText(800),
  salesChannels: z.array(z.enum(SALES_CHANNEL_VALUES)).max(10).default([]),
  challenges: text(10, 1200),
});

export const projectStep5 = z
  .object({
    needs: z.array(z.enum(SERVICE_AREA_VALUES)).min(1, "Elegí al menos una necesidad.").max(14),
    mainNeed: z.enum(SERVICE_AREA_VALUES, { error: "Marcá cuál es la principal." }),
    needsOther: optionalText(300),
  })
  .refine((v) => v.needs.includes(v.mainNeed), { path: ["mainNeed"], message: "La principal tiene que estar entre las elegidas." })
  .refine((v) => !v.needs.includes("otros") || !!v.needsOther, { path: ["needsOther"], message: "Contanos qué otra necesidad tenés." });

export const projectStep6 = z.object({
  goal: text(25, 1500),
});

export const PROJECT_STEPS = [
  { key: "datos", title: "Datos generales", schema: projectStep1 },
  { key: "etapa", title: "Etapa del proyecto", schema: projectStep2 },
  { key: "propuesta", title: "Propuesta", schema: projectStep3 },
  { key: "negocio", title: "Negocio", schema: projectStep4 },
  { key: "necesidades", title: "Necesidades", schema: projectStep5 },
  { key: "objetivo", title: "Objetivo", schema: projectStep6 },
] as const;

export const accessSchema = z.object({
  password: z
    .string()
    .min(10, "Usá al menos 10 caracteres.")
    .max(128)
    .regex(/[A-Za-zÁÉÍÓÚáéíóúÑñ]/, "Incluí al menos una letra.")
    .regex(/\d/, "Incluí al menos un número."),
  consent: z.literal(true, { error: "Necesitamos tu consentimiento para procesar los datos." }),
});

const trackingSchema = z.object({
  intents: z.array(z.string().max(40)).max(10).optional(),
  urgency: z.enum(URGENCY_VALUES).optional(),
  attribution: z.record(z.string().max(40), z.string().max(300)).optional(),
  anonymousId: z.string().max(64).optional(),
  leadId: z.uuid().optional(),
  /** Anti-spam: honeypot (debe llegar vacío) y ms desde que se abrió el formulario. */
  website2: z.string().max(0).optional(),
  elapsedMs: z.number().int().nonnegative().optional(),
});

export const projectSubmissionSchema = projectStep1
  .extend(projectStep2.shape)
  .extend(projectStep3.shape)
  .extend(projectStep4.shape)
  .extend({
    needs: z.array(z.enum(SERVICE_AREA_VALUES)).min(1).max(14),
    mainNeed: z.enum(SERVICE_AREA_VALUES),
    needsOther: optionalText(300),
  })
  .extend(projectStep6.shape)
  .extend(trackingSchema.shape)
  .extend({ access: accessSchema.optional() })
  .refine((v) => v.needs.includes(v.mainNeed), { path: ["mainNeed"], message: "La principal tiene que estar entre las elegidas." });

export type ProjectSubmission = z.infer<typeof projectSubmissionSchema>;
export type ProjectDraft = Partial<z.input<typeof projectSubmissionSchema>>;

/** Lead parcial al completar la etapa 1 (recuperación de abandonos). */
export const partialLeadSchema = z.object({
  name: text(2, 80),
  email: emailField,
  phone: phoneField.optional(),
  projectName: optionalText(90),
  locality: optionalText(80),
  intents: z.array(z.string().max(40)).max(10).optional(),
  urgency: z.enum(URGENCY_VALUES).optional(),
  attribution: z.record(z.string().max(40), z.string().max(300)).optional(),
  anonymousId: z.string().max(64).optional(),
  leadId: z.uuid().optional(),
});

/* ─────────────────────── Alta de red ─────────────────────── */

export const networkJoinSchema = z.object({
  type: z.enum(USER_TYPE_VALUES).exclude(["proyecto"]),
  intents: z.array(z.string().max(40)).min(1, "Elegí al menos una opción.").max(12),
  urgency: z.enum(URGENCY_VALUES, { error: "Elegí una opción." }),
  name: text(2, 80, "Ingresá tu nombre."),
  organizationName: optionalText(120),
  email: emailField,
  phone: phoneField,
  locality: text(2, 80, "Ingresá la localidad."),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  website: urlField,
  message: optionalText(800),
  consent: z.literal(true, { error: "Necesitamos tu consentimiento para contactarte." }),
  attribution: z.record(z.string().max(40), z.string().max(300)).optional(),
  anonymousId: z.string().max(64).optional(),
  website2: z.string().max(0).optional(),
  elapsedMs: z.number().int().nonnegative().optional(),
});
export type NetworkJoin = z.infer<typeof networkJoinSchema>;

/* ─────────────────────── Acceso ─────────────────────── */

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Ingresá tu contraseña.").max(128),
});

/* ─────────────────────── Administración ─────────────────────── */

export const statusChangeSchema = z.object({
  projectId: z.uuid(),
  status: z.enum(PROJECT_STATUS_VALUES),
  note: optionalText(500),
});

export const noteSchema = z.object({
  projectId: z.uuid(),
  body: text(2, 4000, "Escribí la observación."),
});

export const tagSchema = z.object({
  projectId: z.uuid(),
  name: text(2, 32, "Escribí la etiqueta.").transform((v) => v.toLowerCase()),
});

export const assignmentSchema = z.object({
  projectId: z.uuid(),
  professionalId: z.uuid({ error: "Elegí un profesional." }),
  area: z.enum(SERVICE_AREA_VALUES).optional(),
  note: optionalText(500),
});

export const assignmentStatusSchema = z.object({
  assignmentId: z.uuid(),
  status: z.enum(ASSIGNMENT_STATUS_VALUES),
});

export const projectEditSchema = projectStep1
  .extend(projectStep2.shape)
  .extend(projectStep3.shape)
  .extend(projectStep4.shape)
  .extend(projectStep6.shape)
  .extend({ projectId: z.uuid() });

export const criterionEditSchema = z.object({
  id: z.uuid(),
  name: text(2, 60),
  description: text(5, 400),
  guidance: optionalText(800),
  weight: z.coerce.number().min(0).max(10),
  maxScore: z.coerce.number().int().min(1).max(100),
  active: z.boolean(),
});

export const bandEditSchema = z.object({
  key: z.string().min(1).max(40),
  label: text(2, 40),
  minScore: z.coerce.number().int().min(0).max(100),
  maxScore: z.coerce.number().int().min(0).max(100),
});

export const leadStatusSchema = z.object({
  leadId: z.uuid(),
  status: z.enum(LEAD_STATUS_VALUES),
});

/** Convierte issues de Zod en { campo: mensaje } para la UI. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    out[key] ??= issue.message;
  }
  return out;
}
