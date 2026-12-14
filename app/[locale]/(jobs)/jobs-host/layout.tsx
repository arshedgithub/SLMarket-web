import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { auth } from "@/auth";
import { jobsEnabled } from "@/lib/flags";
import { JOBS_URL } from "@/lib/site/config";
import { EcosystemBar } from "@/components/jobs/EcosystemBar";
import { JobsBottomNav } from "@/components/jobs/JobsBottomNav";
import { JobsFooter } from "@/components/jobs/JobsFooter";
import { JobsHeader } from "@/components/jobs/JobsHeader";
import { JobsLogo } from "@/components/jobs/JobsLogo";

/*
 * Shell of jobs.slmarket.lk. proxy.ts rewrites every page on the jobs host
 * to /{locale}/jobs-host/..., so visitors never see this segment. Behind
 * JOBS_ENABLED: with the flag off the whole site is a 404.
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "jobs.meta" });
  return {
    metadataBase: new URL(JOBS_URL),
    title: { default: t("title"), template: t("titleTemplate") },
    description: t("description"),
    icons: { icon: "/images/jobs/icon.png", apple: "/images/jobs/icon.png" },
    openGraph: { siteName: "SLMarket Jobs", type: "website" },
  };
}

export default async function JobsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  if (!jobsEnabled()) notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const signedIn = !!(await auth())?.user;

  return (
    <div data-site="jobs" className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">Skip to content</a>
      <EcosystemBar locale={locale} />
      <JobsHeader logo={<JobsLogo priority />} signedIn={signedIn} />
      <main id="main" className="flex-1 pb-16 lg:pb-0">
        {children}
      </main>
      <JobsFooter locale={locale} />
      <JobsBottomNav signedIn={signedIn} />
    </div>
  );
}
