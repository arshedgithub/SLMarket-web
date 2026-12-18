import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { categories } from "@/config/const/navLinks";
import { jobsUrl } from "@/lib/site/config";
import { employerNewJobPath, searchPath } from "@/lib/jobs/routes";
import { searchJobs } from "@/lib/jobs/queries";
import { marketplaceJobParams } from "@/lib/jobs/marketplace";
import {
  MarketJobCard,
  withSrc,
} from "@/app/[locale]/(root)/_components/MarketJobs";

const SRC = "slmarket-jobs-category";

/*
 * slmarket.lk/ads/jobs[/<sub>] while the jobs site is on: the real vacancies
 * from jobs.slmarket.lk, in the marketplace's look. Every card opens the job
 * there (where people apply); "See all" opens the same search there. The
 * subcategory chips are the marketplace's jobs subcategories, each mapped to
 * a jobs search (lib/jobs/marketplace.ts).
 */
export async function JobsCategoryPage({
  locale,
  subcategoryId,
  page,
}: {
  locale: string;
  subcategoryId: string | null;
  page: number;
}) {
  setRequestLocale(locale);
  const t = await getTranslations({
    locale,
    namespace: "listings.jobsCategory",
  });
  const tb = await getTranslations({
    locale,
    namespace: "listings.breadcrumb",
  });
  const tCat = await getTranslations({ locale, namespace: "categories" });

  const params = marketplaceJobParams(subcategoryId, page) ?? { page };
  const now = new Date();
  const result = await searchJobs(params, now).catch(() => null);
  const jobs = result?.jobs ?? [];
  const total = result?.total ?? 0;
  const pages = result?.pages ?? 1;
  const current = result?.page ?? 1;

  const category = categories.find((c) => c.id === "jobs")!;
  const subName = subcategoryId
    ? tCat(`jobs.subcategories.${subcategoryId}`)
    : null;
  const base = subcategoryId ? `/ads/jobs/${subcategoryId}` : "/ads/jobs";
  const pageHref = (p: number) => (p > 1 ? `${base}?page=${p}` : base);
  const seeAll = withSrc(
    jobsUrl(searchPath({ ...params, page: undefined }), locale),
    SRC,
  );
  const postJob = withSrc(jobsUrl(employerNewJobPath(), locale), SRC);

  const chip =
    "flex h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-[14px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2";
  const chipOff = `${chip} border-[var(--color-market-border)] text-[var(--color-market-text-secondary)] hover:border-blue-300 hover:text-blue-600`;
  const chipOn = `${chip} border-blue-600 bg-blue-600 text-white`;

  return (
    <div className="marketplace-page ads-page mx-auto min-h-[60vh] max-w-7xl px-4 pt-0 pb-12 sm:px-6 sm:pt-4">
      {/* Phones: the global top bar is hidden on /ads pages, so logo and a
          job search (opens the jobs site search) sit here, as on the other
          listings pages. */}
      <form
        action={jobsUrl("/search", locale)}
        method="get"
        role="search"
        className="flex h-16 items-center gap-2 sm:hidden"
      >
        <Link href="/" aria-label="SLMarket.lk" className="shrink-0">
          <Image
            src="/icon.png"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9"
          />
        </Link>
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--color-market-border)] bg-[var(--color-market-surface)] px-3">
          <Search
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--color-market-text-secondary)]"
          />
          <input
            type="search"
            name="q"
            enterKeyHint="search"
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-base outline-none"
          />
          <input type="hidden" name="src" value={SRC} />
        </label>
      </form>

      <nav aria-label={tb("allListings")} className="text-sm">
        <ol className="flex flex-wrap items-center gap-1 text-[var(--color-market-text-secondary)]">
          <li>
            <Link href="/" className="hover:text-blue-600 hover:underline">
              {tb("home")}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href="/ads" className="hover:text-blue-600 hover:underline">
              {tb("allListings")}
            </Link>
          </li>
          <li aria-hidden>/</li>
          {subName ? (
            <>
              <li>
                <Link
                  href="/ads/jobs"
                  className="hover:text-blue-600 hover:underline"
                >
                  {tCat("jobs.name")}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li
                aria-current="page"
                className="font-medium text-[var(--color-market-text)]"
              >
                {subName}
              </li>
            </>
          ) : (
            <li
              aria-current="page"
              className="font-medium text-[var(--color-market-text)]"
            >
              {tCat("jobs.name")}
            </li>
          )}
        </ol>
      </nav>

      <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-extrabold text-[var(--color-market-text)] sm:text-3xl">
            {subName ? t("subTitle", { sub: subName }) : t("title")}
          </h1>
          <p className="mt-1 max-w-2xl text-[15px] text-[var(--color-market-text-secondary)]">
            {t("intro")}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a
            href={postJob}
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <Plus aria-hidden className="size-4" />
            {t("postJob")}
          </a>
          <a
            href={seeAll}
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--color-market-border)] px-5 text-sm font-semibold text-[var(--color-market-text)] hover:border-blue-300 hover:text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {t("seeAll")}
            <ArrowRight aria-hidden className="size-4" />
          </a>
        </div>
      </header>

      <nav aria-label={t("typesLabel")} className="mt-5">
        <ul className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <li>
            <Link
              href="/ads/jobs"
              aria-current={!subcategoryId ? "page" : undefined}
              className={!subcategoryId ? chipOn : chipOff}
            >
              {t("all")}
            </Link>
          </li>
          {category.subcategories.map((s) => (
            <li key={s.id}>
              <Link
                href={`/ads/jobs/${s.id}`}
                aria-current={s.id === subcategoryId ? "page" : undefined}
                className={s.id === subcategoryId ? chipOn : chipOff}
              >
                {tCat(`jobs.subcategories.${s.id}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {jobs.length ? (
        <>
          <p className="mt-5 text-sm text-[var(--color-market-text-secondary)]">
            {t("count", { count: total })}
          </p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <li key={job.id}>
                <MarketJobCard job={job} locale={locale} now={now} src={SRC} />
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav
              aria-label={t("pagination")}
              className="mt-8 flex items-center justify-center gap-3 text-sm"
            >
              {current > 1 && (
                <Link
                  href={pageHref(current - 1)}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-[var(--color-market-border)] px-4 font-semibold hover:border-blue-300 hover:text-blue-600"
                >
                  <ChevronLeft aria-hidden className="size-4" />
                  {t("previous")}
                </Link>
              )}
              <span className="text-[var(--color-market-text-secondary)]">
                {t("pageOf", { page: current, pages })}
              </span>
              {current < pages && (
                <Link
                  href={pageHref(current + 1)}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-[var(--color-market-border)] px-4 font-semibold hover:border-blue-300 hover:text-blue-600"
                >
                  {t("next")}
                  <ChevronRight aria-hidden className="size-4" />
                </Link>
              )}
            </nav>
          )}
        </>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-[var(--color-market-border)] px-6 py-12 text-center">
          <h2 className="text-lg font-bold text-[var(--color-market-text)]">
            {t("emptyTitle")}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-[15px] text-[var(--color-market-text-secondary)]">
            {t("emptyBody")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <a
              href={seeAll}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {t("seeAll")}
              <ArrowRight aria-hidden className="size-4" />
            </a>
            <a
              href={postJob}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--color-market-border)] px-5 text-sm font-semibold hover:border-blue-300 hover:text-blue-600"
            >
              {t("postJob")}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
