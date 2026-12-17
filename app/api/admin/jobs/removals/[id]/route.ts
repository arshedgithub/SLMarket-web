import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminUserId } from "@/lib/jobs/adminSession";
import { resolveRemoval } from "@/lib/jobs/curated";

const schema = z.object({
  action: z.enum(["remove", "keep"]),
  note: z.string().trim().max(500).optional(),
});

// PATCH { action: "remove" | "keep", note? }
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const adminId = await adminUserId();
  if (!adminId)
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { message: parsed.error.issues[0].message },
      { status: 400 },
    );
  const res = await resolveRemoval(
    adminId,
    id,
    parsed.data.action,
    parsed.data.note || null,
  );
  return res.ok
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: res.error }, { status: res.status });
}
