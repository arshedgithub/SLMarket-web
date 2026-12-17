import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { REMOVAL_REASONS } from "@/lib/jobs/curatedSchema";
import {
  RequestForm,
  fieldClass,
  labelClass,
} from "@/components/jobs/requests/RequestForm";
import { RequestPage, loadRequestJob } from "../_request";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const metadata: Metadata = { robots: { index: false, follow: false } };

// "Request removal": any listing, no account needed.
export default async function RemoveJobPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [job, t] = await Promise.all([
    loadRequestJob(slug, "remove"),
    getTranslations("jobs.curated.removal"),
  ]);
  return (
    <RequestPage job={job} title={t("title")} intro={t("intro")}>
      <RequestForm
        endpoint="/api/jobs/removals"
        jobId={job.id}
        submitLabel={t("submit")}
        sentText={t("sent")}
      >
        <fieldset>
          <legend className={labelClass}>{t("reason")}</legend>
          <div className="mt-2 space-y-2">
            {REMOVAL_REASONS.map((r, i) => (
              <label key={r} className="flex items-center gap-2 text-jobs-body">
                <input
                  type="radio"
                  name="reason"
                  value={r}
                  defaultChecked={i === 0}
                  className="size-4 accent-[var(--jobs-primary)]"
                />
                {t(`reasons.${r}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={labelClass}>
          {t("details")}
          <textarea
            name="details"
            rows={4}
            maxLength={1000}
            className={fieldClass}
          />
        </label>
        <label className={labelClass}>
          {t("email")}
          <input
            name="contactEmail"
            type="email"
            autoComplete="email"
            maxLength={254}
            className={fieldClass}
          />
        </label>
      </RequestForm>
    </RequestPage>
  );
}
