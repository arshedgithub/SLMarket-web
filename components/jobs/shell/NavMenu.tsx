"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "@/i18n/navigation";

export type NavMenuItem = { href: string; label: string; icon?: React.ReactNode };

/*
 * A header dropdown (disclosure pattern): a button that shows a list of
 * links. Opens on click, Enter, Space or ArrowDown, and on hover with a
 * pointer. Arrow keys, Home and End move between links; Esc closes and
 * returns focus to the button; clicking outside or tabbing away closes it.
 */
export function NavMenu({
  label,
  items,
  footer,
  active,
  columns = 1,
}: {
  label: string;
  items: NavMenuItem[];
  footer?: NavMenuItem;
  active?: boolean;
  columns?: 1 | 2;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const links = () =>
    Array.from(wrap.current?.querySelectorAll<HTMLAnchorElement>("[data-menu-link]") ?? []);
  const focusAt = (i: number) => {
    const list = links();
    list[(i + list.length) % list.length]?.focus();
  };
  const close = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  const onButtonKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusAt(0));
    }
  };
  const onPanelKey = (e: React.KeyboardEvent) => {
    const list = links();
    const i = list.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      focusAt(i + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusAt(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusAt(list.length - 1);
    }
  };
  const hover = (next: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen(next), next ? 80 : 150);
  };

  const linkClass =
    "flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-jobs-body hover:bg-jobs-primary-soft hover:text-jobs-primary focus-visible:bg-jobs-primary-soft";

  return (
    <div
      ref={wrap}
      className="relative"
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onButtonKey}
        className={`inline-flex h-10 items-center gap-1 rounded-[10px] px-3 text-sm font-semibold transition-colors hover:bg-jobs-primary-soft hover:text-jobs-primary ${
          active || open ? "text-jobs-primary" : "text-jobs-text"
        }`}
      >
        {label}
        <ChevronDown
          aria-hidden
          className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        id={id}
        hidden={!open}
        onKeyDown={onPanelKey}
        className="absolute left-0 top-full z-50 pt-2"
      >
        <div
          className={`rounded-xl border border-jobs-border bg-jobs-surface p-2 shadow-lg ${
            columns === 2 ? "w-[30rem]" : "w-64"
          }`}
        >
          <ul className={columns === 2 ? "grid grid-cols-2 gap-0.5" : "flex flex-col gap-0.5"}>
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  data-menu-link
                  onClick={() => close()}
                  className={linkClass}
                >
                  {item.icon}
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {footer && (
            <Link
              href={footer.href}
              data-menu-link
              onClick={() => close()}
              className="mt-1 flex min-h-10 items-center rounded-lg border-t border-jobs-border px-3 pt-1 text-sm font-semibold text-jobs-primary hover:bg-jobs-primary-soft"
            >
              {footer.label}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
