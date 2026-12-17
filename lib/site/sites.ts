import { jobsUrl, marketUrl } from "./config";

/*
 * The SLMarket sites, in the order the ecosystem strip and the app
 * switcher list them. Client-safe: only public base URLs.
 */

export const ECOSYSTEM_SITE_IDS = ["market", "jobs", "businesses"] as const;
export type EcosystemSiteId = (typeof ECOSYSTEM_SITE_IDS)[number];

// Absolute links, so they work from either host.
export function ecosystemHref(id: EcosystemSiteId, locale: string): string {
  if (id === "jobs") return jobsUrl("/", locale);
  if (id === "businesses") return marketUrl("/businesses", locale);
  return marketUrl("/", locale);
}
