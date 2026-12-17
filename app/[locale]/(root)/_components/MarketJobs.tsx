import { getTranslations } from "next-intl/server";
import { ArrowRight, BadgeCheck, Briefcase, Globe } from "lucide-react";
import Image from "next/image";
import { jobsEnabled } from "@/lib/flags";
import { jobsUrl } from "@/lib/site/config";
import { jobPath } from "@/lib/jobs/routes";
import { getMarketplaceJobs } from "@/lib/jobs/home";
import type { JobCardData } from "@/lib/jobs/queries";
import {
  formatPlace,
  formatPostedAgo,
  formatSalary,
  formatSalaryLabel,
} from "@/lib/jobs/format";
import { overseasRowText } from "@/lib/jobs/rows";
import { salaryWords } from "@/components/jobs/labels";
import { employerName } from "@/lib/jobs/card";

// ?src= on every link, so the jobs site can count visits from here.
const SRC = "slmarket-home";
export const withSrc = (url: string, src = SRC) =>
  `${url}${url.includes("?") ? "&" : "?"}src=${src}`;

/*
 * The newest jobs on the slmarket.lk home page. Every card opens the job on
 * jobs.slmarket.lk (a plain link: another site, same tab), where the visitor
 * can apply. Phones get a sideways row with the next card peeking in, so it
 * reads as "there is more"; from sm the cards sit in a grid. Hidden when the
 * jobs site is off or has no live jobs.
 */
export async function MarketJobs({ locale }: { locale: string }) {
  if (!jobsEnabled()) return null;
  const jobs = await getMarketplaceJobs(6).catch(() => []);
  if (!jobs.length) return null;
  const t = await getTranslations({ locale, namespace: "home.jobs" });
  const now = new Date();

  return (
    <section
      aria-labelledby="market-jobs-heading"
      className="mx-auto max-w-7xl px-4 pt-2 pb-8 sm:px-6"
    >
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wide text-[#0e7490] uppercase dark:text-cyan-300">
            {t("eyebrow")}
          </p>
          <h2
            id="market-jobs-heading"
            className="font-heading text-xl font-extrabold text-[#10213f] sm:text-2xl dark:text-white"
          >
            {t("heading")}
          </h2>
        </div>
        <a
          href={withSrc(jobsUrl("/", locale))}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300"
        >
          {t("seeAll")}
          <ArrowRight aria-hidden className="size-4" />
        </a>
      </div>

      <ul className="scrollbar-hide -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {jobs.map((job) => (
          <li key={job.id} className="w-[82%] shrink-0 snap-start sm:w-auto">
            <MarketJobCard job={job} locale={locale} now={now} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// One job, opening on jobs.slmarket.lk. Also used by the marketplace Jobs
// category (ads/_components/JobsCategoryPage.tsx) with its own src.
export async function MarketJobCard({
  job,
  locale,
  now,
  src = SRC,
}: {
  job: JobCardData;
  locale: string;
  now: Date;
  src?: string;
}) {
  const tj = await getTranslations({ locale, namespace: "jobs" });
  const t = await getTranslations({ locale, namespace: "home.jobs" });
  const words = salaryWords(tj);
  const salary = formatSalary(job, words);
  const employer = employerName(job) ?? tj("card.privateEmployer");
  const place = job.isForeignEmployment
    ? (overseasRowText(job, locale).destination ??
      formatPlace(job.city, job.district))
    : formatPlace(job.city, job.district);
  const href = withSrc(jobsUrl(jobPath(job), locale), src);

  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-cyan-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        {job.business?.logoUrl ? (
          <Image
            src={job.business.logoUrl}
            alt=""
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1 dark:border-slate-700"
          />
        ) : (
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-lg font-bold text-[#0e7490] dark:bg-cyan-950 dark:text-cyan-300"
          >
            {employer.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[15px] leading-snug font-bold text-[#10213f] dark:text-white">
            <a
              href={href}
              title={job.title}
              className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-[#0e7490] dark:group-hover:text-cyan-300"
            >
              {job.title}
            </a>
          </h3>
          <p className="flex min-w-0 items-center gap-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="truncate font-medium text-slate-800 dark:text-slate-200">
              {employer}
            </span>
            {job.business?.isVerified && (
              <BadgeCheck
                role="img"
                aria-label={tj("card.verified")}
                className="size-4 shrink-0 text-[#0e7490] dark:text-cyan-300"
              />
            )}
          </p>
        </div>
      </div>
      <p className="mt-1 text-base font-semibold text-[#10213f] dark:text-white">
        {salary ? (
          <>
            <span aria-hidden>{salary}</span>
            <span className="sr-only">{formatSalaryLabel(job, words)}</span>
          </>
        ) : (
          <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
            {tj("card.salaryHidden")}
          </span>
        )}
      </p>
      <p className="mt-auto flex min-w-0 items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
        {job.isForeignEmployment ? (
          <Globe
            aria-hidden
            className="size-4 shrink-0 text-[#0f766e] dark:text-teal-300"
          />
        ) : (
          <Briefcase
            aria-hidden
            className="size-4 shrink-0 text-[#0e7490] dark:text-cyan-300"
          />
        )}
        <span className="min-w-0 truncate">{place}</span>
        {job.publishedAt && (
          <>
            <span aria-hidden>·</span>
            <span className="shrink-0">
              {formatPostedAgo(job.publishedAt, locale, now)}
            </span>
          </>
        )}
      </p>
      <span className="sr-only">{t("opensOnJobs")}</span>
    </article>
  );
}
