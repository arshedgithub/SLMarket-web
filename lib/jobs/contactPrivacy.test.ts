import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The employer's WhatsApp number and apply email reach the public browser
// only through the /api/jobs/apply redirect. This fails if any other code
// selects or reads them. Admin-only files that edit curated listings are
// and the employer's own post/edit form (behind canEditJob) are the only
// exceptions.
const ALLOWED = new Set([
  "lib/jobs/queries.ts", // getDirectApplyContact only (checked below)
  "lib/jobs/postingSchema.ts",
  "app/api/jobs/apply/[id]/route.ts",
  // Admin only: create and edit curated listings.
  "lib/jobs/curated.ts",
  "lib/jobs/curatedSchema.ts",
  "components/admin/jobs/CuratedForm.tsx",
  "app/[locale]/admin/jobs/curated/[id]/page.tsx",
  // The job's own employer editing their job (canEditJob).
  "lib/jobs/posting.ts",
  "components/jobs/post/value.ts",
  "components/jobs/post/PostJobForm.tsx",
]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

describe("employer contact privacy", () => {
  it("only the apply redirect reads applyWhatsapp and applyEmail", () => {
    const offenders = ["app", "components", "lib"]
      .flatMap(files)
      .map((p) => p.split(path.sep).join("/"))
      .filter((p) => !ALLOWED.has(p))
      .filter((p) => /applyWhatsapp|applyEmail/.test(readFileSync(p, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("queries.ts selects them in getDirectApplyContact only", () => {
    const src = readFileSync("lib/jobs/queries.ts", "utf8");
    const uses = src.match(/applyWhatsapp: true/g) ?? [];
    expect(uses).toHaveLength(1);
    const fn = src.slice(
      src.indexOf("export async function getDirectApplyContact"),
    );
    expect(fn).toContain("applyWhatsapp: true");
  });
});
