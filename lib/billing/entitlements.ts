import { db } from "@/lib/db";

/*
 * Fair-use limits for posting jobs. v1 is free (PAYMENTS_ENABLED stays off),
 * so these are abuse limits, not a paywall. They come from the business's
 * plan (subscription_plans.limits JSON, e.g. {"jobPostsPerDay": 5,
 * "activeJobs": 20}); a missing or bad value falls back to the defaults
 * below. A private employer (no business page) gets the free plan's limits.
 */

export type JobLimits = { jobPostsPerDay: number; activeJobs: number };

export const DEFAULT_JOB_LIMITS: JobLimits = {
  jobPostsPerDay: 5,
  activeJobs: 20,
};

const positiveInt = (v: unknown): number | null =>
  typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 10_000
    ? v
    : null;

// Pure: plan JSON in, limits out.
export function jobLimitsFrom(limits: unknown): JobLimits {
  const l = (limits && typeof limits === "object" ? limits : {}) as Record<
    string,
    unknown
  >;
  return {
    jobPostsPerDay:
      positiveInt(l.jobPostsPerDay) ?? DEFAULT_JOB_LIMITS.jobPostsPerDay,
    activeJobs: positiveInt(l.activeJobs) ?? DEFAULT_JOB_LIMITS.activeJobs,
  };
}

// The limits for posting under a business page (its active plan) or as a
// private employer (the free plan).
export async function jobLimitsFor(
  businessProfileId: string | null,
  now = new Date(),
): Promise<JobLimits> {
  if (businessProfileId) {
    const sub = await db.businessSubscription.findUnique({
      where: { businessProfileId },
      select: {
        status: true,
        currentPeriodEnd: true,
        plan: { select: { limits: true } },
      },
    });
    if (sub && sub.status === "ACTIVE" && sub.currentPeriodEnd > now)
      return jobLimitsFrom(sub.plan.limits);
  }
  const free = await db.subscriptionPlan.findUnique({
    where: { name: "free" },
    select: { limits: true },
  });
  return jobLimitsFrom(free?.limits);
}

export type LimitCheck =
  | { ok: true }
  | { ok: false; code: "daily_posts" | "active_jobs"; limit: number };

// Pure: usage in, verdict out.
export function checkJobLimits(
  limits: JobLimits,
  usage: { postedLast24h: number; activeOrPending: number },
  opts: { creating: boolean },
): LimitCheck {
  if (opts.creating && usage.postedLast24h >= limits.jobPostsPerDay)
    return { ok: false, code: "daily_posts", limit: limits.jobPostsPerDay };
  if (usage.activeOrPending >= limits.activeJobs)
    return { ok: false, code: "active_jobs", limit: limits.activeJobs };
  return { ok: true };
}
