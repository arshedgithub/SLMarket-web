import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { getGovItem } from "@/lib/jobs/queries";
import { GOV_TABS, type GovTab } from "@/lib/jobs/routes";
import { formatShortDate } from "@/lib/jobs/format";
import { GovHub } from "@/components/jobs/GovHub";

type Props = { params: Promise<{ locale: string; slug: string }> };

// /government/{tab} is a hub tab; any other slug is a gazette item.
const tabOf = (slug: string) => GOV_TABS.find((x) => x.tab === slug)?.tab as GovTab | undefined;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTranslations("jobs.gov");
  const tab = tabOf(slug);
  if (tab) return { title: `${t(`tabs.${tab}`)} | ${t("title")}` };
  const item = await getGovItem(slug);
  if (!item) notFound();
  return { title: item.title, description: item.summary.slice(0, 160) };
}

export default async function GovernmentSlugPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const tab = tabOf(slug);
  if (tab) return <GovHub tab={tab} />;

  const [item, t] = await Promise.all([getGovItem(slug), getTranslations("jobs.gov")]);
  if (!item) notFound();
  const facts: [string, string | null][] = [
    [t("authority"), item.authority.name],
    [t("vacanciesCol"), item.vacancies ? String(item.vacancies) : null],
    [t("closes"), item.applicationClosesAt ? formatShortDate(item.applicationClosesAt, locale) : null],
    [t("examDate"), item.examDate ? formatShortDate(item.examDate, locale) : null],
    [t("published"), item.gazetteDate ? formatShortDate(item.gazetteDate, locale) : null],
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <p className="text-sm font-medium text-jobs-muted">{item.authority.name}</p>
      <h1 className="mt-1 font-heading text-2xl font-bold text-jobs-text sm:text-3xl">{item.title}</h1>
      {item.gazetteNumber && <p className="mt-1 text-sm text-jobs-muted">{item.gazetteNumber}</p>}

      <div className="mt-5 rounded-2xl bg-jobs-gold-soft p-4 text-sm text-jobs-gold">
        <p className="font-semibold">{t("verify")}</p>
        <a
          href={item.officialUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-2 inline-flex items-center gap-1.5 font-semibold underline"
        >
          {t("officialGazette")}
          <ExternalLink aria-hidden className="size-4" />
        </a>
      </div>

      <dl className="mt-6 grid gap-4 rounded-2xl border border-jobs-border bg-jobs-surface p-5 sm:grid-cols-3">
        {facts.filter(([, v]) => v).map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-jobs-muted">{k}</dt>
            <dd className="text-sm font-semibold text-jobs-text">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 space-y-5 rounded-2xl border border-jobs-border bg-jobs-surface p-5 text-jobs-body sm:p-6">
        <p className="whitespace-pre-line">{item.summary}</p>
        {item.eligibility && <p className="whitespace-pre-line">{item.eligibility}</p>}
        {item.qualifications.length > 0 && (
          <ul className="list-disc space-y-1 pl-5">
            {item.qualifications.map((q) => <li key={q}>{q}</li>)}
          </ul>
        )}
        {item.howToApply && <p className="whitespace-pre-line">{item.howToApply}</p>}
      </div>
    </div>
  );
}
