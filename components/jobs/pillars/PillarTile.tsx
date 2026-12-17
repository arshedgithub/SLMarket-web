import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  pillarCountDisplay,
  type Pillar,
  type PillarCount,
} from "@/lib/jobs/pillars";
import { formatCompactCount } from "@/lib/jobs/format";
import { PillarIcon } from "./PillarIcon";
import { PILLAR_ON_WHITE, PILLAR_SOLID } from "./styles";

/*
 * The five job types on the hero, built to be tapped first:
 *   phones   one row of five app-style tiles (solid colour square, white
 *            icon, short label under it). All five are visible at once, so
 *            nothing hides behind a scroll, and each is a 72px target.
 *   md+      five white cards: icon, label, one line on what you get
 *            ("Licensed agencies only"), and the live count.
 * Freshness is the hook: "3 new today" sits on the tile as a green badge
 * (phones) or a line with a live dot (cards). Counts follow
 * pillarCountDisplay, so a small or empty number is never shown.
 */
export function PillarTile({
  pillar,
  count,
}: {
  pillar: Pillar;
  count?: PillarCount;
}) {
  const t = useTranslations("jobs.pillars");
  const shown = pillarCountDisplay(count);
  const countText =
    shown.kind === "total"
      ? t("open", { count: formatCompactCount(shown.count) })
      : shown.kind === "newToday"
        ? t("newToday", { count: shown.count })
        : null;
  const badge =
    shown.kind === "total"
      ? formatCompactCount(shown.count)
      : shown.kind === "newToday"
        ? `+${shown.count}`
        : null;

  return (
    <Link
      href={pillar.href}
      className="group flex h-full flex-col items-center gap-1.5 rounded-2xl text-center outline-offset-2 md:items-start md:gap-2 md:bg-white lg:flex-row lg:items-center lg:gap-3 md:p-3 md:text-left md:shadow-[0_6px_18px_rgba(2,12,27,0.18)] md:transition md:hover:-translate-y-0.5 md:hover:shadow-[0_10px_24px_rgba(2,12,27,0.28)]"
    >
      {/* Phones: solid tile with a count badge. */}
      <span
        className={`relative flex size-13 items-center justify-center rounded-2xl text-white shadow-[0_4px_12px_rgba(0,0,0,0.25)] ring-1 ring-white/20 transition group-active:scale-95 md:hidden ${PILLAR_SOLID[pillar.id]}`}
      >
        <PillarIcon pillar={pillar} className="size-6" />
        {badge && (
          <span
            aria-hidden
            className={`absolute -right-1.5 -top-1.5 min-w-5 rounded-full px-1.5 text-[11px] leading-5 font-bold ring-2 ring-[#0b2545] ${
              shown.kind === "newToday"
                ? "bg-[#22c55e] text-[#052e16]"
                : "bg-white text-[#0b2545]"
            }`}
          >
            {badge}
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-xs leading-tight font-semibold text-white md:hidden">
        {t(`short.${pillar.id}`)}
      </span>

      {/* md+: card. */}
      <span
        className={`hidden size-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 md:flex ${PILLAR_ON_WHITE[pillar.id]}`}
      >
        <PillarIcon pillar={pillar} className="size-5" />
      </span>
      <span className="hidden min-w-0 flex-col md:flex">
        <span className="truncate text-[15px] font-bold text-[#0b2545]">
          {t(pillar.id)}
        </span>
        <span className="truncate text-xs text-slate-600">
          {t(`hint.${pillar.id}`)}
        </span>
        {/* Always one line tall, so the counts streaming in move nothing. */}
        <span className="mt-0.5 inline-flex min-h-4 items-center gap-1.5 text-xs font-semibold text-[#15803d]">
          {countText && (
            <>
              <span aria-hidden className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#22c55e] opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-[#16a34a]" />
              </span>
              {countText}
            </>
          )}
        </span>
      </span>
      {/* The phone badge is aria-hidden; screen readers get the words. */}
      {countText && <span className="sr-only md:hidden">{countText}</span>}
    </Link>
  );
}
