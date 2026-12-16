import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { districtFromSlug } from "@/lib/business/directory/geo";
import type { JobSearchParams } from "./routes";

/*
 * Read queries for the public jobs pages. Only ACTIVE jobs and PUBLISHED
 * government items are ever returned here, and only public fields: no
 * applicant data, no contact numbers.
 */

export const cardSelect = {
  id: true,
  slug: true,
  title: true,
  category: true,
  employmentType: true,
  workMode: true,
  district: true,
  city: true,
  salaryMin: true,
  salaryMax: true,
  salaryPeriod: true,
  salaryVisible: true,
  applyMethods: true,
  isWalkIn: true,
  walkInAt: true,
  walkInLocation: true,
  isUrgent: true,
  isForeignEmployment: true,
  agencyLicenseNo: true,
  destinationCountry: true,
  destinationCity: true,
  salaryCurrency: true,
  experienceLevel: true,
  closingDate: true,
  publishedAt: true,
  featuredUntil: true,
  sourceType: true,
  companyName: true, // curated listings: shown in place of a business name
  business: {
    select: { name: true, slug: true, logoUrl: true, isVerified: true },
  },
} satisfies Prisma.JobPostingSelect;

export type JobCardData = Prisma.JobPostingGetPayload<{
  select: typeof cardSelect;
}>;

const daysFrom = (now: Date, days: number) =>
  new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

export const live = (now: Date): Prisma.JobPostingWhereInput => ({
  status: "ACTIVE",
  OR: [{ closingDate: null }, { closingDate: { gte: now } }],
});

export type JobsHomeData = {
  activeCount: number;
  latest: JobCardData[];
  walkIns: JobCardData[];
  employers: {
    name: string;
    slug: string;
    logoUrl: string | null;
    isVerified: boolean;
    jobCount: number;
  }[];
  govVacancies: GovRow[];
  examDeadlines: GovRow[];
};

export const govSelect = {
  id: true,
  slug: true,
  type: true,
  title: true,
  vacancies: true,
  applicationClosesAt: true,
  examDate: true,
  gazetteDate: true,
  gazetteNumber: true,
  districts: true,
  verifiedAt: true,
  authority: { select: { name: true, slug: true } },
} satisfies Prisma.GovGazetteItemSelect;

export type GovRow = Prisma.GovGazetteItemGetPayload<{
  select: typeof govSelect;
}>;

export async function getJobsHome(now = new Date()): Promise<JobsHomeData> {
  const [activeCount, latest, walkIns, employers, govVacancies, examDeadlines] =
    await Promise.all([
      db.jobPosting.count({ where: live(now) }),
      db.jobPosting.findMany({
        where: live(now),
        orderBy: [{ publishedAt: "desc" }],
        take: 8,
        select: cardSelect,
      }),
      db.jobPosting.findMany({
        where: { ...live(now), isWalkIn: true, walkInAt: { gte: now } },
        orderBy: { walkInAt: "asc" },
        take: 4,
        select: cardSelect,
      }),
      getHiringEmployers(8, now),
      db.govGazetteItem.findMany({
        where: {
          status: "PUBLISHED",
          type: "VACANCY",
          applicationClosesAt: { gte: now },
        },
        orderBy: { applicationClosesAt: "asc" },
        take: 6,
        select: govSelect,
      }),
      db.govGazetteItem.findMany({
        where: {
          status: "PUBLISHED",
          type: "EXAM",
          applicationClosesAt: { gte: now },
        },
        orderBy: { applicationClosesAt: "asc" },
        take: 4,
        select: govSelect,
      }),
    ]);

  return {
    activeCount,
    latest,
    walkIns,
    employers,
    govVacancies,
    examDeadlines,
  };
}

// Verified, active businesses with live jobs, most open jobs first.
export async function getHiringEmployers(take: number, now = new Date()) {
  const groups = await db.jobPosting.groupBy({
    by: ["businessProfileId"],
    where: { ...live(now), businessProfileId: { not: null } },
    _count: { _all: true },
    orderBy: { _count: { businessProfileId: "desc" } },
    take: take * 2,
  });
  const counts = new Map(
    groups.map((g) => [g.businessProfileId!, g._count._all]),
  );
  if (!counts.size) return [];
  const businesses = await db.businessProfile.findMany({
    where: {
      id: { in: [...counts.keys()] },
      status: "ACTIVE",
      isVerified: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      isVerified: true,
    },
  });
  return businesses
    .map(({ id, ...b }) => ({ ...b, jobCount: counts.get(id) ?? 0 }))
    .sort((a, b) => b.jobCount - a.jobCount || a.name.localeCompare(b.name))
    .slice(0, take);
}

