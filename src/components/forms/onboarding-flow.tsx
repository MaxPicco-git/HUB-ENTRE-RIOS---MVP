"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Arrow, Check } from "@/components/brand/mark";
import { ER_LOCALITIES, INTENTS, PRO_AREAS, URGENCY, USER_TYPES, type UserType } from "@/domain/catalog";
import { networkJoinSchema, fieldErrors } from "@/domain/schemas";
import { getAnonymousId, getAttribution, track } from "@/lib/analytics";
import { joinNetworkAction } from "@/app/actions/intake";
import { ChipGroup, ChoiceCards, Field, focusFirstError, Honeypot, TextArea, TextInput } from "./fields";
import { Progress } from "./progress";

export const ONBOARDING_KEY = "hub_onboarding";

type Step = "perfil" | "intencion" | "urgencia" | "datos" | "puente" | "listo";

const TONE: Record<UserType, string> = {
  proyecto: "var(--color-acid)",
  empresa: "var(--color-volt)",
  profesional: "var(--color-volt)",
  inversor: "var(--color-volt)",
  institucion: "var(--color-volt)",
};

const INTENT_COPY: Record<UserType, { title: string; lead: string }> = {
  proyecto: { title: "¿Qué querés conseguir?", lead: "Elegí todo lo que aplique. Nos ayuda a preparar tu diagnóstico." },
  empresa: { title: "¿Qué busca tu empresa?", lead: "Así sabemos con qué proyectos y perfiles conectarte." },
  profesional: { title: "¿Qué podés aportar?", lead: "Elegí tus especialidades. La primera que marques será la principal." },
  inversor: { title: "¿Qué tipo de oportunidades buscás?", lead: "Elegí todo lo que aplique." },
  institucion: { title: "¿Cómo querés colaborar?", lead: "Elegí todo lo que aplique." },
};

const intentOptions = (type: UserType) => (type === "profesional" ? PRO_AREAS.map((a) => ({ value: a.value, label: a.label })) : INTENTS[type]);

