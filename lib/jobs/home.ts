import { cache } from "react";
import type { GovItemType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  cardSelect,
  govSelect,
  live,
  type GovRow,
  type JobCardData,
} from "./queries";
import {
  govCollectionWhere,
  jobsCollectionOrder,
  jobsCollectionWhere,
  type CollectionDef,
} from "./collections";
import type { GazetteType } from "./routes";

/*
 * Read queries for the jobs home page sections, the overseas page, the
 * gazettes hub and collections. Public fields only (cardSelect, govSelect);
 * each section streams on its own, so each has its own query.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

// ─── First screen ────────────────────────────────────────────────────────────

export type LatestJobs = { personalised: boolean; jobs: JobCardData[] };

// "Jobs for you" when the signed-in viewer has saved preferences and some
// jobs match them; otherwise the newest jobs. Jobs in Sri Lanka only:
// overseas jobs have their own panel next to this list.
export async function getLatestJobs(
  viewerId: string | null,
  take = 5,
  now = new Date(),
): Promise<LatestJobs> {
  if (viewerId) {
    const prefs = await db.jobCandidateProfile.findUnique({
      where: { userId: viewerId },
      select: { preferredCategories: true, preferredDistricts: true },
    });
    const or: Prisma.JobPostingWhereInput[] = [];
    if (prefs?.preferredCategories.length)
      or.push({ category: { in: prefs.preferredCategories } });
    if (prefs?.preferredDistricts.length)
      or.push({ district: { in: prefs.preferredDistricts } });
    if (or.length) {
      const jobs = await db.jobPosting.findMany({
        where: { AND: [live(now), { isForeignEmployment: false }, { OR: or }] },
        orderBy: { publishedAt: "desc" },
        take,
        select: cardSelect,
      });
      if (jobs.length) return { personalised: true, jobs };
    }
  }
  const jobs = await db.jobPosting.findMany({
    where: { ...live(now), isForeignEmployment: false },
    orderBy: { publishedAt: "desc" },
    take,
    select: cardSelect,
  });
  return { personalised: false, jobs };
}

const openGov = (
  type: GovItemType,
  now: Date,
): Prisma.GovGazetteItemWhereInput => ({
  status: "PUBLISHED",
  type,
  OR: [{ applicationClosesAt: null }, { applicationClosesAt: { gte: now } }],
});

export type GovPanel = {
  vacancies: GovRow[];
  exams: GovRow[];
  results: GovRow[];
  gazettes: GovRow[]; // exams, results and notices together (phone tab)
};

export async function getGovPanel(
  take = 5,
  now = new Date(),
): Promise<GovPanel> {
  const closingFirst: Prisma.GovGazetteItemOrderByWithRelationInput[] = [
    { applicationClosesAt: { sort: "asc", nulls: "last" } },
    { gazetteDate: { sort: "desc", nulls: "last" } },
  ];
  const [vacancies, exams, results, gazettes] = await Promise.all([
    db.govGazetteItem.findMany({
      where: openGov("VACANCY", now),
      orderBy: closingFirst,
      take,
      select: govSelect,
    }),
    db.govGazetteItem.findMany({
      where: openGov("EXAM", now),
      orderBy: closingFirst,
      take,
      select: govSelect,
    }),
    db.govGazetteItem.findMany({
      where: { status: "PUBLISHED", type: "SELECTION_RESULT" },
      orderBy: [
        { gazetteDate: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      take,
      select: govSelect,
    }),
    getGazettes(undefined, take),
  ]);
  return { vacancies, exams, results, gazettes };
}

export async function getOverseasJobs(take = 5, now = new Date()) {
  return db.jobPosting.findMany({
    where: { ...live(now), isForeignEmployment: true },
    orderBy: { publishedAt: "desc" },
    take,
    select: cardSelect,
  });
}

// ─── Below the fold ──────────────────────────────────────────────────────────

export async function getWalkInsThisWeek(take = 3, now = new Date()) {
  return db.jobPosting.findMany({
    where: {
      ...live(now),
      isWalkIn: true,
      walkInAt: { gte: now, lte: new Date(now.getTime() + 7 * DAY_MS) },
    },
    orderBy: { walkInAt: "asc" },
    take,
    select: cardSelect,
  });
}

export async function getExamDeadlines(take = 4, now = new Date()) {
  return db.govGazetteItem.findMany({
    where: {
      status: "PUBLISHED",
      type: "EXAM",
      applicationClosesAt: { gte: now },
    },
    orderBy: { applicationClosesAt: "asc" },
    take,
    select: govSelect,
  });
}

// ─── Gazettes hub ────────────────────────────────────────────────────────────

const GAZETTE_TYPE: Record<GazetteType, GovItemType> = {
  exam: "EXAM",
  result: "SELECTION_RESULT",
  notice: "NOTICE",
};

// Exam, result and notice gazettes, newest gazette first.
export async function getGazettes(type?: GazetteType, take = 40) {
  return db.govGazetteItem.findMany({
    where: {
      status: "PUBLISHED",
      type: type
        ? GAZETTE_TYPE[type]
        : { in: ["EXAM", "SELECTION_RESULT", "NOTICE"] },
    },
    orderBy: [
      { gazetteDate: { sort: "desc", nulls: "last" } },
      { createdAt: "desc" },
    ],
    take,
    select: govSelect,
  });
}

// ─── Overseas ────────────────────────────────────────────────────────────────

// Destination countries that have live overseas jobs, for the filter.
export const getOverseasCountries = cache(async (now = new Date()) => {
  const rows = await db.jobPosting.groupBy({
    by: ["destinationCountry"],
    where: {
      ...live(now),
      isForeignEmployment: true,
      destinationCountry: { not: null },
    },
    _count: { _all: true },
  });
  return rows
    .filter(
      (r): r is typeof r & { destinationCountry: string } =>
        !!r.destinationCountry,
    )
    .map((r) => ({ code: r.destinationCountry, count: r._count._all }));
});

// ─── Collections ─────────────────────────────────────────────────────────────

export type CollectionItems =
  { kind: "jobs"; jobs: JobCardData[] } | { kind: "gov"; items: GovRow[] };

export async function getCollectionItems(
  c: CollectionDef,
  take = 40,
  now = new Date(),
): Promise<CollectionItems> {
  const f = c.filter;
  if (f.kind === "gov") {
    const items = await db.govGazetteItem.findMany({
      where: govCollectionWhere(f, now),
      orderBy: { applicationClosesAt: "asc" },
      take,
      select: govSelect,
    });
    return { kind: "gov", items };
  }
  const jobs = await db.jobPosting.findMany({
    where: { AND: [live(now), jobsCollectionWhere(f, now)] },
    orderBy: jobsCollectionOrder(f),
    take,
    select: cardSelect,
  });
  return { kind: "jobs", jobs };
}

// ─── On the marketplace ──────────────────────────────────────────────────────

// The newest live jobs for the slmarket.lk home page (local and overseas).
// The page revalidates every minute, so no extra cache.
export async function getMarketplaceJobs(
  take = 6,
  now = new Date(),
): Promise<JobCardData[]> {
  return db.jobPosting.findMany({
    where: live(now),
    orderBy: { publishedAt: "desc" },
    take,
    select: cardSelect,
  });
}

// How many jobs are live: the Jobs count on the marketplace home grid and
// category chips (their ads come from here while the jobs site is on).
export function countLiveJobs(now = new Date()): Promise<number> {
  return db.jobPosting.count({ where: live(now) });
}
