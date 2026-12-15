import { db } from "@/lib/db";
import { getOrSetCached } from "@/lib/redis";
import { feedWhere } from "@/lib/listings/feed";
import { live } from "@/lib/jobs/queries";
import { publicCount } from "@/lib/jobs/pillars";
import { sharedLoginEnabled } from "@/lib/flags";
import type { EcosystemSiteId } from "./sites";

/*
 * Data for the ecosystem strip and app switcher, shared by the marketplace
 * and the jobs site. Counts are cached in Redis for five minutes and only
 * passed on when they reach PUBLIC_COUNT_MIN; smaller ones stay hidden.
 */

export type EcosystemData = {
  counts: Record<EcosystemSiteId, number | null>;
  sharedLogin: boolean;
};

const CACHE_KEY = "ecosystem:counts:v1";
const CACHE_SECONDS = 5 * 60;

type RawCounts = Record<EcosystemSiteId, number>;

async function countSites(now: Date): Promise<RawCounts> {
  const [market, jobs, businesses] = await Promise.all([
    db.listing.count({ where: feedWhere(now) }),
    db.jobPosting.count({ where: live(now) }),
    db.businessProfile.count({ where: { status: "ACTIVE" } }),
  ]);
  return { market, jobs, businesses };
}

export async function getEcosystemData(now = new Date()): Promise<EcosystemData> {
  let raw: RawCounts | null = null;
  try {
    raw = await getOrSetCached(CACHE_KEY, CACHE_SECONDS, () => countSites(now));
  } catch {
    raw = await countSites(now).catch(() => null);
  }
  return {
    counts: {
      market: publicCount(raw?.market),
      jobs: publicCount(raw?.jobs),
      businesses: publicCount(raw?.businesses),
    },
    sharedLogin: sharedLoginEnabled(),
  };
}
