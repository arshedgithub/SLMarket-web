import { cache } from "react";
import { auth } from "@/auth";
import { getSavedJobIds } from "./saved";
import type { Actor } from "./access";

/*
 * Who is looking at a jobs page, read once per request. Only the id and a
 * display name: nothing else about the user reaches the page.
 */
export const getViewer = cache(async () => {
  const session = await auth().catch(() => null);
  const u = session?.user;
  if (!u?.id) return null;
  return {
    id: u.id,
    name: u.name?.trim() || u.email?.split("@")[0] || "",
    role: (u.role === "ADMIN" ? "ADMIN" : "USER") as "ADMIN" | "USER",
  };
});

// The viewer as an access-control actor (lib/jobs/access.ts).
export async function getActor(): Promise<Actor> {
  const v = await getViewer();
  return v ? { userId: v.id, role: v.role } : null;
}

// Saved state for a list of job cards (empty when signed out).
export async function viewerSavedIds(jobIds: readonly string[]) {
  const viewer = await getViewer();
  return getSavedJobIds(viewer?.id, jobIds);
}
