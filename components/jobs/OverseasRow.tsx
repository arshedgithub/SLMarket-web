import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { JobCardData } from "@/lib/jobs/queries";
import { jobPath } from "@/lib/jobs/routes";
import { PILLARS } from "@/lib/jobs/pillars";
import { closingState, formatPlace, formatShortDate } from "@/lib/jobs/format";
import { PillarBadge } from "./pillars/PillarBadge";

/*
 * An overseas job as a compact row: badge, title, the recruiting agency
 * (checked when it has a foreign employment licence number), the agency's
 * location, and the closing date. Jobs do not record the destination
 * country yet, so none is shown.
 */
export async function OverseasRow({
  job,
  showBadge = true,
  now = new Date(),
}: {
  job: JobCardData;
  showBadge?: boolean;
  now?: Date;
}) {
  const t = await getTranslations("jobs.card");
  const locale = await getLocale();
  const closing = closingState(job.closingDate, now);
  const agency = job.business?.name ?? t("privateEmployer");

  return (
    <article className="group relative flex flex-col gap-1 rounded-xl border border-jobs-border bg-jobs-surface px-4 py-3 transition-colors hover:border-jobs-primary-border">
      {showBadge && (
        <div>
          <PillarBadge pillar={PILLARS.overseas} />
        </div>
      )}
      <h3 className="text-[15px] font-semibold leading-6">
        <Link
          href={jobPath(job)}
          className="line-clamp-2 after:absolute after:inset-0 after:rounded-xl group-hover:text-jobs-primary"
        >
          {job.title}
        </Link>
      </h3>
      <p className="jobs-small flex min-w-0 items-center gap-1 text-jobs-muted">
        <span className="truncate">{agency}</span>
        {job.agencyLicenseNo && (
          <BadgeCheck role="img" aria-label={t("licensedAgency")} className="size-4 shrink-0 text-jobs-pillar-overseas" />
        )}
      </p>
      <div className="jobs-small flex flex-wrap items-center justify-between gap-x-3 text-jobs-muted">
        <span>{formatPlace(job.city, job.district)}</span>
        {closing.kind === "soon" ? (
          <span className="font-semibold text-jobs-gold">{t("closesSoon")}</span>
        ) : closing.kind === "open" && job.closingDate ? (
          <span>{t("closes", { date: formatShortDate(job.closingDate, locale, now) })}</span>
        ) : null}
      </div>
    </article>
  );
}
