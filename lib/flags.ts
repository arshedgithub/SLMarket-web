/*
 * Feature flags, from server environment variables. All default to OFF:
 * only the exact value "true" (any case, surrounding spaces ignored) turns
 * one on, so a typo or a blank Vercel variable never enables a feature.
 *
 *   JOBS_ENABLED            the jobs site and the marketplace /jobs page
 *   JOBS_REDIRECTS_ENABLED  old /ads/jobs and job-ad URLs 301 to jobs pages
 *   PAYMENTS_ENABLED        paid job features (v1 is free; keep false)
 *   JOBS_IN_APP_APPLY_ENABLED  Easy apply / Apply with CV on the jobs site.
 *                           Off: those methods are hidden everywhere (only
 *                           WhatsApp, email and website apply show)
 *   ECOSYSTEM_SWITCHER_ENABLED  the Marketplace / Jobs / Businesses strip
 *                           and app switcher in the marketplace header
 *                           (the jobs site always shows them)
 *
 * Read at call time, not import time, so tests and a redeploy with changed
 * variables both see the current value.
 */

export const FLAG_NAMES = [
  "JOBS_ENABLED",
  "JOBS_REDIRECTS_ENABLED",
  "PAYMENTS_ENABLED",
  "JOBS_IN_APP_APPLY_ENABLED",
  "ECOSYSTEM_SWITCHER_ENABLED",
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
export const inAppApplyEnabled = () =>
  jobsEnabled() && isEnabled("JOBS_IN_APP_APPLY_ENABLED");
export const paymentsEnabled = () => isEnabled("PAYMENTS_ENABLED");
export const ecosystemSwitcherEnabled = () =>
  isEnabled("ECOSYSTEM_SWITCHER_ENABLED");

// Signed-in state is shared across SLMarket sites only when the auth cookies
// are set on the parent domain (AUTH_COOKIE_DOMAIN, see auth.ts). Until then
// the app switcher must not promise "one account".
export const sharedLoginEnabled = (
  env: Record<string, string | undefined> = process.env,
) => !!env.AUTH_COOKIE_DOMAIN?.trim();
