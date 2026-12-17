-- Remote and overseas jobs may have no Sri Lanka district; experience may be
-- left unspecified. Additive: only NOT NULL is dropped (defaults stay).
ALTER TABLE "job_postings" ALTER COLUMN "district" DROP NOT NULL;
ALTER TABLE "job_postings" ALTER COLUMN "experienceLevel" DROP NOT NULL;

-- When a job was closed or expired; it is deleted 7 days later unless the
-- employer extends it (lib/jobs/lifecycle.ts). Null on open jobs and on rows
-- from before this column (those fall back to closingDate / updatedAt).
ALTER TABLE "job_postings" ADD COLUMN "endedAt" TIMESTAMP(3);
