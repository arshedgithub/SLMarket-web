import { db } from "@/lib/db";
import { cardSelect, live } from "./queries";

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

// The user's saved jobs that are still open, newest save first.
export async function listSavedJobs(userId: string, now = new Date()) {
  const rows = await db.jobSaved.findMany({
    where: { userId, job: live(now) },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { job: { select: cardSelect } },
  });
  return rows.map((r) => r.job);
}

export type SaveResult = "saved" | "not-found" | "limit";

export async function saveJob(userId: string, jobId: string): Promise<SaveResult> {
  const job = await db.jobPosting.findFirst({
    where: { id: jobId, ...live(new Date()) },
    select: { id: true },
  });
  if (!job) return "not-found";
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

export async function unsaveJob(userId: string, jobId: string): Promise<void> {
  await db.jobSaved.deleteMany({ where: { userId, jobId } });
}
