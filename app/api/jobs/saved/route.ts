import { NextRequest, NextResponse } from "next/server";
import { jobsEnabled } from "@/lib/flags";
import { canUseCandidateArea, type Actor } from "@/lib/jobs/access";
import { getActor } from "@/lib/jobs/viewer";
import { rateLimit } from "@/lib/redis";
import { parseJobParam } from "@/lib/jobs/routes";
import { saveJob, unsaveJob } from "@/lib/jobs/saved";

/*
 * POST   { jobId }  save a job for the signed-in user
 * DELETE ?jobId=    remove it
 * Behind JOBS_ENABLED. Only the user's own rows are ever touched.
 */

type Ctx =
  | { error: NextResponse; actor?: undefined }
  | { error?: undefined; actor: NonNullable<Actor> };

async function context(): Promise<Ctx> {
  if (!jobsEnabled()) return { error: NextResponse.json({}, { status: 404 }) };
  const actor = await getActor();
  if (!actor || !canUseCandidateArea(actor))
    return {
      error: NextResponse.json({ message: "Sign in" }, { status: 401 }),
    };
  const limit = await rateLimit(`jobs-saved:${actor.userId}`, 60, 60).catch(
    () => ({
      allowed: true,
    }),
  );
  if (!limit.allowed)
    return {
      error: NextResponse.json(
        { message: "Too many requests." },
        { status: 429 },
      ),
    };
  return { actor };
}

// A job id is a cuid; parseJobParam checks exactly that.
const validJobId = (v: unknown): v is string =>
  typeof v === "string" && parseJobParam(v)?.id === v;

export async function POST(req: NextRequest): Promise<NextResponse> {
  const ctx = await context();
  if (ctx.error) return ctx.error;
  const body = (await req.json().catch(() => null)) as {
    jobId?: unknown;
  } | null;
  if (!validJobId(body?.jobId))
    return NextResponse.json({ message: "Invalid job." }, { status: 400 });

  const result = await saveJob(ctx.actor, body.jobId);
  if (result === "forbidden")
    return NextResponse.json({ message: "Sign in" }, { status: 401 });
  if (result === "not-found")
    return NextResponse.json(
      { message: "This job is no longer open." },
      { status: 404 },
    );
  if (result === "limit")
    return NextResponse.json(
      { message: "You have saved the maximum number of jobs." },
      { status: 409 },
    );
  return NextResponse.json({ saved: true }, { status: 201 });
}

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  const ctx = await context();
  if (ctx.error) return ctx.error;
  const jobId = req.nextUrl.searchParams.get("jobId");
  if (!validJobId(jobId))
    return NextResponse.json({ message: "Invalid job." }, { status: 400 });
  await unsaveJob(ctx.actor, jobId);
  return NextResponse.json({ saved: false });
}
