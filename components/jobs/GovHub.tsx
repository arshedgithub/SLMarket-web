import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getGovItems } from "@/lib/jobs/queries";
import { GOV_TABS, governmentPath, type GovTab } from "@/lib/jobs/routes";
import { GovTable } from "./GovTable";
import { EmptyState } from "./Section";

// The government hub: four tabs, each a list from the gazette items table.
export async function GovHub({ tab }: { tab: GovTab }) {
  const t = await getTranslations("jobs.gov");
  const current = GOV_TABS.find((x) => x.tab === tab)!;
  const rows = await getGovItems(current.type);

  return (
    <>
      <section className="jobs-hero">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-white/80">{t("subtitle")}</p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <nav aria-label={t("title")} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            {GOV_TABS.map((x) => (
              <li key={x.tab}>
                <Link
                  href={x.tab === "vacancies" ? governmentPath() : governmentPath(x.tab)}
                  aria-current={x.tab === tab ? "page" : undefined}
                  className={`inline-flex h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold ${
                    x.tab === tab
                      ? "bg-jobs-primary text-jobs-primary-text"
                      : "border border-jobs-border bg-jobs-surface text-jobs-text hover:border-jobs-primary-border"
                  }`}
                >
                  {t(`tabs.${x.tab}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-4 text-sm font-medium text-jobs-gold">{t("verify")}</p>
        <div className="mt-4">
          {rows.length ? <GovTable rows={rows} /> : <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />}
        </div>
      </div>
    </>
  );
}
