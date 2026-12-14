-- SLMarket Jobs foundation: job_* tables, government gazette tables, the
-- credit ledger and plan limits. Additive only: nothing existing changes
-- shape, so the previous release keeps working while this deploys.

-- Typo-tolerant title search (trigram index below). Neon supports it.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateEnum
CREATE TYPE "JobEmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'TEMPORARY');

-- CreateEnum
CREATE TYPE "JobWorkMode" AS ENUM ('ONSITE', 'HYBRID', 'REMOTE');

-- CreateEnum
CREATE TYPE "JobSalaryPeriod" AS ENUM ('HOUR', 'DAY', 'MONTH', 'YEAR');

-- CreateEnum
CREATE TYPE "JobExperienceLevel" AS ENUM ('NONE', 'UNDER_1_YEAR', 'ONE_TO_3_YEARS', 'THREE_TO_5_YEARS', 'FIVE_PLUS_YEARS');

-- CreateEnum
CREATE TYPE "JobApplyMethod" AS ENUM ('EASY_APPLY', 'CV_APPLY', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'CLOSED', 'EXPIRED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "JobApplicationStatus" AS ENUM ('SENT', 'VIEWED', 'SHORTLISTED', 'INTERVIEW', 'HIRED', 'NOT_SELECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "JobProfileVisibility" AS ENUM ('PRIVATE', 'APPLIED_ONLY', 'EMPLOYERS');

-- CreateEnum
CREATE TYPE "JobCvStatus" AS ENUM ('UPLOADING', 'READY', 'REJECTED', 'DELETED');

-- CreateEnum
CREATE TYPE "JobConsentType" AS ENUM ('PROFILE', 'APPLICATION');

-- CreateEnum
CREATE TYPE "JobAlertKind" AS ENUM ('JOBS', 'GOVERNMENT');

-- CreateEnum
CREATE TYPE "JobAlertFrequency" AS ENUM ('INSTANT', 'DAILY', 'WEEKLY');

-- CreateEnum
CREATE TYPE "JobAlertChannel" AS ENUM ('EMAIL', 'PUSH');

-- CreateEnum
CREATE TYPE "GovItemType" AS ENUM ('VACANCY', 'EXAM', 'SELECTION_RESULT', 'NOTICE');

-- CreateEnum
CREATE TYPE "GovAuthorityLevel" AS ENUM ('CENTRAL', 'PROVINCIAL', 'OTHER');

-- CreateEnum
CREATE TYPE "GovItemStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "GovLanguage" AS ENUM ('EN', 'SI', 'TA');

-- CreateEnum
CREATE TYPE "CreditType" AS ENUM ('JOB_POST', 'FEATURED_JOB');

-- CreateEnum
CREATE TYPE "CreditSource" AS ENUM ('PLAN', 'ADMIN_GRANT', 'PROMO', 'USAGE', 'ORDER');

-- AlterTable
ALTER TABLE "subscription_plans" ADD COLUMN     "limits" JSONB;

-- CreateTable
CREATE TABLE "job_postings" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "postedById" TEXT NOT NULL,
    "businessProfileId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "responsibilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "requirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "category" TEXT NOT NULL,
    "subcategory" TEXT,
    "employmentType" "JobEmploymentType" NOT NULL,
    "workMode" "JobWorkMode" NOT NULL DEFAULT 'ONSITE',
    "district" TEXT NOT NULL,
    "city" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "showExactLocation" BOOLEAN NOT NULL DEFAULT false,
    "salaryMin" INTEGER,
    "salaryMax" INTEGER,
    "salaryPeriod" "JobSalaryPeriod" NOT NULL DEFAULT 'MONTH',
    "salaryVisible" BOOLEAN NOT NULL DEFAULT true,
    "experienceLevel" "JobExperienceLevel" NOT NULL DEFAULT 'NONE',
    "education" TEXT,
    "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "shiftDetails" TEXT,
    "vacancies" INTEGER NOT NULL DEFAULT 1,
    "benefits" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "applyMethods" "JobApplyMethod"[],
    "externalUrl" TEXT,
    "externalDomain" TEXT,
    "isWalkIn" BOOLEAN NOT NULL DEFAULT false,
    "walkInAt" TIMESTAMP(3),
    "walkInLocation" TEXT,
    "isUrgent" BOOLEAN NOT NULL DEFAULT false,
    "isForeignEmployment" BOOLEAN NOT NULL DEFAULT false,
    "agencyLicenseNo" TEXT,
    "closingDate" TIMESTAMP(3),
    "status" "JobStatus" NOT NULL DEFAULT 'DRAFT',
    "rejectionReason" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "featuredUntil" TIMESTAMP(3),
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "legacyListingId" TEXT,
    "legacySlug" TEXT,
    "searchVector" tsvector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_postings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_applications" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "candidateUserId" TEXT NOT NULL,
    "method" "JobApplyMethod" NOT NULL,
    "status" "JobApplicationStatus" NOT NULL DEFAULT 'SENT',
    "note" TEXT,
    "cvFileId" TEXT,
    "profileSnapshot" JSONB NOT NULL,
    "viewedAt" TIMESTAMP(3),
    "anonymizedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statusUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_candidate_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phoneEncrypted" TEXT,
    "phoneVerifiedAt" TIMESTAMP(3),
    "headline" TEXT,
    "currentJobTitle" TEXT,
    "education" TEXT,
    "district" TEXT,
    "experienceLevel" "JobExperienceLevel",
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "summary" TEXT,
    "ageRange" TEXT,
    "visibility" "JobProfileVisibility" NOT NULL DEFAULT 'APPLIED_ONLY',
    "preferredCategories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preferredDistricts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "defaultCvFileId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_candidate_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_cv_files" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT,
    "status" "JobCvStatus" NOT NULL DEFAULT 'UPLOADING',
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_cv_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_cv_access_log" (
    "id" TEXT NOT NULL,
    "cvFileId" TEXT NOT NULL,
    "viewerUserId" TEXT NOT NULL,
    "applicationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_cv_access_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_consents" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "JobConsentType" NOT NULL,
    "textVersion" TEXT NOT NULL,
    "jobId" TEXT,
    "applicationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_saved" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_saved_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_alerts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "JobAlertKind" NOT NULL DEFAULT 'JOBS',
    "filters" JSONB NOT NULL,
    "frequency" "JobAlertFrequency" NOT NULL DEFAULT 'DAILY',
    "channels" "JobAlertChannel"[],
    "lastSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_external_apply_clicks" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_external_apply_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_admin_audit_log" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_admin_audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gov_authorities" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameSi" TEXT,
    "nameTa" TEXT,
    "slug" TEXT NOT NULL,
    "level" "GovAuthorityLevel" NOT NULL DEFAULT 'CENTRAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gov_authorities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gov_gazette_items" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "GovItemType" NOT NULL,
    "title" TEXT NOT NULL,
    "titleSi" TEXT,
    "titleTa" TEXT,
    "issuingAuthorityId" TEXT NOT NULL,
    "gazetteNumber" TEXT,
    "gazetteDate" TIMESTAMP(3),
    "summary" TEXT NOT NULL,
    "eligibility" TEXT NOT NULL DEFAULT '',
    "ageMin" INTEGER,
    "ageMax" INTEGER,
    "qualifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "vacancies" INTEGER,
    "salaryScale" TEXT,
    "districts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "keyDates" JSONB NOT NULL DEFAULT '[]',
    "applicationClosesAt" TIMESTAMP(3),
    "examDate" TIMESTAMP(3),
    "howToApply" TEXT NOT NULL DEFAULT '',
    "documentsNeeded" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "officialUrl" TEXT NOT NULL,
    "officialPdfUrl" TEXT,
    "languagesAvailable" "GovLanguage"[],
    "relatedItemIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "GovItemStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedById" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "searchVector" tsvector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gov_gazette_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_ledger" (
    "id" TEXT NOT NULL,
    "ownerUserId" TEXT,
    "ownerBusinessProfileId" TEXT,
    "creditType" "CreditType" NOT NULL,
    "delta" INTEGER NOT NULL,
    "source" "CreditSource" NOT NULL,
    "reference" TEXT,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_postings_slug_key" ON "job_postings"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "job_postings_legacyListingId_key" ON "job_postings"("legacyListingId");

-- CreateIndex
CREATE UNIQUE INDEX "job_postings_legacySlug_key" ON "job_postings"("legacySlug");

-- CreateIndex
CREATE INDEX "job_postings_status_publishedAt_idx" ON "job_postings"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "job_postings_status_category_district_idx" ON "job_postings"("status", "category", "district");

-- CreateIndex
CREATE INDEX "job_postings_status_closingDate_idx" ON "job_postings"("status", "closingDate");

-- CreateIndex
CREATE INDEX "job_postings_businessProfileId_idx" ON "job_postings"("businessProfileId");

-- CreateIndex
CREATE INDEX "job_postings_postedById_idx" ON "job_postings"("postedById");

-- CreateIndex
CREATE INDEX "job_postings_searchVector_idx" ON "job_postings" USING GIN ("searchVector");

-- CreateIndex
CREATE INDEX "job_postings_title_trgm_idx" ON "job_postings" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "job_applications_candidateUserId_createdAt_idx" ON "job_applications"("candidateUserId", "createdAt");

-- CreateIndex
CREATE INDEX "job_applications_jobId_status_idx" ON "job_applications"("jobId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "job_applications_jobId_candidateUserId_key" ON "job_applications"("jobId", "candidateUserId");

-- CreateIndex
CREATE UNIQUE INDEX "job_candidate_profiles_userId_key" ON "job_candidate_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "job_cv_files_storageKey_key" ON "job_cv_files"("storageKey");

-- CreateIndex
CREATE INDEX "job_cv_files_userId_status_idx" ON "job_cv_files"("userId", "status");

-- CreateIndex
CREATE INDEX "job_cv_access_log_cvFileId_idx" ON "job_cv_access_log"("cvFileId");

-- CreateIndex
CREATE INDEX "job_cv_access_log_viewerUserId_createdAt_idx" ON "job_cv_access_log"("viewerUserId", "createdAt");

-- CreateIndex
CREATE INDEX "job_consents_userId_type_idx" ON "job_consents"("userId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "job_saved_userId_jobId_key" ON "job_saved"("userId", "jobId");

-- CreateIndex
CREATE INDEX "job_alerts_userId_idx" ON "job_alerts"("userId");

-- CreateIndex
CREATE INDEX "job_alerts_kind_frequency_idx" ON "job_alerts"("kind", "frequency");

-- CreateIndex
CREATE INDEX "job_external_apply_clicks_jobId_createdAt_idx" ON "job_external_apply_clicks"("jobId", "createdAt");

-- CreateIndex
CREATE INDEX "job_admin_audit_log_targetType_targetId_idx" ON "job_admin_audit_log"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "job_admin_audit_log_adminUserId_createdAt_idx" ON "job_admin_audit_log"("adminUserId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "gov_authorities_slug_key" ON "gov_authorities"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "gov_gazette_items_slug_key" ON "gov_gazette_items"("slug");

-- CreateIndex
CREATE INDEX "gov_gazette_items_type_status_applicationClosesAt_idx" ON "gov_gazette_items"("type", "status", "applicationClosesAt");

-- CreateIndex
CREATE INDEX "gov_gazette_items_issuingAuthorityId_idx" ON "gov_gazette_items"("issuingAuthorityId");

-- CreateIndex
CREATE INDEX "gov_gazette_items_status_examDate_idx" ON "gov_gazette_items"("status", "examDate");

-- CreateIndex
CREATE INDEX "gov_gazette_items_searchVector_idx" ON "gov_gazette_items" USING GIN ("searchVector");

-- CreateIndex
CREATE INDEX "credit_ledger_ownerUserId_creditType_idx" ON "credit_ledger"("ownerUserId", "creditType");

-- CreateIndex
CREATE INDEX "credit_ledger_ownerBusinessProfileId_creditType_idx" ON "credit_ledger"("ownerBusinessProfileId", "creditType");

-- AddForeignKey
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_postedById_fkey" FOREIGN KEY ("postedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job_postings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_candidateUserId_fkey" FOREIGN KEY ("candidateUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_cvFileId_fkey" FOREIGN KEY ("cvFileId") REFERENCES "job_cv_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_candidate_profiles" ADD CONSTRAINT "job_candidate_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_cv_files" ADD CONSTRAINT "job_cv_files_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_cv_access_log" ADD CONSTRAINT "job_cv_access_log_cvFileId_fkey" FOREIGN KEY ("cvFileId") REFERENCES "job_cv_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_cv_access_log" ADD CONSTRAINT "job_cv_access_log_viewerUserId_fkey" FOREIGN KEY ("viewerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_cv_access_log" ADD CONSTRAINT "job_cv_access_log_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "job_applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_consents" ADD CONSTRAINT "job_consents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_saved" ADD CONSTRAINT "job_saved_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_saved" ADD CONSTRAINT "job_saved_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job_postings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_alerts" ADD CONSTRAINT "job_alerts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_external_apply_clicks" ADD CONSTRAINT "job_external_apply_clicks_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job_postings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_external_apply_clicks" ADD CONSTRAINT "job_external_apply_clicks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_admin_audit_log" ADD CONSTRAINT "job_admin_audit_log_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gov_gazette_items" ADD CONSTRAINT "gov_gazette_items_issuingAuthorityId_fkey" FOREIGN KEY ("issuingAuthorityId") REFERENCES "gov_authorities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gov_gazette_items" ADD CONSTRAINT "gov_gazette_items_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_ownerBusinessProfileId_fkey" FOREIGN KEY ("ownerBusinessProfileId") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Search vectors. Prisma cannot express these, so triggers keep them up to
-- date (Prisma's schema diff ignores triggers and functions). Two text
-- search configurations: 'english' for stemming (drivers ~ driver) and
-- 'simple' so Sinhala, Tamil and exact tokens still match.

CREATE OR REPLACE FUNCTION job_postings_search_vector() RETURNS trigger AS $$
DECLARE
  employer TEXT;
BEGIN
  SELECT b.name INTO employer FROM business_profiles b WHERE b.id = NEW."businessProfileId";
  NEW."searchVector" :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', array_to_string(NEW.skills, ' ')), 'B') ||
    setweight(to_tsvector('simple', coalesce(employer, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.description, '')), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

CREATE TRIGGER job_postings_search_vector_trigger
  BEFORE INSERT OR UPDATE OF title, description, skills, "businessProfileId"
  ON job_postings
  FOR EACH ROW EXECUTE FUNCTION job_postings_search_vector();

CREATE OR REPLACE FUNCTION gov_gazette_items_search_vector() RETURNS trigger AS $$
DECLARE
  authority TEXT;
BEGIN
  SELECT a.name INTO authority FROM gov_authorities a WHERE a.id = NEW."issuingAuthorityId";
  NEW."searchVector" :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple',
      coalesce(NEW.title, '') || ' ' || coalesce(NEW."titleSi", '') || ' ' ||
      coalesce(NEW."titleTa", '') || ' ' || coalesce(NEW."gazetteNumber", '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(authority, '')), 'B') ||
    setweight(to_tsvector('english',
      coalesce(NEW.summary, '') || ' ' || array_to_string(NEW.qualifications, ' ')), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

CREATE TRIGGER gov_gazette_items_search_vector_trigger
  BEFORE INSERT OR UPDATE OF title, "titleSi", "titleTa", "gazetteNumber", summary, qualifications, "issuingAuthorityId"
  ON gov_gazette_items
  FOR EACH ROW EXECUTE FUNCTION gov_gazette_items_search_vector();

-- Fair-use limits for the free plan (lib/billing/entitlements.ts). Only set
-- when empty, so an admin's own values are kept.
UPDATE "subscription_plans"
SET "limits" = '{"jobPostsPerDay": 5, "activeJobs": 20}'::jsonb
WHERE "name" = 'free' AND "limits" IS NULL;
