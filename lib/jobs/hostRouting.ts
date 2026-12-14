import { JOBS_INTERNAL_SEGMENT } from "./routes";

/*
 * Host routing for jobs.slmarket.lk. Pure: proxy.ts passes in the request
 * host and the locale-free path and gets back what to do.
 *
 * JOBS_HOST is a comma list of hosts (with port where there is one), e.g.
 * "jobs.slmarket.lk,slmarket-jobs-dev.vercel.app,jobs.localhost:3000".
 */

export function parseJobsHosts(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

export function isJobsHost(host: string | null, hosts: readonly string[]): boolean {
  if (!host) return false;
  return hosts.includes(host.trim().toLowerCase());
}

// Shared pages that render as they are on the jobs host: sign in and the
// account dashboard are the marketplace pages (they check the session
// themselves), so there is one account for both sites.
const PASSTHROUGH = [
  /^\/login(\/|$)/,
  /^\/register(\/|$)/,
  /^\/dashboard(\/|$)/,
  /^\/not-found-404$/,
];

const INTERNAL = new RegExp(`^/${JOBS_INTERNAL_SEGMENT}(/|$)`);

export type JobsRoute =
  | { kind: "rewrite"; path: string } // serve the jobs page at this path
  | { kind: "pass" } // leave the request alone
  | { kind: "notFound" }; // never reachable from outside

// On the jobs host: rewrite to the internal segment.
export function routeJobsHost(locale: string, pathname: string): JobsRoute {
  if (INTERNAL.test(pathname)) return { kind: "notFound" };
  if (PASSTHROUGH.some((re) => re.test(pathname))) return { kind: "pass" };
  const rest = pathname === "/" ? "" : pathname.replace(/\/$/, "");
  return { kind: "rewrite", path: `/${locale}/${JOBS_INTERNAL_SEGMENT}${rest}` };
}

// On any other host the internal segment does not exist.
export const isInternalJobsPath = (pathname: string) => INTERNAL.test(pathname);
