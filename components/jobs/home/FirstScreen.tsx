import { getTranslations } from "next-intl/server";
import { getViewer } from "@/lib/jobs/viewer";
import {
  getExamDeadlines,
  getGovPanel,
  getLatestJobs,
  getOverseasJobs,
  getWalkInsThisWeek,
} from "@/lib/jobs/home";
import { visitorOrigin } from "@/lib/jobs/origin";
import {
  gazettesPath,
  governmentPath,
  overseasPath,
  searchPath,
} from "@/lib/jobs/routes";
import { PILLARS } from "@/lib/jobs/pillars";
import { JobCards } from "../JobCards";
import { GovList, GovRow } from "../GovRow";
import { OverseasRow } from "../OverseasRow";
import { PillarTabs } from "../pillars/PillarTabs";
import { PillarIcon } from "../pillars/PillarIcon";
import { PILLAR_SOFT, PILLAR_TEXT } from "../pillars/styles";
import { SeeAll } from "./SeeAll";
import { ExamList, WalkInList } from "./Sections";

/*
 * The first screen under the hero.
 *   phones (< 768px)  one segmented control, Latest / Government /
 *                     Overseas / Gazettes, switching the list in place
 *                     (?tab= kept in the URL), five items each
 *   768px and up      latest jobs (2x2 cards) with the Government and
 *                     Overseas panels: beside them from 1024px, under them
 *                     on tablets. From 1024px the left column continues
 *                     with walk-ins and exam deadlines, so it is as tall
 *                     as the panels (the standalone sections below hide).
 * Lists with nothing in them are left out, never shown empty.
 */

export const HOME_TABS = [
  "latest",
  "government",
  "overseas",
  "gazettes",
] as const;

