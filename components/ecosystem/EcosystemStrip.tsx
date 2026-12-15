import { useLocale, useTranslations } from "next-intl";
import { ECOSYSTEM_SITE_IDS, ecosystemHref, type EcosystemSiteId } from "@/lib/site/sites";
import { SITE_ICONS, SITE_LABEL } from "./siteIcons";

/*
 * The 32px navy strip above the header that links the SLMarket sites
 * (desktop only; phones use the app switcher). Shared by the marketplace
 * and the jobs site. Inactive tabs are white at 85% on navy (about 11:1).
 */
export function EcosystemStrip({ active }: { active: EcosystemSiteId }) {
  const t = useTranslations("ecosystem");
  const locale = useLocale();
  return (
    <div className="eco-strip hidden bg-[#0b2545] lg:block">
      <nav
        aria-label={t("label")}
        className="mx-auto flex h-8 max-w-7xl items-center px-4 sm:px-6"
      >
        <ul className="flex items-center gap-0.5 rounded-full bg-white/10 p-0.5">
          {ECOSYSTEM_SITE_IDS.map((id) => {
            const Icon = SITE_ICONS[id];
            const on = id === active;
            return (
              <li key={id}>
                <a
                  href={ecosystemHref(id, locale)}
                  aria-current={on ? "page" : undefined}
                  className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors ${
                    on
                      ? "bg-white text-[#0b2545]"
                      : "text-white/85 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  <Icon aria-hidden className="size-3.5" />
                  {t(SITE_LABEL[id])}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
