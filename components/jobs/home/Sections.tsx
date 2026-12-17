import { getLocale, getTranslations } from "next-intl/server";
import {
  BadgeCheck,
  Bell,
  BriefcaseBusiness,
  FileBadge,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  SL_TIME_ZONE,
  formatPlace,
  formatShortDate,
  localeTag,
} from "@/lib/jobs/format";
import { getExamDeadlines, getWalkInsThisWeek } from "@/lib/jobs/home";
import { getHiringEmployers } from "@/lib/jobs/queries";
import { JOB_CATEGORIES } from "@/lib/jobs/taxonomy";
import {
  companiesPath,
  employerNewJobPath,
  gazettesPath,
  govItemPath,
  jobPath,
  meAlertsPath,
  searchPath,
} from "@/lib/jobs/routes";
import { EmployerGrid } from "../EmployerGrid";
import { taxonomyIcon } from "../icons";
import { SeeAll } from "./SeeAll";
import { employerName } from "@/lib/jobs/card";

/*
 * Home sections below the first screen. Each loads on its own (the page
 * wraps them in Suspense with a skeleton of the same size) and returns
 * nothing when it has nothing to show.
 */

function HomeSection({
  id,
  title,
  subtitle,
  more,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  more?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 md:pt-10"
    >
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="jobs-h2">
            {title}
          </h2>
          {subtitle && <p className="jobs-small text-jobs-muted">{subtitle}</p>}
        </div>
        {more && <SeeAll {...more} />}
      </div>
      {children}
    </section>
  );
}

// ─── Walk-ins this week ──────────────────────────────────────────────────────

export async function WalkInsSection({ className }: { className?: string }) {
  const jobs = await getWalkInsThisWeek(3);
  if (!jobs.length) return null;
  const t = await getTranslations("jobs");
  return (
    <div className={className}>
      <HomeSection
        id="home-walkins"
        title={t("home.walkIns")}
        subtitle={t("home.walkInsSub")}
        more={{ href: searchPath({ walkIn: "week" }), label: t("home.seeAll") }}
      >
        <WalkInList jobs={jobs} />
      </HomeSection>
    </div>
  );
}

