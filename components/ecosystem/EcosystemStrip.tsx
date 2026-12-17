import { useLocale, useTranslations } from "next-intl";
import {
  ECOSYSTEM_SITE_IDS,
  ecosystemHref,
  type EcosystemSiteId,
} from "@/lib/site/sites";
import type { EcosystemData } from "@/lib/site/ecosystem";
import { AppSwitcher } from "./AppSwitcher";
import { SITE_ICONS, SITE_LABEL } from "./siteIcons";

/*
 * The 40px light gray bar above the header that links the SLMarket sites
 * (desktop only; phones use the app switcher in their header). Shared by
 * the marketplace and the jobs site. Left: the "SLMarket" switcher; then
 * the sites as tabs, the current one first, in blue with an underline.
 */

// Current site first, the rest in this order.
const ORDER: EcosystemSiteId[] = ["jobs", "businesses", "market"];

export function EcosystemStrip({
  active,
  data,
}: {
  active: EcosystemSiteId;
  data: EcosystemData;
}) {
  const t = useTranslations("ecosystem");
  const locale = useLocale();
  const sites = [active, ...ORDER.filter((id) => id !== active)].filter((id) =>
    (ECOSYSTEM_SITE_IDS as readonly string[]).includes(id),
  );
  return (
    <div className="eco-strip hidden border-b border-slate-200 bg-slate-100 lg:block dark:border-[#1f2a44] dark:bg-[#0b1220]">
      <div className="mx-auto flex h-10 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <AppSwitcher active={active} data={data} variant="strip" />
        <nav aria-label={t("label")} className="h-full">
          <ul className="flex h-full items-center gap-1">
            {sites.map((id) => {
              const Icon = SITE_ICONS[id];
              const on = id === active;
              return (
                <li key={id} className="h-full">
                  <a
                    href={ecosystemHref(id, locale)}
                    aria-current={on ? "page" : undefined}
                    className={`relative inline-flex h-full items-center gap-2 px-3 text-sm font-semibold transition-colors after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full ${
                      on
                        ? "text-blue-700 after:bg-blue-700 dark:text-blue-300 dark:after:bg-blue-300"
                        : "text-slate-800 after:bg-transparent hover:text-blue-700 dark:text-slate-200 dark:hover:text-blue-300"
                    }`}
                  >
                    <Icon aria-hidden className="size-4" />
                    {t(SITE_LABEL[id])}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
