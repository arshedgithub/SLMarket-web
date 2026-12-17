import { NextRequest, NextResponse } from "next/server";
import { jobsEnabled } from "@/lib/flags";
import { getActor } from "@/lib/jobs/viewer";
import { rateLimit } from "@/lib/redis";
import { removalRequestSchema } from "@/lib/jobs/curatedSchema";
import { createRemovalRequest } from "@/lib/jobs/curated";
import { parseJobParam } from "@/lib/jobs/routes";

/*
 * POST { jobId, reason, details?, contactEmail? }
 * "Request removal" on any job page. No account needed (rate limited per
 * IP); the team handles it in /admin/jobs/removals, target 24 hours.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!jobsEnabled()) return NextResponse.json({}, { status: 404 });
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = await rateLimit(`jobs-removal:${ip}`, 5, 3600).catch(() => ({
    allowed: true,
  }));
  if (!limit.allowed)
    return NextResponse.json(
      { message: "Too many requests. Try again later." },
      { status: 429 },
    );

  const body = (await req.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const jobId = typeof body?.jobId === "string" ? body.jobId : "";
  if (parseJobParam(jobId)?.id !== jobId)
    return NextResponse.json({ message: "Job not found." }, { status: 404 });
  const parsed = removalRequestSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { message: parsed.error.issues[0].message },
      { status: 400 },
    );

  const actor = await getActor();
  const res = await createRemovalRequest(
    jobId,
    {
      reason: parsed.data.reason,
      details: parsed.data.details,
      contactEmail: parsed.data.contactEmail ?? null,
    },
    actor?.userId ?? null,
  );
  return res.ok
    ? NextResponse.json({ ok: true }, { status: 201 })
    : NextResponse.json({ message: res.error }, { status: res.status });
}