// ─── Search ──────────────────────────────────────────────────────────────────

export const SEARCH_PAGE_SIZE = 20;

export async function searchJobs(params: JobSearchParams, now = new Date()) {
  const and: Prisma.JobPostingWhereInput[] = [live(now)];
  const q = params.q?.trim();
  if (q)
    and.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { skills: { has: q.toLowerCase() } },
        { business: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  if (params.category) and.push({ category: params.category });
  if (params.type) and.push({ employmentType: params.type });
  if (params.mode) and.push({ workMode: params.mode });
  if (params.location) {
    const district = districtFromSlug(params.location);
    if (district) and.push({ district });
  }
  if (params.foreign) and.push({ isForeignEmployment: true });
  if (params.country)
    and.push({ isForeignEmployment: true, destinationCountry: params.country });
  else if (params.local) and.push({ isForeignEmployment: false });
  if (params.walkIn === "week")
    and.push({ isWalkIn: true, walkInAt: { gte: now, lte: daysFrom(now, 7) } });
  else if (params.walkIn) and.push({ isWalkIn: true });
  if (params.salaryMin) and.push({ salaryMax: { gte: params.salaryMin } });

  const orderBy: Prisma.JobPostingOrderByWithRelationInput[] =
    params.sort === "salary"
      ? [{ salaryMax: { sort: "desc", nulls: "last" } }]
      : params.sort === "closing"
        ? [{ closingDate: { sort: "asc", nulls: "last" } }]
        : [{ publishedAt: "desc" }];

  const page = Math.max(1, params.page ?? 1);
  const where = { AND: and };
  const [total, jobs] = await Promise.all([
    db.jobPosting.count({ where }),
    db.jobPosting.findMany({
      where,
      orderBy,
      skip: (page - 1) * SEARCH_PAGE_SIZE,
      take: SEARCH_PAGE_SIZE,
      select: cardSelect,
    }),
  ]);
  return {
    total,
    jobs,
    page,
    pages: Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE)),
  };
}

// ─── Detail ──────────────────────────────────────────────────────────────────

export async function getPublicJob(id: string) {
  return db.jobPosting.findFirst({
    where: { id, status: { in: ["ACTIVE", "CLOSED", "EXPIRED"] } },
    select: {
      ...cardSelect,
      description: true,
      responsibilities: true,
      requirements: true,
      skills: true,
      experienceLevel: true,
      education: true,
      languages: true,
      shiftDetails: true,
      vacancies: true,
      benefits: true,
      externalUrl: true,
      externalDomain: true,
      agencyLicenseNo: true,
      sourceName: true,
      sourceUrl: true,
      status: true,
      business: {
        select: {
          name: true,
          slug: true,
          logoUrl: true,
          isVerified: true,
          district: true,
          city: true,
        },
      },
    },
  });
}

export type PublicJob = NonNullable<Awaited<ReturnType<typeof getPublicJob>>>;

export async function getSimilarJobs(job: { id: string; category: string }) {
  return db.jobPosting.findMany({
    where: { ...live(new Date()), category: job.category, id: { not: job.id } },
    orderBy: { publishedAt: "desc" },
    take: 4,
    select: cardSelect,
  });
}

// ─── Government ──────────────────────────────────────────────────────────────

export async function getGovItems(
  type: "VACANCY" | "EXAM" | "SELECTION_RESULT" | "NOTICE",
  take = 30,
) {
  return db.govGazetteItem.findMany({
    where: { status: "PUBLISHED", type },
    orderBy: [
      { applicationClosesAt: { sort: "asc", nulls: "last" } },
      { gazetteDate: { sort: "desc", nulls: "last" } },
    ],
    take,
    select: govSelect,
  });
}

export async function getGovItem(slug: string) {
  return db.govGazetteItem.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      ...govSelect,
      titleSi: true,
      titleTa: true,
      gazetteNumber: true,
      summary: true,
      eligibility: true,
      ageMin: true,
      ageMax: true,
      qualifications: true,
      salaryScale: true,
      districts: true,
      howToApply: true,
      documentsNeeded: true,
      officialUrl: true,
      verifiedAt: true,
    },
  });
}

// ─── Direct-contact apply ────────────────────────────────────────────────────

// The employer's WhatsApp number and email for one live job. Only the
// /api/jobs/apply redirect reads these; no page ever selects them.
export async function getDirectApplyContact(id: string, now = new Date()) {
  return db.jobPosting.findFirst({
    where: { id, ...live(now) },
    select: {
      id: true,
      slug: true,
      title: true,
      applyMethods: true,
      applyWhatsapp: true,
      applyEmail: true,
    },
  });
}
