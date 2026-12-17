"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { UserRound, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { signOut } from "next-auth/react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import type { EcosystemData } from "@/lib/site/ecosystem";
import { employerNewJobPath } from "@/lib/jobs/routes";
import { SiteRows } from "@/components/ecosystem/SiteRows";
import { signInHref } from "../signIn";
import { useJobsNav } from "./navItems";

/*
 * Phones and tablets: the account icon opens a full-height sheet with the
 * SLMarket sites as large rows at the top, then the site's sections and
 * the account links. Focus is trapped while open; Esc or Close shuts it.
 */
export function MobileMenu({
  ecosystem,
  user,
}: {
  ecosystem: EcosystemData;
  user: { name: string } | null;
}) {
  const t = useTranslations("jobs.nav");
  const tEco = useTranslations("ecosystem");
  const locale = useLocale();
  const pathname = usePathname();
  const nav = useJobsNav();
  const [open, setOpen] = useState(false);
  const id = useId();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useFocusTrap(panel, open, close);

  const row =
    "flex min-h-12 items-center rounded-[10px] px-3 text-base font-medium text-jobs-text hover:bg-jobs-primary-soft";
  const sections = [
    nav.allJobs,
    nav.allGovernment,
    nav.overseas,
    nav.companies,
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls={id}
        aria-haspopup="dialog"
        aria-label={t("accountMenu")}
        className="inline-flex size-11 items-center justify-center rounded-[10px] text-jobs-text hover:bg-jobs-primary-soft"
      >
        {user ? (
          <span className="flex size-8 items-center justify-center rounded-full bg-jobs-primary-soft text-sm font-bold text-jobs-primary ring-1 ring-jobs-primary-border">
            <span aria-hidden>
              {user.name.trim().charAt(0).toUpperCase() || "?"}
            </span>
          </span>
        ) : (
          <UserRound aria-hidden className="size-5" />
        )}
      </button>

      {open && (
        <div
          ref={panel}
          id={id}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-jobs-surface pb-[env(safe-area-inset-bottom)]"
        >
          <div className="flex h-16 items-center justify-between border-b border-jobs-border px-4">
            <h2 id={titleId} className="jobs-h3">
              {user ? user.name : t("menu")}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t("close")}
              className="inline-flex size-11 items-center justify-center rounded-[10px] text-jobs-text hover:bg-jobs-primary-soft"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>

          <div className="flex flex-col gap-6 p-4">
            <section aria-label={tEco("label")}>
              <SiteRows active="jobs" data={ecosystem} onNavigate={close} />
            </section>

            <nav aria-label={t("mainNav")}>
              <ul className="flex flex-col gap-0.5">
                {sections.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={close}
                      aria-current={pathname === l.href ? "page" : undefined}
                      className={row}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex flex-col gap-0.5 border-t border-jobs-border pt-4">
              {user ? (
                <>
                  {nav.account.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={close}
                      className={row}
                    >
                      {l.label}
                    </Link>
                  ))}
                  <Link href="/dashboard" onClick={close} className={row}>
                    {t("marketDashboard")}
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      signOut({ redirectTo: window.location.pathname })
                    }
                    className={`${row} text-left`}
                  >
                    {t("signOut")}
                  </button>
                </>
              ) : (
                <Link
                  href={signInHref(locale, pathname)}
                  onClick={close}
                  className={row}
                >
                  {t("signIn")}
                </Link>
              )}
              <Link
                href={employerNewJobPath()}
                onClick={close}
                className="mt-3 inline-flex min-h-12 items-center justify-center rounded-[10px] bg-jobs-primary px-4 text-base font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover"
              >
                {t("postJob")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
