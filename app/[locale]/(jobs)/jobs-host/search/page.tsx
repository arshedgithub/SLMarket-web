import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { searchJobs } from "@/lib/jobs/queries";
import { parseSearchParams } from "@/lib/jobs/searchParams";
import { searchPath } from "@/lib/jobs/routes";
import { JobCards } from "@/components/jobs/JobCards";
import { SearchFilters } from "@/components/jobs/SearchFilters";
import { EmptyState } from "@/components/jobs/Section";
import { NearMeButton } from "@/components/jobs/NearMeButton";
import { visitorOrigin } from "@/lib/jobs/origin";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const t = await getTranslations("jobs.search");
  const p = parseSearchParams(await searchParams);
  return {
    title: p.q ? t("titleQuery", { q: p.q }) : t("title"),
    // Filtered result pages are for visitors, not for the index.
    robots: Object.values(p).some((v) => v !== undefined)
      ? { index: false, follow: true }
      : undefined,
  };
}

export default async function JobSearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("jobs.search");
  const p = parseSearchParams(await searchParams);
  const [{ total, jobs, page, pages }, origin] = await Promise.all([
    searchJobs(p),
    visitorOrigin(p.location),
  ]);
  // A chosen district already gives distances; the button is for the rest.
  const usingDevice = !!origin && !origin.district;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="font-heading text-2xl font-bold text-jobs-text sm:text-3xl">
        {p.q ? t("titleQuery", { q: p.q }) : t("title")}
      </h1>
      <p className="mt-1 text-sm text-jobs-muted" aria-live="polite">
        {t("results", { count: total })}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[17rem_1fr]">
        <SearchFilters locale={locale} params={p} />

        <div>
          {!p.location && !p.foreign && (
            <div className="mb-4">
              <NearMeButton active={usingDevice} />
            </div>
          )}
          {jobs.length ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <JobCards jobs={jobs} origin={origin} />
            </div>
          ) : (
            <EmptyState
              title={t("noResultsTitle")}
              body={t("noResultsBody")}
              action={
                <Link
                  href={searchPath()}
                  className="text-sm font-semibold text-jobs-primary hover:underline"
                >
                  {t("clear")}
                </Link>
              }
            />
          )}

          {pages > 1 && (
            <nav
              aria-label={t("page", { page, pages })}
              className="mt-8 flex items-center justify-between gap-4 text-sm"
            >
              {page > 1 ? (
                <Link
                  href={searchPath({ ...p, page: page - 1 })}
                  className="rounded-lg border border-jobs-border bg-jobs-surface px-4 py-2 font-medium text-jobs-text hover:border-jobs-primary-border"
                >
                  {t("prev")}
                </Link>
              ) : (
                <span />
              )}
              <span className="text-jobs-muted">
                {t("page", { page, pages })}
              </span>
              {page < pages ? (
                <Link
                  href={searchPath({ ...p, page: page + 1 })}
                  className="rounded-lg border border-jobs-border bg-jobs-surface px-4 py-2 font-medium text-jobs-text hover:border-jobs-primary-border"
                >
                  {t("next")}
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
