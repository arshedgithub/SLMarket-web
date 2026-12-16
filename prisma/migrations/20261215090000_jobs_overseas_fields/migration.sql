-- Overseas job details and the salary currency. Additive: existing rows
-- get LKR and no destination.
ALTER TABLE "job_postings" ADD COLUMN "salaryCurrency" TEXT NOT NULL DEFAULT 'LKR';
ALTER TABLE "job_postings" ADD COLUMN "destinationCountry" TEXT;
ALTER TABLE "job_postings" ADD COLUMN "destinationCity" TEXT;

CREATE INDEX "job_postings_isForeignEmployment_destinationCountry_idx"
  ON "job_postings"("isForeignEmployment", "destinationCountry");
