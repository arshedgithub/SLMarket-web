import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { DISTRICT_CENTRES, districtSlug } from "@/lib/business/directory/geo";
import { JOB_CATEGORIES } from "@/lib/jobs/taxonomy";
import { searchPath, type JobSearchParams } from "@/lib/jobs/routes";

const DISTRICTS = Object.keys(DISTRICT_CENTRES).sort();
const TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "TEMPORARY"] as const;
const MODES = ["ONSITE", "HYBRID", "REMOTE"] as const;

const field = "h-11 w-full rounded-lg border border-jobs-border bg-jobs-surface px-3 text-sm text-jobs-text";
const label = "mb-1.5 block text-sm font-medium text-jobs-text";

// A plain GET form: filters work without JavaScript, and every filtered
// view has its own shareable URL.
export async function SearchFilters({
  locale,
  params,
}: {
  locale: string;
  params: JobSearchParams;
}) {
  const t = await getTranslations("jobs");
  return (
    <form
      action={`/${locale}/search`}
      method="get"
      aria-label={t("search.filters")}
      className="h-fit space-y-4 rounded-2xl border border-jobs-border bg-jobs-surface p-4 lg:sticky lg:top-20"
    >
      <div>
        <label htmlFor="f-q" className={label}>{t("hero.whatLabel")}</label>
        <input id="f-q" name="q" type="search" defaultValue={params.q} className={field} />
      </div>
      <div>
        <label htmlFor="f-location" className={label}>{t("hero.whereLabel")}</label>
        <select id="f-location" name="location" defaultValue={params.location ?? ""} className={field}>
          <option value="">{t("hero.anywhere")}</option>
          {DISTRICTS.map((d) => <option key={d} value={districtSlug(d)}>{d}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-category" className={label}>{t("search.category")}</label>
        <select id="f-category" name="category" defaultValue={params.category ?? ""} className={field}>
          <option value="">{t("search.anyCategory")}</option>
          {JOB_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{t(c.labelKey)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-type" className={label}>{t("search.type")}</label>
        <select id="f-type" name="type" defaultValue={params.type ?? ""} className={field}>
          <option value="">{t("search.anyType")}</option>
          {TYPES.map((v) => <option key={v} value={v}>{t(`types.${v}`)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-mode" className={label}>{t("search.mode")}</label>
        <select id="f-mode" name="mode" defaultValue={params.mode ?? ""} className={field}>
          <option value="">{t("search.anyMode")}</option>
          {MODES.map((v) => <option key={v} value={v}>{t(`modes.${v}`)}</option>)}
        </select>
      </div>
      <fieldset className="space-y-2">
        <label className="flex items-center gap-2 text-sm text-jobs-body">
          <input type="checkbox" name="walkIn" value={params.walkIn === "week" ? "week" : "1"} defaultChecked={!!params.walkIn} className="size-4 accent-[var(--jobs-primary)]" />
          {t("search.walkInOnly")}
        </label>
        <label className="flex items-center gap-2 text-sm text-jobs-body">
          <input type="checkbox" name="foreign" value="1" defaultChecked={params.foreign} className="size-4 accent-[var(--jobs-primary)]" />
          {t("search.foreignOnly")}
        </label>
        {params.local && <input type="hidden" name="local" value="1" />}
      </fieldset>
      <div>
        <label htmlFor="f-sort" className={label}>{t("search.sort")}</label>
        <select id="f-sort" name="sort" defaultValue={params.sort ?? ""} className={field}>
          <option value="">{t("search.sortNewest")}</option>
          <option value="salary">{t("search.sortSalary")}</option>
          <option value="closing">{t("search.sortClosing")}</option>
        </select>
      </div>
      <button type="submit" className="h-11 w-full rounded-lg bg-jobs-primary text-sm font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover">
        {t("search.apply")}
      </button>
      <Link href={searchPath()} className="block text-center text-sm font-medium text-jobs-muted hover:text-jobs-primary">
        {t("search.clear")}
      </Link>
    </form>
  );
}
