import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { marketUrl } from "@/lib/site/config";
import { ECOSYSTEM_SITE_IDS, ecosystemHref } from "@/lib/site/sites";
import { SOCIAL_LINKS } from "@/lib/site/social";
import {
  gazettesPath,
  governmentPath,
  overseasPath,
  searchPath,
  employerNewJobPath,
} from "@/lib/jobs/routes";
import { SITE_LABEL } from "@/components/ecosystem/siteIcons";
import { JobsLogo } from "./JobsLogo";

/*
 * Navy footer: logo, the SLMarket sites (Marketplace · Jobs · Businesses,
 * the same order as the strip and switcher), the jobs sections, the
 * company pages (served by the marketplace) and social profiles.
 */
export async function JobsFooter({ locale }: { locale: string }) {
  const [t, tEco] = await Promise.all([
    getTranslations("jobs"),
    getTranslations("ecosystem"),
  ]);
  const heading = "mb-3 text-sm font-semibold text-white";
  const link =
    "inline-flex min-h-9 items-center text-sm text-white/75 hover:text-white";
  const company = [
    { href: marketUrl("/about", locale), label: t("footer.about") },
    { href: marketUrl("/help", locale), label: t("footer.help") },
    { href: marketUrl("/help/contact", locale), label: t("footer.contact") },
    {
      href: marketUrl("/help/privacy-policy", locale),
      label: t("footer.privacy"),
    },
    { href: marketUrl("/help/terms", locale), label: t("footer.terms") },
  ];
  const jobs = [
    { href: searchPath(), label: t("nav.allJobs") },
    { href: governmentPath(), label: t("nav.government") },
    { href: gazettesPath(), label: t("pillars.gazettes") },
    { href: overseasPath(), label: t("nav.overseas") },
    { href: employerNewJobPath(), label: t("nav.postJob") },
  ];

  return (
    <footer className="bg-[#0b2545] pb-20 text-white lg:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <JobsLogo tone="onDark" />
          <p className="mt-3 max-w-xs text-sm text-white/75">
            {t("footer.tagline")}
          </p>
          <p className={`${heading} mt-6`}>{t("footer.follow")}</p>
          <ul className="flex flex-wrap gap-x-4">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.id}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={link}
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label={tEco("label")}>
          <p className={heading}>{tEco("label")}</p>
          <ul>
            {ECOSYSTEM_SITE_IDS.map((id) => (
              <li key={id}>
                <a
                  href={ecosystemHref(id, locale)}
                  aria-current={id === "jobs" ? "page" : undefined}
                  className={link}
                >
                  {tEco(SITE_LABEL[id])}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("footer.seekers")}>
          <p className={heading}>{t("footer.seekers")}</p>
          <ul>
            {jobs.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={link}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("footer.slmarket")}>
          <p className={heading}>{t("footer.slmarket")}</p>
          <ul>
            {company.map((l) => (
              <li key={l.href}>
                <a href={l.href} className={link}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-white/70 sm:px-6">
          © {new Date().getFullYear()} SLMarket.lk. {t("footer.rights")}
        </p>
      </div>
    </footer>
  );
}
