import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { BandForm, CriterionForm } from "@/components/admin/methodology-forms";
import { getDb, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { getConfiguredProvider } from "@/server/diagnostics/service";

export const metadata: Metadata = { title: "Metodología" };

export default async function MethodologyPage() {
  await requireUser(["admin"], "/admin/metodologia");
  const db = await getDb();
  const [criteria, bands] = await Promise.all([
    db.select().from(schema.evaluationCriteria).orderBy(asc(schema.evaluationCriteria.sortOrder)),
    db.select().from(schema.scoringBands).orderBy(asc(schema.scoringBands.minScore)),
  ]);
  const provider = getConfiguredProvider();
  const active = criteria.filter((c) => c.active);
  const weightSum = active.reduce((a, c) => a + Number(c.weight), 0);

  return (
    <div className="grid gap-8">
      <header className="page-head mb-0">
        <div>
          <p className="index-label mb-3">
            <span className="text-acid">Admin</span> · Evaluación
          </p>
          <h1 className="page-head__title font-display">Metodología</h1>
        </div>
        <div className="card grid gap-1 px-4 py-3 text-sm">
          <span className="text-text-faint">Proveedor de diagnóstico</span>
          <span className="text-text">
            {provider.id} · {provider.promptVersion}
          </span>
        </div>
      </header>

      <section className="card grid gap-3 p-5 text-[0.9375rem] text-text-dim">
        <p>
          <span className="text-text">Total normalizado a 100:</span> Σ(puntaje ÷ máximo × peso) ÷ Σ(pesos) × 100. Hoy hay {active.length} criterios activos con
          pesos que suman {weightSum.toLocaleString("es-AR")}.
        </p>
        <p>Los cambios aplican a los diagnósticos nuevos. Cada evaluación guarda una copia del criterio con el que se calculó.</p>
      </section>

      <section aria-labelledby="criteria-title" className="grid gap-4">
        <h2 id="criteria-title" className="text-2xl">
          Criterios
        </h2>
        <ul className="grid gap-3 lg:grid-cols-2">
          {criteria.map((c, i) => (
            <li key={c.id}>
              <CriterionForm
                index={i + 1}
                criterion={{ id: c.id, key: c.key, name: c.name, description: c.description, guidance: c.guidance ?? "", weight: Number(c.weight), maxScore: c.maxScore, active: c.active }}
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bands-title" className="grid gap-4">
        <h2 id="bands-title" className="text-2xl">
          Clasificación
        </h2>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {bands.map((b) => (
            <li key={b.key}>
              <BandForm band={{ key: b.key, label: b.label, minScore: b.minScore, maxScore: b.maxScore }} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
