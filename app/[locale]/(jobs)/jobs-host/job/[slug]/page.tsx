import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  BadgeCheck,
  CalendarClock,
  ExternalLink,
  Flag,
  ShieldAlert,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { inAppApplyEnabled } from "@/lib/flags";
import { employerName } from "@/lib/jobs/card";
import { jobPostingJsonLd, jsonLdText } from "@/lib/jobs/jsonLd";
import { jobsUrl } from "@/lib/site/config";
import { auth } from "@/auth";
import {
  getPublicJob,
  getSimilarJobs,
  type PublicJob,
} from "@/lib/jobs/queries";
import { jobPath, parseJobParam } from "@/lib/jobs/routes";
import {
  closingState,
  formatPostedAgo,
  formatSalary,
  formatShortDate,
  formatPlace,
} from "@/lib/jobs/format";
import { isJobBenefit, benefitLabelKey } from "@/lib/jobs/taxonomy";
import { ApplyButtons } from "@/components/jobs/ApplyPanel";
import { EmployerMark } from "@/components/jobs/EmployerMark";
import { JobCards } from "@/components/jobs/JobCards";
import { Section } from "@/components/jobs/Section";
import { salaryWords } from "@/components/jobs/labels";

type Props = { params: Promise<{ locale: string; slug: string }> };

async function load(param: string) {
  const parsed = parseJobParam(param);
  if (!parsed) notFound();
  const job = await getPublicJob(parsed.id);
  if (!job) notFound();
  // One URL per job: an old or edited slug redirects to the current one.
  if (parsed.slug !== job.slug) permanentRedirect(jobPath(job));
  return job;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const job = await load(slug);
  const employer = employerName(job);
  return {
    title: employer ? `${job.title} at ${employer}` : job.title,
    description: job.description.slice(0, 160),
    alternates: { canonical: jobPath(job) },
    robots:
      job.status === "ACTIVE" ? undefined : { index: false, follow: true },
  };
}

const isOpen = (job: PublicJob) =>
  job.status === "ACTIVE" && closingState(job.closingDate).kind !== "closed";

