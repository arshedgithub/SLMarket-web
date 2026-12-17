import { db } from "@/lib/db";
import { getOrSetCached } from "@/lib/redis";
import { startOfSlDay } from "./format";
import { live } from "./queries";
import { PILLAR_IDS, type PillarCounts } from "./pillars";

/*
 * Pillar counts for chips and tabs. Ten COUNT queries, cached in Redis for
 * five minutes so a busy home page runs them once per window. If Redis is
 * down the counts come straight from the database; if that fails too, every
 * count is zero and the chips show their labels only.
 */

const CACHE_KEY = "jobs:pillar-counts:v1";
const CACHE_SECONDS = 5 * 60;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

async function countPillars(now: Date): Promise<PillarCounts> {
  const today = startOfSlDay(now);
  const jobs = live(now);
  const local = { ...jobs, isForeignEmployment: false };
  const overseas = { ...jobs, isForeignEmployment: true };
  const walkins = {
    ...jobs,
    isWalkIn: true,
    walkInAt: { gte: now, lte: new Date(now.getTime() + WEEK_MS) },
  };
  const openGov = (type: "VACANCY" | "EXAM") => ({
    status: "PUBLISHED" as const,
    type,
    OR: [{ applicationClosesAt: null }, { applicationClosesAt: { gte: now } }],
  });
  const newJob = { publishedAt: { gte: today } };
  const newGov = { createdAt: { gte: today } };

  const n = await Promise.all([
    db.jobPosting.count({ where: local }),
    db.jobPosting.count({ where: { ...local, ...newJob } }),
    db.govGazetteItem.count({ where: openGov("VACANCY") }),
    db.govGazetteItem.count({ where: { ...openGov("VACANCY"), ...newGov } }),
    db.jobPosting.count({ where: overseas }),
    db.jobPosting.count({ where: { ...overseas, ...newJob } }),
    db.govGazetteItem.count({ where: openGov("EXAM") }),
    db.govGazetteItem.count({ where: { ...openGov("EXAM"), ...newGov } }),
    db.jobPosting.count({ where: walkins }),
    db.jobPosting.count({ where: { ...walkins, ...newJob } }),
  ]);
  return Object.fromEntries(
    PILLAR_IDS.map((id, i) => [id, { total: n[i * 2], newToday: n[i * 2 + 1] }]),
  ) as PillarCounts;
}

const ZERO = Object.fromEntries(
  PILLAR_IDS.map((id) => [id, { total: 0, newToday: 0 }]),
) as PillarCounts;

export async function getPillarCounts(now = new Date()): Promise<PillarCounts> {
  try {
    return await getOrSetCached(CACHE_KEY, CACHE_SECONDS, () => countPillars(now));
  } catch {
    try {
      return await countPillars(now);
    } catch {
      return ZERO;
    }
  }
}
