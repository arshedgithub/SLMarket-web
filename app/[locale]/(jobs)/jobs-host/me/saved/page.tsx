import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listSavedJobs } from "@/lib/jobs/saved";
import { JobCard } from "@/components/jobs/JobCard";
import { MeEmpty, MePage, requireViewer } from "../_shared";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("jobs.me");
  return { title: t("savedTitle"), robots: { index: false } };
}

export default async function SavedJobsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireViewer(locale, "/me/saved");
  const [t, jobs] = await Promise.all([
    getTranslations("jobs.me"),
    listSavedJobs(viewer.actor),
  ]);
  return (
    <MePage title={t("savedTitle")}>
      {jobs.length === 0 ? (
        <MeEmpty body={t("savedEmpty")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} saved signedIn />
          ))}
        </div>
      )}
    </MePage>
  );
}
