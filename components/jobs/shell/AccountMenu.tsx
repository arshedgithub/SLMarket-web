"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { signOut } from "next-auth/react";
import { Link } from "@/i18n/navigation";
import { useJobsNav } from "./navItems";

/*
 * Signed-in avatar with the account links. Same keyboard rules as the
 * header menus: Esc closes and returns focus, arrows move, outside click
 * closes.
 */
export function AccountMenu({ name }: { name: string }) {
  const t = useTranslations("jobs.nav");
  const nav = useJobsNav();
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback((focus = false) => {
    setOpen(false);
    if (focus) button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  const items = () =>
    Array.from(wrap.current?.querySelectorAll<HTMLElement>("[data-menu-link]") ?? []);
  const onKey = (e: React.KeyboardEvent) => {
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => {
      e.preventDefault();
      list[(to + list.length) % list.length]?.focus();
    };
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown") move(open ? i + 1 : 0);
    else if (e.key === "ArrowUp") move(i - 1);
    if (e.key === "ArrowDown" && !open) setOpen(true);
  };

  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const item =
    "flex min-h-10 w-full items-center rounded-lg px-3 text-left text-sm text-jobs-body hover:bg-jobs-primary-soft hover:text-jobs-primary";

  return (
    <div
      ref={wrap}
      className="relative"
      onKeyDown={onKey}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={t("accountMenu")}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-10 items-center justify-center rounded-full bg-jobs-primary-soft text-sm font-bold text-jobs-primary ring-1 ring-jobs-primary-border hover:brightness-95"
      >
        <span aria-hidden>{initial}</span>
      </button>
      <div id={id} hidden={!open} className="absolute right-0 top-full z-50 pt-2">
        <div className="w-60 rounded-xl border border-jobs-border bg-jobs-surface p-2 shadow-lg">
          <p className="truncate px-3 pb-2 pt-1 text-sm font-semibold text-jobs-text">{name}</p>
          <ul className="flex flex-col gap-0.5 border-t border-jobs-border pt-1">
            {nav.account.map((l) => (
              <li key={l.href}>
                <Link href={l.href} data-menu-link onClick={() => close()} className={item}>
                  {l.label}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-jobs-border pt-1">
              <Link href="/dashboard" data-menu-link onClick={() => close()} className={item}>
                {t("marketDashboard")}
              </Link>
            </li>
            <li>
              <button
                type="button"
                data-menu-link
                onClick={() => signOut({ redirectTo: window.location.pathname })}
                className={item}
              >
                {t("signOut")}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
