import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FilePlus2, Inbox, UserCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { employerNewJobPath } from "@/lib/jobs/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("jobs.employers");
  return { title: t("title"), description: t("subtitle") };
}

// Employer landing: how it works, then straight to the post-a-job form
// (free; no payment paths while PAYMENTS_ENABLED is off).
export default async function EmployersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("jobs.employers");
  const steps = [
    { Icon: FilePlus2, title: t("step1Title"), body: t("step1Body") },
    { Icon: Inbox, title: t("step2Title"), body: t("step2Body") },
    { Icon: UserCheck, title: t("step3Title"), body: t("step3Body") },
  ];
  return (
    <>
      <section className="jobs-hero">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="font-heading text-3xl font-bold sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-white/80">
            {t("subtitle")}
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map(({ Icon, title, body }, i) => (
            <li
              key={title}
              className="rounded-2xl border border-jobs-border bg-jobs-surface p-6"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-jobs-primary-soft text-jobs-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              <p className="mt-4 text-xs font-semibold text-jobs-muted">
                {i + 1}
              </p>
              <h2 className="text-lg font-bold text-jobs-text">{title}</h2>
              <p className="mt-1 text-sm text-jobs-muted">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl bg-jobs-primary-soft p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-jobs-text">{t("ctaText")}</p>
          <Link
            href={employerNewJobPath()}
            className="inline-flex h-11 shrink-0 items-center rounded-lg bg-jobs-primary px-5 text-sm font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover"
          >
            {t("cta")}
          </Link>
        </div>
      </div>
    </>
  );
}
