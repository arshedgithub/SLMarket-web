import { getTranslations } from "next-intl/server";
import { DISTRICT_CENTRES } from "@/lib/business/directory/geo";
import {
  JOB_BENEFITS,
  JOB_CATEGORIES,
  benefitLabelKey,
} from "@/lib/jobs/taxonomy";
import { inAppApplyEnabled } from "@/lib/flags";
import { postingBusinesses } from "@/lib/jobs/posting";
import { PostJobForm } from "@/components/jobs/post/PostJobForm";
import type { PostJobValue } from "@/components/jobs/post/value";

// The post-a-job form with its option lists, for the new and edit pages.
export async function PostJobFormFor({
  userId,
  locale,
  jobId,
  initial,
}: {
  userId: string;
  locale: string;
  jobId?: string;
  initial: (businesses: { id: string }[]) => PostJobValue;
}) {
  const [t, businesses] = await Promise.all([
    getTranslations("jobs"),
    postingBusinesses(userId),
  ]);
  return (
    <PostJobForm
      jobId={jobId}
      locale={locale}
      initial={initial(businesses)}
      businesses={businesses}
      categories={JOB_CATEGORIES.map((c) => ({
        value: c.id,
        label: t(c.labelKey),
      }))}
      districts={Object.keys(DISTRICT_CENTRES).sort()}
      benefits={JOB_BENEFITS.map((b) => ({
        value: b,
        label: t(benefitLabelKey(b)),
      }))}
      inAppApply={inAppApplyEnabled()}
    />
  );
}
