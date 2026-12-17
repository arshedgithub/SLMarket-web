import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { employerNewJobPath } from "@/lib/jobs/routes";
import { emptyPostJob } from "@/components/jobs/post/value";
import { requireViewer } from "../../../me/_shared";
import { PostJobFormFor } from "../_form";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function PostJobPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireViewer(locale, employerNewJobPath());
  const t = await getTranslations("jobs.post");
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="jobs-h1">{t("newTitle")}</h1>
      <p className="mt-1 text-sm text-jobs-muted">{t("intro")}</p>
      <div className="mt-6">
        <PostJobFormFor
          userId={viewer.id}
          locale={locale}
          initial={(b) => emptyPostJob(b[0]?.id ?? "")}
        />
      </div>
    </div>
  );
}
