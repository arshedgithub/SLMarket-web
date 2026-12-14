import { getTranslations } from "next-intl/server";
import { MapPin, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { DISTRICT_CENTRES, districtSlug } from "@/lib/business/directory/geo";
import { searchPath } from "@/lib/jobs/routes";

const POPULAR = ["driver", "sales", "it", "accounting", "delivery", "hotel-restaurant"];
const DISTRICTS = Object.keys(DISTRICT_CENTRES).sort();

// Navy band, white text, white search bar. A plain GET form, so search
// works before any JavaScript loads.
export async function JobsHero({
  locale,
  activeCount,
}: {
  locale: string;
  activeCount: number;
}) {
  const t = await getTranslations("jobs");
  return (
    <section className="jobs-hero">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <h1 className="max-w-3xl font-heading text-3xl font-bold tracking-tight sm:text-5xl">
          {t("hero.title")}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-white/80 sm:text-lg">
          {t("hero.subtitle")}
        </p>

        <form
          action={`/${locale}/search`}
          method="get"
          role="search"
          className="mt-8 grid gap-2 rounded-2xl bg-white p-2 shadow-xl sm:grid-cols-[1fr_14rem_auto]"
        >
          <label className="flex items-center gap-2 rounded-xl px-3">
            <Search aria-hidden className="size-5 shrink-0 text-slate-400" />
            <span className="sr-only">{t("hero.whatLabel")}</span>
            <input
              name="q"
              type="search"
              placeholder={t("hero.whatPlaceholder")}
              className="h-12 w-full bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
            />
          </label>
          <label className="flex items-center gap-2 rounded-xl border-slate-200 px-3 sm:border-l">
            <MapPin aria-hidden className="size-5 shrink-0 text-slate-400" />
            <span className="sr-only">{t("hero.whereLabel")}</span>
            <select
              name="location"
              defaultValue=""
              className="h-12 w-full bg-transparent text-base text-slate-900 outline-none"
            >
              <option value="">{t("hero.anywhere")}</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={districtSlug(d)}>{d}</option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="h-12 rounded-xl bg-[#0e7490] px-6 text-base font-semibold text-white transition-colors hover:bg-[#155e75]"
          >
            {t("hero.search")}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-white/70">{t("hero.popular")}</span>
          {POPULAR.map((id) => (
            <Link
              key={id}
              href={searchPath({ category: id })}
              className="rounded-full border border-white/25 px-3 py-1 text-white/90 transition-colors hover:bg-white/10"
            >
              {t(`categories.${id}`)}
            </Link>
          ))}
        </div>

        {activeCount > 0 && (
          <p className="mt-6 text-sm font-medium text-white/80">
            {t("hero.liveJobs", { count: activeCount })}
          </p>
        )}
      </div>
    </section>
  );
}
