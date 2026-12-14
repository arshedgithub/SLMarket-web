"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Menu, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { signInHref } from "./signIn";
import { JOB_CATEGORIES } from "@/lib/jobs/taxonomy";
import { companiesPath, governmentPath, searchPath } from "@/lib/jobs/routes";
import { taxonomyIcon } from "./icons";

const NAV = [
  { href: companiesPath(), key: "companies" },
  { href: governmentPath(), key: "government" },
] as const;

export function JobsHeader({
  logo,
  signedIn,
}: {
  logo: React.ReactNode;
  signedIn: boolean;
}) {
  const t = useTranslations("jobs");
  const pathname = usePathname();
  const locale = useLocale();
  const [open, setOpen] = useState(false);

  // The mobile menu closes on Escape and when a link in it is followed.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const active = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const navLink = (href: string) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-jobs-primary-soft hover:text-jobs-primary ${
      active(href) ? "text-jobs-primary" : "text-jobs-text"
    }`;

  const accountHref = signedIn ? "/dashboard" : signInHref(locale);

  return (
    <header className="sticky top-0 z-40 border-b border-jobs-border bg-jobs-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        {logo}

        <nav aria-label={t("nav.mainNav")} className="ml-4 hidden items-center gap-1 lg:flex">
          <div className="group relative">
            <Link
              href={searchPath()}
              className={`${navLink("/search")} inline-flex items-center gap-1`}
            >
              {t("nav.findJobs")}
              <ChevronDown aria-hidden className="size-4 transition-transform group-hover:rotate-180" />
            </Link>
            <div className="invisible absolute left-0 top-full z-50 w-[34rem] pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-jobs-border bg-jobs-surface p-2 shadow-lg">
                {JOB_CATEGORIES.map((c) => {
                  const Icon = taxonomyIcon(c.icon);
                  return (
                    <Link
                      key={c.id}
                      href={searchPath({ category: c.id })}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-jobs-body hover:bg-jobs-primary-soft hover:text-jobs-primary"
                    >
                      <Icon aria-hidden className="size-4 text-jobs-muted" />
                      {t(c.labelKey)}
                    </Link>
                  );
                })}
                <Link
                  href={searchPath()}
                  className="col-span-2 mt-1 rounded-lg border-t border-jobs-border px-3 pt-3 pb-2 text-sm font-semibold text-jobs-primary"
                >
                  {t("nav.allJobs")}
                </Link>
              </div>
            </div>
          </div>
          {NAV.map((n) => (
            <Link key={n.key} href={n.href} className={navLink(n.href)}>
              {t(`nav.${n.key}`)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href={accountHref}
            className="hidden rounded-lg px-3 py-2 text-sm font-medium text-jobs-text hover:bg-jobs-primary-soft hover:text-jobs-primary sm:inline-flex"
          >
            {signedIn ? t("nav.account") : t("nav.signIn")}
          </Link>
          <Link
            href="/employers"
            className="inline-flex h-10 items-center rounded-lg bg-jobs-primary px-4 text-sm font-semibold text-jobs-primary-text transition-colors hover:bg-jobs-primary-hover"
          >
            {t("nav.postJob")}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="jobs-mobile-menu"
            aria-label={open ? t("nav.close") : t("nav.menu")}
            className="inline-flex size-10 items-center justify-center rounded-lg text-jobs-text hover:bg-jobs-primary-soft lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="jobs-mobile-menu"
          aria-label={t("nav.mainNav")}
          className="border-t border-jobs-border bg-jobs-surface px-4 pb-4 lg:hidden"
        >
          <ul className="flex flex-col py-2">
            {[
              { href: searchPath(), label: t("nav.findJobs") },
              ...NAV.map((n) => ({ href: n.href, label: t(`nav.${n.key}`) })),
              { href: accountHref, label: signedIn ? t("nav.account") : t("nav.signIn") },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 text-base font-medium text-jobs-text hover:bg-jobs-primary-soft"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
