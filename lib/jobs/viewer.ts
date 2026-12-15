import { cache } from "react";
import { auth } from "@/auth";
import { getSavedJobIds } from "./saved";

/*
 * Who is looking at a jobs page, read once per request. Only the id and a
 * display name: nothing else about the user reaches the page.
 */
export const getViewer = cache(async () => {
  const session = await auth().catch(() => null);
  const u = session?.user;
  if (!u?.id) return null;
  return { id: u.id, name: u.name?.trim() || u.email?.split("@")[0] || "" };
});

// Saved state for a list of job cards (empty when signed out).
export async function viewerSavedIds(jobIds: readonly string[]) {
  const viewer = await getViewer();
  return getSavedJobIds(viewer?.id, jobIds);
}
