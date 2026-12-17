import { Briefcase, ShoppingBag, Store, type LucideIcon } from "lucide-react";
import type { EcosystemSiteId } from "@/lib/site/sites";

export const SITE_ICONS: Record<EcosystemSiteId, LucideIcon> = {
  market: ShoppingBag,
  jobs: Briefcase,
  businesses: Store,
};

// Message keys in the "ecosystem" namespace.
export const SITE_LABEL: Record<EcosystemSiteId, string> = {
  market: "marketplace",
  jobs: "jobs",
  businesses: "businesses",
};
export const SITE_DESC: Record<EcosystemSiteId, string> = {
  market: "switcher.marketDesc",
  jobs: "switcher.jobsDesc",
  businesses: "switcher.businessesDesc",
};
export const SITE_COUNT: Record<EcosystemSiteId, string> = {
  market: "switcher.marketCount",
  jobs: "switcher.jobsCount",
  businesses: "switcher.businessesCount",
};
