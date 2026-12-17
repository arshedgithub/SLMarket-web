import type {
  GovItemType,
  JobEmploymentType,
  JobWorkMode,
} from "@prisma/client";
import { districtFromSlug, districtSlug } from "@/lib/business/directory/geo";
import { isJobCategory } from "./taxonomy";

/*
 * Every path on the jobs site, without the locale prefix (next-intl's Link
 * adds it; jobsUrl() in lib/site/config.ts makes it absolute). Links must
 * come from here, never from hand-written strings.
 */

// Employer pages: jobs.slmarket.lk/{locale}/at/{businessSlug}
export const EMPLOYER_PATH = "at";

// The internal folder the jobs host is rewritten to
// (app/[locale]/(jobs)/jobs-host). Never linked to; 404 on the main host.
export const JOBS_INTERNAL_SEGMENT = "jobs-host";

export const jobsHomePath = () => "/";

// ─── Job pages: /job/{slug}-{id} ─────────────────────────────────────────────

export function jobPath(job: { slug: string; id: string }): string {
  return `/job/${job.slug}-${job.id}`;
}

// Prisma cuid(): "c" + 24 lowercase letters/digits, never a hyphen, so the id
// is whatever follows the last hyphen.
const CUID = /^c[a-z0-9]{20,30}$/;

export function parseJobParam(
  param: string,
): { slug: string; id: string } | null {
  const cut = param.lastIndexOf("-");
  const id = cut === -1 ? param : param.slice(cut + 1);
  if (!CUID.test(id)) return null;
  return { slug: cut === -1 ? "" : param.slice(0, cut), id };
}

// ─── Search: /search?q=&location=&... ────────────────────────────────────────

export type JobSearchParams = {
  q?: string;
  location?: string; // district slug
  category?: string;
  type?: JobEmploymentType;
  mode?: JobWorkMode;
  salaryMin?: number;
  experience?: string;
  posted?: "1d" | "3d" | "7d" | "30d";
  foreign?: boolean; // overseas jobs only
  local?: boolean; // jobs in Sri Lanka only (no overseas)
  country?: string; // overseas destination, ISO 3166-1 alpha-2
  walkIn?: boolean | "week"; // any walk-in, or one in the next 7 days
  sort?: "relevance" | "newest" | "salary" | "closing";
  page?: number;
};

// Stable key order, so one result set has one URL.
const SEARCH_KEYS: (keyof JobSearchParams)[] = [
  "q",
  "location",
  "category",
  "type",
  "mode",
  "salaryMin",
  "experience",
  "posted",
  "foreign",
  "local",
  "country",
  "walkIn",
  "sort",
  "page",
];

export function searchPath(params: JobSearchParams = {}): string {
  const qs = new URLSearchParams();
  for (const key of SEARCH_KEYS) {
    const value = params[key];
    if (value === undefined || value === "" || value === false) continue;
    if (key === "page" && value === 1) continue;
    if (key === "sort" && value === "relevance") continue;
    qs.set(key, value === true ? "1" : String(value).trim());
  }
  const s = qs.toString();
  return s ? `/search?${s}` : "/search";
}

// Overseas jobs: /overseas, with the same filters as search (minus the
// overseas flag, which the page always sets).
export function overseasPath(
  params: Pick<
    JobSearchParams,
    "q" | "country" | "category" | "sort" | "page"
  > = {},
): string {
  const qs = searchPath(params).split("?")[1];
  return qs ? `/overseas?${qs}` : "/overseas";
}

// ─── Landing pages ───────────────────────────────────────────────────────────
//   /{category}-jobs   /jobs-in-{district}   /{category}-jobs-in-{district}

export function landingPath(opts: {
  category?: string;
  district?: string; // district name, e.g. "Nuwara Eliya"
}): string {
  const { category, district } = opts;
  const d = district ? districtSlug(district) : null;
  if (category && d) return `/${category}-jobs-in-${d}`;
  if (category) return `/${category}-jobs`;
  if (d) return `/jobs-in-${d}`;
  return searchPath();
}

