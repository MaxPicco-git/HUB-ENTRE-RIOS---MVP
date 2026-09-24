/**
 * Seed: metodología, taxonomía, administrador y datos de demostración.
 *   npm run db:seed              → todo (demo solo si la base no tiene proyectos)
 *   npm run db:seed -- --no-demo → solo configuración + admin (producción)
 */
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { hashPassword } from "@/server/auth/password";
import { runDiagnostic } from "@/server/diagnostics/service";
import { scoreLead } from "@/domain/lead-score";
import { SERVICE_AREAS } from "@/domain/catalog";
import { BANDS, CRITERIA } from "./methodology";
import { DEMO_NETWORK_LEADS, DEMO_OPPORTUNITIES, DEMO_ORGANIZATIONS, DEMO_PARTIAL_LEADS, DEMO_PROFESSIONALS, DEMO_PROJECTS } from "./demo-data";

const withDemo = !process.argv.includes("--no-demo");
const daysAgo = (d: number, hours = 10) => new Date(Date.now() - d * 86_400_000 + hours * 3_600_000 * 0.1);
const STATUS_PATH = ["nuevo", "analizado", "en-diagnostico", "derivado", "en-acompanamiento", "finalizado"] as const;

async function main() {
  const db = await getDb();

  // 1. Taxonomía
  for (const [i, area] of SERVICE_AREAS.entries()) {
    await db
      .insert(schema.serviceAreas)
      .values({ slug: area.value, label: area.label, asNeed: area.need, asProfessional: area.pro, sortOrder: i })
      .onConflictDoUpdate({ target: schema.serviceAreas.slug, set: { label: area.label, asNeed: area.need, asProfessional: area.pro, sortOrder: i } });
  }

  // 2. Metodología (no pisa ediciones hechas desde el admin)
  for (const [i, c] of CRITERIA.entries()) {
    await db.insert(schema.evaluationCriteria).values({ ...c, sortOrder: i }).onConflictDoNothing({ target: schema.evaluationCriteria.key });
  }
  for (const b of BANDS) {
    await db.insert(schema.scoringBands).values(b).onConflictDoNothing({ target: schema.scoringBands.key });
  }
  console.log("✓ Taxonomía y metodología");

  // 3. Administrador
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@hub-entrerios.test").toLowerCase();
  let adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    if (process.env.NODE_ENV === "production") throw new Error("Definí ADMIN_PASSWORD para crear el administrador en producción.");
    adminPassword = "HubEntreRios-2026";
  }
  const [existingAdmin] = await db.select({ id: schema.users.id }).from(schema.users).where(sql`lower(${schema.users.email}) = ${adminEmail}`);
  let adminId = existingAdmin?.id;
  if (!adminId) {
    const [admin] = await db
      .insert(schema.users)
      .values({ email: adminEmail, name: "Equipo HUB", role: "admin", passwordHash: await hashPassword(adminPassword) })
      .returning({ id: schema.users.id });
    adminId = admin!.id;
    console.log(`✓ Administrador: ${adminEmail}${process.env.ADMIN_PASSWORD ? "" : ` / ${adminPassword}  (cambiala antes de publicar)`}`);
  }

  if (!withDemo) return;
  const [{ count }] = (await db.select({ count: sql<number>`count(*)::int` }).from(schema.projects)) as [{ count: number }];
  if (count > 0) {
    console.log("• La base ya tiene proyectos: se omiten los datos demo.");
    return;
  }

  // 4. Red de profesionales
  const proIds = new Map<string, string>();
  for (const [i, p] of DEMO_PROFESSIONALS.entries()) {
    const [profile] = await db
      .insert(schema.professionalProfiles)
      .values({
        name: p.name,
        headline: p.headline,
        specialty: p.specialty,
        locality: p.locality,
        experienceYears: p.years,
        services: p.services,
        sectors: [...p.sectors],
        email: `${p.name.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(/ /g, ".")}@demo.hub-entrerios.test`,
        description: p.description,
        status: "aprobado",
        verified: i % 3 === 0,
        createdAt: daysAgo(60 - i),
      })
      .returning({ id: schema.professionalProfiles.id });
    await db.insert(schema.professionalAreas).values(p.areas.map((area) => ({ profileId: profile!.id, area })));
    for (const area of p.areas) if (!proIds.has(area)) proIds.set(area, profile!.id);
  }

  // 5. Organizaciones y oportunidades
  const orgIds = new Map<string, string>();
  for (const o of DEMO_ORGANIZATIONS) {
    const [org] = await db
      .insert(schema.organizations)
      .values({ ...o, capabilities: [...o.capabilities], interests: [...o.interests], status: "aprobado", email: null })
      .returning({ id: schema.organizations.id });
    orgIds.set(o.name, org!.id);
  }
  for (const op of DEMO_OPPORTUNITIES) {
    await db.insert(schema.opportunities).values({
      type: op.type,
      title: op.title,
      providerName: op.providerName,
      organizationId: orgIds.get(op.providerName) ?? null,
      summary: op.summary,
      closesAt: new Date(Date.now() + op.days * 86_400_000),
      stages: [...op.stages],
      sectors: [...op.sectors],
      areas: [...op.areas],
      published: true,
    });
  }

  // 6. Etiquetas
  const tagIds = new Map<string, string>();
  const allTags = [...new Set(DEMO_PROJECTS.flatMap((p) => p.tags ?? []))];
  for (const name of allTags) {
    const [tag] = await db.insert(schema.tags).values({ name }).returning({ id: schema.tags.id });
    tagIds.set(name, tag!.id);
  }

  // 7. Proyectos
  const demoPassword = await hashPassword("Emprendedor-2026");
  for (const p of DEMO_PROJECTS) {
    const created = daysAgo(p.daysAgo);
    const [user] = await db
      .insert(schema.users)
      .values({ email: p.email, name: p.contactName, phone: p.phone, role: "entrepreneur", passwordHash: demoPassword, createdAt: created })
      .returning({ id: schema.users.id });

    const { score, breakdown } = scoreLead({
      type: "proyecto",
      urgency: p.urgency,
      stage: p.stage,
      intents: p.intents,
      fields: [p.phone, p.website, p.socials, p.currentSales, p.resources, p.challenges],
    });
    const [lead] = await db
      .insert(schema.leads)
      .values({
        type: "proyecto",
        status: "convertido",
        name: p.contactName,
        email: p.email,
        phone: p.phone,
        organizationName: p.name,
        locality: p.locality,
        intents: p.intents,
        urgency: p.urgency,
        stage: p.stage,
        score,
        scoreBreakdown: breakdown,
        attribution: { utm_source: p.source, landing: "/" },
        consentAt: created,
        userId: user!.id,
        createdAt: created,
      })
      .returning({ id: schema.leads.id });

    const [project] = await db
      .insert(schema.projects)
      .values({
        ownerId: user!.id,
        leadId: lead!.id,
        name: p.name,
        contactName: p.contactName,
        contactEmail: p.email,
        contactPhone: p.phone,
        locality: p.locality,
        province: "Entre Ríos",
        sector: p.sector,
        website: p.website ? `https://${p.website}` : null,
        socials: p.socials ?? null,
        stage: p.stage,
        problem: p.problem,
        offering: p.offering,
        valueProposition: p.valueProposition,
        targetCustomer: p.targetCustomer,
        currentSales: p.currentSales ?? null,
        revenueRange: p.revenueRange,
        customersRange: p.customersRange,
        teamSize: p.teamSize,
        resources: p.resources ?? null,
        salesChannels: p.salesChannels,
        challenges: p.challenges,
        goal: p.goal,
        mainNeed: p.mainNeed,
        submittedAt: created,
        createdAt: created,
      })
      .returning({ id: schema.projects.id });
    const projectId = project!.id;
    await db.update(schema.leads).set({ projectId }).where(eq(schema.leads.id, lead!.id));

    await db
      .insert(schema.projectNeeds)
      .values(p.needs.map((area) => ({ projectId, area, priority: area === p.mainNeed ? 1 : 2 })));
    await db.insert(schema.projectStatusHistory).values({ projectId, toStatus: "nuevo", changedById: user!.id, note: "Proyecto presentado.", createdAt: created });

    if (p.status !== "nuevo") {
      await runDiagnostic(projectId);
      const target = STATUS_PATH.indexOf(p.status);
      for (let i = 2; i <= target; i++) {
        await db.update(schema.projects).set({ status: STATUS_PATH[i] }).where(eq(schema.projects.id, projectId));
        await db.insert(schema.projectStatusHistory).values({
          projectId,
          fromStatus: STATUS_PATH[i - 1],
          toStatus: STATUS_PATH[i]!,
          changedById: adminId,
          createdAt: daysAgo(Math.max(p.daysAgo - i * 3, 0)),
        });
      }
    }

    for (const [i, body] of (p.notes ?? []).entries()) {
      await db.insert(schema.projectNotes).values({ projectId, authorId: adminId, body, createdAt: daysAgo(Math.max(p.daysAgo - 2 - i * 4, 0)) });
    }
    for (const t of p.tags ?? []) await db.insert(schema.projectTags).values({ projectId, tagId: tagIds.get(t)! });

    if (["derivado", "en-acompanamiento", "finalizado"].includes(p.status)) {
      const proId = proIds.get(p.mainNeed === "financiamiento" ? "finanzas" : p.mainNeed === "infraestructura" ? "consultoria" : p.mainNeed);
      if (proId) {
        await db.insert(schema.professionalAssignments).values({
          projectId,
          professionalId: proId,
          area: p.mainNeed,
          status: p.status === "finalizado" ? "finalizado" : p.status === "en-acompanamiento" ? "activo" : "propuesto",
          assignedById: adminId,
          note: "Derivación por necesidad principal.",
        });
      }
    }
  }
  console.log(`✓ ${DEMO_PROJECTS.length} proyectos demo con diagnóstico`);

  // 8. Leads de red y parciales
  for (const l of DEMO_NETWORK_LEADS) {
    const created = daysAgo(l.daysAgo);
    const { score, breakdown } = scoreLead({ type: l.type, urgency: l.urgency, intents: [...l.intents], fields: [l.organizationName, l.message, l.phone] });
    const [lead] = await db
      .insert(schema.leads)
      .values({ ...l, intents: [...l.intents], status: "nuevo", score, scoreBreakdown: breakdown, attribution: { utm_source: l.source }, consentAt: created, createdAt: created })
      .returning({ id: schema.leads.id });
    if (l.type === "profesional") {
      const [profile] = await db
        .insert(schema.professionalProfiles)
        .values({ leadId: lead!.id, name: l.name, headline: l.organizationName, specialty: l.intents[0]!, locality: l.locality, email: l.email, phone: l.phone, description: l.message, createdAt: created })
        .returning({ id: schema.professionalProfiles.id });
      await db.insert(schema.professionalAreas).values(l.intents.map((area) => ({ profileId: profile!.id, area })));
    } else {
      await db.insert(schema.organizations).values({
        type: l.type === "empresa" ? "company" : l.type === "inversor" ? "investor" : "institution",
        leadId: lead!.id,
        name: l.organizationName,
        contactName: l.name,
        email: l.email,
        phone: l.phone,
        locality: l.locality,
        description: l.message,
        interests: [...l.intents],
        createdAt: created,
      });
    }
  }
  for (const l of DEMO_PARTIAL_LEADS) {
    const { score, breakdown } = scoreLead({ type: "proyecto", fields: [l.name, l.email, l.phone, l.organizationName, l.locality] });
    await db.insert(schema.leads).values({ ...l, type: "proyecto", status: "parcial", score, scoreBreakdown: breakdown, attribution: { utm_source: l.source }, createdAt: daysAgo(l.daysAgo) });
  }

  // 9. Eventos de embudo (últimos 30 días) para que el tablero muestre conversión
  const funnel: [string, number][] = [
    ["page_view", 1840],
    ["cta_click", 412],
    ["user_type_selected", 268],
    ["form_started", 131],
    ["form_abandoned", 58],
    ["project_submitted", DEMO_PROJECTS.length],
    ["registration_completed", DEMO_PROJECTS.length + DEMO_NETWORK_LEADS.length],
  ];
  const sources = ["instagram", "meta_ads", "google", "linkedin", "referido", "tiktok"];
  const rows = funnel.flatMap(([name, n]) =>
    Array.from({ length: n }, (_, i) => ({
      name,
      anonymousId: `demo-${i % 900}`,
      path: name === "page_view" ? "/" : "/presentar-proyecto",
      props: {},
      attribution: { utm_source: sources[i % sources.length]! },
      createdAt: daysAgo((i * 7) % 30, i % 24),
    })),
  );
  for (let i = 0; i < rows.length; i += 500) await db.insert(schema.analyticsEvents).values(rows.slice(i, i + 500));
  console.log("✓ Red, leads y eventos demo");
  console.log("\nAcceso demo emprendedor: lucia.benitez@demo.hub-entrerios.test / Emprendedor-2026");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
