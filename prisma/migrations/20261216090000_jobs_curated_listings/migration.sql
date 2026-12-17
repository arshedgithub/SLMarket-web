-- CreateEnum
CREATE TYPE "JobSourceType" AS ENUM ('EMPLOYER', 'CURATED');

-- CreateEnum
CREATE TYPE "JobRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "job_postings" ADD COLUMN     "claimedAt" TIMESTAMP(3),
ADD COLUMN     "claimedByBusinessProfileId" TEXT,
ADD COLUMN     "companyName" TEXT,
ADD COLUMN     "curatedById" TEXT,
ADD COLUMN     "lastVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "sourceDeadAt" TIMESTAMP(3),
ADD COLUMN     "sourceName" TEXT,
ADD COLUMN     "sourceType" "JobSourceType" NOT NULL DEFAULT 'EMPLOYER',
ADD COLUMN     "sourceUrl" TEXT;

-- CreateTable
CREATE TABLE "job_claim_requests" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "businessProfileId" TEXT,
    "businessEmail" TEXT,
    "message" TEXT,
    "status" "JobRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_claim_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_removal_requests" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "contactEmail" TEXT,
    "requesterId" TEXT,
    "status" "JobRequestStatus" NOT NULL DEFAULT 'PENDING',
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_removal_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_claim_requests_status_createdAt_idx" ON "job_claim_requests"("status", "createdAt");

-- CreateIndex
CREATE INDEX "job_claim_requests_jobId_idx" ON "job_claim_requests"("jobId");

-- CreateIndex
CREATE INDEX "job_removal_requests_status_createdAt_idx" ON "job_removal_requests"("status", "createdAt");

-- CreateIndex
CREATE INDEX "job_removal_requests_jobId_idx" ON "job_removal_requests"("jobId");

-- CreateIndex
CREATE INDEX "job_postings_sourceType_status_idx" ON "job_postings"("sourceType", "status");

-- AddForeignKey
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_curatedById_fkey" FOREIGN KEY ("curatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_claimedByBusinessProfileId_fkey" FOREIGN KEY ("claimedByBusinessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_claim_requests" ADD CONSTRAINT "job_claim_requests_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job_postings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_claim_requests" ADD CONSTRAINT "job_claim_requests_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_claim_requests" ADD CONSTRAINT "job_claim_requests_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_claim_requests" ADD CONSTRAINT "job_claim_requests_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_removal_requests" ADD CONSTRAINT "job_removal_requests_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job_postings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_removal_requests" ADD CONSTRAINT "job_removal_requests_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_removal_requests" ADD CONSTRAINT "job_removal_requests_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Search: a curated listing has no business profile, so its companyName
-- stands in for the employer name.
CREATE OR REPLACE FUNCTION job_postings_search_vector() RETURNS trigger AS $$
DECLARE
  employer TEXT;
BEGIN
  SELECT b.name INTO employer FROM business_profiles b WHERE b.id = NEW."businessProfileId";
  employer := coalesce(employer, NEW."companyName");
  NEW."searchVector" :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', array_to_string(NEW.skills, ' ')), 'B') ||
    setweight(to_tsvector('simple', coalesce(employer, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.description, '')), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER job_postings_search_vector_trigger ON job_postings;
CREATE TRIGGER job_postings_search_vector_trigger
  BEFORE INSERT OR UPDATE OF title, description, skills, "businessProfileId", "companyName"
  ON job_postings
  FOR EACH ROW EXECUTE FUNCTION job_postings_search_vector();
