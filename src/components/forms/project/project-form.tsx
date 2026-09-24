"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Arrow } from "@/components/brand/mark";
import { accessSchema, fieldErrors, PROJECT_STEPS } from "@/domain/schemas";
import { getAnonymousId, getAttribution, track } from "@/lib/analytics";
import { savePartialLeadAction, submitProjectAction } from "@/app/actions/intake";
import { Field, focusFirstError, Honeypot, TextInput } from "../fields";
import { ActionsBar, ConsentCheckbox, LocalityList, ONBOARDING_KEY } from "../onboarding-flow";
import { Progress } from "../progress";
import { clearDraft, EMPTY_DRAFT, loadDraft, saveDraft, toPayload, type Draft } from "./draft";
import { STEP_COMPONENTS, STEP_META } from "./steps";
import { Review } from "./review";
import { SubmissionSuccess } from "./success";

type SessionInfo = { name: string; email: string } | null;

const REVIEW = STEP_COMPONENTS.length; // índice del paso de revisión

export function ProjectForm({ session }: { session: SessionInfo }) {
  const root = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Draft>(EMPTY_DRAFT);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [restored, setRestored] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<{ message: string; code?: string }>();
  const [result, setResult] = useState<{ projectId: string; newAccount: boolean }>();
  const leadId = useRef<string | undefined>(undefined);
  const startedAt = useRef(0);
  const started = useRef(false);
  const [hasStarted, setHasStarted] = useState(false);
  const submitted = useRef(false);
  const onboarding = useRef<{ intents?: string[]; urgency?: string }>({});
  const stepRef = useRef(0);

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  // Restaurar borrador + contexto de la segmentación.
  useEffect(() => {
    startedAt.current = Date.now();
    const draft = loadDraft();
    try {
      onboarding.current = JSON.parse(window.sessionStorage.getItem(ONBOARDING_KEY) ?? "{}");
    } catch {}
    /* eslint-disable react-hooks/set-state-in-effect -- restauración única desde almacenamiento local */
    if (draft && (draft.data.name || draft.data.contactName || draft.step > 0)) {
      setData(session ? { ...draft.data, contactName: session.name, contactEmail: session.email } : draft.data);
      setStep(Math.min(draft.step, REVIEW));
      leadId.current = draft.leadId;
      startedAt.current = draft.startedAt;
      started.current = true;
      setHasStarted(true);
      setRestored(true);
    } else if (session) {
      setData((d) => ({ ...d, contactName: session.name, contactEmail: session.email }));
    }
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [session]);

  // Guardado automático (debounce).
  useEffect(() => {
    if (!hydrated || result) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- indicador visual del guardado
    setSaveState("saving");
    const t = window.setTimeout(() => {
      saveDraft({ data, step, leadId: leadId.current, savedAt: Date.now(), startedAt: startedAt.current });
      setSaveState("saved");
    }, 500);
    return () => window.clearTimeout(t);
  }, [data, step, hydrated, result]);

  // Abandono: si se va sin enviar.
  useEffect(() => {
    const onHide = () => {
      if (started.current && !submitted.current) {
        track("form_abandoned", { form: "project", last_step: stepRef.current + 1 });
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    root.current?.querySelector<HTMLElement>("[data-step-title]")?.focus({ preventScroll: true });
  }, [step, hydrated]);

  const set = useCallback(<K extends keyof Draft>(key: K, value: Draft[K]) => {
    if (!started.current) {
      started.current = true;
      setHasStarted(true);
      track("form_started", { form: "project" });
    }
    setData((d) => ({ ...d, [key]: value }));
    setErrors((e) => {
      if (!e[key as string]) return e;
      const next = { ...e };
      delete next[key as string];
      return next;
    });
  }, []);

  const goTo = (next: number) => {
    setDirection(next > step ? "forward" : "back");
    setErrors({});
    setFormError(undefined);
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const validateStep = (index: number) => {
    const schema = PROJECT_STEPS[index]?.schema;
    if (!schema) return true;
    const parsed = schema.safeParse(toPayload(data));
    if (parsed.success) return true;
    setErrors(fieldErrors(parsed.error));
    focusFirstError(root.current);
    return false;
  };

  const next = async () => {
    if (!validateStep(step)) return;
    track("form_step_completed", { form: "project", step: step + 1, step_name: STEP_META[step]?.key ?? "revision" });

    // Etapa 1 completa → lead parcial (permite recuperar abandonos).
    if (step === 0 && !session) {
      void savePartialLeadAction({
        name: data.contactName,
        email: data.contactEmail,
        phone: data.contactPhone,
        projectName: data.name,
        locality: data.locality,
        intents: onboarding.current.intents,
        urgency: onboarding.current.urgency,
        attribution: getAttribution(),
        anonymousId: getAnonymousId(),
        leadId: leadId.current,
      }).then((r) => {
        if (r.ok) leadId.current = r.data.leadId;
      });
    }
    goTo(step + 1);
  };

  // Todos los pasos válidos antes de enviar: si alguno falla, se vuelve a él.
  const firstInvalidStep = () => PROJECT_STEPS.findIndex((s) => !s.schema.safeParse(toPayload(data)).success);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const invalid = firstInvalidStep();
    if (invalid >= 0) {
      goTo(invalid);
      window.setTimeout(() => validateStep(invalid), 50);
      return;
    }
    if (!session) {
      const access = accessSchema.safeParse({ password, consent: consent || undefined });
      if (!access.success) {
        const e = fieldErrors(access.error);
        setErrors({ password: e.password ?? "", consent: e.consent ?? "" });
        focusFirstError(root.current);
        return;
      }
    } else if (!consent) {
      setErrors({ consent: "Necesitamos tu consentimiento para procesar los datos." });
      return;
    }

    setPending(true);
    setFormError(undefined);
    const response = await submitProjectAction({
      ...toPayload(data),
      intents: onboarding.current.intents,
      urgency: onboarding.current.urgency,
      attribution: getAttribution(),
      anonymousId: getAnonymousId(),
      leadId: leadId.current,
      website2: honeypot,
      elapsedMs: Date.now() - startedAt.current,
      access: session ? undefined : { password, consent: true },
    });
    setPending(false);

    if (!response.ok) {
      setFormError({ message: response.message, code: response.code });
      if (response.errors) {
        setErrors(response.errors);
        const stepWithError = PROJECT_STEPS.findIndex((s) => Object.keys(response.errors ?? {}).some((k) => k in s.schema.shape));
        if (stepWithError >= 0) goTo(stepWithError);
      }
      return;
    }
    submitted.current = true;
    clearDraft();
    try {
      window.sessionStorage.removeItem(ONBOARDING_KEY);
    } catch {}
    setResult(response.data);
    window.scrollTo({ top: 0 });
  };

  if (result) return <SubmissionSuccess projectId={result.projectId} projectName={data.name} />;

  const isReview = step === REVIEW;
  const StepComponent = STEP_COMPONENTS[step];
  const meta = STEP_META[step];

  return (
    <div ref={root}>
      <Progress
        current={step}
        total={REVIEW}
        label={isReview ? "Revisión final" : `Etapa ${step + 1} de ${REVIEW} · ${PROJECT_STEPS[step]?.title}`}
        aside={
          hydrated && hasStarted ? (
            <span className="save-indicator" data-state={saveState} aria-live="polite">
              {saveState === "saving" ? "Guardando…" : "Guardado"}
            </span>
          ) : null
        }
      />

      <div className="flow-col pt-8 md:pt-12">
        {restored && step > 0 && !isReview ? (
          <div className="card mb-8 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[0.9375rem]">
            <span className="text-text-dim">Retomamos donde lo dejaste.</span>
            <button
              type="button"
              className="btn btn-quiet btn-sm"
              onClick={() => {
                clearDraft();
                setData(session ? { ...EMPTY_DRAFT, contactName: session.name, contactEmail: session.email } : EMPTY_DRAFT);
                leadId.current = undefined;
                setRestored(false);
                goTo(0);
              }}
            >
              Empezar de nuevo
            </button>
          </div>
        ) : null}

        <form noValidate onSubmit={isReview ? submit : (e) => (e.preventDefault(), void next())} className="relative">
          <Honeypot value={honeypot} onChange={setHoneypot} />

          {!isReview && StepComponent && meta ? (
            <section key={step} className="step" data-direction={direction} aria-labelledby={`step-${step}`}>
              <p className="index-label mb-4">
                <span className="text-acid">0{step + 1}</span> · {PROJECT_STEPS[step]?.title}
              </p>
              {step === 5 ? (
                <h1 id={`step-${step}`} tabIndex={-1} data-step-title className="sr-only">
                  {meta.title}
                </h1>
              ) : (
                <>
                  <h1 id={`step-${step}`} tabIndex={-1} data-step-title className="step__title font-display outline-none">
                    {meta.title}
                  </h1>
                  <p className="step__lead mt-3 mb-8">{meta.lead}</p>
                </>
              )}
              <StepComponent data={data} set={set} errors={errors} lockedContact={!!session} />
            </section>
          ) : (
            <section key="review" className="step" data-direction={direction} aria-labelledby="step-review">
              <p className="index-label mb-4">
                <span className="text-acid">07</span> · Revisión
              </p>
              <h1 id="step-review" tabIndex={-1} data-step-title className="step__title font-display outline-none">
                Revisá tu proyecto
              </h1>
              <p className="step__lead mt-3 mb-8">Así lo va a ver el equipo del HUB. Podés editar cualquier bloque antes de enviar.</p>
              <Review data={data} onEdit={goTo} />

              <div className="mt-10 grid gap-5 rounded-2xl p-5 ring-1 ring-line-strong sm:p-6">
                {session ? (
                  <p className="text-[0.9375rem] text-text-dim">
                    Vas a enviar el proyecto con tu cuenta <span className="text-text">{session.email}</span>.
                  </p>
                ) : (
                  <>
                    <div>
                      <h2 className="text-xl">Creá tu acceso</h2>
                      <p className="mt-1 text-[0.9375rem] text-text-dim">
                        Con tu email <span className="text-text">{data.contactEmail || "—"}</span> y esta contraseña vas a ver tu diagnóstico y el avance del
                        proyecto.
                      </p>
                    </div>
                    <Field label="Contraseña" error={errors.password || errors["access.password"]} hint="Al menos 10 caracteres, con letras y números.">
                      {(p) => <TextInput {...p} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
                    </Field>
                  </>
                )}
                <ConsentCheckbox
                  checked={consent}
                  onChange={setConsent}
                  error={errors.consent || errors["access.consent"]}
                  text="Acepto que HUB ENTRE RÍOS procese estos datos para diagnosticar mi proyecto y contactarme. El diagnóstico automático no reemplaza una evaluación profesional."
                />
              </div>
            </section>
          )}

          {formError ? (
            <div role="alert" className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-[0.9375rem] text-danger">
              {formError.message}
              {formError.code === "email_taken" ? (
                <>
                  {" "}
                  <Link href="/ingresar?next=/presentar-proyecto" className="underline underline-offset-4">
                    Ingresar
                  </Link>
                </>
              ) : null}
            </div>
          ) : null}

          <ActionsBar>
            {step > 0 ? (
              <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)}>
                <Arrow direction="left" className="size-4" />
                <span className="hidden sm:inline">Anterior</span>
              </button>
            ) : (
              <span className="text-sm text-text-faint">Unos 8 minutos</span>
            )}
            {isReview ? (
              <button type="submit" className="btn btn-primary" disabled={pending}>
                {pending ? "Enviando…" : "Enviar proyecto"} {!pending ? <Arrow className="size-4" /> : null}
              </button>
            ) : (
              <button type="submit" className="btn btn-primary">
                {step === REVIEW - 1 ? "Revisar" : "Continuar"} <Arrow className="size-4" />
              </button>
            )}
          </ActionsBar>
        </form>
      </div>
      <LocalityList />
    </div>
  );
}
