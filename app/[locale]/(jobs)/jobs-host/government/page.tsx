import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GovHub } from "@/components/jobs/GovHub";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("jobs.gov");
  return { title: t("title"), description: t("subtitle") };
}

export default async function GovernmentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <GovHub tab="vacancies" />;
}
