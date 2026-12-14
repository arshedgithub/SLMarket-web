import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { marketUrl } from "@/lib/site/config";
import { companiesPath, governmentPath, searchPath } from "@/lib/jobs/routes";

export async function JobsFooter({ locale }: { locale: string }) {
  const t = await getTranslations("jobs");
  const heading = "mb-3 text-sm font-semibold text-white";
  const link = "text-sm text-white/70 hover:text-white";
  return (
    <footer className="bg-jobs-navy pb-20 text-white lg:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="text-lg font-bold">SLMarket Jobs</p>
          <p className="mt-2 max-w-xs text-sm text-white/70">{t("footer.tagline")}</p>
        </div>
        <div>
          <p className={heading}>{t("footer.seekers")}</p>
          <ul className="space-y-2">
            <li><Link href={searchPath()} className={link}>{t("nav.allJobs")}</Link></li>
            <li><Link href={searchPath({ walkIn: true })} className={link}>{t("home.walkIns")}</Link></li>
            <li><Link href={governmentPath()} className={link}>{t("nav.government")}</Link></li>
            <li><Link href={companiesPath()} className={link}>{t("nav.companies")}</Link></li>
          </ul>
        </div>
        <div>
          <p className={heading}>{t("footer.employers")}</p>
          <ul className="space-y-2">
            <li><Link href="/employers" className={link}>{t("nav.postJob")}</Link></li>
          </ul>
        </div>
        <div>
          <p className={heading}>{t("footer.slmarket")}</p>
          <ul className="space-y-2">
            <li><a href={marketUrl("/", locale)} className={link}>{t("ecosystem.marketplace")}</a></li>
            <li><a href={marketUrl("/businesses", locale)} className={link}>{t("ecosystem.businesses")}</a></li>
            <li><a href={marketUrl("/help", locale)} className={link}>{t("footer.safety")}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-white/60 sm:px-6">
          © {new Date().getFullYear()} SLMarket.lk. {t("footer.rights")}
        </p>
      </div>
    </footer>
  );
}
