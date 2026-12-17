import type {
  JobCvStatus,
  JobProfileVisibility,
  JobStatus,
} from "@prisma/client";

/*
 * Who may see or change what on the jobs site. The one access-control
 * layer: every API route and server component asks these functions, never
 * its own ad-hoc check. Pure (facts in, boolean out); loaders fetch the
 * facts. Default is deny.
 *
 * "Employer of a job" = the user who posted it, or the owner of the
 * business profile it is posted under.
 */

export type Actor = {
  userId: string;
  role: "ADMIN" | "USER";
} | null; // null = anonymous

export type JobFacts = {
  postedById: string;
  businessOwnerId: string | null;
  status: JobStatus;
};

export type ApplicationFacts = {
  candidateUserId: string;
  anonymized: boolean; // retention job ran: contact data is gone
  job: JobFacts;
};

export type CvFacts = {
  ownerUserId: string;
  status: JobCvStatus;
};

export type ProfileFacts = {
  userId: string;
  visibility: JobProfileVisibility;
};

const isAdmin = (a: Actor): boolean => a?.role === "ADMIN";

export function isEmployerOf(actor: Actor, job: JobFacts): boolean {
  if (!actor) return false;
  return (
    actor.userId === job.postedById || actor.userId === job.businessOwnerId
  );
}

// ─── Jobs ────────────────────────────────────────────────────────────────────

// Statuses anyone may open (closed and expired pages show "This job has
// closed"). The rest are visible to the employer and admins only.
const PUBLIC_JOB_STATUSES: ReadonlySet<JobStatus> = new Set([
  "ACTIVE",
  "CLOSED",
  "EXPIRED",
]);

export function canViewJob(actor: Actor, job: JobFacts): boolean {
  return (
    PUBLIC_JOB_STATUSES.has(job.status) ||
    isAdmin(actor) ||
    isEmployerOf(actor, job)
  );
}

export function canEditJob(actor: Actor, job: JobFacts): boolean {
  if (isAdmin(actor)) return true;
  // A suspended job stays locked until an admin acts on it.
  return isEmployerOf(actor, job) && job.status !== "SUSPENDED";
}

export function canApplyToJob(actor: Actor, job: JobFacts): boolean {
  return !!actor && job.status === "ACTIVE" && !isEmployerOf(actor, job);
}

export const canModerateJobs = (actor: Actor) => isAdmin(actor);

// ─── Applications ────────────────────────────────────────────────────────────

export function canViewApplication(
  actor: Actor,
  app: ApplicationFacts,
): boolean {
  if (!actor) return false;
  return (
    isAdmin(actor) ||
    actor.userId === app.candidateUserId ||
    isEmployerOf(actor, app.job)
  );
}

// Phone and email in the snapshot: only the employer who received the
// application (and admins), and never after anonymisation.
export function canViewApplicantContact(
  actor: Actor,
  app: ApplicationFacts,
): boolean {
  if (app.anonymized) return false;
  return isAdmin(actor) || isEmployerOf(actor, app.job);
}

export function canUpdateApplicationStatus(
  actor: Actor,
  app: ApplicationFacts,
): boolean {
  return isAdmin(actor) || isEmployerOf(actor, app.job);
}

export function canWithdrawApplication(
  actor: Actor,
  app: ApplicationFacts,
): boolean {
  return !!actor && actor.userId === app.candidateUserId;
}

// ─── CVs ─────────────────────────────────────────────────────────────────────

// The owner always; an admin; or an employer who received an application
// that carries this CV (applications = those the CV is attached to).
export function canViewCv(
  actor: Actor,
  cv: CvFacts,
  applications: readonly ApplicationFacts[],
): boolean {
  if (!actor || cv.status !== "READY") return false;
  if (actor.userId === cv.ownerUserId || isAdmin(actor)) return true;
  return applications.some(
    (app) =>
      !app.anonymized &&
      app.candidateUserId === cv.ownerUserId &&
      isEmployerOf(actor, app.job),
  );
}

export function canManageCv(actor: Actor, cv: CvFacts): boolean {
  return !!actor && actor.userId === cv.ownerUserId && cv.status !== "DELETED";
}

// ─── Candidate profiles ──────────────────────────────────────────────────────

// receivedApplication: the actor is the employer of a job this candidate
// applied to. isVerifiedEmployer: owns a verified, active business profile.
export function canViewCandidateProfile(
  actor: Actor,
  profile: ProfileFacts,
  ctx: { receivedApplication: boolean; isVerifiedEmployer: boolean },
): boolean {
  if (!actor) return false;
  if (actor.userId === profile.userId || isAdmin(actor)) return true;
  switch (profile.visibility) {
    case "PRIVATE":
      return false;
    case "APPLIED_ONLY":
      return ctx.receivedApplication;
    case "EMPLOYERS":
      return ctx.receivedApplication || ctx.isVerifiedEmployer;
  }
}

// ─── Government ──────────────────────────────────────────────────────────────

export const canManageGovernment = (actor: Actor) => isAdmin(actor);

// ─── Candidate area ──────────────────────────────────────────────────────────

// /me pages and their APIs: any signed-in user, and only ever their own
// rows (every query is scoped to actor.userId).
export const canUseCandidateArea = (actor: Actor): boolean => !!actor;

// Saving a job: signed in, and the job is open.
export function canSaveJob(
  actor: Actor,
  job: Pick<JobFacts, "status">,
): boolean {
  return !!actor && job.status === "ACTIVE";
}

// A saved-job row belongs to one user; nobody else (admins included) sees
// or changes another person's saved jobs.
export function canManageSavedJob(
  actor: Actor,
  saved: { userId: string },
): boolean {
  return !!actor && actor.userId === saved.userId;
}
