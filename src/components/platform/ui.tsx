import { labelOf, NEED_AREAS, PROJECT_STATUSES, type ProjectStatus } from "@/domain/catalog";
import { DIAGNOSTIC_DISCLAIMER } from "@/server/diagnostics/types";
import type { ProjectDetail } from "@/server/queries/projects";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className="status" data-status={status}>
      {labelOf(PROJECT_STATUSES, status)}
    </span>
  );
}

export function ScorePill({ score }: { score: number | null }) {
  if (score === null || score === undefined) return <span className="text-text-faint">—</span>;
  return (
    <span className="score-pill" aria-label={`${score} de 100`}>
      <span>{score}</span>
      <span className="score-pill__bar" aria-hidden="true">
        <span style={{ width: `${score}%` }} />
      </span>
    </span>
  );
}

export function StatusTrack({ status }: { status: ProjectStatus }) {
  const index = PROJECT_STATUSES.findIndex((s) => s.value === status);
  return (
    <ol className="status-track" aria-label={`Estado: ${labelOf(PROJECT_STATUSES, status)}`}>
      {PROJECT_STATUSES.map((s, i) => (
        <li key={s.value} className="status-track__step" data-done={i < index} data-current={i === index} aria-current={i === index ? "step" : undefined}>
          <span className="status-track__label">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-2xl px-6 py-14 text-center ring-1 ring-line-strong">
      <svg viewBox="0 0 48 48" className="size-12 text-text-faint" aria-hidden="true">
        <circle cx="10" cy="10" r="2.5" fill="currentColor" />
        <circle cx="38" cy="10" r="2.5" fill="currentColor" />
        <circle cx="10" cy="38" r="2.5" fill="currentColor" />
        <circle cx="38" cy="38" r="2.5" fill="currentColor" />
        <circle cx="24" cy="24" r="5" fill="none" stroke="var(--color-acid)" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
      <h2 className="text-xl">{title}</h2>
      <p className="max-w-md text-text-dim">{body}</p>
      {action}
    </div>
  );
}

const QUADS = [
  { key: "strengths", title: "Fortalezas", dot: "var(--color-acid)" },
  { key: "weaknesses", title: "Debilidades", dot: "#ff9f6b" },
  { key: "opportunities", title: "Oportunidades", dot: "var(--color-volt-text)" },
  { key: "risks", title: "Riesgos", dot: "var(--color-danger)" },
] as const;

/** Reporte de diagnóstico: puntaje, clasificación, criterios, FODA, prioridades y próximos pasos. */
export function DiagnosticReport({ detail, audience }: { detail: ProjectDetail; audience: "owner" | "admin" }) {
  const { evaluation, scores, diagnostic, needs } = detail;

  if (!evaluation || !diagnostic || diagnostic.status !== "completed" || !diagnostic.output) {
    return (
      <EmptyState
        title={diagnostic?.status === "failed" ? "El diagnóstico no pudo generarse" : "Diagnóstico en preparación"}
        body={
          diagnostic?.status === "failed"
            ? "El equipo del HUB fue notificado y lo va a revisar."
            : "Estamos procesando la información del proyecto. Volvé a esta página en unos minutos."
        }
      />
    );
  }

  const out = diagnostic.output;
  const mainNeed = needs.find((n) => n.priority === 1)?.area;

  return (
    <div className="grid gap-5">
      <div className="grid gap-5 lg:grid-cols-[auto_1fr]">
        <div className="card grid justify-items-center gap-3 p-6 lg:w-72">
          <div className="report-score" style={{ "--value": evaluation.totalScore } as React.CSSProperties}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <linearGradient id="score-gradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8a3dff" />
                  <stop offset="100%" stopColor="#c5ff3b" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="52" className="report-score__track" pathLength={100} />
              <circle cx="60" cy="60" r="52" className="report-score__fill" pathLength={100} />
            </svg>
            <div className="report-score__value">
              <span className="font-display text-6xl leading-none">{evaluation.totalScore}</span>
              <span className="index-label mt-1">de 100</span>
            </div>
          </div>
          <p className="text-center text-xl text-acid">{evaluation.classificationLabel}</p>
          {mainNeed ? (
            <p className="text-center text-sm text-text-dim">
              Necesidad principal: <span className="text-text">{labelOf(NEED_AREAS, mainNeed)}</span>
            </p>
          ) : null}
        </div>

        <div className="card p-6">
          <h3 className="index-label mb-3">Resumen</h3>
          <p className="text-lg leading-relaxed">{out.summary}</p>
          <h3 className="index-label mt-7 mb-4">Evaluación por criterio</h3>
          <ul className="grid gap-x-8 gap-y-3.5 md:grid-cols-2">
            {scores.map((s, i) => (
              <li key={s.criterionKey} className="grid gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-[0.9375rem]">
                  <span>{s.criterionName}</span>
                  <span className="tabular-nums text-text-dim">
                    {Number(s.score).toLocaleString("es-AR")}/{s.maxScore}
                  </span>
                </div>
                <div className="criteria-bar" role="img" aria-label={`${s.criterionName}: ${s.score} de ${s.maxScore}`}>
                  <span style={{ width: `${(Number(s.score) / s.maxScore) * 100}%`, "--i": i } as React.CSSProperties} />
                </div>
                {audience === "admin" && s.rationale ? <p className="text-sm text-text-faint">{s.rationale}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {QUADS.map((q) => (
          <section key={q.key} className="quad" style={{ "--dot": q.dot } as React.CSSProperties} aria-labelledby={`quad-${q.key}`}>
            <h3 id={`quad-${q.key}`} className="mb-3 text-lg">
              {q.title}
            </h3>
            <ul className="grid gap-2 text-[0.9375rem] text-text-dim">
              {out[q.key].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="quad" style={{ "--dot": "var(--color-acid)" } as React.CSSProperties} aria-labelledby="quad-priorities">
          <h3 id="quad-priorities" className="mb-3 text-lg">
            Prioridades
          </h3>
          <ol className="grid gap-2 text-[0.9375rem]">
            {out.priorities.map((p, i) => (
              <li key={p} className="!pl-0 before:!hidden">
                <span className="index-label mr-2 text-acid">0{i + 1}</span>
                {p}
              </li>
            ))}
          </ol>
        </section>
        <section className="quad bg-acid/[0.05]" style={{ "--dot": "var(--color-acid)" } as React.CSSProperties} aria-labelledby="quad-next">
          <h3 id="quad-next" className="mb-3 text-lg">
            Próximos pasos recomendados
          </h3>
          <ul className="grid gap-2 text-[0.9375rem]">
            {out.nextSteps.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      </div>

      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-warn/[0.07] px-4 py-3 text-sm text-warn ring-1 ring-warn/20">
        <span>{DIAGNOSTIC_DISCLAIMER}</span>
        {audience === "admin" ? (
          <span className="text-text-faint">
            · Proveedor: {diagnostic.provider}
            {diagnostic.model ? ` (${diagnostic.model})` : ""} · {diagnostic.promptVersion}
            {diagnostic.latencyMs ? ` · ${diagnostic.latencyMs} ms` : ""}
            {diagnostic.error ? ` · fallback: ${diagnostic.error.slice(0, 80)}` : ""}
          </span>
        ) : null}
      </p>
    </div>
  );
}

export const dateFormat = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
export const dateTimeFormat = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});
