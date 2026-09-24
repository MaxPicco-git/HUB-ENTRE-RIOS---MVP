"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toggleVerifiedAction, updateLeadStatusAction, updateProfileStatusAction } from "@/app/actions/admin";
import { LEAD_STATUSES } from "@/domain/catalog";

const PROFILE_STATUSES = [
  { value: "pendiente", label: "Pendiente" },
  { value: "aprobado", label: "Aprobado" },
  { value: "pausado", label: "Pausado" },
  { value: "rechazado", label: "Rechazado" },
];

function InlineSelect({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => Promise<unknown> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      aria-label={label}
      className="input !min-h-8 !w-auto !py-1 !pr-8 text-sm"
      defaultValue={value}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        start(async () => {
          await onChange(next);
          router.refresh();
        });
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function LeadStatusSelect({ leadId, status }: { leadId: string; status: string }) {
  return <InlineSelect label="Estado del lead" value={status} options={[...LEAD_STATUSES]} onChange={(s) => updateLeadStatusAction({ leadId, status: s })} />;
}

export function ProfileStatusSelect({ kind, id, status }: { kind: "professional" | "organization"; id: string; status: string }) {
  return <InlineSelect label="Estado del perfil" value={status} options={PROFILE_STATUSES} onChange={(s) => updateProfileStatusAction({ kind, id, status: s })} />;
}

export function VerifiedToggle({ id, verified }: { id: string; verified: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={verified}
      aria-label="Profesional verificado"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await toggleVerifiedAction({ id });
          router.refresh();
        })
      }
      className={`relative h-6 w-11 rounded-full transition-colors ${verified ? "bg-acid" : "bg-ink-700"}`}
    >
      <span className={`absolute top-1 size-4 rounded-full transition-all ${verified ? "left-6 bg-acid-ink" : "left-1 bg-text-dim"}`} />
    </button>
  );
}
