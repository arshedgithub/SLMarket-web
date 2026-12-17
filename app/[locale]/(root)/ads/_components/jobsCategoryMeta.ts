import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { localeAlternates } from "@/lib/seo/hreflang";

// Metadata for the marketplace Jobs category while it lists real vacancies
// (JobsCategoryPage.tsx).
export async function buildJobsCategoryMetadata(
  locale: string,
  subcategoryId: string | null,
): Promise<Metadata> {
  setRequestLocale(locale);
  const t = await getTranslations({
    locale,
    namespace: "listings.jobsCategory",
  });
  const tCat = await getTranslations({ locale, namespace: "categories" });
  const path = subcategoryId ? `/ads/jobs/${subcategoryId}` : "/ads/jobs";
  const title = subcategoryId
    ? t("subTitle", { sub: tCat(`jobs.subcategories.${subcategoryId}`) })
    : t("title");
  return {
    title: { absolute: `${title} | SLMarket.lk` },
    description: t("intro"),
    alternates: { languages: localeAlternates(path) },
  };
}

// ?page=, a whole number from 1 (anything else is page 1).
export function pageNumber(raw: string | string[] | undefined): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n > 1 ? Math.min(n, 500) : 1;
}
