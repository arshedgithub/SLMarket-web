import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { GovRow as GovRowData } from "@/lib/jobs/queries";
import { govItemPath } from "@/lib/jobs/routes";
import { PILLARS } from "@/lib/jobs/pillars";
import { closingState, formatShortDate } from "@/lib/jobs/format";
import { PillarBadge } from "./pillars/PillarBadge";

/*
 * One government notice as a compact row: pillar badge (Gazettes for exam
 * notices, Government otherwise), title, authority, where, and the closing
 * date ("Closes soon" in amber within three days).
 */
export async function GovRow({
  item,
  showBadge = true,
  now = new Date(),
}: {
  item: GovRowData;
  showBadge?: boolean;
  now?: Date;
}) {
  const t = await getTranslations("jobs.card");
  const locale = await getLocale();
  const pillar = item.type === "EXAM" ? PILLARS.gazettes : PILLARS.government;
  const closing = closingState(item.applicationClosesAt, now);
  const where =
    item.districts.length === 0 || item.districts.includes("ALL")
      ? t("islandWide")
      : item.districts.slice(0, 2).join(", ") + (item.districts.length > 2 ? " +" : "");

  return (
    <article className="group relative flex flex-col gap-1 rounded-xl border border-jobs-border bg-jobs-surface px-4 py-3 transition-colors hover:border-jobs-primary-border">
      <div className="flex flex-wrap items-center gap-1.5">
        {showBadge && <PillarBadge pillar={pillar} />}
        {(item.gazetteNumber || item.gazetteDate) && (
          <span className="rounded-full border border-jobs-border px-2 py-0.5 text-xs font-medium text-jobs-muted">
            {t("gazette")}
          </span>
        )}
      </div>
      <h3 className="text-[15px] font-semibold leading-6">
        <Link
          href={govItemPath(item.slug)}
          className="line-clamp-2 after:absolute after:inset-0 after:rounded-xl group-hover:text-jobs-primary"
        >
          {item.title}
        </Link>
      </h3>
      <p className="jobs-small flex min-w-0 items-center gap-1 text-jobs-muted">
        <span className="truncate">{item.authority.name}</span>
        {item.verifiedAt && (
          <BadgeCheck role="img" aria-label={t("verifiedItem")} className="size-4 shrink-0 text-jobs-primary" />
        )}
      </p>
      <div className="jobs-small flex flex-wrap items-center justify-between gap-x-3 text-jobs-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin aria-hidden className="size-3.5" />
          {where}
        </span>
        {closing.kind === "soon" ? (
          <span className="font-semibold text-jobs-gold">{t("closesSoon")}</span>
        ) : closing.kind === "open" && item.applicationClosesAt ? (
          <span>{t("closes", { date: formatShortDate(item.applicationClosesAt, locale, now) })}</span>
        ) : null}
      </div>
    </article>
  );
}
