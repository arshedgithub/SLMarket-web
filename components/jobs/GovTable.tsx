import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { GovRow } from "@/lib/jobs/queries";
import { govItemPath } from "@/lib/jobs/routes";
import { closingState, formatShortDate } from "@/lib/jobs/format";

// Table on wide screens, a stacked list on phones. The date column is the
// closing date for vacancies and exams, the gazette date otherwise.
export async function GovTable({ rows }: { rows: GovRow[] }) {
  const t = await getTranslations("jobs.gov");
  const locale = await getLocale();
  const date = (r: GovRow) => {
    const d = r.applicationClosesAt ?? r.gazetteDate;
    if (!d) return { text: "", soon: false };
    const soon =
      !!r.applicationClosesAt && closingState(r.applicationClosesAt).kind === "soon";
    return { text: formatShortDate(d, locale), soon };
  };
  const dateLabel = rows.some((r) => r.applicationClosesAt) ? t("closes") : t("published");

  return (
    <div className="overflow-hidden rounded-2xl border border-jobs-border bg-jobs-surface">
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="bg-jobs-bg text-xs uppercase tracking-wide text-jobs-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">{t("post")}</th>
            <th scope="col" className="px-4 py-3 font-semibold">{t("authority")}</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">{t("vacanciesCol")}</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">{dateLabel}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-jobs-border">
          {rows.map((r) => {
            const d = date(r);
            return (
              <tr key={r.id} className="hover:bg-jobs-primary-soft/50">
                <td className="px-4 py-3">
                  <Link href={govItemPath(r.slug)} className="font-medium text-jobs-text hover:text-jobs-primary">
                    {r.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-jobs-body">{r.authority.name}</td>
                <td className="px-4 py-3 text-right tabular-nums text-jobs-body">{r.vacancies ?? ""}</td>
                <td className={`px-4 py-3 text-right tabular-nums ${d.soon ? "font-semibold text-jobs-gold" : "text-jobs-body"}`}>
                  {d.text}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <ul className="divide-y divide-jobs-border md:hidden">
        {rows.map((r) => {
          const d = date(r);
          return (
            <li key={r.id} className="p-4">
              <Link href={govItemPath(r.slug)} className="font-medium text-jobs-text">
                {r.title}
              </Link>
              <p className="mt-1 text-sm text-jobs-muted">{r.authority.name}</p>
              {d.text && (
                <p className={`mt-1 text-xs ${d.soon ? "font-semibold text-jobs-gold" : "text-jobs-muted"}`}>
                  {dateLabel}: {d.text}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
