import { db } from "@/lib/db";
import { cardSelect, live } from "./queries";
import { canSaveJob, canUseCandidateArea, type Actor } from "./access";

/*
 * Saved jobs (the heart on a job card). Rows only ever link a user to a
 * job; nothing about the user is exposed to employers.
 */

export const MAX_SAVED_JOBS = 500;

// Which of these jobs the user has saved, for rendering hearts.
export async function getSavedJobIds(
  userId: string | null | undefined,
  jobIds: readonly string[],
): Promise<Set<string>> {
  if (!userId || jobIds.length === 0) return new Set();
  const rows = await db.jobSaved.findMany({
    where: { userId, jobId: { in: [...jobIds] } },
    select: { jobId: true },
  });
  return new Set(rows.map((r) => r.jobId));
}

// The actor's own saved jobs that are still open, newest save first.
export async function listSavedJobs(actor: Actor, now = new Date()) {
  if (!actor || !canUseCandidateArea(actor)) return [];
  const rows = await db.jobSaved.findMany({
    where: { userId: actor.userId, job: live(now) },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { job: { select: cardSelect } },
  });
  return rows.map((r) => r.job);
}

export type SaveResult = "saved" | "not-found" | "limit" | "forbidden";

export async function saveJob(
  actor: Actor,
  jobId: string,
): Promise<SaveResult> {
  if (!actor) return "forbidden";
  const userId = actor.userId;
  const job = await db.jobPosting.findFirst({
    where: { id: jobId, ...live(new Date()) },
    select: { status: true },
  });
  if (!job || !canSaveJob(actor, job)) return "not-found";
  const count = await db.jobSaved.count({ where: { userId } });
  if (count >= MAX_SAVED_JOBS) {
    const existing = await db.jobSaved.findUnique({
      where: { userId_jobId: { userId, jobId } },
      select: { id: true },
    });
    if (!existing) return "limit";
  }
  await db.jobSaved.upsert({
    where: { userId_jobId: { userId, jobId } },
    create: { userId, jobId },
    update: {},
  });
  return "saved";
}

// Removes the actor's own row only: the userId condition is what makes
// canManageSavedJob true for every row this can touch.
export async function unsaveJob(actor: Actor, jobId: string): Promise<boolean> {
  if (!actor || !canUseCandidateArea(actor)) return false;
  await db.jobSaved.deleteMany({ where: { userId: actor.userId, jobId } });
  return true;
}
