import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck, Banknote, Briefcase, CalendarClock, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { JobCardData } from "@/lib/jobs/queries";
import { jobPath } from "@/lib/jobs/routes";
import {
  closingState,
  formatPostedAgo,
  formatSalary,
  formatShortDate,
} from "@/lib/jobs/format";
import { EmployerMark } from "./EmployerMark";
import { salaryWords } from "./labels";

const badge = "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold";

export async function JobCard({ job }: { job: JobCardData }) {
  const t = await getTranslations("jobs");
  const locale = await getLocale();
  const employer = job.business?.name ?? t("card.privateEmployer");
  const salary = formatSalary(job, salaryWords(t));
  const closing = closingState(job.closingDate);
  const place = job.city ? `${job.city}, ${job.district}` : job.district;

  return (
    <article className="group relative flex flex-col gap-3 rounded-2xl border border-jobs-border bg-jobs-surface p-4 transition-shadow hover:shadow-md sm:p-5">
      <div className="flex items-start gap-3">
        <EmployerMark name={employer} logoUrl={job.business?.logoUrl ?? null} />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-snug text-jobs-text">
            <Link
              href={jobPath(job)}
              className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-jobs-primary"
            >
              {job.title}
            </Link>
          </h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-jobs-muted">
            <span className="truncate">{employer}</span>
            {job.business?.isVerified && (
              <BadgeCheck aria-label={t("card.verified")} className="size-4 shrink-0 text-jobs-primary" />
            )}
          </p>
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-jobs-body">
        <li className="flex items-center gap-1.5">
          <MapPin aria-hidden className="size-4 text-jobs-muted" />
          {place}
        </li>
        <li className="flex items-center gap-1.5">
          <Briefcase aria-hidden className="size-4 text-jobs-muted" />
          {t(`types.${job.employmentType}`)}
          {job.workMode !== "ONSITE" && ` · ${t(`modes.${job.workMode}`)}`}
        </li>
        {salary && (
          <li className="flex items-center gap-1.5 font-medium text-jobs-text">
            <Banknote aria-hidden className="size-4 text-jobs-muted" />
            {salary}
          </li>
        )}
      </ul>

      <div className="flex flex-wrap gap-1.5">
        {job.isUrgent && <span className={`${badge} bg-jobs-danger-soft text-jobs-danger`}>{t("card.urgent")}</span>}
        {job.isWalkIn && <span className={`${badge} bg-jobs-walkin-soft text-jobs-walkin`}>{t("card.walkIn")}</span>}
        {job.isForeignEmployment && <span className={`${badge} bg-jobs-info-soft text-jobs-info`}>{t("card.foreign")}</span>}
        {job.applyMethods.includes("EASY_APPLY") && (
          <span className={`${badge} bg-jobs-primary-soft text-jobs-primary`}>{t("card.easyApply")}</span>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-jobs-border pt-3 text-xs text-jobs-muted">
        <span>{job.publishedAt ? formatPostedAgo(job.publishedAt, locale) : ""}</span>
        {job.isWalkIn && job.walkInAt ? (
          <span className="flex items-center gap-1 font-medium text-jobs-walkin">
            <CalendarClock aria-hidden className="size-3.5" />
            {t("card.walkInOn", { date: formatShortDate(job.walkInAt, locale) })}
          </span>
        ) : closing.kind === "soon" ? (
          <span className="font-semibold text-jobs-gold">{t("card.closesSoon")}</span>
        ) : closing.kind === "open" && job.closingDate ? (
          <span>{t("card.closes", { date: formatShortDate(job.closingDate, locale) })}</span>
        ) : null}
      </div>
    </article>
  );
}
