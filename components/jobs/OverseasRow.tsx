import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { JobCardData } from "@/lib/jobs/queries";
import { jobPath } from "@/lib/jobs/routes";
import { overseasRowText } from "@/lib/jobs/rows";
import { SalaryText } from "./SalaryText";
import { salaryWords } from "./labels";
import { employerName } from "@/lib/jobs/card";

/*
 * An overseas job as a compact list row:
 *   Warehouse Supervisor · Dubai, United Arab Emirates
 *   Agency name ✓ Licensed agency
 *   AED 2,000 – 2,500 / month
 * Facts only: never perks text. The licence tick shows only when the job
 * carries the agency's licence number. Rows go inside <GovList>.
 */
export async function OverseasRow({ job }: { job: JobCardData }) {
  const t = await getTranslations("jobs");
  const locale = await getLocale();
  const { title, destination } = overseasRowText(job, locale);
  const agency = employerName(job) ?? t("card.privateEmployer");

  return (
    <li className="group relative flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-jobs-bg">
      <div className="min-w-0">
        <h3 className="text-[15px] leading-6 text-jobs-text">
          <Link
            href={jobPath(job)}
            className="line-clamp-2 after:absolute after:inset-0 group-hover:text-jobs-primary"
          >
            <span className="font-semibold">{title}</span>
            {destination && (
              <span className="text-jobs-body"> · {destination}</span>
            )}
          </Link>
        </h3>
        <p className="jobs-small flex min-w-0 flex-wrap items-center gap-x-1 text-jobs-muted">
          <span className="truncate">{agency}</span>
          {job.agencyLicenseNo && (
            <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-jobs-pillar-overseas">
              <BadgeCheck aria-hidden className="size-4" />
              {t("card.licensedAgency")}
            </span>
          )}
        </p>
        <SalaryText
          salary={job}
          words={salaryWords(t)}
          className="jobs-small block font-semibold text-jobs-text"
        />
      </div>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-jobs-muted" />
    </li>
  );
}
