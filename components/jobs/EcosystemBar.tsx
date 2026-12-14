import { getTranslations } from "next-intl/server";
import { marketUrl } from "@/lib/site/config";

// The thin strip that links the SLMarket sites together.
export async function EcosystemBar({ locale }: { locale: string }) {
  const t = await getTranslations("jobs.ecosystem");
  const link =
    "rounded px-1.5 py-0.5 text-white/75 transition-colors hover:text-white";
  return (
    <div className="bg-jobs-navy text-xs">
      <nav
        aria-label={t("label")}
        className="mx-auto flex h-8 max-w-7xl items-center gap-1 px-4 sm:px-6"
      >
        <a href={marketUrl("/", locale)} className={link}>
          {t("marketplace")}
        </a>
        <span aria-hidden className="text-white/40">·</span>
        <span aria-current="page" className="px-1.5 py-0.5 font-semibold text-white">
          {t("jobs")}
        </span>
        <span aria-hidden className="text-white/40">·</span>
        <a href={marketUrl("/businesses", locale)} className={link}>
          {t("businesses")}
        </a>
      </nav>
    </div>
  );
}
