import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/server/db";
import { ANALYTICS_EVENTS } from "@/lib/analytics";
import { clientKey, isSameOrigin, rateLimit } from "@/server/security";
import { getCurrentUser } from "@/server/auth/session";

const scalar = z.union([z.string().max(200), z.number(), z.boolean(), z.null()]);

const eventSchema = z.object({
  name: z.enum(ANALYTICS_EVENTS),
  props: z.record(z.string().max(40), scalar).optional(),
  path: z.string().max(300).optional(),
  anonymousId: z.string().max(64).optional(),
  attribution: z.record(z.string().max(40), z.string().max(300)).optional(),
});

export async function POST(request: Request) {
  if (!(await isSameOrigin())) return new NextResponse(null, { status: 403 });
  const limit = rateLimit(`events:${await clientKey()}`, 120, 60_000);
  if (!limit.ok) return new NextResponse(null, { status: 429 });

  const raw = await request.text();
  if (raw.length > 4000) return new NextResponse(null, { status: 413 });

  let parsed;
  try {
    parsed = eventSchema.safeParse(JSON.parse(raw));
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const user = await getCurrentUser();
  const db = await getDb();
  await db.insert(schema.analyticsEvents).values({
    name: parsed.data.name,
    props: parsed.data.props ?? {},
    path: parsed.data.path,
    anonymousId: parsed.data.anonymousId,
    attribution: parsed.data.attribution,
    userId: user?.id ?? null,
  });
  return new NextResponse(null, { status: 204 });
}
