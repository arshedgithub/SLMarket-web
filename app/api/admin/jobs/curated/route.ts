import { NextRequest, NextResponse } from "next/server";
import { adminUserId } from "@/lib/jobs/adminSession";
import { curatedJobSchema } from "@/lib/jobs/curatedSchema";
import { createCuratedJob } from "@/lib/jobs/curated";

// POST: list a curated job (admin only). Body: the curated form fields.
export async function POST(req: NextRequest): Promise<NextResponse> {
  const adminId = await adminUserId();
  if (!adminId)
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const parsed = curatedJobSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return NextResponse.json(
      { message: i.message, field: i.path[0] },
      { status: 400 },
    );
  }
  const res = await createCuratedJob(adminId, parsed.data);
  return res.ok
    ? NextResponse.json({ id: res.id }, { status: 201 })
    : NextResponse.json({ message: res.error }, { status: 400 });
}
