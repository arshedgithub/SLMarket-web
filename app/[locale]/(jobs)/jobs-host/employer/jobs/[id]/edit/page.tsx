import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { employerEditJobPath } from "@/lib/jobs/routes";
import { getEditableJob } from "@/lib/jobs/posting";
import { fromJob } from "@/components/jobs/post/value";
import { requireViewer } from "../../../../me/_shared";
import { PostJobFormFor } from "../../_form";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Only the job's employer (or an admin) gets here: getEditableJob checks
// lib/jobs/access.ts canEditJob, so the contact fields it fills in are
// their own.
export default async function EditJobPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const viewer = await requireViewer(locale, employerEditJobPath(id));
  const job = await getEditableJob(viewer.actor, id);
  if (!job) notFound();
  const t = await getTranslations("jobs.post");
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="jobs-h1">{t("editTitle")}</h1>
      <p className="mt-1 text-sm text-jobs-muted">{job.title}</p>
      <div className="mt-6">
        <PostJobFormFor
          userId={viewer.id}
          locale={locale}
          jobId={job.id}
          initial={() => fromJob(job)}
        />
      </div>
    </div>
  );
}