export function OnboardingFlow({ initialType }: { initialType?: UserType }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>(initialType ? "intencion" : "perfil");
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [type, setType] = useState<UserType | undefined>(initialType);
  const [intents, setIntents] = useState<string[]>([]);
  const [urgency, setUrgency] = useState<string>();
  const [contact, setContact] = useState({ name: "", organizationName: "", email: "", phone: "", locality: "", website: "", message: "", experienceYears: "" });
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string>();
  const startedAt = useRef(0);
  const started = useRef(false);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (initialType) track("user_type_selected", { user_type: initialType, source: "deep_link" });
  }, [initialType]);

  // Mueve el foco al título de cada paso: orienta a lectores de pantalla y teclado.
  useEffect(() => {
    root.current?.querySelector<HTMLElement>("[data-step-title]")?.focus();
  }, [step]);

  const go = (next: Step, dir: "forward" | "back" = "forward") => {
    setDirection(dir);
    setErrors({});
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const isProject = type === "proyecto";
  const steps: Step[] = isProject ? ["perfil", "intencion", "urgencia", "puente"] : ["perfil", "intencion", "urgencia", "datos", "listo"];
  const index = Math.max(steps.indexOf(step), 0);

  const selectType = (value: UserType) => {
    setType(value);
    setIntents([]);
    track("user_type_selected", { user_type: value });
    go("intencion");
  };

  const continueIntents = () => {
    if (!intents.length) {
      setErrors({ intents: "Elegí al menos una opción." });
      return;
    }
    track("form_step_completed", { form: "onboarding", step: 2, step_name: "intencion", user_type: type ?? null });
    go("urgencia");
  };

  const continueUrgency = () => {
    if (!urgency) {
      setErrors({ urgency: "Elegí una opción." });
      return;
    }
    track("form_step_completed", { form: "onboarding", step: 3, step_name: "urgencia", user_type: type ?? null });
    if (isProject) {
      try {
        window.sessionStorage.setItem(ONBOARDING_KEY, JSON.stringify({ intents, urgency }));
      } catch {}
      go("puente");
    } else {
      go("datos");
    }
  };

  const updateContact = (key: keyof typeof contact, value: string) => {
    if (!started.current) {
      started.current = true;
      track("form_started", { form: "network_join", user_type: type ?? null });
    }
    setContact((c) => ({ ...c, [key]: value }));
  };

  const submitNetwork = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!type || type === "proyecto") return;
    const payload = {
      type,
      intents,
      urgency,
      ...contact,
      experienceYears: contact.experienceYears || undefined,
      consent,
      attribution: getAttribution(),
      anonymousId: getAnonymousId(),
      website2: honeypot,
      elapsedMs: Date.now() - startedAt.current,
    };
    const local = networkJoinSchema.safeParse(payload);
    const localErrors = local.success ? {} : fieldErrors(local.error);
    if (type !== "profesional" && !contact.organizationName.trim()) localErrors.organizationName = "Ingresá el nombre de la organización.";
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      focusFirstError(root.current);
      return;
    }
    setPending(true);
    setFormError(undefined);
    const result = await joinNetworkAction(payload);
    setPending(false);
    if (!result.ok) {
      setErrors(result.errors ?? {});
      setFormError(result.message);
      focusFirstError(root.current);
      return;
    }
    go("listo");
  };

  const typeLabel = USER_TYPES.find((t) => t.value === type);

  return (
    <div ref={root}>
      {step !== "listo" ? <Progress current={index} total={steps.length - 1} label={step === "perfil" ? "Identificación" : step === "puente" ? "Listo para empezar" : `Paso ${index + 1} de ${steps.length - 1}`} /> : null}

      <div className="flow-col pt-8 md:pt-14">
        {step === "perfil" && (
          <section className="step" data-direction={direction} aria-labelledby="t-perfil">
            <p className="index-label mb-4">
              <span className="text-acid">01</span> · Identificación
            </p>
            <h1 id="t-perfil" tabIndex={-1} data-step-title className="step__title font-display outline-none">
              ¿Quién sos?
            </h1>
            <p className="step__lead mt-4 mb-8">Cada perfil tiene un camino distinto. Elegí el que mejor te describe.</p>
            <ul className="grid gap-3">
              {USER_TYPES.map((t, i) => (
                <li key={t.value}>
                  <button
                    type="button"
                    className="profile-card"
                    style={{ "--tone": TONE[t.value] } as React.CSSProperties}
                    data-checked={type === t.value}
                    onClick={() => selectType(t.value)}
                  >
                    <span className="profile-card__index">0{i + 1}</span>
                    <span className="grid gap-1">
                      <span className="profile-card__title">{t.label}</span>
                      <span className="profile-card__hint">{t.hint}</span>
                    </span>
                    <Arrow className="size-4 text-text-dim" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {step === "intencion" && type && (
          <section className="step" data-direction={direction} aria-labelledby="t-intencion">
            <BackButton onClick={() => go("perfil", "back")} label={typeLabel?.label ?? "Cambiar perfil"} />
            <h1 id="t-intencion" tabIndex={-1} data-step-title className="step__title font-display mt-6 outline-none">
              {INTENT_COPY[type].title}
            </h1>
            <p className="step__lead mt-4 mb-8">{INTENT_COPY[type].lead}</p>
            <ChipGroup legend={INTENT_COPY[type].title} hideLegend options={intentOptions(type)} values={intents} onChange={(v) => setIntents(v)} error={errors.intents} />
            <ActionsBar>
              <span />
              <button type="button" className="btn btn-primary" onClick={continueIntents}>
                Continuar <Arrow className="size-4" />
              </button>
            </ActionsBar>
          </section>
        )}

        {step === "urgencia" && type && (
          <section className="step" data-direction={direction} aria-labelledby="t-urgencia">
            <BackButton onClick={() => go("intencion", "back")} />
            <h1 id="t-urgencia" tabIndex={-1} data-step-title className="step__title font-display mt-6 outline-none">
              ¿Cuándo necesitás avanzar?
            </h1>
            <p className="step__lead mt-4 mb-8">No hay respuestas incorrectas: nos ayuda a priorizar.</p>
            <ChoiceCards legend="¿Cuándo necesitás avanzar?" hideLegend name="urgency" options={URGENCY} value={urgency} onChange={setUrgency} error={errors.urgency} columns={2} />
            <ActionsBar>
              <span />
              <button type="button" className="btn btn-primary" onClick={continueUrgency}>
                Continuar <Arrow className="size-4" />
              </button>
            </ActionsBar>
          </section>
        )}

        {step === "puente" && (
          <section className="step" data-direction={direction} aria-labelledby="t-puente">
            <BackButton onClick={() => go("urgencia", "back")} />
            <p className="index-label mt-6 mb-4">
              <span className="text-acid">Siguiente</span> · Presentar proyecto
            </p>
            <h1 id="t-puente" tabIndex={-1} data-step-title className="step__title font-display outline-none">
              Perfecto. Ahora contanos sobre tu proyecto.
            </h1>
            <p className="step__lead mt-4">
              Son 6 etapas cortas, unos 8 minutos. Todo se guarda automáticamente en este dispositivo, así que podés pausar y volver.
            </p>
            <ol className="mt-8 grid gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line">
              {[
                ["Datos generales", "Quién sos y dónde está el proyecto"],
                ["Etapa", "En qué momento está"],
                ["Propuesta", "Qué problema resuelve y para quién"],
                ["Negocio", "Cómo funciona hoy"],
                ["Necesidades", "Qué te falta para avanzar"],
                ["Objetivo", "Qué querés lograr en 6 meses"],
              ].map(([title, body], i) => (
                <li key={title} className="flex items-baseline gap-4 bg-ink-900 px-5 py-3.5">
                  <span className="index-label w-6">0{i + 1}</span>
                  <span className="flex-1">{title}</span>
                  <span className="hidden text-[0.9375rem] text-text-dim sm:block">{body}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-[0.9375rem] text-text-dim">Al terminar recibís un diagnóstico inicial con fortalezas, riesgos y próximos pasos.</p>
            <ActionsBar>
              <span />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  track("cta_click", { cta_id: "iniciar_formulario", location: "onboarding" });
                  router.push("/presentar-proyecto");
                }}
              >
                Empezar <Arrow className="size-4" />
              </button>
            </ActionsBar>
          </section>
        )}

        {step === "datos" && type && type !== "proyecto" && (
          <section className="step" data-direction={direction} aria-labelledby="t-datos">
            <BackButton onClick={() => go("urgencia", "back")} />
            <h1 id="t-datos" tabIndex={-1} data-step-title className="step__title font-display mt-6 outline-none">
              ¿Cómo te contactamos?
            </h1>
            <p className="step__lead mt-4 mb-8">Datos mínimos para sumarte a la red fundadora. El equipo del HUB revisa cada perfil antes de publicarlo.</p>
            <form noValidate onSubmit={submitNetwork} className="relative grid gap-5">
              <Honeypot value={honeypot} onChange={setHoneypot} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Nombre y apellido" error={errors.name}>
                  {(p) => <TextInput {...p} autoComplete="name" value={contact.name} onChange={(e) => updateContact("name", e.target.value)} />}
                </Field>
                <Field label={type === "profesional" ? "Título o especialidad" : "Organización"} optional={type === "profesional"} error={errors.organizationName}>
                  {(p) => (
                    <TextInput
                      {...p}
                      autoComplete="organization"
                      placeholder={type === "profesional" ? "Ej.: Contadora pública" : undefined}
                      value={contact.organizationName}
                      onChange={(e) => updateContact("organizationName", e.target.value)}
                    />
                  )}
                </Field>
                <Field label="Email" error={errors.email}>
                  {(p) => <TextInput {...p} type="email" inputMode="email" autoComplete="email" value={contact.email} onChange={(e) => updateContact("email", e.target.value)} />}
                </Field>
                <Field label="Teléfono / WhatsApp" error={errors.phone}>
                  {(p) => <TextInput {...p} type="tel" inputMode="tel" autoComplete="tel" placeholder="+54 9 343 ..." value={contact.phone} onChange={(e) => updateContact("phone", e.target.value)} />}
                </Field>
                <Field label="Localidad" error={errors.locality}>
                  {(p) => <TextInput {...p} list="er-localities" autoComplete="address-level2" value={contact.locality} onChange={(e) => updateContact("locality", e.target.value)} />}
                </Field>
                {type === "profesional" ? (
                  <Field label="Años de experiencia" optional error={errors.experienceYears}>
                    {(p) => <TextInput {...p} type="number" inputMode="numeric" min={0} max={60} value={contact.experienceYears} onChange={(e) => updateContact("experienceYears", e.target.value)} />}
                  </Field>
                ) : (
                  <Field label="Sitio web" optional error={errors.website}>
                    {(p) => <TextInput {...p} inputMode="url" autoComplete="url" placeholder="www..." value={contact.website} onChange={(e) => updateContact("website", e.target.value)} />}
                  </Field>
                )}
              </div>
              <Field label="¿Algo que quieras contarnos?" optional error={errors.message}>
                {(p) => <TextArea {...p} rows={4} maxLength={800} value={contact.message} onChange={(e) => updateContact("message", e.target.value)} />}
              </Field>
              <ConsentCheckbox checked={consent} onChange={setConsent} error={errors.consent} text="Acepto que HUB ENTRE RÍOS use estos datos para contactarme y evaluar mi incorporación a la red." />
              {formError ? (
                <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-[0.9375rem] text-danger">
                  {formError}
                </p>
              ) : null}
              <ActionsBar>
                <span className="text-sm text-text-faint">Unos 2 minutos</span>
                <button type="submit" className="btn btn-primary" disabled={pending}>
                  {pending ? "Enviando…" : "Sumarme a la red"} {!pending ? <Arrow className="size-4" /> : null}
                </button>
              </ActionsBar>
            </form>
          </section>
        )}

        {step === "listo" && (
          <section className="step text-center" aria-labelledby="t-listo">
            <div className="mx-auto mb-8 grid size-16 place-items-center rounded-full bg-acid text-acid-ink">
              <Check className="size-7" />
            </div>
            <h1 id="t-listo" tabIndex={-1} data-step-title className="step__title font-display outline-none">
              Ya sos parte de la red fundadora.
            </h1>
            <p className="step__lead mx-auto mt-4">Recibimos tus datos. Esto es lo que sigue:</p>
            <ol className="mx-auto mt-8 grid max-w-md gap-3 text-left">
              {["El equipo del HUB revisa tu perfil.", "Te contactamos para conocerte y validar la información.", "Te avisamos cuando haya proyectos u oportunidades compatibles."].map((t, i) => (
                <li key={t} className="card flex gap-4 px-5 py-4">
                  <span className="index-label pt-1">0{i + 1}</span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/" className="btn btn-ghost">
                Volver al inicio
              </Link>
            </div>
          </section>
        )}
      </div>
      <LocalityList />
    </div>
  );
}

function BackButton({ onClick, label = "Volver" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-quiet btn-sm -ml-3">
      <Arrow direction="left" className="size-4" /> {label}
    </button>
  );
}

export function ActionsBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="actions-bar">
      <div className="actions-bar__inner">{children}</div>
    </div>
  );
}

export function ConsentCheckbox({ checked, onChange, error, text }: { checked: boolean; onChange: (v: boolean) => void; error?: string; text: string }) {
  const id = useId();
  return (
    <div data-field-error={error ? "true" : undefined}>
      <label className="flex cursor-pointer gap-3 text-[0.9375rem] leading-snug text-text-dim">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-5 flex-none accent-[var(--color-acid)]"
          aria-invalid={error ? true : undefined}
          aria-labelledby={`${id}-text`}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <span id={`${id}-text`}>
          {text}{" "}
          <Link href="/privacidad" target="_blank" className="text-text underline underline-offset-4">
            Política de privacidad
          </Link>
          .
        </span>
      </label>
      {error ? (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Sugerencias de localidades entrerrianas (no restringe: se puede escribir cualquier otra). */
export function LocalityList() {
  return (
    <datalist id="er-localities">
      {ER_LOCALITIES.map((l) => (
        <option key={l} value={l} />
      ))}
    </datalist>
  );
}
