"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Bell, Briefcase, FileText, Heart, UserRound } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import {
  meAlertsPath,
  meApplicationsPath,
  mePath,
  meSavedPath,
} from "@/lib/jobs/routes";
import { bottomNavHidden } from "@/lib/jobs/shell";

/*
 * Phones only: Jobs, Saved, Applications, Alerts, Account. Slides away
 * while scrolling down and back on scrolling up; never shown on a job page
 * or in the apply flow, where the page has its own sticky actions.
 */
export function JobsBottomNav() {
  const t = useTranslations("jobs.nav");
  const pathname = usePathname();
  const [tucked, setTucked] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY.current;
      if (Math.abs(delta) < 6) return;
      setTucked(delta > 0 && y > 64);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (bottomNavHidden(pathname)) return null;

  const items = [
    { href: "/", label: t("jobs"), Icon: Briefcase, match: ["/", "/search"] },
    { href: meSavedPath(), label: t("saved"), Icon: Heart },
    { href: meApplicationsPath(), label: t("applications"), Icon: FileText },
    { href: meAlertsPath(), label: t("alerts"), Icon: Bell },
    { href: mePath(), label: t("account"), Icon: UserRound, exact: true },
  ];
  return (
    <nav
      aria-label={t("mainNav")}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-jobs-border bg-jobs-surface pb-[env(safe-area-inset-bottom)] transition-transform duration-200 motion-reduce:transition-none lg:hidden ${
        tucked ? "translate-y-full" : "translate-y-0"
      }`}
    >
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, Icon, match, exact }) => {
          const on = match
            ? match.some((m) => pathname === m || (m !== "/" && pathname.startsWith(`${m}/`)))
            : exact
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  on ? "text-jobs-primary" : "text-jobs-muted"
                }`}
              >
                <Icon aria-hidden className="size-5" />
                <span className="max-w-full truncate px-1">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
