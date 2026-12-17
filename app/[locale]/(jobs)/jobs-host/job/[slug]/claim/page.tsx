import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/jobs/viewer";
import { ownBusinessProfiles } from "@/lib/jobs/curated";
import { jobPath } from "@/lib/jobs/routes";
import {
  RequestForm,
  fieldClass,
  labelClass,
} from "@/components/jobs/requests/RequestForm";
import { RequestPage, loadRequestJob } from "../_request";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const metadata: Metadata = { robots: { index: false, follow: false } };

// "Are you the employer? Claim this job" (curated listings only).
export default async function ClaimJobPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [job, t, viewer] = await Promise.all([
    loadRequestJob(slug, "claim"),
    getTranslations("jobs.curated.claim"),
    getViewer(),
  ]);
  const page = (body: React.ReactNode) => (
    <RequestPage job={job} title={t("title")} intro={t("intro")}>
      {body}
    </RequestPage>
  );

  if (job.sourceType !== "CURATED")
    return page(<p className="text-jobs-body">{t("notCurated")}</p>);
  if (!viewer) {
    const back = `/${locale}${jobPath(job)}/claim`;
    return page(
      <Link
        href={`/login?callbackUrl=${encodeURIComponent(back)}`}
        className="flex h-12 items-center justify-center rounded-xl bg-jobs-primary font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover"
      >
        {t("signIn")}
      </Link>,
    );
  }

  const profiles = await ownBusinessProfiles(viewer.id);
  return page(
    <RequestForm
      endpoint="/api/jobs/claims"
      jobId={job.id}
      submitLabel={t("submit")}
      sentText={t("sent")}
    >
      {profiles.length > 0 ? (
        <label className={labelClass}>
          {t("profile")}
          <select
            name="businessProfileId"
            defaultValue={profiles[0].id}
            className={fieldClass}
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value="">{t("profileNone")}</option>
          </select>
        </label>
      ) : (
        <p className="text-sm text-jobs-body">{t("noProfile")}</p>
      )}
      <label className={labelClass}>
        {t("email")}
        <input
          name="businessEmail"
          type="email"
          autoComplete="email"
          maxLength={254}
          className={fieldClass}
        />
        <span className="mt-1 block text-xs font-normal text-jobs-muted">
          {t("emailHelp")}
        </span>
      </label>
      <label className={labelClass}>
        {t("message")}
        <textarea
          name="message"
          rows={4}
          maxLength={1000}
          className={fieldClass}
        />
      </label>
    </RequestForm>,
  );
}