// The reverse of landingPath, for the page's single path segment. Unknown
// categories or districts give null (a 404).
export function parseLandingSegment(
  segment: string,
): { category?: string; district?: string } | null {
  const both = /^([a-z0-9-]+?)-jobs-in-([a-z0-9-]+)$/.exec(segment);
  if (both) {
    const district = districtFromSlug(both[2]);
    return isJobCategory(both[1]) && district
      ? { category: both[1], district }
      : null;
  }
  const inDistrict = /^jobs-in-([a-z0-9-]+)$/.exec(segment);
  if (inDistrict) {
    const district = districtFromSlug(inDistrict[1]);
    return district ? { district } : null;
  }
  const inCategory = /^([a-z0-9-]+)-jobs$/.exec(segment);
  if (inCategory) {
    return isJobCategory(inCategory[1]) ? { category: inCategory[1] } : null;
  }
  return null;
}

// ─── Employers ───────────────────────────────────────────────────────────────

export const employerPath = (businessSlug: string) =>
  `/${EMPLOYER_PATH}/${businessSlug}`;
export const companiesPath = () => "/companies";
// "Post a job": the page for employers.
export const employersPath = () => "/employers";

// ─── Government ──────────────────────────────────────────────────────────────

export const GOV_TABS = [
  { tab: "vacancies", type: "VACANCY" },
  { tab: "exams", type: "EXAM" },
  { tab: "results", type: "SELECTION_RESULT" },
  { tab: "notices", type: "NOTICE" },
] as const satisfies readonly { tab: string; type: GovItemType }[];

export type GovTab = (typeof GOV_TABS)[number]["tab"];

export const governmentPath = (tab?: GovTab) =>
  tab ? `/government/${tab}` : "/government";

// Exam, result and notice gazettes in one list, optionally one type.
export const GAZETTE_TYPES = ["exam", "result", "notice"] as const;
export type GazetteType = (typeof GAZETTE_TYPES)[number];
export const gazettesPath = (type?: GazetteType) =>
  type ? `/government/gazettes?type=${type}` : "/government/gazettes";
export const govItemPath = (slug: string) => `/government/${slug}`;
export const govAuthorityPath = (slug: string) =>
  `/government/authority/${slug}`;

// The tab slugs are reserved, so a gazette item can never be given one.
export const GOV_RESERVED_SLUGS: ReadonlySet<string> = new Set([
  ...GOV_TABS.map((t) => t.tab),
  "authority",
  "gazettes",
]);

export const careerGuidesPath = () => "/career-guides";

// Curated lists (WhatsApp channel posts link here): /collections/{slug}
export const collectionPath = (slug: string, src?: string) =>
  src
    ? `/collections/${slug}?src=${encodeURIComponent(src)}`
    : `/collections/${slug}`;

// ─── Candidate area ──────────────────────────────────────────────────────────

export const mePath = () => "/me";
export const meApplicationsPath = () => "/me/applications";
export const meSavedPath = () => "/me/saved";
export const meAlertsPath = () => "/me/alerts";
export const meProfilePath = () => "/me/profile";
export const mePrivacyPath = () => "/me/privacy";

export function meProfileCompletePath(opts?: {
  returnTo?: string;
  action?: "easy-apply";
}): string {
  const qs = new URLSearchParams();
  if (opts?.returnTo && isSafeReturnPath(opts.returnTo))
    qs.set("returnTo", opts.returnTo);
  if (opts?.action) qs.set("action", opts.action);
  const s = qs.toString();
  return s ? `/me/profile/complete?${s}` : "/me/profile/complete";
}

// A returnTo must stay on this site: one leading slash, no "//", no
// backslash (browsers treat "/\evil.com" as another host), no scheme.
export function isSafeReturnPath(path: string): boolean {
  return (
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("\\") &&
    !/^\/[a-z][a-z0-9+.-]*:/i.test(path)
  );
}

// ─── Employer area ───────────────────────────────────────────────────────────

export const employerJobsPath = () => "/employer/jobs";
export const employerNewJobPath = () => "/employer/jobs/new";
export const employerEditJobPath = (jobId: string) =>
  `/employer/jobs/${jobId}/edit`;
export const employerApplicantsPath = (jobId: string) =>
  `/employer/jobs/${jobId}/applicants`;

// Paths on the jobs host that need a signed-in user (checked in proxy.ts,
// and again in every API handler).
export const JOBS_PROTECTED_PREFIXES = ["/me", "/employer"] as const;
