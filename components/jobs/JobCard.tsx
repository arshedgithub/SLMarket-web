import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { JobCardData } from "@/lib/jobs/queries";
import { jobPath } from "@/lib/jobs/routes";
import { cardBadge, cardFacts, hasEasyApply, type CardBadge } from "@/lib/jobs/card";
import {
  capitalizeFirst,
  closingState,
  formatPlace,
  formatPostedAgo,
  formatSalary,
  formatShortDate,
} from "@/lib/jobs/format";
import { EmployerMark } from "./EmployerMark";
import { SaveJobButton } from "./SaveJobButton";
import { salaryWords } from "./labels";

const BADGE_CLASS: Record<CardBadge, string> = {
  featured: "bg-jobs-gold-soft text-jobs-gold",
  urgent: "bg-jobs-danger-soft text-jobs-danger",
  walkIn: "bg-jobs-walkin-soft text-jobs-walkin",
};

/*
 * A job in a list. The whole card opens the job (stretched link on the
 * title); the heart is its own button above that link. At most one badge
 * (Featured, then Urgent, then Walk-in) and at most three facts.
 */
export async function JobCard({
  job,
  saved = false,
  signedIn = false,
  now = new Date(),
}: {
  job: JobCardData;
  saved?: boolean;
  signedIn?: boolean;
  now?: Date;
}) {
  const t = await getTranslations("jobs");
  const locale = await getLocale();
  const employer = job.business?.name ?? null;
  const salary = formatSalary(job, salaryWords(t));
  const closing = closingState(job.closingDate, now);
  const badge = cardBadge(job, now);
  const facts = cardFacts(job).map((f) =>
    f.kind === "type"
      ? t(`types.${f.value}`)
      : f.kind === "mode"
        ? t(`modes.${f.value}`)
        : t(`experienceShort.${f.value}`),
  );
  const posted = job.publishedAt
    ? t("card.posted", { ago: formatPostedAgo(job.publishedAt, locale, now) })
    : null;

  return (
    <article className="group relative flex flex-col gap-2 rounded-xl border border-jobs-border bg-jobs-surface p-4 transition-colors hover:border-jobs-primary-border">
      <div className="flex items-start gap-3">
        {employer ? (
          <EmployerMark name={employer} logoUrl={job.business?.logoUrl ?? null} />
        ) : (
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-jobs-border bg-jobs-bg text-jobs-muted"
          >
            <UserRound className="size-6" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="jobs-h3 line-clamp-2 pr-1">
            <Link
              href={jobPath(job)}
              className="after:absolute after:inset-0 after:rounded-xl group-hover:text-jobs-primary"
            >
              {job.title}
            </Link>
          </h3>
          <p className="jobs-small flex min-w-0 items-center gap-1 text-jobs-muted">
            <span className="truncate">{employer ?? t("card.privateEmployer")}</span>
            {job.business?.isVerified && (
              <BadgeCheck
                role="img"
                aria-label={t("card.verified")}
                className="size-4 shrink-0 text-jobs-primary"
              />
            )}
            <span aria-hidden>·</span>
            <span className="truncate">{formatPlace(job.city, job.district)}</span>
          </p>
        </div>
        <div className="-mr-2 -mt-2 flex shrink-0 items-center gap-1">
          {badge && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE_CLASS[badge]}`}>
              {t(`card.${badge}`)}
            </span>
          )}
          <SaveJobButton
            jobId={job.id}
            jobTitle={job.title}
            initialSaved={saved}
            signedIn={signedIn}
          />
        </div>
      </div>

      <div className="sm:pl-15">
        <p className="text-[17px] font-semibold leading-6 text-jobs-text">
          {salary ?? (
            <span className="text-sm font-normal text-jobs-muted">{t("card.salaryHidden")}</span>
          )}
        </p>
        <p className="jobs-small truncate text-jobs-body">{facts.join(" · ")}</p>
      </div>

      <div className="jobs-small mt-auto flex items-center justify-between gap-2 text-jobs-muted sm:pl-15">
        <p className="min-w-0 truncate">
          {posted && capitalizeFirst(posted, locale)}
          {job.isWalkIn && job.walkInAt && job.walkInAt >= now ? (
            <>
              {posted && " · "}
              <span className="font-medium text-jobs-walkin">
                {t("card.walkInOn", { date: formatShortDate(job.walkInAt, locale, now) })}
              </span>
            </>
          ) : closing.kind === "soon" ? (
            <>
              {posted && " · "}
              <span className="font-semibold text-jobs-gold">{t("card.closesSoon")}</span>
            </>
          ) : closing.kind === "open" && job.closingDate ? (
            <>
              {posted && " · "}
              {t("card.closes", { date: formatShortDate(job.closingDate, locale, now) })}
            </>
          ) : null}
        </p>
        {hasEasyApply(job.applyMethods) && (
          <span className="shrink-0 font-semibold text-jobs-primary">{t("card.easyApply")}</span>
        )}
      </div>
    </article>
  );
}
