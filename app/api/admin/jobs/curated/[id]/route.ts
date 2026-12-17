import { NextRequest, NextResponse } from "next/server";
import { adminUserId } from "@/lib/jobs/adminSession";
import { curatedJobSchema } from "@/lib/jobs/curatedSchema";
import { setCuratedStatus, updateCuratedJob } from "@/lib/jobs/curated";

/*
 * PATCH (admin only)
 *   { status: "CLOSED" | "ACTIVE" }   close or reopen
 *   { ...curated form fields }        edit
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const adminId = await adminUserId();
  if (!adminId)
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (
    body &&
    Object.keys(body).length === 1 &&
    (body.status === "CLOSED" || body.status === "ACTIVE")
  ) {
    const res = await setCuratedStatus(adminId, id, body.status);
    return res.ok
      ? NextResponse.json({ id })
      : NextResponse.json({ message: res.error }, { status: 404 });
  }
  const parsed = curatedJobSchema.safeParse(body);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return NextResponse.json(
      { message: i.message, field: i.path[0] },
      { status: 400 },
    );
  }
  const res = await updateCuratedJob(adminId, id, parsed.data);
  return res.ok
    ? NextResponse.json({ id })
    : NextResponse.json({ message: res.error }, { status: 404 });
}
