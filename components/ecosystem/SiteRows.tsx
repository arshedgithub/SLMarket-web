"use client";

import { useLocale, useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { ECOSYSTEM_SITE_IDS, ecosystemHref, type EcosystemSiteId } from "@/lib/site/sites";
import type { EcosystemData } from "@/lib/site/ecosystem";
import { SITE_COUNT, SITE_DESC, SITE_ICONS, SITE_LABEL } from "./siteIcons";

/*
 * The three SLMarket sites as large rows: icon, name, one line about it and
 * its live count (only when PUBLIC_COUNT_MIN or more). Used in the app
 * switcher panel, the mobile menu and the account screen. Arrow keys move
 * between rows.
 */
export function SiteRows({
  active,
  data,
  onNavigate,
}: {
  active: EcosystemSiteId;
  data: EcosystemData;
  onNavigate?: () => void;
}) {
  const t = useTranslations("ecosystem");
  const locale = useLocale();

  const onKey = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const links = Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>("a"));
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    const last = links.length - 1;
    const to =
      e.key === "Home" ? 0
      : e.key === "End" ? last
      : e.key === "ArrowDown" ? (i < 0 || i === last ? 0 : i + 1)
      : i <= 0 ? last : i - 1;
    e.preventDefault();
    links[to]?.focus();
  };

  return (
    <ul className="flex flex-col gap-1" onKeyDown={onKey}>
      {ECOSYSTEM_SITE_IDS.map((id) => {
        const Icon = SITE_ICONS[id];
        const on = id === active;
        const count = data.counts[id];
        return (
          <li key={id}>
            <a
              href={ecosystemHref(id, locale)}
              aria-current={on ? "page" : undefined}
              onClick={onNavigate}
              className={`flex min-h-16 items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                on
                  ? "border-[#a5f3fc] bg-[#ecfeff] dark:border-[#155e75] dark:bg-[#083344]"
                  : "border-transparent hover:bg-slate-100 dark:hover:bg-white/5"
              }`}
            >
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-[10px] ${
                  on
                    ? "bg-[#0e7490] text-white dark:bg-[#22d3ee] dark:text-[#083344]"
                    : "bg-slate-100 text-[#0b2545] dark:bg-white/10 dark:text-slate-100"
                }`}
              >
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[#0b2545] dark:text-slate-100">
                  {t(SITE_LABEL[id])}
                </span>
                <span className="block text-xs text-slate-600 dark:text-slate-400">
                  {t(SITE_DESC[id])}
                  {count != null && (
                    <>
                      {" · "}
                      {t(SITE_COUNT[id], { count })}
                    </>
                  )}
                </span>
              </span>
              {on && (
                <Check
                  aria-label={t("switcher.current")}
                  className="size-5 shrink-0 text-[#0e7490] dark:text-[#22d3ee]"
                />
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
