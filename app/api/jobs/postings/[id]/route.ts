import { NextRequest, NextResponse } from "next/server";
import { jobsEnabled } from "@/lib/flags";
import { getActor } from "@/lib/jobs/viewer";
import { rateLimit } from "@/lib/redis";
import {
  closeJob,
  extendJob,
  updateJobPosting,
  validatePosting,
} from "@/lib/jobs/posting";

/*
 * PATCH (the job's employer, or an admin)
 *   { action: "close" }     close an open job
 *   { action: "extend", closingDate }  move the closing date; reopens a job
 *                           that ended in the last 7 days
 *   { ...posting fields }   edit (may send it back to review)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  if (!jobsEnabled()) return NextResponse.json({}, { status: 404 });
  const actor = await getActor();
  if (!actor)
    return NextResponse.json({ message: "Sign in." }, { status: 401 });
  const limit = await rateLimit(`jobs-edit:${actor.userId}`, 60, 3600).catch(
    () => ({ allowed: true }),
  );
  if (!limit.allowed)
    return NextResponse.json(
      { message: "Too many requests. Try again later." },
      { status: 429 },
    );

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!body)
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });

  let res;
  if (body.action === "close") res = await closeJob(actor, id);
  else if (body.action === "extend")
    res = await extendJob(actor, id, body.closingDate);
  else {
    const parsed = validatePosting(body);
    if (!parsed.ok)
      return NextResponse.json(
        { message: parsed.issues[0].message, issues: parsed.issues },
        { status: 400 },
      );
    res = await updateJobPosting(actor, id, parsed.data);
  }
  return res.ok
    ? NextResponse.json({ id: res.id, slug: res.slug, status: res.status })
    : NextResponse.json(
        { message: res.message, code: res.code },
        { status: res.status },
      );
}
