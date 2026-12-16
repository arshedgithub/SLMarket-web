"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { EcosystemData } from "@/lib/site/ecosystem";
import { employerNewJobPath, searchPath } from "@/lib/jobs/routes";
import { AppSwitcher } from "@/components/ecosystem/AppSwitcher";
import { signInHref } from "../signIn";
import { AccountMenu } from "./AccountMenu";
import { MobileMenu } from "./MobileMenu";
import { NavMenu } from "./NavMenu";
import { useJobsNav } from "./navItems";

/*
 * Jobs site header, 64px and sticky. Desktop: logo, Jobs and Government
 * menus, Overseas, Companies; app switcher, account, "Post a job". Once the
 * page's hero ([data-jobs-hero]) scrolls away, a soft shadow appears and,
 * on wide screens, a compact search field. The height never changes, so
 * nothing below moves. Phones: logo, search, app switcher, account menu.
 * "/" focuses the search on desktop unless the user is typing somewhere.
 */

const TYPING =
  "input, textarea, select, [contenteditable=''], [contenteditable='true']";

function isShown(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 64 && r.top < window.innerHeight;
}

export function JobsHeader({
  logo,
  user,
  ecosystem,
}: {
  logo: React.ReactNode;
  user: { name: string } | null;
  ecosystem: EcosystemData;
}) {
  const t = useTranslations("jobs.nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const nav = useJobsNav();
  const [condensed, setCondensed] = useState(false);
  const compactInput = useRef<HTMLInputElement>(null);

  // Condense once the hero has gone; on pages without a hero, after 8px.
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>("[data-jobs-hero]");
    if (hero) {
      const io = new IntersectionObserver(
        ([entry]) => setCondensed(!entry.isIntersecting),
        { rootMargin: "-64px 0px 0px 0px" },
      );
      io.observe(hero);
      return () => io.disconnect();
    }
    const onScroll = () => setCondensed(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // "/" jumps to the search: the page's own field if it is on screen, else
  // the compact one, else the search page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(TYPING)) return;
      e.preventDefault();
      const field = Array.from(
        document.querySelectorAll<HTMLInputElement>("[data-jobs-search]"),
      ).find(isShown);
      if (field) return field.focus();
      if (compactInput.current && isShown(compactInput.current))
        return compactInput.current.focus();
      router.push(searchPath());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const under = (prefix: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);
  const navLink = (href: string) =>
    `inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-semibold transition-colors hover:bg-jobs-primary-soft hover:text-jobs-primary ${
      under(href.split("?")[0]) && !href.includes("?")
        ? "text-jobs-primary"
        : "text-jobs-text"
    }`;

  return (
    <header
      className={`sticky top-0 z-40 border-b border-jobs-border bg-jobs-surface transition-shadow motion-reduce:transition-none ${
        condensed ? "shadow-[0_2px_12px_rgba(11,37,69,0.08)]" : ""
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <div className="shrink-0">{logo}</div>

        <nav
          aria-label={t("mainNav")}
          className="ml-4 hidden items-center gap-0.5 lg:flex"
        >
          <NavMenu
            label={t("jobs")}
            items={nav.categories}
            footer={nav.allJobs}
            columns={2}
            active={under("/search") || under("/job")}
          />
          <NavMenu
            label={t("government")}
            items={nav.government}
            footer={nav.allGovernment}
            active={under("/government")}
          />
          <Link href={nav.overseas.href} className={navLink(nav.overseas.href)}>
            {nav.overseas.label}
          </Link>
          <Link
            href={nav.companies.href}
            className={navLink(nav.companies.href)}
          >
            {nav.companies.label}
          </Link>
        </nav>

        {/* Compact search: wide screens, once the hero has scrolled away. */}
        <form
          action={`/${locale}/search`}
          role="search"
          aria-hidden={!condensed}
          className={`ml-2 hidden min-w-0 flex-1 xl:block ${
            condensed ? "visible opacity-100" : "invisible opacity-0"
          } transition-opacity motion-reduce:transition-none`}
        >
          <label className="flex h-10 max-w-sm items-center gap-2 rounded-[10px] border border-jobs-border bg-jobs-bg px-3 focus-within:border-jobs-primary">
            <Search aria-hidden className="size-4 shrink-0 text-jobs-muted" />
            <span className="sr-only">{t("searchLabel")}</span>
            <input
              ref={compactInput}
              name="q"
              type="search"
              tabIndex={condensed ? 0 : -1}
              placeholder={t("searchPlaceholder")}
              className="h-full min-w-0 flex-1 bg-transparent text-sm text-jobs-text outline-none placeholder:text-jobs-muted"
            />
            <kbd
              aria-label={t("searchShortcut")}
              className="rounded border border-jobs-border px-1.5 text-xs text-jobs-muted"
            >
              /
            </kbd>
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1 lg:gap-2">
          {/* Phones and tablets */}
          <Link
            href={searchPath()}
            aria-label={t("openSearch")}
            className="inline-flex size-11 items-center justify-center rounded-[10px] text-jobs-text hover:bg-jobs-primary-soft lg:hidden"
          >
            <Search aria-hidden className="size-5" />
          </Link>
          <div className="lg:hidden">
            <AppSwitcher active="jobs" data={ecosystem} compact />
          </div>
          <div className="lg:hidden">
            <MobileMenu ecosystem={ecosystem} user={user} />
          </div>

          {/* Desktop */}
          <div className="hidden items-center gap-2 lg:flex">
            <AppSwitcher active="jobs" data={ecosystem} />
            {user ? (
              <AccountMenu name={user.name} />
            ) : (
              <Link
                href={signInHref(locale, pathname)}
                className="inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-semibold text-jobs-text hover:bg-jobs-primary-soft hover:text-jobs-primary"
              >
                {t("signIn")}
              </Link>
            )}
            <Link
              href={employerNewJobPath()}
              className="inline-flex h-10 items-center rounded-[10px] bg-jobs-primary px-4 text-sm font-semibold text-jobs-primary-text transition-colors hover:bg-jobs-primary-hover"
            >
              {t("postJob")}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
