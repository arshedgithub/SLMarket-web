import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { GovRow as GovRowData } from "@/lib/jobs/queries";
import { govItemPath } from "@/lib/jobs/routes";
import { formatShortDate } from "@/lib/jobs/format";
import { GOV_TYPE_LABEL, govRowDate } from "@/lib/jobs/rows";

/*
 * One government notice as a compact list row: title, the issuing
 * authority (ticked once checked against the official source), and on the
 * right "Closes 31 Dec" (amber in the last three days) or the gazette
 * date. The type label ("Exam", "Result") only shows in mixed lists.
 * Rows go inside <GovList>, which draws the dividers.
 */
export async function GovRow({
  item,
  showType = false,
  now = new Date(),
}: {
  item: GovRowData;
  showType?: boolean;
  now?: Date;
}) {
  const t = await getTranslations("jobs");
  const locale = await getLocale();
  const date = govRowDate(item, now);

  return (
    <li className="group relative flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-jobs-bg">
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold leading-6 text-jobs-text">
          <Link
            href={govItemPath(item.slug)}
            className="line-clamp-2 after:absolute after:inset-0 group-hover:text-jobs-primary"
          >
            {item.title}
          </Link>
        </h3>
        <p className="jobs-small flex min-w-0 items-center gap-1 text-jobs-muted">
          {showType && (
            <>
              <span className="shrink-0 font-semibold text-jobs-body">
                {t(`gov.type.${GOV_TYPE_LABEL[item.type]}`)}
              </span>
              <span aria-hidden>·</span>
            </>
          )}
          <span className="truncate">{item.authority.name}</span>
          {item.verifiedAt && (
            <BadgeCheck
              role="img"
              aria-label={t("card.verifiedItem")}
              className="size-4 shrink-0 text-jobs-primary"
            />
          )}
        </p>
      </div>
      {date && (
        <p
          className={`jobs-small shrink-0 whitespace-nowrap pt-0.5 ${
            date.kind === "closesSoon"
              ? "font-semibold text-jobs-gold"
              : "text-jobs-body"
          }`}
        >
          {date.kind === "published"
            ? t("gov.publishedOn", {
                date: formatShortDate(date.date, locale, now),
              })
            : t("card.closes", {
                date: formatShortDate(date.date, locale, now),
              })}
        </p>
      )}
    </li>
  );
}

export function GovList({
  children,
  label,
}: {
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <ul aria-label={label} className="divide-y divide-jobs-border">
      {children}
    </ul>
  );
}
