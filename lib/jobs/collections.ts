import type { Prisma } from "@prisma/client";
import { startOfSlDay } from "./format";

/*
 * Collections: fixed, shareable lists (the WhatsApp channel posts link to
 * them). Each is a saved filter definition, turned into a query here, so
 * adding one is a data change, not new page code.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export type JobsFilterDef = {
  kind: "jobs";
  postedToday?: true; // published since midnight in Sri Lanka
  walkInWithinDays?: number; // walk-in interview between now and N days
  overseas?: true;
  licensedOnly?: true; // overseas agencies with a licence number
  sort: "newest" | "walkIn" | "closing";
};

export type GovFilterDef = {
  kind: "gov";
  type: "VACANCY" | "EXAM";
  closingWithinDays: number;
};

export type CollectionDef = {
  slug: string;
  titleKey: string; // jobs.collections.<slug>.title
  introKey: string; // jobs.collections.<slug>.intro
  filter: JobsFilterDef | GovFilterDef;
};

const def = (slug: string, filter: CollectionDef["filter"]): CollectionDef => ({
  slug,
  titleKey: `collections.${slug}.title`,
  introKey: `collections.${slug}.intro`,
  filter,
});

export const COLLECTIONS: readonly CollectionDef[] = [
  def("today", { kind: "jobs", postedToday: true, sort: "newest" }),
  def("walk-ins-this-week", {
    kind: "jobs",
    walkInWithinDays: 7,
    sort: "walkIn",
  }),
  def("overseas-licensed", {
    kind: "jobs",
    overseas: true,
    licensedOnly: true,
    sort: "newest",
  }),
  def("government-closing-this-week", {
    kind: "gov",
    type: "VACANCY",
    closingWithinDays: 7,
  }),
];

export const findCollection = (slug: string) =>
  COLLECTIONS.find((c) => c.slug === slug) ?? null;

// The extra conditions for a jobs collection (combined with "live" by the
// query).
export function jobsCollectionWhere(
  f: JobsFilterDef,
  now: Date,
): Prisma.JobPostingWhereInput {
  const where: Prisma.JobPostingWhereInput = {};
  if (f.postedToday) where.publishedAt = { gte: startOfSlDay(now) };
  if (f.walkInWithinDays) {
    where.isWalkIn = true;
    where.walkInAt = {
      gte: now,
      lte: new Date(now.getTime() + f.walkInWithinDays * DAY_MS),
    };
  }
  if (f.overseas) where.isForeignEmployment = true;
  if (f.licensedOnly) where.agencyLicenseNo = { not: null };
  return where;
}

export function jobsCollectionOrder(
  f: JobsFilterDef,
): Prisma.JobPostingOrderByWithRelationInput[] {
  if (f.sort === "walkIn") return [{ walkInAt: "asc" }];
  if (f.sort === "closing")
    return [{ closingDate: { sort: "asc", nulls: "last" } }];
  return [{ publishedAt: "desc" }];
}

export function govCollectionWhere(
  f: GovFilterDef,
  now: Date,
): Prisma.GovGazetteItemWhereInput {
  return {
    status: "PUBLISHED",
    type: f.type,
    applicationClosesAt: {
      gte: now,
      lte: new Date(now.getTime() + f.closingWithinDays * DAY_MS),
    },
  };
}

// ?src= on a collection link ("whatsapp", "fb-post-12"): short, lowercase,
// letters, digits, - and _. Anything else is dropped.
export function parseSource(
  value: string | string[] | undefined,
): string | null {
  const v = (Array.isArray(value) ? value[0] : value)?.trim().toLowerCase();
  return v && /^[a-z0-9_-]{1,32}$/.test(v) ? v : null;
}
