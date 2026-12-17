import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MeEmpty, MePage, requireViewer } from "../_shared";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("jobs.me");
  return { title: t("applicationsTitle"), robots: { index: false } };
}

// Nothing to list until applications are built (a later phase), so this is the
// honest empty state, reached from the bottom nav and account menu.
export default async function ApplicationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireViewer(locale, "/me/applications");
  const t = await getTranslations("jobs.me");
  return (
    <MePage title={t("applicationsTitle")}>
      <MeEmpty body={t("applicationsEmpty")} />
    </MePage>
  );
}
