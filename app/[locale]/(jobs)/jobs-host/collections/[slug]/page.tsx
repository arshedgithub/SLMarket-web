import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { redis } from "@/lib/redis";
import { slDayKey } from "@/lib/jobs/format";
import { findCollection, parseSource } from "@/lib/jobs/collections";
import { getCollectionItems } from "@/lib/jobs/home";
import { collectionPath, searchPath } from "@/lib/jobs/routes";
import { JobCards } from "@/components/jobs/JobCards";
import { GovList, GovRow } from "@/components/jobs/GovRow";
import { EmptyState } from "@/components/jobs/Section";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = findCollection(slug);
  if (!c) notFound();
  const t = await getTranslations("jobs");
  // One canonical URL however the link was shared (?src= is for counting).
  return {
    title: t(c.titleKey),
    description: t(c.introKey),
    alternates: { canonical: collectionPath(slug) },
  };
}

// Counts visits per collection, source and day. No visitor data is kept,
// and counting never holds up the page.
function countVisit(slug: string, src: string | null) {
  const key = `jobs:collection-visits:${slug}:${src ?? "direct"}:${slDayKey(new Date())}`;
  void redis
    .incr(key)
    .then((n) => (n === 1 ? redis.expire(key, 90 * 24 * 60 * 60) : undefined))
    .catch(() => undefined);
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const [{ locale, slug }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const c = findCollection(slug);
  if (!c) notFound();
  countVisit(slug, parseSource(sp.src));
  const [t, items] = await Promise.all([
    getTranslations("jobs"),
    getCollectionItems(c),
  ]);
  const empty =
    items.kind === "jobs" ? !items.jobs.length : !items.items.length;

  return (
    <>
      <section className="jobs-hero">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <h1 className="jobs-h1 text-white">{t(c.titleKey)}</h1>
          <p className="mt-1 max-w-2xl text-white/85">{t(c.introKey)}</p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {empty ? (
          <EmptyState
            title={t("collections.emptyTitle")}
            body={t("collections.emptyBody")}
            action={
              <Link
                href={searchPath()}
                className="text-sm font-semibold text-jobs-primary hover:underline"
              >
                {t("collections.seeAll")}
              </Link>
            }
          />
        ) : items.kind === "jobs" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <JobCards jobs={items.jobs} />
          </div>
        ) : (
          <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-jobs-border bg-jobs-surface">
            <GovList>
              {items.items.map((i) => (
                <GovRow key={i.id} item={i} />
              ))}
            </GovList>
          </div>
        )}
      </div>
    </>
  );
}
