"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  addNoteAction,
  addTagAction,
  assignProfessionalAction,
  changeStatusAction,
  removeTagAction,
  rerunDiagnosticAction,
  updateAssignmentStatusAction,
  type AdminResult,
} from "@/app/actions/admin";
import { ASSIGNMENT_STATUSES, labelOf, NEED_AREAS, NEED_TO_PRO_AREAS, PROJECT_STATUSES, SERVICE_AREAS, type ServiceArea } from "@/domain/catalog";

/** Ejecuta una acción de servidor con estado pendiente y feedback accesible. */
function useAdminAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string }>();
  const run = (action: (input: unknown) => Promise<AdminResult>, input: unknown, onOk?: () => void) =>
    start(async () => {
      const result = await action(input);
      setFeedback(result.ok ? (result.message ? { ok: true, text: result.message } : undefined) : { ok: false, text: result.message });
      if (result.ok) {
        onOk?.();
        router.refresh();
      }
    });
  const message = feedback ? (
    <p role="status" className={`text-sm ${feedback.ok ? "text-acid" : "text-danger"}`}>
      {feedback.text}
    </p>
  ) : null;
  return { run, pending, message };
}

export function StatusControl({ projectId, status }: { projectId: string; status: string }) {
  const { run, pending, message } = useAdminAction();
  const [value, setValue] = useState(status);
  const [note, setNote] = useState("");
  const changed = value !== status;
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(changeStatusAction, { projectId, status: value, note: note || undefined }, () => setNote(""));
      }}
    >
      <label className="grid gap-1.5">
        <span className="index-label">Estado</span>
        <select className="input !min-h-11" value={value} onChange={(e) => setValue(e.target.value)}>
          {PROJECT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      {changed ? (
        <>
          <input className="input !min-h-11" placeholder="Motivo del cambio (opcional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
            {pending ? "Guardando…" : `Pasar a ${labelOf(PROJECT_STATUSES, value)}`}
          </button>
        </>
      ) : null}
      {message}
    </form>
  );
}

export function NoteForm({ projectId }: { projectId: string }) {
  const { run, pending, message } = useAdminAction();
  const [body, setBody] = useState("");
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(addNoteAction, { projectId, body }, () => setBody(""));
      }}
    >
      <label htmlFor="note" className="sr-only">
        Nueva observación
      </label>
      <textarea id="note" className="input !min-h-24" placeholder="Agregar una observación interna…" value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
      <div className="flex items-center justify-between gap-3">
        {message ?? <span className="text-xs text-text-faint">Solo visible para el equipo.</span>}
        <button type="submit" className="btn btn-ghost btn-sm" disabled={pending || body.trim().length < 2}>
          {pending ? "Guardando…" : "Agregar"}
        </button>
      </div>
    </form>
  );
}

export function TagEditor({ projectId, tags, suggestions }: { projectId: string; tags: { id: string; name: string }[]; suggestions: string[] }) {
  const { run, pending, message } = useAdminAction();
  const [name, setName] = useState("");
  return (
    <div className="grid gap-3">
      <ul className="flex flex-wrap gap-1.5" aria-label="Etiquetas">
        {tags.length === 0 ? <li className="text-sm text-text-faint">Sin etiquetas</li> : null}
        {tags.map((t) => (
          <li key={t.id} className="badge !pr-1">
            {t.name}
            <button
              type="button"
              className="grid size-5 place-items-center rounded-full hover:bg-white/10"
              aria-label={`Quitar etiqueta ${t.name}`}
              disabled={pending}
              onClick={() => run(removeTagAction, { projectId, tagId: t.id })}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(addTagAction, { projectId, name }, () => setName(""));
        }}
      >
        <label htmlFor="tag" className="sr-only">
          Nueva etiqueta
        </label>
        <input id="tag" list="tag-suggestions" className="input !min-h-10 !py-2" placeholder="Nueva etiqueta" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} />
        <datalist id="tag-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button type="submit" className="btn btn-ghost btn-sm" disabled={pending || name.trim().length < 2}>
          Agregar
        </button>
      </form>
      {message}
    </div>
  );
}

