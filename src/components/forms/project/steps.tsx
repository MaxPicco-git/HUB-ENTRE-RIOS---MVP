"use client";

import {
  CUSTOMER_RANGES,
  NEED_AREAS,
  PROJECT_STAGES,
  PROVINCES,
  REVENUE_RANGES,
  SALES_CHANNELS,
  SECTORS,
  TEAM_SIZES,
  labelOf,
} from "@/domain/catalog";
import { ChipGroup, ChoiceCards, Field, Select, TextArea, TextInput } from "../fields";
import type { Draft } from "./draft";

export type StepProps = {
  data: Draft;
  set: <K extends keyof Draft>(key: K, value: Draft[K]) => void;
  errors: Record<string, string>;
  lockedContact?: boolean;
};

export const STEP_META = [
  { key: "datos", title: "Datos generales", lead: "Empecemos por lo básico: quién sos y dónde está tu proyecto." },
  { key: "etapa", title: "¿En qué etapa está tu proyecto?", lead: "Elegí la que mejor lo describe hoy, no a futuro." },
  { key: "propuesta", title: "Tu propuesta", lead: "Con tus palabras. No hace falta jerga: cuanto más concreto, mejor el diagnóstico." },
  { key: "negocio", title: "Cómo funciona hoy", lead: "Rangos aproximados alcanzan. Esta información es confidencial." },
  { key: "necesidades", title: "¿Qué necesitás para avanzar?", lead: "Elegí todas las que apliquen y después marcá la más urgente." },
  { key: "objetivo", title: "Tu objetivo", lead: "La pregunta más importante del formulario." },
] as const;

export function StepDatos({ data, set, errors, lockedContact }: StepProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Tu nombre y apellido" error={errors.contactName}>
        {(p) => <TextInput {...p} autoComplete="name" value={data.contactName} readOnly={lockedContact} onChange={(e) => set("contactName", e.target.value)} />}
      </Field>
      <Field label="Nombre del emprendimiento" error={errors.name} hint="Si todavía no tiene nombre, poné uno provisorio.">
        {(p) => <TextInput {...p} autoComplete="organization" value={data.name} onChange={(e) => set("name", e.target.value)} />}
      </Field>
      <Field label="Email" error={errors.contactEmail} hint={lockedContact ? "El de tu cuenta." : "Lo vas a usar para ingresar a tu panel."}>
        {(p) => (
          <TextInput {...p} type="email" inputMode="email" autoComplete="email" value={data.contactEmail} readOnly={lockedContact} onChange={(e) => set("contactEmail", e.target.value)} />
        )}
      </Field>
      <Field label="Teléfono / WhatsApp" error={errors.contactPhone}>
        {(p) => <TextInput {...p} type="tel" inputMode="tel" autoComplete="tel" placeholder="+54 9 343 ..." value={data.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />}
      </Field>
      <Field label="Localidad" error={errors.locality}>
        {(p) => <TextInput {...p} list="er-localities" autoComplete="address-level2" value={data.locality} onChange={(e) => set("locality", e.target.value)} />}
      </Field>
      <Field label="Provincia" error={errors.province}>
        {(p) => <Select {...p} options={PROVINCES.map((v) => ({ value: v, label: v }))} value={data.province} onChange={(e) => set("province", e.target.value)} />}
      </Field>
      <Field label="Sector o rubro" error={errors.sector} className="sm:col-span-2">
        {(p) => <Select {...p} placeholder="Elegí el sector" options={SECTORS} value={data.sector} onChange={(e) => set("sector", e.target.value)} />}
      </Field>
      <Field label="Redes sociales" optional error={errors.socials}>
        {(p) => <TextInput {...p} placeholder="@tuemprendimiento" value={data.socials} onChange={(e) => set("socials", e.target.value)} />}
      </Field>
      <Field label="Sitio web" optional error={errors.website}>
        {(p) => <TextInput {...p} inputMode="url" autoComplete="url" placeholder="www..." value={data.website} onChange={(e) => set("website", e.target.value)} />}
      </Field>
    </div>
  );
}

