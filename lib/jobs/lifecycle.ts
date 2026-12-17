import type { JobStatus } from "@prisma/client";

/*
 * What happens to a job after it stops taking applications.
 *   - An open job (live or being checked) can have its closing date moved
 *     at any time, up to MAX_OPEN_DAYS ahead.
 *   - A closed or expired job can be reopened with a new closing date for
 *     DELETE_AFTER_DAYS after it ended.
 *   - After that it is deleted from the database by the daily cron
 *     (purgeEndedJobs), with its saves, clicks and requests.
 * Pure, so the pages, API and cron share the same rule.
 */

export const DELETE_AFTER_DAYS = 7;
const DAY_MS = 86_400_000;

type Ended = {
  status: JobStatus;
  endedAt: Date | null;
  closingDate: Date | null;
  updatedAt: Date;
};

const ENDED: readonly JobStatus[] = ["CLOSED", "EXPIRED"];
export const isEnded = (status: JobStatus) => ENDED.includes(status);

// When it ended. Rows from before endedAt existed use the closing date
// (expired) or the last update (closed by hand).
export const endedOn = (job: Ended): Date =>
  job.endedAt ?? job.closingDate ?? job.updatedAt;

// The day it will be deleted, for ended jobs only.
export const deletesOn = (job: Ended): Date | null =>
  isEnded(job.status)
    ? new Date(endedOn(job).getTime() + DELETE_AFTER_DAYS * DAY_MS)
    : null;

export function canExtend(job: Ended, now = new Date()): boolean {
  if (job.status === "ACTIVE" || job.status === "PENDING_REVIEW") return true;
  const del = deletesOn(job);
  return !!del && del.getTime() > now.getTime();
}

// Ended jobs whose week is over (Prisma where clause, see purgeEndedJobs).
export const purgeCutoff = (now = new Date()) =>
  new Date(now.getTime() - DELETE_AFTER_DAYS * DAY_MS);
