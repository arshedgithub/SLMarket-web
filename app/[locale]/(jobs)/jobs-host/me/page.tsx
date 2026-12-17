import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getEcosystemData } from "@/lib/site/ecosystem";
import { meAlertsPath, meApplicationsPath, meSavedPath } from "@/lib/jobs/routes";
import { SiteRows } from "@/components/ecosystem/SiteRows";
import { MePage, requireViewer } from "./_shared";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("jobs.me");
  return { title: t("title"), robots: { index: false } };
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireViewer(locale, "/me");
  const [t, tNav, tEco, ecosystem] = await Promise.all([
    getTranslations("jobs.me"),
    getTranslations("jobs.nav"),
    getTranslations("ecosystem"),
    getEcosystemData(),
  ]);
  const links = [
    { href: meSavedPath(), label: tNav("saved") },
    { href: meApplicationsPath(), label: tNav("applications") },
    { href: meAlertsPath(), label: tNav("alerts") },
    { href: "/dashboard", label: tNav("marketDashboard") },
  ];
  return (
    <MePage title={t("title")}>
      <p className="text-jobs-muted">{t("signedInAs", { name: viewer.name })}</p>
      <ul className="mt-4 divide-y divide-jobs-border rounded-xl border border-jobs-border bg-jobs-surface">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="flex min-h-12 items-center justify-between px-4 font-medium text-jobs-text hover:text-jobs-primary"
            >
              {l.label}
              <ChevronRight aria-hidden className="size-4 text-jobs-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="me-sites" className="mt-8">
        <h2 id="me-sites" className="jobs-h2">{tEco("label")}</h2>
        <div className="mt-3 rounded-xl border border-jobs-border bg-jobs-surface p-2">
          <SiteRows active="jobs" data={ecosystem} />
        </div>
      </section>
    </MePage>
  );
}
