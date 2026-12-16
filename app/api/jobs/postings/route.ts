import { NextRequest, NextResponse } from "next/server";
import { jobsEnabled } from "@/lib/flags";
import { getActor } from "@/lib/jobs/viewer";
import { rateLimit } from "@/lib/redis";
import { createJobPosting, validatePosting } from "@/lib/jobs/posting";

/*
 * POST { businessProfileId?, ...posting fields }  post a job
 * Signed in. Validated by parseJobPosting (all problems returned at once as
 * `issues`), checked against the poster's fair-use limits, rate limited.
 * 201 { id, slug, status }: status is ACTIVE or PENDING_REVIEW.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!jobsEnabled()) return NextResponse.json({}, { status: 404 });
  const actor = await getActor();
  if (!actor)
    return NextResponse.json(
      { message: "Sign in to post a job." },
      { status: 401 },
    );
  const limit = await rateLimit(`jobs-post:${actor.userId}`, 10, 3600).catch(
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
  if (!body)
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  const parsed = validatePosting(body);
  if (!parsed.ok)
    return NextResponse.json(
      { message: parsed.issues[0].message, issues: parsed.issues },
      { status: 400 },
    );

  const businessProfileId =
    typeof body.businessProfileId === "string" && body.businessProfileId
      ? body.businessProfileId
      : null;
  const res = await createJobPosting(actor, businessProfileId, parsed.data);
  return res.ok
    ? NextResponse.json(
        { id: res.id, slug: res.slug, status: res.status },
        { status: 201 },
      )
    : NextResponse.json(
        { message: res.message, code: res.code },
        { status: res.status },
      );
}
