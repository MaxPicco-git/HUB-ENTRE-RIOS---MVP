"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateProjectAction } from "@/app/actions/admin";
import type { Project } from "@/server/db/schema";
import { StepDatos, StepEtapa, StepNegocio, StepObjetivo, StepPropuesta } from "@/components/forms/project/steps";
import { EMPTY_DRAFT, toPayload, type Draft } from "@/components/forms/project/draft";

/** Edición administrativa: reutiliza los mismos pasos (y validaciones) del formulario público. */
export function ProjectEditForm({ project }: { project: Project }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [data, setData] = useState<Draft>({
    ...EMPTY_DRAFT,
    contactName: project.contactName,
    name: project.name,
    locality: project.locality,
    province: project.province,
    contactEmail: project.contactEmail,
    contactPhone: project.contactPhone ?? "",
    socials: project.socials ?? "",
    website: project.website ?? "",
    sector: project.sector,
    stage: project.stage,
    problem: project.problem,
    offering: project.offering,
    valueProposition: project.valueProposition,
    targetCustomer: project.targetCustomer,
    currentSales: project.currentSales ?? "",
    revenueRange: project.revenueRange ?? "",
    customersRange: project.customersRange ?? "",
    teamSize: project.teamSize ?? "",
    resources: project.resources ?? "",
    salesChannels: project.salesChannels,
    challenges: project.challenges ?? "",
    goal: project.goal,
  });
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setData((d) => ({ ...d, [key]: value }));
  const props = { data, set, errors };

  return (
    <form
      className="card grid gap-8 p-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const { needs: _n, mainNeed: _m, needsOther: _o, ...rest } = toPayload(data);
          const result = await updateProjectAction({ ...rest, projectId: project.id });
          if (!result.ok) {
            setErrors(result.errors ?? {});
            setMessage(result.message);
            return;
          }
          router.push(`/admin/proyectos/${project.id}?tab=datos`);
          router.refresh();
        });
      }}
    >
      <p className="text-sm text-text-faint">Los cambios no regeneran el diagnóstico automáticamente. Usá “Regenerar diagnóstico” si cambian datos relevantes.</p>
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-xl">Datos generales</legend>
        <StepDatos {...props} />
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-xl">Etapa</legend>
        <StepEtapa {...props} />
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-xl">Propuesta</legend>
        <StepPropuesta {...props} />
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-xl">Negocio</legend>
        <StepNegocio {...props} />
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-xl">Objetivo</legend>
        <StepObjetivo {...props} />
      </fieldset>
      {message ? (
        <p role="alert" className="text-danger">
          {message}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Link href={`/admin/proyectos/${project.id}?tab=datos`} className="btn btn-ghost">
          Cancelar
        </Link>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
