import { useTranslations } from "next-intl";
import type { Pillar } from "@/lib/jobs/pillars";
import { PillarIcon } from "./PillarIcon";
import { PILLAR_SOFT, PILLAR_TEXT } from "./styles";

// Small pillar label for cards and rows. Icon and text, never colour alone.
export function PillarBadge({ pillar, label }: { pillar: Pillar; label?: string }) {
  const t = useTranslations("jobs.pillars");
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${PILLAR_SOFT[pillar.id]} ${PILLAR_TEXT[pillar.id]}`}
    >
      <PillarIcon pillar={pillar} className="size-3.5" />
      {label ?? t(pillar.id)}
    </span>
  );
}
