import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { jobsEnabled } from "@/lib/flags";
import { JOBS_URL } from "@/lib/site/config";
import { getEcosystemData } from "@/lib/site/ecosystem";
import { getViewer } from "@/lib/jobs/viewer";
import { EcosystemStrip } from "@/components/ecosystem/EcosystemStrip";
import { JobsFooter } from "@/components/jobs/JobsFooter";
import { JobsLogo } from "@/components/jobs/JobsLogo";
import { Toaster } from "@/components/jobs/Toaster";
import { JobsBottomNav } from "@/components/jobs/shell/JobsBottomNav";
import { JobsHeader } from "@/components/jobs/shell/JobsHeader";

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
    // Jobs host only; the marketplace keeps app/icon.png.
    icons: {
      icon: [
        { url: "/images/jobs/favicon.ico", sizes: "16x16 32x32 48x48" },
        {
          url: "/images/jobs/icon-192.png",
          type: "image/png",
          sizes: "192x192",
        },
      ],
      apple: { url: "/images/jobs/apple-touch-icon.png", sizes: "180x180" },
    },
    manifest: "/images/jobs/manifest.webmanifest",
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
  const [viewer, ecosystem] = await Promise.all([
    getViewer(),
    getEcosystemData(),
  ]);
  const user = viewer ? { name: viewer.name } : null;

  return (
    <div data-site="jobs" className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <EcosystemStrip active="jobs" data={ecosystem} />
      <JobsHeader
        logo={<JobsLogo priority />}
        user={user}
        ecosystem={ecosystem}
      />
      <main id="main" className="min-h-svh flex-1 pb-16 lg:pb-0">
        {children}
      </main>
      <JobsFooter locale={locale} />
      <JobsBottomNav />
      <Toaster />
    </div>
  );
}
