-- AlterEnum
ALTER TYPE "JobApplyMethod" ADD VALUE 'WHATSAPP';
ALTER TYPE "JobApplyMethod" ADD VALUE 'EMAIL';

-- AlterTable
ALTER TABLE "job_postings" ADD COLUMN     "applyEmail" TEXT,
ADD COLUMN     "applyWhatsapp" TEXT;
