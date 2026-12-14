"use client";

import { useLocale, useTranslations } from "next-intl";
import { Building2, House, Landmark, Search, User } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { signInHref } from "./signIn";
import { companiesPath, governmentPath, searchPath } from "@/lib/jobs/routes";

// Phones only: the five places people go most, always one tap away.
export function JobsBottomNav({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("jobs.nav");
  const pathname = usePathname();
  const locale = useLocale();
  const items = [
    { href: "/", label: t("home"), Icon: House, exact: true },
    { href: searchPath(), label: t("search"), Icon: Search },
    { href: governmentPath(), label: t("government"), Icon: Landmark },
    { href: companiesPath(), label: t("companies"), Icon: Building2 },
    {
      href: signedIn ? "/dashboard" : signInHref(locale),
      label: signedIn ? t("account") : t("signIn"),
      Icon: User,
    },
  ];
  return (
    <nav
      aria-label={t("mainNav")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-jobs-border bg-jobs-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, Icon, exact }) => {
          const on = exact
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
