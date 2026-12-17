import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getActor } from "@/lib/jobs/viewer";
import { moderateJob } from "@/lib/jobs/posting";

const schema = z.object({
  action: z.enum(["approve", "reject", "suspend", "restore"]),
  reason: z.string().trim().max(500).optional(),
});

// PATCH { action, reason? } (admin only; reject and suspend need a reason,
// which the employer sees).
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const actor = await getActor();
  if (actor?.role !== "ADMIN")
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { message: parsed.error.issues[0].message },
      { status: 400 },
    );
  const res = await moderateJob(
    actor,
    id,
    parsed.data.action,
    parsed.data.reason || null,
  );
  return res.ok
    ? NextResponse.json({ status: res.status })
    : NextResponse.json({ message: res.message }, { status: res.status });
}