export default async function JobPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [job, t, session] = await Promise.all([
    load(slug),
    getTranslations("jobs"),
    auth(),
  ]);
  const similar = await getSimilarJobs(job);
  const employer = employerName(job) ?? t("card.privateEmployer");
  const curated = job.sourceType === "CURATED";
  const jsonLd = jobPostingJsonLd(job, jobsUrl(jobPath(job), locale), {
    inAppApply: inAppApplyEnabled(),
  });
  const salary = formatSalary(job, salaryWords(t));
  const open = isOpen(job);
  const place = formatPlace(job.city, job.district);

  const facts: [string, string | null][] = [
    [t("job.salary"), salary],
    [t("job.type"), t(`types.${job.employmentType}`)],
    [t("job.mode"), t(`modes.${job.workMode}`)],
    [t("job.location"), place],
    [
      t("job.experience"),
      job.experienceLevel ? t(`experience.${job.experienceLevel}`) : null,
    ],
    [t("job.education"), job.education],
    [t("job.languages"), job.languages.join(", ") || null],
    [t("job.shift"), job.shiftDetails],
    [t("job.vacancies"), job.vacancies > 1 ? String(job.vacancies) : null],
  ];

  const apply = (
    <ApplyButtons
      jobId={job.id}
      methods={job.applyMethods}
      externalUrl={job.externalUrl}
      externalDomain={job.externalDomain}
      open={open}
      signedIn={!!session?.user}
      returnTo={`/${locale}${jobPath(job)}`}
    />
  );

  const list = (title: string, items: string[]) =>
    items.length > 0 && (
      <section>
        <h2 className="mb-2 text-lg font-semibold text-jobs-text">{title}</h2>
        <ul className="list-disc space-y-1 pl-5 text-jobs-body">
          {items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>
    );

  return (
    <>
      {/* schema.org JobPosting (lib/jobs/jsonLd.ts) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }}
      />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[1fr_22rem]">
        <article className="space-y-6">
          <header className="rounded-2xl border border-jobs-border bg-jobs-surface p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <EmployerMark
                name={employer}
                logoUrl={job.business?.logoUrl ?? null}
                size={56}
              />
              <div className="min-w-0">
                <h1 className="font-heading text-2xl font-bold text-jobs-text sm:text-3xl">
                  {job.title}
                </h1>
                <p className="mt-1 flex items-center gap-1 text-jobs-body">
                  {employer}
                  {job.business?.isVerified && (
                    <BadgeCheck
                      aria-label={t("card.verified")}
                      className="size-4 text-jobs-primary"
                    />
                  )}
                </p>
                {curated && job.sourceName && (
                  <p className="mt-1 text-sm text-jobs-muted">
                    {t("curated.listedBy")}
                    {" · "}
                    {job.sourceUrl ? (
                      <a
                        href={job.sourceUrl}
                        target="_blank"
                        rel="nofollow noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-jobs-primary hover:underline"
                      >
                        {t("curated.source", { source: job.sourceName })}
                        <ExternalLink aria-hidden className="size-3.5" />
                      </a>
                    ) : (
                      t("curated.source", { source: job.sourceName })
                    )}
                  </p>
                )}
                <p className="mt-1 text-sm text-jobs-muted">
                  {place}
                  {job.publishedAt &&
                    ` · ${t("job.posted", { ago: formatPostedAgo(job.publishedAt, locale) })}`}
                </p>
              </div>
            </div>
            {salary && (
              <p className="mt-4 text-xl font-bold text-jobs-text">{salary}</p>
            )}
            {job.closingDate && open && (
              <p className="mt-1 text-sm text-jobs-muted">
                {t("job.closesOn", {
                  date: formatShortDate(job.closingDate, locale),
                })}
              </p>
            )}
          </header>

          {job.isWalkIn && job.walkInAt && (
            <div className="flex gap-3 rounded-2xl bg-jobs-walkin-soft p-5 text-jobs-walkin">
              <CalendarClock aria-hidden className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">{t("job.walkInTitle")}</p>
                <p className="text-sm">
                  {t("job.walkInWhen", {
                    date: formatShortDate(job.walkInAt, locale),
                  })}
                </p>
                {job.walkInLocation && (
                  <p className="text-sm">
                    {t("job.walkInWhere", { place: job.walkInLocation })}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-6 rounded-2xl border border-jobs-border bg-jobs-surface p-5 sm:p-6">
            <section>
              <h2 className="mb-2 text-lg font-semibold text-jobs-text">
                {t("job.about")}
              </h2>
              <p className="whitespace-pre-line text-jobs-body">
                {job.description}
              </p>
            </section>
            {list(t("job.responsibilities"), job.responsibilities)}
            {list(t("job.requirements"), job.requirements)}
            {job.skills.length > 0 && (
              <section>
                <h2 className="mb-2 text-lg font-semibold text-jobs-text">
                  {t("job.skills")}
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <li
                      key={s}
                      className="rounded-full bg-jobs-primary-soft px-3 py-1 text-sm text-jobs-primary"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {list(
              t("job.benefits"),
              job.benefits
                .filter(isJobBenefit)
                .map((b) => t(benefitLabelKey(b))),
            )}
          </div>

          <dl className="grid gap-x-6 gap-y-3 rounded-2xl border border-jobs-border bg-jobs-surface p-5 sm:grid-cols-2 sm:p-6">
            <h2 className="text-lg font-semibold text-jobs-text sm:col-span-2">
              {t("job.details")}
            </h2>
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-jobs-muted">{k}</dt>
                  <dd className="text-sm font-medium text-jobs-text">{v}</dd>
                </div>
              ))}
            {job.isForeignEmployment && job.agencyLicenseNo && (
              <p className="text-sm text-jobs-info sm:col-span-2">
                {t("job.agency", { no: job.agencyLicenseNo })}
              </p>
            )}
          </dl>

          <p className="flex items-start gap-2 rounded-xl bg-jobs-gold-soft p-4 text-sm text-jobs-gold">
            <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t("job.safety")}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {curated && (
              <Link
                href={`${jobPath(job)}/claim`}
                className="font-semibold text-jobs-primary hover:underline"
              >
                {t("curated.claimLink")}
              </Link>
            )}
            <Link
              href={`${jobPath(job)}/remove`}
              rel="nofollow"
              className="inline-flex items-center gap-1.5 text-jobs-muted hover:text-jobs-text hover:underline"
            >
              <Flag aria-hidden className="size-4" />
              {t("curated.removalLink")}
            </Link>
          </div>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-2xl border border-jobs-border bg-jobs-surface p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-jobs-text">
              {t("job.applyTitle")}
            </h2>
            {apply}
          </div>
        </aside>
      </div>

      {/* Phones: the apply options stay in reach above the bottom nav. */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-jobs-border bg-jobs-surface p-3 lg:hidden">
        <details className="group">
          <summary className="flex h-12 cursor-pointer list-none items-center justify-center rounded-xl bg-jobs-primary text-base font-semibold text-jobs-primary-text">
            {t("job.applyTitle")}
          </summary>
          <div className="pt-3">{apply}</div>
        </details>
      </div>

      {similar.length > 0 && (
        <Section id="similar" title={t("job.similar")}>
          <div className="grid gap-4 md:grid-cols-2">
            <JobCards jobs={similar} />
          </div>
        </Section>
      )}
      <div className="h-20 lg:hidden" aria-hidden />
    </>
  );
}
