import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  closesInFuture,
  linkStateFromError,
  linkStateFromStatus,
  type CuratedJobFields,
  type LinkState,
  type RemovalReason,
} from "./curatedSchema";

/*
 * Curated listings, claims and removal requests: every database read and
 * write for them. Admin routes call these after checking the session;
 * nothing here trusts its caller for anything but the admin's id.
 */

// ─── The system account ──────────────────────────────────────────────────────

// Curated listings are posted by this account. It is not a person: it has
// no password and an address on the reserved .invalid domain, so nobody
// can sign in as it or take it over by email. Admins manage its listings.
export const SYSTEM_JOBS_EMAIL = "jobs-team@slmarket.invalid";
export const SYSTEM_JOBS_NAME = "SLMarket Jobs";

export async function ensureSystemJobsUser(): Promise<string> {
  const user = await db.user.upsert({
    where: { email: SYSTEM_JOBS_EMAIL },
    update: {},
    create: { email: SYSTEM_JOBS_EMAIL, name: SYSTEM_JOBS_NAME, role: "USER" },
    select: { id: true },
  });
  return user.id;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "job";

// Slugs are unique; the URL carries the id anyway, so a short suffix is
// enough to keep two "Driver" listings apart.
async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title);
  for (let i = 0; i < 5; i++) {
    const slug =
      i === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 7)}`;
    if (
      !(await db.jobPosting.findUnique({
        where: { slug },
        select: { id: true },
      }))
    )
      return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

async function audit(
  adminUserId: string,
  action: string,
  targetType: string,
  targetId: string,
  details?: Prisma.InputJsonValue,
) {
  await db.jobAdminAuditLog.create({
    data: { adminUserId, action, targetType, targetId, details },
  });
}

// ─── Create, edit, list ──────────────────────────────────────────────────────

const curatedData = (f: CuratedJobFields) => ({
  title: f.title,
  companyName: f.companyName,
  category: f.category,
  employmentType: f.employmentType,
  workMode: f.workMode,
  experienceLevel: f.experienceLevel,
  district: f.district,
  city: f.city,
  salaryMin: f.salaryMin ?? null,
  salaryMax: f.salaryMax ?? null,
  salaryPeriod: f.salaryPeriod,
  salaryVisible: !!(f.salaryMin || f.salaryMax),
  closingDate: f.closingDate,
  description: f.description,
  responsibilities: f.responsibilities,
  requirements: f.requirements,
  sourceName: f.sourceName,
  sourceUrl: f.sourceUrl,
  applyMethods: f.applyMethods,
  externalUrl: f.externalUrl,
  externalDomain: f.externalDomain,
  applyEmail: f.applyEmail,
  // Always: no profile, no logo, no WhatsApp.
  businessProfileId: null,
  applyWhatsapp: null,
});

export type CuratedResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function createCuratedJob(
  adminId: string,
  f: CuratedJobFields,
  now = new Date(),
): Promise<CuratedResult> {
  if (!closesInFuture(f.closingDate, now))
    return { ok: false, error: "The closing date must be in the future." };
  const postedById = await ensureSystemJobsUser();
  const job = await db.jobPosting.create({
    data: {
      ...curatedData(f),
      slug: await uniqueSlug(f.title),
      postedById,
      curatedById: adminId,
      sourceType: "CURATED",
      status: "ACTIVE",
      publishedAt: now,
      lastVerifiedAt: now,
    },
    select: { id: true },
  });
  await audit(adminId, "curated.create", "job", job.id);
  return { ok: true, id: job.id };
}

export async function updateCuratedJob(
  adminId: string,
  id: string,
  f: CuratedJobFields,
  now = new Date(),
): Promise<CuratedResult> {
  const job = await db.jobPosting.findFirst({
    where: { id, sourceType: "CURATED" },
    select: { id: true, status: true },
  });
  if (!job) return { ok: false, error: "Curated listing not found." };
  // A listing closed by its date reopens when the date moves forward.
  const reopen = job.status === "EXPIRED" && closesInFuture(f.closingDate, now);
  await db.jobPosting.update({
    where: { id },
    data: {
      ...curatedData(f),
      lastVerifiedAt: now,
      sourceDeadAt: null,
      ...(reopen ? { status: "ACTIVE" } : {}),
    },
  });
  await audit(adminId, "curated.update", "job", id);
  return { ok: true, id };
}

export async function setCuratedStatus(
  adminId: string,
  id: string,
  status: "ACTIVE" | "CLOSED",
): Promise<CuratedResult> {
  const res = await db.jobPosting.updateMany({
    where: { id, sourceType: "CURATED" },
    data: { status },
  });
  if (!res.count) return { ok: false, error: "Curated listing not found." };
  await audit(
    adminId,
    status === "CLOSED" ? "curated.close" : "curated.reopen",
    "job",
    id,
  );
  return { ok: true, id };
}

export async function listCuratedJobs() {
  return db.jobPosting.findMany({
    where: { sourceType: "CURATED" },
    orderBy: [
      { sourceDeadAt: { sort: "desc", nulls: "last" } },
      { createdAt: "desc" },
    ],
    take: 200,
    select: {
      id: true,
      slug: true,
      title: true,
      companyName: true,
      district: true,
      status: true,
      closingDate: true,
      sourceName: true,
      sourceUrl: true,
      sourceDeadAt: true,
      lastVerifiedAt: true,
      createdAt: true,
    },
  });
}

export async function getCuratedJobForEdit(id: string) {
  return db.jobPosting.findFirst({
    where: { id, sourceType: "CURATED" },
    select: {
      id: true,
      slug: true,
      title: true,
      companyName: true,
      category: true,
      employmentType: true,
      workMode: true,
      experienceLevel: true,
      district: true,
      city: true,
      salaryMin: true,
      salaryMax: true,
      salaryPeriod: true,
      closingDate: true,
      description: true,
      responsibilities: true,
      requirements: true,
      sourceName: true,
      sourceUrl: true,
      applyMethods: true,
      externalUrl: true,
      applyEmail: true,
      status: true,
    },
  });
}

// ─── Claims ──────────────────────────────────────────────────────────────────

// Business profiles the user owns, for the claim form.
export async function ownBusinessProfiles(userId: string) {
  return db.businessProfile.findMany({
    where: { ownerId: userId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export type RequestResult =
  | { ok: true }
  | { ok: false; error: string; status: number };

export async function createClaimRequest(
  userId: string,
  jobId: string,
  input: {
    businessProfileId?: string | null;
    businessEmail?: string | null;
    message?: string | null;
  },
): Promise<RequestResult> {
  const job = await db.jobPosting.findFirst({
    where: {
      id: jobId,
      sourceType: "CURATED",
      status: { in: ["ACTIVE", "CLOSED", "EXPIRED"] },
    },
    select: { id: true },
  });
  if (!job)
    return {
      ok: false,
      error: "Only listings added by SLMarket Jobs can be claimed.",
      status: 404,
    };
  if (input.businessProfileId) {
    const own = await db.businessProfile.findFirst({
      where: { id: input.businessProfileId, ownerId: userId },
      select: { id: true },
    });
    if (!own)
      return {
        ok: false,
        error: "Choose one of your own business profiles.",
        status: 403,
      };
  }
  const open = await db.jobClaimRequest.findFirst({
    where: { jobId, requesterId: userId, status: "PENDING" },
    select: { id: true },
  });
  if (open)
    return {
      ok: false,
      error: "You already asked to claim this job. We will be in touch.",
      status: 409,
    };
  await db.jobClaimRequest.create({
    data: {
      jobId,
      requesterId: userId,
      businessProfileId: input.businessProfileId || null,
      businessEmail: input.businessEmail || null,
      message: input.message || null,
    },
  });
  return { ok: true };
}

export async function listClaimRequests(
  status: "PENDING" | "DONE" = "PENDING",
) {
  return db.jobClaimRequest.findMany({
    where:
      status === "PENDING"
        ? { status: "PENDING" }
        : { status: { not: "PENDING" } },
    orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      businessEmail: true,
      message: true,
      reviewNote: true,
      createdAt: true,
      job: {
        select: {
          id: true,
          slug: true,
          title: true,
          companyName: true,
          sourceUrl: true,
        },
      },
      requester: { select: { name: true, email: true } },
      businessProfile: { select: { id: true, name: true, slug: true } },
    },
  });
}

// Approval moves the job to the business profile: its owner becomes the
// poster, it shows the business name and logo, and it is an employer
// listing from then on. The source details are kept for the record.
export async function approveClaim(
  adminId: string,
  requestId: string,
  businessSlug: string,
  now = new Date(),
): Promise<RequestResult> {
  const req = await db.jobClaimRequest.findUnique({
    where: { id: requestId },
    select: { id: true, jobId: true, status: true },
  });
  if (!req || req.status !== "PENDING")
    return { ok: false, error: "This request is not open.", status: 409 };
  const business = await db.businessProfile.findUnique({
    where: { slug: businessSlug.trim() },
    select: { id: true, ownerId: true },
  });
  if (!business)
    return {
      ok: false,
      error: "No business profile with that address.",
      status: 400,
    };
  await db.$transaction([
    db.jobPosting.update({
      where: { id: req.jobId },
      data: {
        sourceType: "EMPLOYER",
        businessProfileId: business.id,
        postedById: business.ownerId,
        companyName: null,
        claimedAt: now,
        claimedByBusinessProfileId: business.id,
      },
    }),
    db.jobClaimRequest.update({
      where: { id: requestId },
      data: {
        status: "APPROVED",
        reviewedById: adminId,
        reviewedAt: now,
        businessProfileId: business.id,
      },
    }),
    // Any other open claims on the same job are settled by this one.
    db.jobClaimRequest.updateMany({
      where: { jobId: req.jobId, status: "PENDING", id: { not: requestId } },
      data: {
        status: "REJECTED",
        reviewedById: adminId,
        reviewedAt: now,
        reviewNote: "Claimed by another business.",
      },
    }),
  ]);
  await audit(adminId, "curated.claim.approve", "job", req.jobId, {
    requestId,
    businessProfileId: business.id,
  });
  return { ok: true };
}

export async function rejectClaim(
  adminId: string,
  requestId: string,
  note: string | null,
  now = new Date(),
): Promise<RequestResult> {
  const res = await db.jobClaimRequest.updateMany({
    where: { id: requestId, status: "PENDING" },
    data: {
      status: "REJECTED",
      reviewedById: adminId,
      reviewedAt: now,
      reviewNote: note,
    },
  });
  if (!res.count)
    return { ok: false, error: "This request is not open.", status: 409 };
  await audit(adminId, "curated.claim.reject", "claim", requestId);
  return { ok: true };
}

// ─── Removal requests ────────────────────────────────────────────────────────

export async function createRemovalRequest(
  jobId: string,
  input: {
    reason: RemovalReason;
    details: string | null;
    contactEmail: string | null;
  },
  requesterId: string | null,
): Promise<RequestResult> {
  const job = await db.jobPosting.findFirst({
    where: { id: jobId, status: { in: ["ACTIVE", "CLOSED", "EXPIRED"] } },
    select: { id: true },
  });
  if (!job) return { ok: false, error: "Job not found.", status: 404 };
  await db.jobRemovalRequest.create({ data: { jobId, requesterId, ...input } });
  return { ok: true };
}

export async function listRemovalRequests(
  status: "PENDING" | "DONE" = "PENDING",
) {
  return db.jobRemovalRequest.findMany({
    where:
      status === "PENDING"
        ? { status: "PENDING" }
        : { status: { not: "PENDING" } },
    orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" },
    take: 100,
    select: {
      id: true,
      reason: true,
      details: true,
      contactEmail: true,
      status: true,
      resolution: true,
      createdAt: true,
      resolvedAt: true,
      job: {
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          sourceType: true,
          companyName: true,
          business: { select: { name: true } },
        },
      },
    },
  });
}

// "remove" takes the job down (SUSPENDED, so it can be restored); "keep"
// closes the request with a note. Either way the request is done.
export async function resolveRemoval(
  adminId: string,
  requestId: string,
  action: "remove" | "keep",
  note: string | null,
  now = new Date(),
): Promise<RequestResult> {
  const req = await db.jobRemovalRequest.findUnique({
    where: { id: requestId },
    select: { jobId: true, status: true },
  });
  if (!req || req.status !== "PENDING")
    return { ok: false, error: "This request is not open.", status: 409 };
  const done = { resolvedById: adminId, resolvedAt: now, resolution: note };
  if (action === "remove") {
    await db.$transaction([
      db.jobPosting.update({
        where: { id: req.jobId },
        data: { status: "SUSPENDED", rejectionReason: "Removed on request" },
      }),
      db.jobRemovalRequest.updateMany({
        where: { jobId: req.jobId, status: "PENDING" },
        data: { status: "APPROVED", ...done },
      }),
    ]);
  } else {
    await db.jobRemovalRequest.update({
      where: { id: requestId },
      data: { status: "REJECTED", ...done },
    });
  }
  await audit(adminId, `removal.${action}`, "job", req.jobId, { requestId });
  return { ok: true };
}

// Counts for the admin navigation badge.
export async function openRequestCounts() {
  const [claims, removals, deadLinks] = await Promise.all([
    db.jobClaimRequest.count({ where: { status: "PENDING" } }),
    db.jobRemovalRequest.count({ where: { status: "PENDING" } }),
    db.jobPosting.count({
      where: {
        sourceType: "CURATED",
        status: "ACTIVE",
        sourceDeadAt: { not: null },
      },
    }),
  ]);
  return { claims, removals, deadLinks };
}

// ─── Weekly cron ─────────────────────────────────────────────────────────────

export async function closeExpiredCurated(now = new Date()): Promise<number> {
  const res = await db.jobPosting.updateMany({
    where: {
      sourceType: "CURATED",
      status: "ACTIVE",
      closingDate: { lt: now },
    },
    data: { status: "EXPIRED" },
  });
  return res.count;
}

type Fetch = (url: string, init: RequestInit) => Promise<{ status: number }>;

// HEAD each live curated listing's source link, oldest check first, at
// most `limit` per run, one at a time with a pause between, so no site
// gets more than a trickle. Gone (404/410/no such host) sets sourceDeadAt
// for the admin list; a working link sets lastVerifiedAt and clears it.
export async function checkCuratedSources(
  opts: {
    fetchFn?: Fetch;
    limit?: number;
    pauseMs?: number;
    timeoutMs?: number;
    now?: Date;
  } = {},
) {
  const {
    fetchFn = fetch,
    limit = 40,
    pauseMs = 1500,
    timeoutMs = 8000,
    now = new Date(),
  } = opts;
  const jobs = await db.jobPosting.findMany({
    where: {
      sourceType: "CURATED",
      status: "ACTIVE",
      sourceUrl: { not: null },
    },
    orderBy: { lastVerifiedAt: { sort: "asc", nulls: "first" } },
    take: limit,
    select: { id: true, sourceUrl: true, sourceDeadAt: true },
  });
  const tally: Record<LinkState, number> = { ok: 0, dead: 0, unknown: 0 };
  for (const [i, job] of jobs.entries()) {
    if (i > 0 && pauseMs) await new Promise((r) => setTimeout(r, pauseMs));
    let state: LinkState;
    try {
      const res = await fetchFn(job.sourceUrl!, {
        method: "HEAD",
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "User-Agent": "SLMarketJobsLinkCheck/1.0" },
      });
      state = linkStateFromStatus(res.status);
    } catch (err) {
      state = linkStateFromError(err);
    }
    tally[state]++;
    if (state === "ok")
      await db.jobPosting.update({
        where: { id: job.id },
        data: { lastVerifiedAt: now, sourceDeadAt: null },
      });
    else if (state === "dead" && !job.sourceDeadAt)
      await db.jobPosting.update({
        where: { id: job.id },
        data: { sourceDeadAt: now },
      });
  }
  return { checked: jobs.length, ...tally };
}
