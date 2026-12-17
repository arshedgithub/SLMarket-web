import { LEGACY_SUBCATEGORY_MAP, type JobFilterPreset } from "./taxonomy";
import type { JobSearchParams } from "./routes";

/*
 * The marketplace Jobs category (slmarket.lk/ads/jobs[/<sub>]) shows real
 * vacancies from the jobs site. Each marketplace jobs subcategory maps to a
 * jobs search (LEGACY_SUBCATEGORY_MAP), so the same filter drives the list
 * here and the "See all" link to jobs.slmarket.lk/search.
 */

export function presetParams(preset: JobFilterPreset): JobSearchParams {
  return {
    category: preset.category,
    type: preset.employmentType,
    mode: preset.workMode,
    foreign: preset.foreign,
  };
}

// The jobs search for a marketplace jobs subcategory (none: every job).
// An unknown subcategory returns null.
export function marketplaceJobParams(
  subcategoryId: string | null,
  page = 1,
): JobSearchParams | null {
  if (!subcategoryId) return { page };
  const preset = LEGACY_SUBCATEGORY_MAP[subcategoryId];
  return preset ? { ...presetParams(preset), page } : null;
}
