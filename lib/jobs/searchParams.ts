import type { JobEmploymentType, JobWorkMode } from "@prisma/client";
import { isJobCategory } from "./taxonomy";
import { districtFromSlug } from "@/lib/business/directory/geo";
import type { JobSearchParams } from "./routes";

/*
 * URL query to JobSearchParams. Anything unknown or malformed is dropped
 * rather than passed on, so a hand-edited URL can never reach the query
 * with a bad value.
 */

type Raw = Record<string, string | string[] | undefined>;

const TYPES: readonly JobEmploymentType[] = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY",
];
const MODES: readonly JobWorkMode[] = ["ONSITE", "HYBRID", "REMOTE"];
const SORTS = ["relevance", "newest", "salary", "closing"] as const;
const POSTED = ["1d", "3d", "7d", "30d"] as const;

const first = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

const oneOf = <T extends string>(list: readonly T[], v: string | undefined) =>
  list.includes(v as T) ? (v as T) : undefined;

const positiveInt = (v: string | undefined, max: number) => {
  if (!v || !/^\d{1,9}$/.test(v)) return undefined;
  const n = Number(v);
  return n >= 1 && n <= max ? n : undefined;
};

const walkInParam = (v: string | undefined) =>
  v === "week" ? ("week" as const) : v === "1" || undefined;

export function parseSearchParams(raw: Raw): JobSearchParams {
  const q = first(raw.q)?.slice(0, 100);
  const category = first(raw.category);
  const location = first(raw.location);
  return {
    q: q || undefined,
    category: category && isJobCategory(category) ? category : undefined,
    location: location && districtFromSlug(location) ? location : undefined,
    type: oneOf(TYPES, first(raw.type)),
    mode: oneOf(MODES, first(raw.mode)),
    salaryMin: positiveInt(first(raw.salaryMin), 10_000_000),
    posted: oneOf(POSTED, first(raw.posted)),
    foreign: first(raw.foreign) === "1" || undefined,
    local: first(raw.local) === "1" || undefined,
    walkIn: walkInParam(first(raw.walkIn)),
    sort: oneOf(SORTS, first(raw.sort)),
    page: positiveInt(first(raw.page), 500),
  };
}