export async function FirstScreen({ tab }: { tab: string | null }) {
  const viewer = await getViewer();
  const [t, latest, gov, overseas, origin, walkIns, exams] = await Promise.all([
    getTranslations("jobs.home"),
    getLatestJobs(viewer?.id ?? null, 5),
    getGovPanel(5),
    getOverseasJobs(5),
    visitorOrigin(null),
    getWalkInsThisWeek(3),
    getExamDeadlines(4),
  ]);
  const latestTitle = latest.personalised ? t("forYou") : t("latest");

  // ── Phones ──
  const mobilePanels: Record<string, React.ReactNode> = {};
  const mobileTabs: { id: string; label: string }[] = [];
  if (latest.jobs.length) {
    mobileTabs.push({ id: "latest", label: t("tabLatest") });
    mobilePanels.latest = (
      <div className="flex flex-col gap-3">
        <JobCards jobs={latest.jobs} origin={origin} />
        <SeeAll href={searchPath()} label={t("seeAllJobs")} />
      </div>
    );
  }
  if (gov.vacancies.length) {
    mobileTabs.push({ id: "government", label: t("tabGovernment") });
    mobilePanels.government = (
      <ListCard footer={<SeeAll href={governmentPath()} label={t("seeAll")} />}>
        <GovList>
          {gov.vacancies.map((i) => (
            <GovRow key={i.id} item={i} />
          ))}
        </GovList>
      </ListCard>
    );
  }
  if (overseas.length) {
    mobileTabs.push({ id: "overseas", label: t("tabOverseas") });
    mobilePanels.overseas = (
      <ListCard footer={<SeeAll href={overseasPath()} label={t("seeAll")} />}>
        <GovList>
          {overseas.map((j) => (
            <OverseasRow key={j.id} job={j} />
          ))}
        </GovList>
      </ListCard>
    );
  }
  if (gov.gazettes.length) {
    mobileTabs.push({ id: "gazettes", label: t("tabGazettes") });
    mobilePanels.gazettes = (
      <ListCard footer={<SeeAll href={gazettesPath()} label={t("seeAll")} />}>
        <GovList>
          {gov.gazettes.map((i) => (
            <GovRow key={i.id} item={i} showType />
          ))}
        </GovList>
      </ListCard>
    );
  }
  if (!mobileTabs.length) return null;

  // ── Tablet and desktop ──
  const govTabs = [
    { id: "vacancies", label: t("govVacancies"), rows: gov.vacancies },
    { id: "gazettes", label: t("govGazettes"), rows: gov.exams },
    { id: "results", label: t("govResults"), rows: gov.results },
  ].filter((x) => x.rows.length);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 md:pt-8">
      <div className="md:hidden">
        <PillarTabs
          tabs={mobileTabs}
          panels={mobilePanels}
          label={t("browseTabs")}
          urlParam="tab"
          initial={tab}
          variant="segmented"
        />
      </div>

      <div className="hidden gap-6 md:grid lg:grid-cols-12">
        <div className="flex flex-col gap-8 lg:col-span-8">
          {latest.jobs.length > 0 && (
            <section aria-labelledby="home-latest">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="home-latest" className="jobs-h2">
                  {latestTitle}
                </h2>
                <SeeAll href={searchPath()} label={t("seeAllJobs")} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <JobCards jobs={latest.jobs.slice(0, 4)} origin={origin} />
              </div>
            </section>
          )}
          {walkIns.length > 0 && (
            <section
              aria-labelledby="home-walkins-wide"
              className="hidden lg:block"
            >
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h2 id="home-walkins-wide" className="jobs-h2">
                    {t("walkIns")}
                  </h2>
                  <p className="jobs-small text-jobs-muted">
                    {t("walkInsSub")}
                  </p>
                </div>
                <SeeAll
                  href={searchPath({ walkIn: "week" })}
                  label={t("seeAll")}
                />
              </div>
              <WalkInList jobs={walkIns} />
            </section>
          )}
          {exams.length > 0 && (
            <section
              aria-labelledby="home-exams-wide"
              className="hidden lg:block"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="home-exams-wide" className="jobs-h2">
                  {t("examDeadlines")}
                </h2>
                <SeeAll href={gazettesPath("exam")} label={t("seeAll")} />
              </div>
              <ExamList items={exams} cols="grid-cols-2" />
            </section>
          )}
        </div>

        <div className="grid content-start gap-6 md:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          {govTabs.length > 0 && (
            <section
              aria-labelledby="home-gov"
              className="rounded-xl border border-jobs-border bg-jobs-surface"
            >
              <PanelHeader
                id="home-gov"
                pillar="government"
                title={t("government")}
              />
              <div className="px-2">
                <PillarTabs
                  tabs={govTabs.map(({ id, label }) => ({ id, label }))}
                  label={t("government")}
                  panels={Object.fromEntries(
                    govTabs.map((x) => [
                      x.id,
                      <GovList key={x.id}>
                        {x.rows.slice(0, 4).map((i) => (
                          <GovRow key={i.id} item={i} />
                        ))}
                      </GovList>,
                    ]),
                  )}
                />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-jobs-border px-4 py-1">
                <p className="jobs-small text-jobs-muted">
                  {t("officialLinked")}
                </p>
                <SeeAll href={governmentPath()} label={t("viewAll")} />
              </div>
            </section>
          )}

          {overseas.length > 0 && (
            <section
              aria-labelledby="home-overseas"
              className="rounded-xl border border-jobs-border bg-jobs-surface"
            >
              <PanelHeader
                id="home-overseas"
                pillar="overseas"
                title={t("overseas")}
                subtitle={t("overseasSub")}
              />
              <GovList>
                {overseas.slice(0, 3).map((j) => (
                  <OverseasRow key={j.id} job={j} />
                ))}
              </GovList>
              <div className="flex justify-end border-t border-jobs-border px-4 py-1">
                <SeeAll href={overseasPath()} label={t("viewAll")} />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function PanelHeader({
  id,
  pillar,
  title,
  subtitle,
}: {
  id: string;
  pillar: "government" | "overseas";
  title: string;
  subtitle?: string;
}) {
  const p = PILLARS[pillar];
  return (
    <div className="flex items-center gap-3 px-4 pb-1 pt-4">
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${PILLAR_SOFT[pillar]} ${PILLAR_TEXT[pillar]}`}
      >
        <PillarIcon pillar={p} className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 id={id} className="jobs-h2">
          {title}
        </h2>
        {subtitle && <p className="jobs-small text-jobs-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

function ListCard({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-jobs-border bg-jobs-surface">
      {children}
      <div className="flex justify-end border-t border-jobs-border px-4">
        {footer}
      </div>
    </div>
  );
}

// Same boxes as the real first screen, so nothing moves when it arrives.
export function FirstScreenSkeleton() {
  const block =
    "animate-pulse rounded-xl bg-jobs-border/60 motion-reduce:animate-none";
  return (
    <div aria-hidden className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 md:pt-8">
      <div className="md:hidden">
        <div className={`${block} h-[52px]`} />
        <div className="mt-3 flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${block} h-[150px]`} />
          ))}
        </div>
      </div>
      <div className="hidden gap-6 md:grid lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className={`${block} mb-3 h-11 w-48`} />
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`${block} h-[140px]`} />
            ))}
          </div>
          <div className={`${block} mt-8 hidden h-[160px] lg:block`} />
          <div className={`${block} mt-8 hidden h-[300px] lg:block`} />
        </div>
        <div className="grid content-start gap-6 md:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <div className={`${block} h-[400px]`} />
          <div className={`${block} h-[410px]`} />
        </div>
      </div>
    </div>
  );
}
