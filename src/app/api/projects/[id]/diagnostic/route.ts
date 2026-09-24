import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";

/** Estado del diagnóstico más reciente. Solo para el dueño del proyecto o administradores. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = await getDb();
  const [project] = await db
    .select({ ownerId: schema.projects.ownerId, score: schema.projects.score, classification: schema.projects.classification })
    .from(schema.projects)
    .where(eq(schema.projects.id, id))
    .limit(1);
  if (!project || (user.role !== "admin" && project.ownerId !== user.id)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const [diagnostic] = await db
    .select({ status: schema.aiDiagnostics.status })
    .from(schema.aiDiagnostics)
    .where(and(eq(schema.aiDiagnostics.projectId, id)))
    .orderBy(desc(schema.aiDiagnostics.createdAt))
    .limit(1);

  let classification: string | undefined;
  if (project.classification) {
    const [band] = await db.select({ label: schema.scoringBands.label }).from(schema.scoringBands).where(eq(schema.scoringBands.key, project.classification));
    classification = band?.label;
  }

  return NextResponse.json(
    { status: diagnostic?.status ?? "none", score: project.score ?? undefined, classification },
    { headers: { "cache-control": "no-store" } },
  );
}
