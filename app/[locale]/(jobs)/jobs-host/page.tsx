import { getTranslations, setRequestLocale } from "next-intl/server";
import { getJobsHome } from "@/lib/jobs/queries";
import { governmentPath, searchPath, companiesPath } from "@/lib/jobs/routes";
import { JobsHero } from "@/components/jobs/JobsHero";
import { QuickTiles } from "@/components/jobs/QuickTiles";
import { JobCard } from "@/components/jobs/JobCard";
import { GovTable } from "@/components/jobs/GovTable";
import { EmployerGrid } from "@/components/jobs/EmployerGrid";
import { JobsBanners } from "@/components/jobs/Banners";
import { EmptyState, Section } from "@/components/jobs/Section";

export const revalidate = 60;

// Jobs home. Every section reads the database; a section with nothing to
// show is left out rather than padded.
export default async function JobsHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, data] = await Promise.all([getTranslations("jobs.home"), getJobsHome()]);

  return (
    <>
      <JobsHero locale={locale} activeCount={data.activeCount} />

      <Section id="browse" title={t("browse")}>
        <QuickTiles />
      </Section>

      <Section
        id="latest"
        title={t("latest")}
        more={data.latest.length ? { href: searchPath(), label: t("seeAll") } : undefined}
      >
        {data.latest.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {data.latest.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        ) : (
          <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
        )}
      </Section>

      {data.walkIns.length > 0 && (
        <Section
          id="walk-ins"
          title={t("walkIns")}
          subtitle={t("walkInsSub")}
          more={{ href: searchPath({ walkIn: true }), label: t("seeAll") }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            {data.walkIns.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        </Section>
      )}

      {data.govVacancies.length > 0 && (
        <Section
          id="government"
          title={t("government")}
          subtitle={t("governmentSub")}
          more={{ href: governmentPath(), label: t("viewGovernment") }}
        >
          <GovTable rows={data.govVacancies} />
        </Section>
      )}

      {data.examDeadlines.length > 0 && (
        <Section id="exams" title={t("examDeadlines")} more={{ href: governmentPath("exams"), label: t("viewGovernment") }}>
          <GovTable rows={data.examDeadlines} />
        </Section>
      )}

      {data.employers.length > 0 && (
        <Section id="employers" title={t("employers")} more={{ href: companiesPath(), label: t("seeAll") }}>
          <EmployerGrid employers={data.employers} />
        </Section>
      )}

      <JobsBanners />
    </>
  );
}