export function StepEtapa({ data, set, errors }: StepProps) {
  return (
    <ChoiceCards
      legend="Etapa del proyecto"
      hideLegend
      name="stage"
      options={PROJECT_STAGES}
      value={data.stage}
      onChange={(v) => set("stage", v)}
      error={errors.stage}
      renderAside={(_, i) => (
        <span className="maturity" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((b) => (
            <span key={b} data-on={b <= i} style={{ height: `${30 + b * 17}%` }} />
          ))}
        </span>
      )}
    />
  );
}

export function StepPropuesta({ data, set, errors }: StepProps) {
  return (
    <div className="grid gap-6">
      <Field label="¿Qué problema resuelve?" error={errors.problem} hint="¿A quién le pasa? ¿Qué le cuesta hoy no tenerlo resuelto?">
        {(p) => <TextArea {...p} rows={4} maxLength={1200} value={data.problem} onChange={(e) => set("problem", e.target.value)} />}
      </Field>
      <Field label="¿Qué producto o servicio ofrece?" error={errors.offering}>
        {(p) => <TextArea {...p} rows={3} maxLength={1200} value={data.offering} onChange={(e) => set("offering", e.target.value)} />}
      </Field>
      <Field label="¿Cuál es su propuesta de valor?" error={errors.valueProposition} hint="¿Por qué alguien te elegiría a vos y no a otra opción?">
        {(p) => <TextArea {...p} rows={3} maxLength={1200} value={data.valueProposition} onChange={(e) => set("valueProposition", e.target.value)} />}
      </Field>
      <Field label="¿Quién es tu cliente?" error={errors.targetCustomer} hint="Cuanto más específico, mejor: edad, tipo de empresa, zona, hábitos.">
        {(p) => <TextArea {...p} rows={3} maxLength={800} value={data.targetCustomer} onChange={(e) => set("targetCustomer", e.target.value)} />}
      </Field>
      <Field label="¿Cómo vendés actualmente?" optional error={errors.currentSales} hint="Si todavía no vendés, contá cómo pensás hacerlo.">
        {(p) => <TextArea {...p} rows={3} maxLength={800} value={data.currentSales} onChange={(e) => set("currentSales", e.target.value)} />}
      </Field>
    </div>
  );
}

export function StepNegocio({ data, set, errors }: StepProps) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Facturación aproximada" error={errors.revenueRange}>
          {(p) => <Select {...p} placeholder="Elegí un rango" options={REVENUE_RANGES} value={data.revenueRange} onChange={(e) => set("revenueRange", e.target.value)} />}
        </Field>
        <Field label="Cantidad de clientes" error={errors.customersRange}>
          {(p) => <Select {...p} placeholder="Elegí una opción" options={CUSTOMER_RANGES} value={data.customersRange} onChange={(e) => set("customersRange", e.target.value)} />}
        </Field>
        <Field label="Equipo" error={errors.teamSize}>
          {(p) => <Select {...p} placeholder="Elegí una opción" options={TEAM_SIZES} value={data.teamSize} onChange={(e) => set("teamSize", e.target.value)} />}
        </Field>
      </div>
      <ChipGroup legend="Canales de venta" hint="Elegí los que usás hoy (opcional)." options={SALES_CHANNELS} values={data.salesChannels} onChange={(v) => set("salesChannels", v)} error={errors.salesChannels} />
      <Field label="Recursos disponibles" optional error={errors.resources} hint="Instalaciones, maquinaria, capital, socios, conocimientos.">
        {(p) => <TextArea {...p} rows={3} maxLength={800} value={data.resources} onChange={(e) => set("resources", e.target.value)} />}
      </Field>
      <Field label="Principales dificultades" error={errors.challenges} hint="¿Qué es lo que más te frena hoy?">
        {(p) => <TextArea {...p} rows={3} maxLength={1200} value={data.challenges} onChange={(e) => set("challenges", e.target.value)} />}
      </Field>
    </div>
  );
}

