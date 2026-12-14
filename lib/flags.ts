/*
 * Feature flags, from server environment variables. All default to OFF:
 * only the exact value "true" (any case, surrounding spaces ignored) turns
 * one on, so a typo or a blank Vercel variable never enables a feature.
 *
 *   JOBS_ENABLED            the jobs site and the marketplace /jobs page
 *   JOBS_REDIRECTS_ENABLED  old /ads/jobs and job-ad URLs 301 to jobs pages
 *   PAYMENTS_ENABLED        paid job features (v1 is free; keep false)
 *
 * Read at call time, not import time, so tests and a redeploy with changed
 * variables both see the current value.
 */

export const FLAG_NAMES = [
  "JOBS_ENABLED",
  "JOBS_REDIRECTS_ENABLED",
  "PAYMENTS_ENABLED",
] as const;

export type FlagName = (typeof FLAG_NAMES)[number];

export function parseFlag(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === "true";
}

export function isEnabled(
  flag: FlagName,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return parseFlag(env[flag]);
}

export const jobsEnabled = () => isEnabled("JOBS_ENABLED");
// Redirects only make sense once the jobs pages exist.
export const jobsRedirectsEnabled = () =>
  jobsEnabled() && isEnabled("JOBS_REDIRECTS_ENABLED");
export const paymentsEnabled = () => isEnabled("PAYMENTS_ENABLED");
