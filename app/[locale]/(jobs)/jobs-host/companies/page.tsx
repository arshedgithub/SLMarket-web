import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getHiringEmployers } from "@/lib/jobs/queries";
import { EmployerGrid } from "@/components/jobs/EmployerGrid";
import { EmptyState } from "@/components/jobs/Section";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("jobs.companies");
  return { title: t("title"), description: t("subtitle") };
}

export default async function CompaniesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, employers] = await Promise.all([
    getTranslations("jobs.companies"),
    getHiringEmployers(60),
  ]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-2xl font-bold text-jobs-text sm:text-3xl">{t("title")}</h1>
      <p className="mt-1 text-jobs-muted">{t("subtitle")}</p>
      <div className="mt-6">
        {employers.length ? (
          <EmployerGrid employers={employers} />
        ) : (
          <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
        )}
      </div>
    </div>
  );
}
