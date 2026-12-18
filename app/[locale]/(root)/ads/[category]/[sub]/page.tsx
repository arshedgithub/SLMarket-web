import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  categories as categoryConfig,
  isCategoryOpen,
} from "@/config/const/navLinks";
import { redirect } from "@/i18n/navigation";
import { jobsEnabled } from "@/lib/flags";
import {
  buildListingsMetadata,
  ListingsPageShell,
} from "../../_components/ListingsPageShell";
import {
  buildJobsCategoryMetadata,
  pageNumber,
} from "../../_components/jobsCategoryMeta";
import { JobsCategoryPage } from "../../_components/JobsCategoryPage";

interface Props {
  params: Promise<{ category: string; sub: string; locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// /ads/<category>/<subcategory>, e.g. /ads/vehicles/cars. Both segments
// come from the fixed taxonomy in config/const/navLinks.ts.
function matchedIds(category: string, sub: string) {
  const cat = categoryConfig.find((c) => c.id === category);
  const subcategory = cat?.subcategories.find((s) => s.id === sub);
  return cat && subcategory
    ? { categoryId: cat.id, subcategoryId: subcategory.id }
    : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, sub, locale } = await params;
  const ids = matchedIds(category, sub);
  if (!ids) return { title: "Not Found" };
  if (ids.categoryId === "jobs" && jobsEnabled())
    return buildJobsCategoryMetadata(locale, ids.subcategoryId);
  return buildListingsMetadata(locale, ids.categoryId, ids.subcategoryId);
}

export default async function SubcategoryAdsPage({
  params,
  searchParams,
}: Props) {
  const { category, sub, locale } = await params;
  const ids = matchedIds(category, sub);
  if (!ids) notFound();
  // A category that is not open yet (navLinks.ts LAUNCH_CATEGORY_IDS).
  if (!isCategoryOpen(ids.categoryId)) redirect({ href: "/ads", locale });

  if (ids.categoryId === "jobs" && jobsEnabled())
    return (
      <JobsCategoryPage
        locale={locale}
        subcategoryId={ids.subcategoryId}
        page={pageNumber((await searchParams).page)}
      />
    );

  return (
    <ListingsPageShell
      locale={locale}
      categoryId={ids.categoryId}
      subcategoryId={ids.subcategoryId}
    />
  );
}
