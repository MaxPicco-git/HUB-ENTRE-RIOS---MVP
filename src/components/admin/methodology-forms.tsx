"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateBandAction, updateCriterionAction, type AdminResult } from "@/app/actions/admin";

type Criterion = { id: string; key: string; name: string; description: string; guidance: string; weight: number; maxScore: number; active: boolean };

function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<AdminResult>();
  const save = (fn: () => Promise<AdminResult>) =>
    start(async () => {
      const r = await fn();
      setResult(r);
      if (r.ok) router.refresh();
    });
  return { pending, result, save };
}

export function CriterionForm({ criterion, index }: { criterion: Criterion; index: number }) {
  const [c, setC] = useState(criterion);
  const { pending, result, save } = useSave();
  const dirty = JSON.stringify(c) !== JSON.stringify(criterion);
  const errors = result && !result.ok ? (result.errors ?? {}) : {};

  return (
    <form
      className={`card grid gap-3 p-5 ${c.active ? "" : "opacity-60"}`}
      onSubmit={(e) => {
        e.preventDefault();
        save(() => updateCriterionAction({ ...c, guidance: c.guidance || undefined }));
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="index-label">
          {String(index).padStart(2, "0")} · {c.key}
        </span>
        <label className="flex items-center gap-2 text-sm text-text-dim">
          <input type="checkbox" checked={c.active} onChange={(e) => setC({ ...c, active: e.target.checked })} className="size-4 accent-[var(--color-acid)]" />
          Activo
        </label>
      </div>
      <label className="grid gap-1">
        <span className="sr-only">Nombre</span>
        <input className="input !min-h-10 !py-2 text-lg" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} aria-invalid={errors.name ? true : undefined} />
      </label>
      <label className="grid gap-1">
        <span className="text-sm text-text-faint">Descripción</span>
        <textarea className="input !min-h-16" rows={2} value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} />
      </label>
      <label className="grid gap-1">
        <span className="text-sm text-text-faint">Guía para el evaluador (la IA la recibe)</span>
        <textarea className="input !min-h-16" rows={2} value={c.guidance} onChange={(e) => setC({ ...c, guidance: e.target.value })} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1">
          <span className="text-sm text-text-faint">Peso</span>
          <input type="number" step="0.25" min={0} max={10} className="input !min-h-10 !py-2" value={c.weight} onChange={(e) => setC({ ...c, weight: Number(e.target.value) })} />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-text-faint">Puntaje máximo</span>
          <input type="number" min={1} max={100} className="input !min-h-10 !py-2" value={c.maxScore} onChange={(e) => setC({ ...c, maxScore: Number(e.target.value) })} />
        </label>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span role="status" className={`text-sm ${result?.ok ? "text-acid" : "text-danger"}`}>
          {result ? (result.ok ? result.message : result.message) : ""}
        </span>
        <button type="submit" className="btn btn-ghost btn-sm" disabled={!dirty || pending}>
          {pending ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}

export function BandForm({ band }: { band: { key: string; label: string; minScore: number; maxScore: number } }) {
  const [b, setB] = useState(band);
  const { pending, result, save } = useSave();
  const dirty = JSON.stringify(b) !== JSON.stringify(band);
  return (
    <form
      className="card grid gap-3 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        save(() => updateBandAction(b));
      }}
    >
      <input className="input !min-h-10 !py-2 text-lg" aria-label="Nombre de la banda" value={b.label} onChange={(e) => setB({ ...b, label: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1">
          <span className="text-sm text-text-faint">Desde</span>
          <input type="number" min={0} max={100} className="input !min-h-10 !py-2" value={b.minScore} onChange={(e) => setB({ ...b, minScore: Number(e.target.value) })} />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-text-faint">Hasta</span>
          <input type="number" min={0} max={100} className="input !min-h-10 !py-2" value={b.maxScore} onChange={(e) => setB({ ...b, maxScore: Number(e.target.value) })} />
        </label>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span role="status" className={`text-sm ${result?.ok ? "text-acid" : "text-danger"}`}>
          {result?.message ?? ""}
        </span>
        <button type="submit" className="btn btn-ghost btn-sm" disabled={!dirty || pending}>
          Guardar
        </button>
      </div>
    </form>
  );
}