export async function WalkInList({
  jobs,
}: {
  jobs: Awaited<ReturnType<typeof getWalkInsThisWeek>>;
}) {
  const [t, locale] = await Promise.all([getTranslations("jobs"), getLocale()]);
  const tag = localeTag(locale);
  const part = (d: Date, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(tag, { timeZone: SL_TIME_ZONE, ...o }).format(d);
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {jobs.map((job) => {
        const at = job.walkInAt!;
        return (
          <li
            key={job.id}
            className="group relative flex min-w-0 gap-3 rounded-xl border border-jobs-border bg-jobs-surface p-4 transition-colors hover:border-jobs-primary-border"
          >
            <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-[10px] bg-jobs-walkin-soft py-2 text-jobs-walkin">
              <span className="text-xs font-semibold uppercase">
                {part(at, { weekday: "short" })}
              </span>
              <span className="text-2xl font-extrabold leading-7">
                {part(at, { day: "numeric" })}
              </span>
              <span className="text-xs font-semibold">
                {part(at, { month: "short" })}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="jobs-h3 line-clamp-2">
                <Link
                  href={jobPath(job)}
                  className="after:absolute after:inset-0 after:rounded-xl group-hover:text-jobs-primary"
                >
                  {job.title}
                </Link>
              </h3>
              <p className="jobs-small flex items-center gap-1 truncate font-medium text-jobs-text">
                <span className="truncate">
                  {employerName(job) ?? t("card.privateEmployer")}
                </span>
                {job.business?.isVerified && (
                  <BadgeCheck
                    role="img"
                    aria-label={t("card.verified")}
                    className="size-4 shrink-0 text-jobs-primary"
                  />
                )}
              </p>
              <p className="jobs-small mt-1 flex items-center gap-1 text-jobs-muted">
                <MapPin aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">
                  {part(at, { hour: "numeric", minute: "2-digit" })} ·{" "}
                  {job.walkInLocation || formatPlace(job.city, job.district)}
                </span>
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ─── Exam deadlines ──────────────────────────────────────────────────────────

export async function ExamsSection({ className }: { className?: string }) {
  const items = await getExamDeadlines(4);
  if (!items.length) return null;
  const t = await getTranslations("jobs");
  return (
    <div className={className}>
      <HomeSection
        id="home-exams"
        title={t("home.examDeadlines")}
        more={{ href: gazettesPath("exam"), label: t("home.seeAll") }}
      >
        <ExamList items={items} cols="sm:grid-cols-2 lg:grid-cols-4" />
      </HomeSection>
    </div>
  );
}

export async function ExamList({
  items,
  cols,
}: {
  items: Awaited<ReturnType<typeof getExamDeadlines>>;
  cols: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("jobs"), getLocale()]);
  const monthYear = (d: Date) =>
    new Intl.DateTimeFormat(localeTag(locale), {
      timeZone: SL_TIME_ZONE,
      month: "short",
      year: "numeric",
    }).format(d);
  return (
    <ul className={`grid gap-4 ${cols}`}>
      {items.map((item) => (
        <li
          key={item.id}
          className="group relative flex min-w-0 gap-3 rounded-xl border border-jobs-border bg-jobs-surface p-4 transition-colors hover:border-jobs-primary-border"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-jobs-pillar-gazettes-soft text-jobs-pillar-gazettes">
            <FileBadge aria-hidden className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-semibold leading-6 text-jobs-text">
              <Link
                href={govItemPath(item.slug)}
                className="line-clamp-2 after:absolute after:inset-0 after:rounded-xl group-hover:text-jobs-primary"
              >
                {item.title}
              </Link>
            </h3>
            <p className="jobs-small truncate text-jobs-muted">
              {item.authority.name}
            </p>
            <p className="jobs-small mt-1 text-jobs-body">
              <span className="font-semibold text-jobs-gold">
                {t("home.examCloses", {
                  date: formatShortDate(item.applicationClosesAt!, locale),
                })}
              </span>
              {item.examDate && (
                <span>
                  {" "}
                  · {t("home.examOn", { date: monthYear(item.examDate) })}
                </span>
              )}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ─── Categories ──────────────────────────────────────────────────────────────

// Twelve chips fit two lines on a 1024px screen; phones scroll sideways.
// Overseas is a pillar, not a category, so it is not here.
const HOME_CATEGORIES = JOB_CATEGORIES.filter((c) => c.id !== "other").slice(
  0,
  12,
);

export async function CategoriesSection() {
  const t = await getTranslations("jobs");
  const chip =
    "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-jobs-border bg-jobs-surface px-4 text-sm font-medium text-jobs-text transition-colors hover:border-jobs-primary-border hover:text-jobs-primary";
  return (
    <HomeSection id="home-categories" title={t("home.browse")}>
      <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        {HOME_CATEGORIES.map((c) => {
          const Icon = taxonomyIcon(c.icon);
          return (
            <li key={c.id} className="shrink-0">
              <Link href={searchPath({ category: c.id })} className={chip}>
                <Icon aria-hidden className="size-4 text-jobs-muted" />
                {t(c.labelKey)}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0">
          <Link
            href={searchPath()}
            className={`${chip} font-semibold text-jobs-primary`}
          >
            {t("home.allCategories")}
          </Link>
        </li>
      </ul>
    </HomeSection>
  );
}

// ─── Employers ───────────────────────────────────────────────────────────────

export async function EmployersSection() {
  const employers = await getHiringEmployers(4);
  if (!employers.length) return null;
  const t = await getTranslations("jobs.home");
  return (
    <HomeSection
      id="home-employers"
      title={t("employers")}
      more={{ href: companiesPath(), label: t("viewAll") }}
    >
      <EmployerGrid employers={employers} />
    </HomeSection>
  );
}

// ─── Banners ─────────────────────────────────────────────────────────────────

// The WhatsApp banner shows only when NEXT_PUBLIC_JOBS_WHATSAPP_CHANNEL_URL
// is set to an https link.
const whatsappUrl = () => {
  const v = process.env.NEXT_PUBLIC_JOBS_WHATSAPP_CHANNEL_URL?.trim();
  return v && /^https:\/\//.test(v) ? v : null;
};

export async function HomeBanners() {
  const t = await getTranslations("jobs.home");
  const wa = whatsappUrl();
  const cta =
    "inline-flex min-h-11 shrink-0 items-center rounded-[10px] px-4 text-sm font-semibold transition-colors";
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <div
        className={`grid gap-4 rounded-xl border border-jobs-primary-border bg-jobs-primary-soft p-4 sm:p-6 ${wa ? "md:grid-cols-2 md:gap-0 md:divide-x md:divide-jobs-primary-border" : ""}`}
      >
        <div className="flex flex-wrap items-center gap-4 md:pr-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-jobs-primary text-jobs-primary-text">
            <Bell aria-hidden className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="jobs-h3">{t("alertTitle")}</h2>
            <p className="jobs-small text-jobs-body">{t("alertBody")}</p>
          </div>
          <Link
            href={meAlertsPath()}
            className={`${cta} bg-jobs-primary text-jobs-primary-text hover:bg-jobs-primary-hover`}
          >
            {t("alertCta")}
          </Link>
        </div>
        {wa && (
          <div className="flex flex-wrap items-center gap-4 md:pl-6">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-white">
              <MessageCircle aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="jobs-h3">{t("whatsappTitle")}</h2>
              <p className="jobs-small text-jobs-body">{t("whatsappBody")}</p>
            </div>
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className={`${cta} border border-jobs-primary-border bg-jobs-surface text-jobs-text hover:border-jobs-primary`}
            >
              {t("whatsappCta")}
            </a>
          </div>
        )}
      </div>

      <div className="jobs-hero mt-4 flex flex-wrap items-center gap-4 rounded-xl p-5 sm:p-6">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/10">
          <BriefcaseBusiness aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="jobs-h3 text-white">{t("hiringTitle")}</h2>
          <p className="jobs-small text-white/85">{t("hiringBody")}</p>
        </div>
        <Link
          href={employerNewJobPath()}
          className={`${cta} bg-white text-[#0b2545] hover:bg-white/90`}
        >
          {t("hiringCta")}
        </Link>
      </div>
    </div>
  );
}

// ─── Skeleton ────────────────────────────────────────────────────────────────

// A section's space while it loads: title bar plus `count` cards of `h` px.
export function SectionSkeleton({
  count,
  h,
  cols,
}: {
  count: number;
  h: number;
  cols: string;
}) {
  const block =
    "animate-pulse rounded-xl bg-jobs-border/60 motion-reduce:animate-none";
  return (
    <div aria-hidden className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 md:pt-10">
      <div className={`${block} mb-3 h-7 w-64`} />
      <div className={`grid gap-4 ${cols}`}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className={block} style={{ height: h }} />
        ))}
      </div>
    </div>
  );
}
