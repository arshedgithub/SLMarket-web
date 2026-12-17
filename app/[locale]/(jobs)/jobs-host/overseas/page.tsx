import type { Metadata } from "next";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { searchJobs } from "@/lib/jobs/queries";
import { getOverseasCountries } from "@/lib/jobs/home";
import { parseSearchParams } from "@/lib/jobs/searchParams";
import { overseasPath } from "@/lib/jobs/routes";
import { countryName } from "@/lib/jobs/rows";
import { JOB_CATEGORIES } from "@/lib/jobs/taxonomy";
import { JobCards } from "@/components/jobs/JobCards";
import { EmptyState } from "@/components/jobs/Section";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const t = await getTranslations("jobs.overseas");
  const p = parseSearchParams(await searchParams);
  const filtered = !!(p.q || p.country || p.category || p.page);
  return {
    title: t("title"),
    description: t("intro"),
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

// Overseas jobs: the search service with the overseas filter always on.
export default async function OverseasPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = parseSearchParams(await searchParams);
  const p = {
    q: raw.q,
    country: raw.country,
    category: raw.category,
    sort: raw.sort,
    page: raw.page,
  };
  const [t, tSearch, tAll, lang, { total, jobs, page, pages }, countries] =
    await Promise.all([
      getTranslations("jobs.overseas"),
      getTranslations("jobs.search"),
      getTranslations("jobs"),
      getLocale(),
      searchJobs({ ...p, foreign: true }),
      getOverseasCountries(),
    ]);
  const countryOptions = countries
    .map((c) => ({ code: c.code, name: countryName(c.code, lang) ?? c.code }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const field =
    "h-11 w-full rounded-[10px] border border-jobs-border bg-jobs-surface px-3 text-sm text-jobs-text";
  const label = "jobs-small mb-1 block font-semibold text-jobs-text";
  const steps = t.raw("howSteps") as string[];

  return (
    <>
      <section className="jobs-hero">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <h1 className="jobs-h1 text-white">{t("title")}</h1>
          <p className="mt-1 max-w-2xl text-white/85">{t("intro")}</p>
          <div className="mt-4 flex max-w-2xl items-start gap-3 rounded-xl bg-white/10 p-4">
            <ShieldCheck
              aria-hidden
              className="mt-0.5 size-5 shrink-0 text-[#5eead4]"
            />
            <div>
              <p className="font-semibold text-white">{t("licensedTitle")}</p>
              <p className="jobs-small text-white/85">
                {t("licensedBody")}{" "}
                <a
                  href="#how-we-check"
                  className="font-semibold text-white underline underline-offset-2"
                >
                  {t("howLink")}
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <form
          method="get"
          action={`/${locale}/overseas`}
          className="grid gap-3 rounded-xl border border-jobs-border bg-jobs-surface p-4 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_14rem_auto] lg:items-end"
        >
          <div>
            <label htmlFor="o-q" className={label}>
              {t("keyword")}
            </label>
            <input
              id="o-q"
              name="q"
              type="search"
              defaultValue={p.q ?? ""}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="o-country" className={label}>
              {t("country")}
            </label>
            <select
              id="o-country"
              name="country"
              defaultValue={p.country ?? ""}
              className={field}
            >
              <option value="">{t("anyCountry")}</option>
              {countryOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="o-category" className={label}>
              {tSearch("category")}
            </label>
            <select
              id="o-category"
              name="category"
              defaultValue={p.category ?? ""}
              className={field}
            >
              <option value="">{tSearch("anyCategory")}</option>
              {JOB_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {tAll(c.labelKey)}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="h-11 rounded-[10px] bg-jobs-primary px-5 text-sm font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover"
          >
            {tSearch("apply")}
          </button>
        </form>

        <p className="jobs-small mt-4 text-jobs-muted" aria-live="polite">
          {t("results", { count: total })}
        </p>
        <div className="mt-3">
          {jobs.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              <JobCards jobs={jobs} />
            </div>
          ) : (
            <EmptyState
              title={t("emptyTitle")}
              body={t("emptyBody")}
              action={
                <Link
                  href={overseasPath()}
                  className="text-sm font-semibold text-jobs-primary hover:underline"
                >
                  {tSearch("clear")}
                </Link>
              }
            />
          )}
        </div>

        {pages > 1 && (
          <nav
            aria-label={tSearch("page", { page, pages })}
            className="mt-8 flex items-center justify-between gap-4 text-sm"
          >
            {page > 1 ? (
              <Link
                href={overseasPath({ ...p, page: page - 1 })}
                className="rounded-[10px] border border-jobs-border bg-jobs-surface px-4 py-2.5 font-medium text-jobs-text"
              >
                {tSearch("prev")}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-jobs-muted">
              {tSearch("page", { page, pages })}
            </span>
            {page < pages ? (
              <Link
                href={overseasPath({ ...p, page: page + 1 })}
                className="rounded-[10px] border border-jobs-border bg-jobs-surface px-4 py-2.5 font-medium text-jobs-text"
              >
                {tSearch("next")}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}

        <section
          id="how-we-check"
          aria-labelledby="how-we-check-title"
          className="mt-10 max-w-3xl scroll-mt-24 rounded-xl border border-jobs-border bg-jobs-surface p-5 sm:p-6"
        >
          <h2 id="how-we-check-title" className="jobs-h2">
            {t("howTitle")}
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-jobs-body">
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
