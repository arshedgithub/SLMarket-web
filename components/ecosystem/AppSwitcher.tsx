"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, LayoutGrid, X } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import type { EcosystemSiteId } from "@/lib/site/sites";
import type { EcosystemData } from "@/lib/site/ecosystem";
import { SiteRows } from "./SiteRows";

/*
 * "SLMarket" button that opens the list of SLMarket sites: a popover on
 * desktop, a full-width sheet on phones. Focus moves into the panel and is
 * trapped there; Esc, the close button or a click outside closes it, and
 * focus returns to the button (useFocusTrap). Arrow keys move between rows.
 * `compact` shows the grid icon only (phone headers); `variant="strip"` is
 * the borderless button in the desktop ecosystem strip, opening to the left.
 */
export function AppSwitcher({
  active,
  data,
  compact = false,
  variant = "header",
}: {
  active: EcosystemSiteId;
  data: EcosystemData;
  compact?: boolean;
  variant?: "header" | "strip";
}) {
  const strip = variant === "strip" && !compact;
  const t = useTranslations("ecosystem");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useFocusTrap(panelRef, open, close);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        aria-label={compact ? t("switcher.open") : undefined}
        className={
          strip
            ? "inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-900 hover:bg-slate-200 dark:text-slate-100 dark:hover:bg-white/10"
            : compact
              ? "inline-flex size-11 items-center justify-center rounded-[10px] text-[#0b2545] hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/10"
              : "inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-slate-200 px-3 text-sm font-semibold text-[#0b2545] hover:bg-slate-50 dark:border-[#1f2a44] dark:text-slate-100 dark:hover:bg-white/5"
        }
      >
        <LayoutGrid aria-hidden className={strip ? "size-4" : "size-5"} />
        {!compact && (
          <>
            <span>{t("switcher.button")}</span>
            <ChevronDown
              aria-hidden
              className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            />
          </>
        )}
      </button>

      {open && (
        <>
          <div
            aria-hidden
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          />
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border border-slate-200 bg-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-left shadow-xl dark:border-[#1f2a44] dark:bg-[#111a2e] lg:absolute lg:inset-x-auto lg:bottom-auto lg:top-full ${strip ? "lg:left-0" : "lg:right-0"} lg:mt-2 lg:w-[22rem] lg:rounded-xl lg:pb-3`}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <h2
                id={titleId}
                className="text-sm font-bold text-[#0b2545] dark:text-slate-100"
              >
                {t("switcher.title")}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label={t("switcher.close")}
                className="inline-flex size-11 items-center justify-center rounded-[10px] text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10 lg:size-9"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <SiteRows active={active} data={data} onNavigate={close} />
            {data.sharedLogin && (
              <p className="mt-2 border-t border-slate-200 px-1 pt-2 text-xs text-slate-600 dark:border-[#1f2a44] dark:text-slate-400">
                {t("switcher.sharedLogin")}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