type Professional = { id: string; name: string; headline: string | null; locality: string | null; verified: boolean; areas: string[] };

export function AssignForm({ projectId, professionals, needs }: { projectId: string; professionals: Professional[]; needs: string[] }) {
  const { run, pending, message } = useAdminAction();
  const [area, setArea] = useState(needs[0] ?? "");
  const [professionalId, setProfessionalId] = useState("");
  const [note, setNote] = useState("");
  // Sugeridos primero: los que cubren el área elegida (mismo vocabulario que las necesidades).
  const coveringAreas = new Set<string>([area, ...(NEED_TO_PRO_AREAS[area as ServiceArea] ?? [])]);
  const covers = (p: Professional) => p.areas.some((a) => coveringAreas.has(a));
  const sorted = [...professionals].sort((a, b) => Number(covers(b)) - Number(covers(a)) || Number(b.verified) - Number(a.verified));
  return (
    <form
      className="grid gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        run(assignProfessionalAction, { projectId, professionalId, area: area || undefined, note: note || undefined }, () => {
          setProfessionalId("");
          setNote("");
        });
      }}
    >
      <label className="grid gap-1">
        <span className="index-label">Área</span>
        <select className="input !min-h-10 !py-2" value={area} onChange={(e) => setArea(e.target.value)}>
          {needs.map((n) => (
            <option key={n} value={n}>
              {labelOf(NEED_AREAS, n)} (necesidad)
            </option>
          ))}
          {SERVICE_AREAS.filter((a) => !needs.includes(a.value)).map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        <span className="index-label">Profesional</span>
        <select className="input !min-h-10 !py-2" value={professionalId} onChange={(e) => setProfessionalId(e.target.value)} required>
          <option value="" disabled>
            Elegí un profesional
          </option>
          {sorted.map((p) => (
            <option key={p.id} value={p.id}>
              {covers(p) ? "★ " : ""}
              {p.name} — {p.headline ?? labelOf(SERVICE_AREAS, p.areas[0])}
              {p.locality ? ` (${p.locality})` : ""}
              {p.verified ? " · verificado" : ""}
            </option>
          ))}
        </select>
      </label>
      <input className="input !min-h-10 !py-2" placeholder="Nota para la derivación (opcional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      <button type="submit" className="btn btn-volt btn-sm" disabled={pending || !professionalId}>
        {pending ? "Asignando…" : "Asignar profesional"}
      </button>
      <p className="text-xs text-text-faint">★ cubre el área seleccionada.</p>
      {message}
    </form>
  );
}

export function AssignmentStatus({ assignmentId, status }: { assignmentId: string; status: string }) {
  const { run, pending } = useAdminAction();
  return (
    <select
      aria-label="Estado de la asignación"
      className="input !min-h-8 !w-auto !py-1 !pr-8 text-sm"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => run(updateAssignmentStatusAction, { assignmentId, status: e.target.value })}
    >
      {ASSIGNMENT_STATUSES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}

export function RerunDiagnostic({ projectId }: { projectId: string }) {
  const { run, pending, message } = useAdminAction();
  return (
    <div className="grid justify-items-end gap-1">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={pending}
        onClick={() => {
          if (window.confirm("Se generará una nueva evaluación con la metodología vigente. La anterior queda en el historial. ¿Continuar?")) run(rerunDiagnosticAction, { projectId });
        }}
      >
        {pending ? "Generando…" : "Regenerar diagnóstico"}
      </button>
      {message}
    </div>
  );
}

export function PrintButton() {
  return (
    <button type="button" className="btn btn-primary btn-sm no-print" onClick={() => window.print()}>
      Descargar / imprimir PDF
    </button>
  );
}
