import type { JobStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { inAppApplyEnabled } from "@/lib/flags";
import { DISTRICT_CENTRES } from "@/lib/business/directory/geo";
import {
  checkJobLimits,
  jobLimitsFor,
  type LimitCheck,
} from "@/lib/billing/entitlements";
import { createNotification } from "@/lib/messaging/server";
import { canEditJob, canModerateJobs, type Actor } from "./access";
import {
  canExtend,
  DELETE_AFTER_DAYS,
  isEnded,
  purgeCutoff,
} from "./lifecycle";
import {
  MAX_OPEN_DAYS,
  parseJobPosting,
  type JobPostingFields,
} from "./postingSchema";
import { isJobBenefit, isJobCategory } from "./taxonomy";
import { jobPath } from "./routes";
import { uniqueSlug } from "./slug";
import { jobsUrl } from "@/lib/site/config";

/*
 * Employer posting and admin moderation: every database read and write for
 * them. Access decisions come from lib/jobs/access.ts; limits from
 * lib/billing/entitlements.ts.
 *
 * Moderation (pre-moderation unless trusted):
 *   - a verified, active business page publishes straight away
 *   - everyone else, and every overseas job, waits in /admin/jobs/moderation
 *   - an edit by someone who needs review sends a live job back to review
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function postingContext() {
  return {
    inAppApply: inAppApplyEnabled(),
    isCategory: isJobCategory,
    isDistrict: (d: string) => d in DISTRICT_CENTRES,
    isBenefit: isJobBenefit,
  };
}

export const validatePosting = (input: unknown, now = new Date()) =>
  parseJobPosting(input, { ...postingContext(), now });

// Pure: does this posting need a person to look at it first?
export function needsReview(opts: {
  businessVerified: boolean;
  isForeignEmployment: boolean;
}): boolean {
  return !opts.businessVerified || opts.isForeignEmployment;
}

export type PostingError = {
  ok: false;
  status: 400 | 403 | 404 | 409 | 429;
  message: string;
  code?: Extract<LimitCheck, { ok: false }>["code"];
};

export type PostingResult =
  | { ok: true; id: string; slug: string; status: JobStatus }
  | PostingError;

const LIMIT_MESSAGE = {
  daily_posts: (n: number) =>
    `You can post up to ${n} jobs a day. Try again tomorrow.`,
  active_jobs: (n: number) =>
    `You can have up to ${n} open jobs. Close one to post another.`,
};

// The business a posting goes under: one the user owns and that is not
// disabled, or none ("Private employer").
async function businessFor(userId: string, businessProfileId: string | null) {
  if (!businessProfileId) return { ok: true as const, business: null };
  const b = await db.businessProfile.findFirst({
    where: {
      id: businessProfileId,
      ownerId: userId,
      status: { not: "DISABLED" },
    },
    select: { id: true, isVerified: true, status: true },
  });
  return b ? { ok: true as const, business: b } : { ok: false as const };
}

// Jobs that count towards the limits: everything this user posted, plus
// everything under the business.
async function usage(
  userId: string,
  businessProfileId: string | null,
  now: Date,
) {
  const scope: Prisma.JobPostingWhereInput = businessProfileId
    ? { OR: [{ postedById: userId }, { businessProfileId }] }
    : { postedById: userId };
  const [postedLast24h, activeOrPending] = await Promise.all([
    db.jobPosting.count({
      where: { ...scope, createdAt: { gte: new Date(now.getTime() - DAY_MS) } },
    }),
    db.jobPosting.count({
      where: { ...scope, status: { in: ["ACTIVE", "PENDING_REVIEW"] } },
    }),
  ]);
  return { postedLast24h, activeOrPending };
}

const toRow = (f: JobPostingFields) => ({
  title: f.title,
  category: f.category,
  employmentType: f.employmentType,
  workMode: f.workMode,
  experienceLevel: f.experienceLevel,
  vacancies: f.vacancies,
  education: f.education,
  shiftDetails: f.shiftDetails,
  district: f.district,
  city: f.city,
  salaryMin: f.salaryMin ?? null,
  salaryMax: f.salaryMax ?? null,
  salaryCurrency: f.salaryCurrency,
  salaryPeriod: f.salaryPeriod,
  salaryVisible: f.salaryVisible,
  benefits: f.benefits,
  description: f.description,
  responsibilities: f.responsibilities,
  requirements: f.requirements,
  skills: f.skills,
  closingDate: f.closingDate,
  isWalkIn: f.isWalkIn,
  walkInAt: f.walkInAt ?? null,
  walkInLocation: f.walkInLocation ?? null,
  isUrgent: f.isUrgent,
  isForeignEmployment: f.isForeignEmployment,
  agencyLicenseNo: f.agencyLicenseNo,
  destinationCountry: f.destinationCountry ?? null,
  destinationCity: f.destinationCity,
  applyMethods: f.applyMethods,
  externalUrl: f.externalUrl ?? null,
  externalDomain: f.externalDomain,
  applyWhatsapp: f.applyWhatsapp ?? null,
  applyEmail: f.applyEmail ?? null,
});

// ─── Create ──────────────────────────────────────────────────────────────────

export async function createJobPosting(
  actor: NonNullable<Actor>,
  businessProfileId: string | null,
  fields: JobPostingFields,
  now = new Date(),
): Promise<PostingResult> {
  const owned = await businessFor(actor.userId, businessProfileId);
  if (!owned.ok)
    return {
      ok: false,
      status: 403,
      message: "Choose one of your own business pages.",
    };
  const business = owned.business;

  const limits = await jobLimitsFor(business?.id ?? null, now);
  const verdict = checkJobLimits(
    limits,
    await usage(actor.userId, business?.id ?? null, now),
    { creating: true },
  );
  if (!verdict.ok)
    return {
      ok: false,
      status: 429,
      code: verdict.code,
      message: LIMIT_MESSAGE[verdict.code](verdict.limit),
    };

  const review = needsReview({
    businessVerified: !!business?.isVerified && business.status === "ACTIVE",
    isForeignEmployment: fields.isForeignEmployment,
  });
  const job = await db.jobPosting.create({
    data: {
      ...toRow(fields),
      slug: await uniqueSlug(fields.title),
      postedById: actor.userId,
      businessProfileId: business?.id ?? null,
      sourceType: "EMPLOYER",
      status: review ? "PENDING_REVIEW" : "ACTIVE",
      publishedAt: review ? null : now,
    },
    select: { id: true, slug: true, status: true },
  });
  return { ok: true, ...job };
}

// ─── The employer's own jobs ─────────────────────────────────────────────────

const employerScope = (userId: string): Prisma.JobPostingWhereInput => ({
  sourceType: "EMPLOYER",
  OR: [{ postedById: userId }, { business: { ownerId: userId } }],
});

export async function listEmployerJobs(userId: string) {
  return db.jobPosting.findMany({
    where: employerScope(userId),
    orderBy: [{ updatedAt: "desc" }],
    take: 200,
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      rejectionReason: true,
      district: true,
      closingDate: true,
      endedAt: true,
      updatedAt: true,
      publishedAt: true,
      createdAt: true,
      viewCount: true,
      business: { select: { name: true } },
      _count: {
        select: { applications: true, saved: true, externalClicks: true },
      },
    },
  });
}

// One job for its edit form, only for someone allowed to edit it.
export async function getEditableJob(actor: Actor, id: string) {
  const job = await db.jobPosting.findFirst({
    where: { id, sourceType: "EMPLOYER" },
    include: { business: { select: { ownerId: true, name: true } } },
  });
  if (!job) return null;
  const facts = {
    postedById: job.postedById,
    businessOwnerId: job.business?.ownerId ?? null,
    status: job.status,
  };
  return canEditJob(actor, facts) ? job : null;
}

// ─── Edit, close, repost ─────────────────────────────────────────────────────

export async function updateJobPosting(
  actor: NonNullable<Actor>,
  id: string,
  fields: JobPostingFields,
): Promise<PostingResult> {
  const job = await getEditableJob(actor, id);
  if (!job) return { ok: false, status: 404, message: "Job not found." };
  const business = job.businessProfileId
    ? await db.businessProfile.findUnique({
        where: { id: job.businessProfileId },
        select: { isVerified: true, status: true },
      })
    : null;
  const review = needsReview({
    businessVerified: !!business?.isVerified && business.status === "ACTIVE",
    isForeignEmployment: fields.isForeignEmployment,
  });
  // Live or rejected jobs go (back) to review when they need it; a closed
  // or expired job keeps its status (reposting reopens it).
  let status: JobStatus = job.status;
  if (job.status === "REJECTED") status = "PENDING_REVIEW";
  else if (job.status === "ACTIVE" && review && actor.role !== "ADMIN")
    status = "PENDING_REVIEW";

  const updated = await db.jobPosting.update({
    where: { id },
    data: {
      ...toRow(fields),
      status,
      ...(status === "PENDING_REVIEW" ? { rejectionReason: null } : {}),
    },
    select: { id: true, slug: true, status: true },
  });
  return { ok: true, ...updated };
}

export async function closeJob(
  actor: NonNullable<Actor>,
  id: string,
): Promise<PostingResult> {
  const job = await getEditableJob(actor, id);
  if (!job) return { ok: false, status: 404, message: "Job not found." };
  if (job.status !== "ACTIVE" && job.status !== "PENDING_REVIEW")
    return { ok: false, status: 409, message: "Only open jobs can be closed." };
  const updated = await db.jobPosting.update({
    where: { id },
    data: { status: "CLOSED", endedAt: new Date() },
    select: { id: true, slug: true, status: true },
  });
  return { ok: true, ...updated };
}

// Move the closing date: any time while the job is open, or within a week
// of it closing or expiring (which reopens it). A job that was live before
// goes live again; one never approved goes back to review. Reopening counts
// towards the open-jobs limit, not the daily one.
export async function extendJob(
  actor: NonNullable<Actor>,
  id: string,
  rawDate: unknown,
  now = new Date(),
): Promise<PostingResult> {
  const job = await getEditableJob(actor, id);
  if (!job) return { ok: false, status: 404, message: "Job not found." };
  if (!canExtend(job, now))
    return {
      ok: false,
      status: 409,
      message: `This job ended more than ${DELETE_AFTER_DAYS} days ago. Post it again as a new job.`,
    };
  const date =
    typeof rawDate === "string" || rawDate instanceof Date
      ? new Date(rawDate)
      : null;
  if (!date || Number.isNaN(date.getTime()) || date.getTime() <= now.getTime())
    return {
      ok: false,
      status: 400,
      message: "Choose a closing date in the future.",
    };
  if (date.getTime() > now.getTime() + MAX_OPEN_DAYS * DAY_MS)
    return {
      ok: false,
      status: 400,
      message: `A job can stay open for up to ${MAX_OPEN_DAYS} days.`,
    };

  const reopening = isEnded(job.status);
  if (reopening) {
    const limits = await jobLimitsFor(job.businessProfileId, now);
    const verdict = checkJobLimits(
      limits,
      await usage(actor.userId, job.businessProfileId, now),
      { creating: false },
    );
    if (!verdict.ok)
      return {
        ok: false,
        status: 429,
        code: verdict.code,
        message: LIMIT_MESSAGE[verdict.code](verdict.limit),
      };
  }
  const pastWalkIn = !!job.walkInAt && job.walkInAt.getTime() <= now.getTime();
  const updated = await db.jobPosting.update({
    where: { id },
    data: {
      closingDate: date,
      ...(reopening
        ? {
            status: job.publishedAt ? "ACTIVE" : "PENDING_REVIEW",
            endedAt: null,
          }
        : {}),
      // An old walk-in date would be in the past.
      ...(pastWalkIn
        ? { isWalkIn: false, walkInAt: null, walkInLocation: null }
        : {}),
    },
    select: { id: true, slug: true, status: true },
  });
  return { ok: true, ...updated };
}

// ─── Expiry (daily cron, api/cron/expire) ────────────────────────────────────

export async function expireJobs(now = new Date()): Promise<number> {
  const res = await db.jobPosting.updateMany({
    where: { status: "ACTIVE", closingDate: { lt: now } },
    data: { status: "EXPIRED", endedAt: now },
  });
  return res.count;
}

// Delete jobs that closed or expired more than a week ago (lifecycle.ts).
// Saves, apply clicks and claim/removal requests go with them (cascade).
export async function purgeEndedJobs(now = new Date()): Promise<number> {
  const cutoff = purgeCutoff(now);
  const res = await db.jobPosting.deleteMany({
    where: {
      status: { in: ["CLOSED", "EXPIRED"] },
      OR: [
        { endedAt: { lt: cutoff } },
        { endedAt: null, closingDate: { lt: cutoff } },
        { endedAt: null, closingDate: null, updatedAt: { lt: cutoff } },
      ],
    },
  });
  return res.count;
}

// ─── Admin moderation ────────────────────────────────────────────────────────

export async function listJobsForModeration(
  view: "pending" | "live" = "pending",
) {
  return db.jobPosting.findMany({
    where:
      view === "pending"
        ? { status: "PENDING_REVIEW" }
        : { status: { in: ["ACTIVE", "SUSPENDED"] }, sourceType: "EMPLOYER" },
    orderBy:
      view === "pending"
        ? { updatedAt: "asc" }
        : { publishedAt: { sort: "desc", nulls: "last" } },
    take: 100,
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      description: true,
      category: true,
      district: true,
      city: true,
      isForeignEmployment: true,
      agencyLicenseNo: true,
      destinationCountry: true,
      salaryMin: true,
      salaryMax: true,
      salaryCurrency: true,
      applyMethods: true,
      externalUrl: true,
      updatedAt: true,
      createdAt: true,
      business: { select: { name: true, slug: true, isVerified: true } },
      postedBy: { select: { name: true, email: true } },
    },
  });
}

export type ModerationAction = "approve" | "reject" | "suspend" | "restore";

export async function moderateJob(
  actor: Actor,
  id: string,
  action: ModerationAction,
  reason: string | null,
  now = new Date(),
): Promise<PostingResult> {
  if (!actor || !canModerateJobs(actor))
    return { ok: false, status: 403, message: "Admins only." };
  const job = await db.jobPosting.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      publishedAt: true,
      postedById: true,
    },
  });
  if (!job) return { ok: false, status: 404, message: "Job not found." };

  const allowed: Record<ModerationAction, JobStatus[]> = {
    approve: ["PENDING_REVIEW"],
    reject: ["PENDING_REVIEW"],
    suspend: ["ACTIVE", "PENDING_REVIEW"],
    restore: ["SUSPENDED"],
  };
  if (!allowed[action].includes(job.status))
    return {
      ok: false,
      status: 409,
      message: `This job is ${job.status.toLowerCase()}; it cannot be ${action}d.`,
    };
  if ((action === "reject" || action === "suspend") && !reason)
    return {
      ok: false,
      status: 400,
      message: "Give a reason. The employer sees it.",
    };

  const data: Prisma.JobPostingUpdateInput =
    action === "approve" || action === "restore"
      ? {
          status: "ACTIVE",
          publishedAt: job.publishedAt ?? now,
          rejectionReason: null,
        }
      : {
          status: action === "reject" ? "REJECTED" : "SUSPENDED",
          rejectionReason: reason,
        };
  const updated = await db.jobPosting.update({
    where: { id },
    data: { ...data, reviewedById: actor.userId, reviewedAt: now },
    select: { id: true, slug: true, status: true },
  });
  await db.jobAdminAuditLog.create({
    data: {
      adminUserId: actor.userId,
      action: `job.${action}`,
      targetType: "job",
      targetId: id,
    },
  });

  // Tell the employer (best effort; never blocks the decision).
  if (action !== "restore") {
    const approved = action === "approve";
    void createNotification({
      userId: job.postedById,
      type: approved ? "job_approved" : "job_rejected",
      title: approved
        ? "Your job is live"
        : action === "reject"
          ? "Your job was not approved"
          : "Your job was taken down",
      body: approved ? job.title : `${job.title}: ${reason}`,
      link: jobsUrl(approved ? jobPath(job) : "/employer/jobs", "en"),
    }).catch(() => {});
  }
  return { ok: true, ...updated };
}

export async function pendingModerationCount() {
  return db.jobPosting.count({ where: { status: "PENDING_REVIEW" } });
}

// Business pages the user can post under.
export async function postingBusinesses(userId: string) {
  return db.businessProfile.findMany({
    where: { ownerId: userId, status: { not: "DISABLED" } },
    select: { id: true, name: true, isVerified: true },
    orderBy: { createdAt: "asc" },
  });
}
