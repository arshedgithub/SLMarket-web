import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  pillarCountDisplay,
  type Pillar,
  type PillarCount,
} from "@/lib/jobs/pillars";
import { PillarIcon } from "./PillarIcon";
import { PILLAR_SOFT, PILLAR_TEXT } from "./styles";

// Icon + label + optional count, linking to the pillar. "onNavy" is the
// white chip used on the hero; "tinted" uses the pillar's own colours.
export function PillarChip({
  pillar,
  count,
  tone = "tinted",
}: {
  pillar: Pillar;
  count?: PillarCount;
  tone?: "tinted" | "onNavy";
}) {
  const t = useTranslations("jobs.pillars");
  const shown = pillarCountDisplay(count);
  const look =
    tone === "onNavy"
      ? "bg-white text-jobs-navy hover:bg-jobs-primary-soft"
      : `${PILLAR_SOFT[pillar.id]} ${PILLAR_TEXT[pillar.id]} hover:brightness-95`;
  return (
    <Link
      href={pillar.href}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${look}`}
    >
      <span className={tone === "onNavy" ? PILLAR_TEXT[pillar.id] : undefined}>
        <PillarIcon pillar={pillar} />
      </span>
      <span>{t(pillar.id)}</span>
      {shown.kind !== "none" && (
        <span className="text-xs font-medium opacity-80">
          {shown.kind === "total"
            ? t("total", { count: shown.count })
            : t("newToday", { count: shown.count })}
        </span>
      )}
    </Link>
  );
}
