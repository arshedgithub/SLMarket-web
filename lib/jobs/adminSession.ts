import { auth } from "@/auth";

// The signed-in admin's id, or null. Every /api/admin/jobs route starts here.
export async function adminUserId(): Promise<string | null> {
  const session = await auth().catch(() => null);
  return session?.user?.role === "ADMIN" && session.user.id
    ? session.user.id
    : null;
}
