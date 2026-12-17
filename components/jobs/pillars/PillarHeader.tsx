import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Pillar } from "@/lib/jobs/pillars";
import { PillarIcon } from "./PillarIcon";
import { PILLAR_SOFT, PILLAR_TEXT } from "./styles";

// Section title with the pillar's tinted icon, and an optional "View all".
export function PillarHeader({
  pillar,
  title,
  subtitle,
  viewAll,
  id,
}: {
  pillar: Pillar;
  title: string;
  subtitle?: string;
  viewAll?: { href: string; label: string };
  id?: string;
}) {
  const t = useTranslations("jobs");
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${PILLAR_SOFT[pillar.id]} ${PILLAR_TEXT[pillar.id]}`}
        >
          <PillarIcon pillar={pillar} className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id={id} className="jobs-h2">
            {title}
          </h2>
          {subtitle && <p className="jobs-small text-jobs-muted">{subtitle}</p>}
        </div>
      </div>
      {viewAll && (
        <Link
          href={viewAll.href}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-jobs-primary hover:underline"
        >
          {viewAll.label || t("home.seeAll")}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}