export function StepNecesidades({ data, set, errors }: StepProps) {
  const selected = NEED_AREAS.filter((a) => data.needs.includes(a.value));
  return (
    <div className="grid gap-8">
      <ChipGroup
        legend="Necesidades"
        hideLegend
        options={NEED_AREAS}
        values={data.needs}
        onChange={(values) => {
          set("needs", values);
          if (!values.includes(data.mainNeed)) set("mainNeed", values.length === 1 ? values[0]! : "");
          if (values.length === 1) set("mainNeed", values[0]!);
        }}
        error={errors.needs}
      />
      {data.needs.includes("otros") ? (
        <Field label="¿Qué otra necesidad tenés?" error={errors.needsOther}>
          {(p) => <TextInput {...p} value={data.needsOther} maxLength={300} onChange={(e) => set("needsOther", e.target.value)} />}
        </Field>
      ) : null}
      {selected.length > 1 ? (
        <div className="step" data-direction="forward">
          <ChoiceCards
            legend="¿Cuál es la más urgente?"
            name="mainNeed"
            options={selected.map((a) => ({ value: a.value, label: a.label }))}
            value={data.mainNeed}
            onChange={(v) => set("mainNeed", v)}
            error={errors.mainNeed}
            columns={2}
          />
        </div>
      ) : selected.length === 1 ? (
        <p className="text-[0.9375rem] text-text-dim">
          Necesidad principal: <span className="text-acid">{labelOf(NEED_AREAS, data.needs[0])}</span>
        </p>
      ) : null}
    </div>
  );
}

const GOAL_STARTERS = ["Conseguir ", "Llegar a ", "Lanzar ", "Vender ", "Formalizar ", "Abrir "];

export function StepObjetivo({ data, set, errors }: StepProps) {
  const length = data.goal.trim().length;
  const hasNumber = /\d/.test(data.goal);
  const quality = length < 25 ? 0 : length < 80 ? 1 : hasNumber ? 3 : 2;
  const qualityLabel = ["Contanos un poco más", "Bien, sumá detalle", "Muy bien", "Excelente: es medible"][quality];

  return (
    <div className="grid gap-5">
      <label htmlFor="goal" className="font-display text-[clamp(1.5rem,1.1rem+1.6vw,2.25rem)] leading-tight">
        ¿Qué necesitás conseguir en los próximos 6 meses para que tu proyecto avance?
      </label>
      <div className="flex flex-wrap gap-2" aria-label="Frases para empezar">
        {GOAL_STARTERS.map((s) => (
          <button
            key={s}
            type="button"
            className="chip"
            onClick={() => {
              set("goal", data.goal ? `${data.goal.trimEnd()} ${s}` : s);
              document.getElementById("goal")?.focus();
            }}
          >
            {s.trim()}…
          </button>
        ))}
      </div>
      <div data-field-error={errors.goal ? "true" : undefined}>
        <TextArea
          id="goal"
          rows={7}
          maxLength={1500}
          value={data.goal}
          onChange={(e) => set("goal", e.target.value)}
          aria-invalid={errors.goal ? true : undefined}
          aria-describedby="goal-help"
          placeholder="Ej.: Conseguir financiamiento para comprar una fraccionadora y llegar a 20 puntos de venta antes de marzo."
          className="text-lg"
        />
        <div id="goal-help" className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm" aria-live="polite">
            <span className="flex gap-1" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`h-1 w-6 rounded-full transition-colors ${quality > i ? "bg-acid" : "bg-ink-700"}`} />
              ))}
            </span>
            <span className={quality >= 2 ? "text-acid" : "text-text-dim"}>{qualityLabel}</span>
          </span>
          <span className="text-sm text-text-faint">Tip: sumá un número o una fecha.</span>
        </div>
        {errors.goal ? (
          <p className="field-error" role="alert">
            {errors.goal}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export const STEP_COMPONENTS = [StepDatos, StepEtapa, StepPropuesta, StepNegocio, StepNecesidades, StepObjetivo];
