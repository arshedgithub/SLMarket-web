import { getTranslations } from "next-intl/server";
import { BadgeCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { QUICK_TILES, type QuickTile } from "@/lib/jobs/taxonomy";
import { searchPath } from "@/lib/jobs/routes";
import { taxonomyIcon } from "./icons";

const tileHref = ({ filter }: QuickTile) =>
  searchPath({
    category: filter.category,
    type: filter.employmentType,
    mode: filter.workMode,
    foreign: filter.foreign,
  });

export async function QuickTiles() {
  const t = await getTranslations("jobs");
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {QUICK_TILES.map((tile) => {
        const Icon = taxonomyIcon(tile.icon);
        return (
          <li key={tile.id}>
            <Link
              href={tileHref(tile)}
              className="flex h-full items-center gap-3 rounded-2xl border border-jobs-border bg-jobs-surface p-3 transition-colors hover:border-jobs-primary-border hover:bg-jobs-primary-soft sm:p-4"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-jobs-primary-soft text-jobs-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-tight text-jobs-text">
                  {t(tile.labelKey)}
                </span>
                {tile.verifiedBadge && (
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-jobs-muted">
                    <BadgeCheck aria-hidden className="size-3.5 text-jobs-primary" />
                    {t("tiles.licensedOnly")}
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
