import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getGazettes } from "@/lib/jobs/home";
import {
  GAZETTE_TYPES,
  gazettesPath,
  type GazetteType,
} from "@/lib/jobs/routes";
import { GovList, GovRow } from "@/components/jobs/GovRow";
import { EmptyState } from "@/components/jobs/Section";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const typeOf = (v: unknown) =>
  GAZETTE_TYPES.includes(v as GazetteType) ? (v as GazetteType) : undefined;

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const t = await getTranslations("jobs.gov");
  const type = typeOf((await searchParams).type);
  return {
    title: t("gazettesTitle"),
    description: t("gazettesSubtitle"),
    robots: type ? { index: false, follow: true } : undefined,
  };
}

// Exam, result and notice gazettes in one list, filtered by type.
export default async function GazettesPage({ params, searchParams }: Props) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const type = typeOf(sp.type);
  const [t, items] = await Promise.all([
    getTranslations("jobs.gov"),
    getGazettes(type, 60),
  ]);
  const filters: { type?: GazetteType; label: string }[] = [
    { label: t("allTypes") },
    ...GAZETTE_TYPES.map((x) => ({ type: x, label: t(`type.${x}`) })),
  ];

  return (
    <>
      <section className="jobs-hero">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <h1 className="jobs-h1 text-white">{t("gazettesTitle")}</h1>
          <p className="mt-1 max-w-2xl text-white/85">
            {t("gazettesSubtitle")}
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <nav
          aria-label={t("typeFilter")}
          className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
          <ul className="flex gap-2">
            {filters.map((f) => {
              const on = f.type === type;
              return (
                <li key={f.type ?? "all"} className="shrink-0">
                  <Link
                    href={gazettesPath(f.type)}
                    aria-current={on ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${
                      on
                        ? "bg-jobs-primary text-jobs-primary-text"
                        : "border border-jobs-border bg-jobs-surface text-jobs-text hover:border-jobs-primary-border"
                    }`}
                  >
                    {f.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="jobs-small mt-4 font-medium text-jobs-gold">
          {t("verify")}
        </p>
        <div className="mt-3">
          {items.length ? (
            <div className="overflow-hidden rounded-xl border border-jobs-border bg-jobs-surface">
              <GovList>
                {items.map((i) => (
                  <GovRow key={i.id} item={i} showType={!type} />
                ))}
              </GovList>
            </div>
          ) : (
            <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
          )}
        </div>
      </div>
    </>
  );
}
