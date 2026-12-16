import { NextRequest, NextResponse } from "next/server";
import { jobsEnabled } from "@/lib/flags";
import { getActor } from "@/lib/jobs/viewer";
import { rateLimit } from "@/lib/redis";
import { claimRequestSchema } from "@/lib/jobs/curatedSchema";
import { createClaimRequest } from "@/lib/jobs/curated";
import { parseJobParam } from "@/lib/jobs/routes";

/*
 * POST { jobId, businessProfileId? | businessEmail?, message? }
 * "Are you the employer? Claim this job" on a curated listing. Signed in
 * only; the team reviews it in /admin/jobs/claims.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!jobsEnabled()) return NextResponse.json({}, { status: 404 });
  const actor = await getActor();
  if (!actor)
    return NextResponse.json(
      { message: "Sign in to claim this job." },
      { status: 401 },
    );
  const limit = await rateLimit(`jobs-claim:${actor.userId}`, 5, 3600).catch(
    () => ({ allowed: true }),
  );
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
  const parsed = claimRequestSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { message: parsed.error.issues[0].message },
      { status: 400 },
    );

  const res = await createClaimRequest(actor.userId, jobId, parsed.data);
  return res.ok
    ? NextResponse.json({ ok: true }, { status: 201 })
    : NextResponse.json({ message: res.error }, { status: res.status });
}
