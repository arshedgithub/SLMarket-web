import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { JobsHero } from "@/components/jobs/JobsHero";
import { HeroPreload } from "@/components/jobs/home/HeroImage";
import {
  FirstScreen,
  FirstScreenSkeleton,
} from "@/components/jobs/home/FirstScreen";
import {
  CategoriesSection,
  EmployersSection,
  ExamsSection,
  HomeBanners,
  SectionSkeleton,
  WalkInsSection,
} from "@/components/jobs/home/Sections";

/*
 * Jobs home. The hero (H1, search, pillars) paints at once; every data
 * section streams in behind a skeleton of its own size. Sections with
 * nothing to show are left out. Order: what is new and closing first
 * (latest, government, overseas), then walk-ins and exam deadlines, then
 * ways to browse, then the calls to action.
 */
export default async function JobsHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const tab = typeof sp.tab === "string" ? sp.tab : null;

  return (
    <>
      <HeroPreload />
      <JobsHero locale={locale} />

      <Suspense fallback={<FirstScreenSkeleton />}>
        <FirstScreen tab={tab} />
      </Suspense>

      {/* From 1024px these two sit in the first screen's left column. */}
      <div className="lg:hidden">
        <Suspense
          fallback={<SectionSkeleton count={3} h={112} cols="md:grid-cols-3" />}
        >
          <WalkInsSection />
        </Suspense>
        <Suspense
          fallback={<SectionSkeleton count={4} h={124} cols="sm:grid-cols-2" />}
        >
          <ExamsSection />
        </Suspense>
      </div>

      <CategoriesSection />

      <Suspense
        fallback={
          <SectionSkeleton
            count={4}
            h={78}
            cols="sm:grid-cols-2 lg:grid-cols-4"
          />
        }
      >
        <EmployersSection />
      </Suspense>

      <HomeBanners />
    </>
  );
}
