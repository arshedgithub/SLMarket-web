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
} from "../_components/ListingsPageShell";
import {
  buildJobsCategoryMetadata,
  pageNumber,
} from "../_components/jobsCategoryMeta";
import { JobsCategoryPage } from "../_components/JobsCategoryPage";

interface Props {
  params: Promise<{ category: string; locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function matchedCategoryId(id: string): string | null {
  return categoryConfig.find((c) => c.id === id)?.id ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, locale } = await params;
  const categoryId = matchedCategoryId(category);
  if (!categoryId) return { title: "Not Found" };
  if (categoryId === "jobs" && jobsEnabled())
    return buildJobsCategoryMetadata(locale, null);
  return buildListingsMetadata(locale, categoryId);
}

export default async function CategoryAdsPage({ params, searchParams }: Props) {
  const { category, locale } = await params;
  const categoryId = matchedCategoryId(category);
  if (!categoryId) notFound();
  // A category that is not open yet (navLinks.ts LAUNCH_CATEGORY_IDS).
  if (!isCategoryOpen(categoryId)) redirect({ href: "/ads", locale });

  if (categoryId === "jobs" && jobsEnabled())
    return (
      <JobsCategoryPage
        locale={locale}
        subcategoryId={null}
        page={pageNumber((await searchParams).page)}
      />
    );

  return <ListingsPageShell locale={locale} categoryId={categoryId} />;
}
