import "server-only";
import { getDb, schema } from "@/server/db";
import type { AnalyticsEvent } from "@/lib/analytics";

/** Eventos de conversión confirmados por el servidor (no dependen de bloqueadores del navegador). */
export async function recordServerEvent(
  name: AnalyticsEvent,
  data: { userId?: string | null; anonymousId?: string; attribution?: Record<string, string>; props?: Record<string, unknown> } = {},
) {
  try {
    const db = await getDb();
    await db.insert(schema.analyticsEvents).values({
      name,
      userId: data.userId ?? null,
      anonymousId: data.anonymousId ?? null,
      attribution: data.attribution ?? null,
      props: { ...data.props, source: "server" },
      path: null,
    });
  } catch (error) {
    console.error("[events]", error);
  }
}
