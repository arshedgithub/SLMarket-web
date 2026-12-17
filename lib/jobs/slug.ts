import { db } from "@/lib/db";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "job";

// Slugs are unique; the URL carries the id anyway, so a short suffix is
// enough to keep two "Driver" listings apart.
export async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title);
  for (let i = 0; i < 5; i++) {
    const slug =
      i === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 7)}`;
    if (
      !(await db.jobPosting.findUnique({
        where: { slug },
        select: { id: true },
      }))
    )
      return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}
