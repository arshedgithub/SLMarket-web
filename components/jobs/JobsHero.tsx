import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { DISTRICT_CENTRES, districtSlug } from "@/lib/business/directory/geo";
import { PILLAR_LIST, type PillarCounts } from "@/lib/jobs/pillars";
import { getPillarCounts } from "@/lib/jobs/stats";
import { PillarTile } from "./pillars/PillarTile";
import { HeroImage } from "./home/HeroImage";

const DISTRICTS = Object.keys(DISTRICT_CENTRES).sort();

/*
 * The jobs home hero, built phone first: H1, one line on what the site
 * covers, the search (one row for the words; location and the button share
 * the second row on phones), and the five job types as big tiles. The H1 and form are plain HTML with no data to
 * wait for, so they paint first; the image sits behind (HeroImage) and the
 * pillar counts stream in without moving anything (labels first, counts
 * appended). A plain GET form, so search works before JavaScript loads.
 * TODO(autocomplete): grouped suggestions (Jobs, Companies, Categories,
 * Government) once the search API has a suggestions endpoint.
 */
export async function JobsHero({ locale }: { locale: string }) {
  const t = await getTranslations("jobs");
  return (
    <section
      className="jobs-hero relative isolate overflow-hidden"
      data-jobs-hero
    >
      <HeroImage />
      <div aria-hidden className="jobs-hero-overlay absolute inset-0 -z-10" />
      <div className="mx-auto max-w-7xl px-4 pt-5 pb-4 sm:px-6 md:py-9 lg:py-10">
        <h1 className="jobs-display max-w-3xl text-white">{t("hero.title")}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-white/90 md:mt-2 md:text-base">
          {t("hero.subtitle")}
        </p>

        <form
          action={`/${locale}/search`}
          method="get"
          role="search"
          className="mt-4 grid max-w-3xl grid-cols-[1fr_auto] gap-1.5 rounded-xl bg-white p-1.5 shadow-[0_8px_24px_rgba(2,12,27,0.25)] md:mt-5 md:grid-cols-[1fr_13rem_auto]"
        >
          <label className="jobs-field col-span-2 flex min-h-12 items-center gap-2 rounded-[10px] px-3 focus-within:ring-2 focus-within:ring-[#0e7490] md:col-span-1">
            <Search aria-hidden className="size-5 shrink-0 text-slate-500" />
            <span className="sr-only">{t("hero.whatLabel")}</span>
            <input
              name="q"
              type="search"
              data-jobs-search
              autoComplete="off"
              placeholder={t("hero.whatPlaceholder")}
              className="h-12 w-full min-w-0 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-500"
            />
          </label>
          <label className="jobs-field relative flex min-h-12 items-center gap-2 rounded-[10px] bg-slate-50 px-3 focus-within:ring-2 focus-within:ring-[#0e7490] md:rounded-none md:border-l md:border-slate-200 md:bg-transparent">
            <MapPin aria-hidden className="size-5 shrink-0 text-slate-500" />
            <span className="sr-only">{t("hero.whereLabel")}</span>
            <select
              name="location"
              defaultValue=""
              className="h-12 w-full min-w-0 appearance-none bg-transparent pr-6 text-[15px] font-medium text-slate-900 outline-none"
            >
              <option value="">{t("hero.anywhere")}</option>
              <option value="overseas">{t("hero.overseas")}</option>
              <optgroup label={t("hero.districts")}>
                {DISTRICTS.map((d) => (
                  <option key={d} value={districtSlug(d)}>
                    {d}
                  </option>
                ))}
              </optgroup>
            </select>
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute right-3 size-4 text-slate-500"
            />
          </label>
          <button
            type="submit"
            className="h-12 rounded-[10px] bg-[#0e7490] px-5 md:px-7 text-[15px] font-semibold text-white transition-colors hover:bg-[#155e75]"
          >
            {t("hero.search")}
          </button>
        </form>

        <nav aria-label={t("pillars.label")} className="mt-5 md:mt-6">
          <Suspense fallback={<PillarRow />}>
            <PillarRowWithCounts />
          </Suspense>
        </nav>
      </div>
    </section>
  );
}

function PillarRow({ counts }: { counts?: PillarCounts }) {
  return (
    <ul className="grid grid-cols-5 gap-1 md:gap-3 lg:max-w-6xl">
      {PILLAR_LIST.map((p) => (
        <li key={p.id} className="min-w-0">
          <PillarTile pillar={p} count={counts?.[p.id]} />
        </li>
      ))}
    </ul>
  );
}

async function PillarRowWithCounts() {
  return <PillarRow counts={await getPillarCounts()} />;
}
