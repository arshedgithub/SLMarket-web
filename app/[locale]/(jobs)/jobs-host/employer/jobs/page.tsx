import type { Metadata } from "next";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { listEmployerJobs } from "@/lib/jobs/posting";
import {
  employerEditJobPath,
  employerJobsPath,
  employerNewJobPath,
  jobPath,
} from "@/lib/jobs/routes";
import { formatShortDate } from "@/lib/jobs/format";
import { canExtend, deletesOn } from "@/lib/jobs/lifecycle";
import { MAX_OPEN_DAYS } from "@/lib/jobs/postingSchema";
import { EmployerJobActions } from "@/components/jobs/post/EmployerJobActions";
import { requireViewer } from "../../me/_shared";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const STATUS_CLASS: Record<string, string> = {
  ACTIVE: "bg-jobs-success-soft text-jobs-success",
  PENDING_REVIEW: "bg-jobs-gold-soft text-jobs-gold",
  REJECTED: "bg-jobs-danger-soft text-jobs-danger",
  SUSPENDED: "bg-jobs-danger-soft text-jobs-danger",
};

const DONE = ["live", "pending", "saved", "savedPending"] as const;

// yyyy-mm-dd in Sri Lanka time, `days` from now (date picker bounds).
const slDay = (now: Date, days: number) =>
  new Date(now.getTime() + days * 86_400_000 + 5.5 * 3_600_000)
    .toISOString()
    .slice(0, 10);

export default async function EmployerJobsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireViewer(locale, employerJobsPath());
  const [jobs, t, tp, loc, sp] = await Promise.all([
    listEmployerJobs(viewer.id),
    getTranslations("jobs.employerJobs"),
    getTranslations("jobs.post"),
    getLocale(),
    searchParams,
  ]);
  const done = DONE.find((d) => d === sp.done);
  const now = new Date();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="jobs-h1">{t("title")}</h1>
        <Link
          href={employerNewJobPath()}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-jobs-primary px-4 text-sm font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover"
        >
          <Plus aria-hidden className="size-4" />
          {t("post")}
        </Link>
      </div>
      {done && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-jobs-success-soft p-3 text-sm font-medium text-jobs-success"
        >
          {tp(`done.${done}`)}
        </p>
      )}
      {jobs.length === 0 ? (
        <div className="mt-6 rounded-xl border border-jobs-border bg-jobs-surface p-6 text-center text-jobs-body">
          {t("empty")}
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {jobs.map((j) => (
            <li
              key={j.id}
              className="rounded-xl border border-jobs-border bg-jobs-surface p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  {j.status === "ACTIVE" ? (
                    <Link
                      href={jobPath(j)}
                      className="font-semibold text-jobs-text hover:text-jobs-primary"
                    >
                      {j.title}
                    </Link>
                  ) : (
                    <p className="font-semibold text-jobs-text">{j.title}</p>
                  )}
                  <p className="text-sm text-jobs-muted">
                    {[j.business?.name, j.district].filter(Boolean).join(" · ")}
                    {j.closingDate && j.status === "ACTIVE"
                      ? ` · ${t("closesOn", { date: formatShortDate(j.closingDate, loc) })}`
                      : ""}
                  </p>
                  {deletesOn(j) && (
                    <p className="mt-1 text-sm font-medium text-jobs-walkin">
                      {t("deletesOn", {
                        date: formatShortDate(deletesOn(j)!, loc),
                      })}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[j.status] ?? "bg-jobs-bg text-jobs-muted"}`}
                >
                  {t(`status.${j.status}`)}
                </span>
              </div>
              {j.rejectionReason &&
                (j.status === "REJECTED" || j.status === "SUSPENDED") && (
                  <p className="mt-2 rounded-lg bg-jobs-danger-soft p-2 text-sm text-jobs-danger">
                    {t("reason", { reason: j.rejectionReason })}
                  </p>
                )}
              <p className="mt-2 text-xs text-jobs-muted">
                {[
                  t("views", { count: j.viewCount }),
                  t("saves", { count: j._count.saved }),
                  t("applyClicks", { count: j._count.externalClicks }),
                ].join(" · ")}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                {j.status !== "SUSPENDED" && (
                  <Link
                    href={employerEditJobPath(j.id)}
                    className="font-semibold text-jobs-primary hover:underline"
                  >
                    {t("edit")}
                  </Link>
                )}
                <EmployerJobActions
                  id={j.id}
                  open={j.status === "ACTIVE" || j.status === "PENDING_REVIEW"}
                  extendable={canExtend(j, now)}
                  minDate={slDay(now, 1)}
                  maxDate={slDay(now, MAX_OPEN_DAYS)}
                  labels={{
                    close: t("close"),
                    extend: t("extend"),
                    reopen: t("reopen"),
                    newDate: t("newDate"),
                    save: t("saveDate"),
                    cancel: t("cancel"),
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
