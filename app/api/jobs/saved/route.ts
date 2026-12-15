import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { jobsEnabled } from "@/lib/flags";
import { rateLimit } from "@/lib/redis";
import { parseJobParam } from "@/lib/jobs/routes";
import { saveJob, unsaveJob } from "@/lib/jobs/saved";

/*
 * POST   { jobId }  save a job for the signed-in user
 * DELETE ?jobId=    remove it
 * Behind JOBS_ENABLED. Only the user's own rows are ever touched.
 */

async function context() {
  if (!jobsEnabled()) return { error: NextResponse.json({}, { status: 404 }) };
  const session = await auth().catch(() => null);
  const uid = session?.user?.id;
  if (!uid)
    return { error: NextResponse.json({ message: "Sign in" }, { status: 401 }) };
  const limit = await rateLimit(`jobs-saved:${uid}`, 60, 60).catch(() => ({
    allowed: true,
  }));
  if (!limit.allowed)
    return {
      error: NextResponse.json({ message: "Too many requests." }, { status: 429 }),
    };
  return { uid };
}

// A job id is a cuid; parseJobParam checks exactly that.
const validJobId = (v: unknown): v is string =>
  typeof v === "string" && parseJobParam(v)?.id === v;

export async function POST(req: NextRequest) {
  const ctx = await context();
  if ("error" in ctx) return ctx.error;
  const body = (await req.json().catch(() => null)) as { jobId?: unknown } | null;
  if (!validJobId(body?.jobId))
    return NextResponse.json({ message: "Invalid job." }, { status: 400 });

  const result = await saveJob(ctx.uid, body.jobId);
  if (result === "not-found")
    return NextResponse.json({ message: "This job is no longer open." }, { status: 404 });
  if (result === "limit")
    return NextResponse.json({ message: "You have saved the maximum number of jobs." }, { status: 409 });
  return NextResponse.json({ saved: true }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const ctx = await context();
  if ("error" in ctx) return ctx.error;
  const jobId = req.nextUrl.searchParams.get("jobId");
  if (!validJobId(jobId))
    return NextResponse.json({ message: "Invalid job." }, { status: 400 });
  await unsaveJob(ctx.uid, jobId);
  return NextResponse.json({ saved: false });
}
