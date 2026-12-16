import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminUserId } from "@/lib/jobs/adminSession";
import { approveClaim, rejectClaim } from "@/lib/jobs/curated";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    businessSlug: z
      .string()
      .trim()
      .min(1, "Give the business profile address."),
  }),
  z.object({
    action: z.literal("reject"),
    note: z.string().trim().max(500).optional(),
  }),
]);

// PATCH { action: "approve", businessSlug } | { action: "reject", note? }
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
  const d = parsed.data;
  const res =
    d.action === "approve"
      ? await approveClaim(adminId, id, d.businessSlug)
      : await rejectClaim(adminId, id, d.note || null);
  return res.ok
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: res.error }, { status: res.status });
}
