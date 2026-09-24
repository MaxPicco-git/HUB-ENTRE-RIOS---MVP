import type { Metadata } from "next";
import Link from "next/link";
import { dateFormat, EmptyState } from "@/components/platform/ui";
import { LeadStatusSelect, ProfileStatusSelect, VerifiedToggle } from "@/components/admin/network-actions";
import { INTENTS, labelOf, LEAD_STATUSES, SERVICE_AREAS, URGENCY, USER_TYPES } from "@/domain/catalog";
import { requireUser } from "@/server/auth/session";
import { listLeads, listNetworkProfiles } from "@/server/queries/network";

export const metadata: Metadata = { title: "Red y leads" };

const VIEWS = [
  { key: "leads", label: "Leads" },
  { key: "profesionales", label: "Profesionales" },
  { key: "organizaciones", label: "Empresas, inversores e instituciones" },
] as const;

const ORG_LABEL = { company: "Empresa", investor: "Inversor", institution: "Institución" } as const;

const intentLabel = (type: string, value: string) =>
  type === "profesional" ? labelOf(SERVICE_AREAS, value) : labelOf(INTENTS[type as keyof typeof INTENTS] ?? [], value);

export default async function NetworkPage({ searchParams }: { searchParams: Promise<{ vista?: string; tipo?: string; estado?: string }> }) {
  await requireUser(["admin"], "/admin/red");
  const sp = await searchParams;
  const view = VIEWS.some((v) => v.key === sp.vista) ? sp.vista : "leads";

  return (
    <div className="grid gap-6">
      <header className="page-head mb-0">
        <div>
          <p className="index-label mb-3">
            <span className="text-acid">Admin</span> · Captación
          </p>
          <h1 className="page-head__title font-display">Red y leads</h1>
        </div>
      </header>

      <nav aria-label="Vistas" className="flex gap-1 overflow-x-auto border-b border-line">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={`/admin/red?vista=${v.key}`}
            aria-current={view === v.key ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[0.9375rem] ${view === v.key ? "border-acid text-text" : "border-transparent text-text-dim hover:text-text"}`}
          >
            {v.label}
          </Link>
        ))}
      </nav>

      {view === "leads" ? <LeadsView type={sp.tipo} status={sp.estado} /> : null}
      {view === "profesionales" ? <ProfessionalsView /> : null}
      {view === "organizaciones" ? <OrganizationsView /> : null}
    </div>
  );
}

async function LeadsView({ type, status }: { type?: string; status?: string }) {
  const leads = await listLeads({ type, status });
  const filterHref = (key: "tipo" | "estado", value?: string) => {
    const p = new URLSearchParams({ vista: "leads" });
    const t = key === "tipo" ? value : type;
    const s = key === "estado" ? value : status;
    if (t) p.set("tipo", t);
    if (s) p.set("estado", s);
    return `/admin/red?${p.toString()}`;
  };

  return (
    <section className="grid gap-4" aria-label="Leads">
      <div className="flex flex-wrap gap-2">
        <Link href={filterHref("tipo")} className="chip" data-checked={!type}>
          Todos
        </Link>
        {USER_TYPES.map((t) => (
          <Link key={t.value} href={filterHref("tipo", t.value)} className="chip" data-checked={type === t.value}>
            {t.label.replace(/^(Tengo un|Soy) /, "")}
          </Link>
        ))}
        <span className="mx-1 w-px self-stretch bg-line" aria-hidden="true" />
        {LEAD_STATUSES.map((s) => (
          <Link key={s.value} href={filterHref("estado", status === s.value ? undefined : s.value)} className="chip" data-checked={status === s.value}>
            {s.label}
          </Link>
        ))}
      </div>
      <p className="text-sm text-text-dim">
        Los leads <strong className="font-normal text-text">parciales</strong> completaron solo la primera etapa del formulario: son candidatos a recontacto.
      </p>
      {leads.length === 0 ? (
        <EmptyState title="Sin leads para estos filtros" body="Cuando alguien complete la segmentación, aparece acá." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="sr-only">Leads</caption>
            <thead>
              <tr>
                <th scope="col">Score</th>
                <th scope="col">Nombre</th>
                <th scope="col">Perfil</th>
                <th scope="col">Organización</th>
                <th scope="col">Intención</th>
                <th scope="col">Urgencia</th>
                <th scope="col">Origen</th>
                <th scope="col">Estado</th>
                <th scope="col">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td className="tabular-nums">
                    <span className={l.score >= 70 ? "text-acid" : l.score >= 50 ? "text-text" : "text-text-dim"}>{l.score}</span>
                  </td>
                  <td className="min-w-[12rem]">
                    <span className="block">{l.name ?? "—"}</span>
                    <span className="block text-sm text-text-faint">{l.email}</span>
                  </td>
                  <td className="whitespace-nowrap text-text-dim">{labelOf(USER_TYPES, l.type).replace(/^(Tengo un|Soy) /, "")}</td>
                  <td className="text-text-dim">
                    {l.projectId ? (
                      <Link href={`/admin/proyectos/${l.projectId}`} className="text-acid underline-offset-4 hover:underline">
                        {l.organizationName}
                      </Link>
                    ) : (
                      (l.organizationName ?? "—")
                    )}
                  </td>
                  <td className="min-w-[12rem] text-sm text-text-dim">{l.intents.map((i) => intentLabel(l.type, i)).join(", ") || "—"}</td>
                  <td className="whitespace-nowrap text-sm text-text-dim">{l.urgency ? labelOf(URGENCY, l.urgency) : "—"}</td>
                  <td className="whitespace-nowrap text-sm text-text-dim">{l.attribution?.utm_source ?? l.attribution?.referrer ?? "directo"}</td>
                  <td>
                    <LeadStatusSelect leadId={l.id} status={l.status} />
                  </td>
                  <td className="whitespace-nowrap text-sm text-text-faint">{dateFormat.format(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

async function ProfessionalsView() {
  const { professionals } = await listNetworkProfiles();
  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption className="sr-only">Profesionales</caption>
        <thead>
          <tr>
            <th scope="col">Profesional</th>
            <th scope="col">Especialidades</th>
            <th scope="col">Localidad</th>
            <th scope="col">Experiencia</th>
            <th scope="col">Verificado</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {professionals.map((p) => (
            <tr key={p.id}>
              <td className="min-w-[14rem]">
                <span className="block">{p.name}</span>
                <span className="block text-sm text-text-faint">{p.headline ?? p.email}</span>
              </td>
              <td className="text-sm text-text-dim">{p.areas.map((a) => labelOf(SERVICE_AREAS, a)).join(", ")}</td>
              <td className="whitespace-nowrap text-text-dim">{p.locality ?? "—"}</td>
              <td className="whitespace-nowrap text-text-dim">{p.experienceYears ? `${p.experienceYears} años` : "—"}</td>
              <td>
                <VerifiedToggle id={p.id} verified={p.verified} />
              </td>
              <td>
                <ProfileStatusSelect kind="professional" id={p.id} status={p.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function OrganizationsView() {
  const { organizations } = await listNetworkProfiles();
  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption className="sr-only">Organizaciones</caption>
        <thead>
          <tr>
            <th scope="col">Organización</th>
            <th scope="col">Tipo</th>
            <th scope="col">Contacto</th>
            <th scope="col">Localidad</th>
            <th scope="col">Descripción</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {organizations.map((o) => (
            <tr key={o.id}>
              <td className="min-w-[12rem]">{o.name}</td>
              <td className="whitespace-nowrap text-text-dim">{ORG_LABEL[o.type]}</td>
              <td className="min-w-[10rem] text-sm text-text-dim">
                {o.contactName}
                {o.email ? <span className="block text-text-faint">{o.email}</span> : null}
              </td>
              <td className="whitespace-nowrap text-text-dim">{o.locality ?? "—"}</td>
              <td className="min-w-[16rem] text-sm text-text-dim">{o.description ?? "—"}</td>
              <td>
                <ProfileStatusSelect kind="organization" id={o.id} status={o.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
