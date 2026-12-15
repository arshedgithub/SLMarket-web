"use client";

import { useCallback, useId, useRef, useState } from "react";
import { hrefWithTab, tabFromParam } from "@/lib/jobs/tabs";

export type PillarTab = { id: string; label: string };

/*
 * An accessible tab list (WAI-ARIA tabs, automatic activation): arrow keys
 * move between tabs, Home and End jump, only the selected tab is in the
 * Tab order. Panels are rendered on the server and passed in by id. With
 * `urlParam`, the selected tab is kept in the URL without a navigation.
 */
export function PillarTabs({
  tabs,
  panels,
  label,
  urlParam,
  initial,
  variant = "underline",
}: {
  tabs: readonly PillarTab[];
  panels: Record<string, React.ReactNode>;
  label: string;
  urlParam?: string;
  initial?: string | null;
  variant?: "underline" | "segmented";
}) {
  const ids = tabs.map((t) => t.id);
  const [selected, setSelected] = useState(() => tabFromParam(ids, initial));
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = useCallback(
    (id: string, focus = false) => {
      setSelected(id);
      if (focus) refs.current[ids.indexOf(id)]?.focus();
      if (urlParam) {
        const next = hrefWithTab(
          window.location.pathname + window.location.search + window.location.hash,
          urlParam,
          id,
          ids[0],
        );
        window.history.replaceState(window.history.state, "", next);
      }
    },
    [ids, urlParam],
  );

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const last = ids.length - 1;
    const to =
      e.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (to === null) return;
    e.preventDefault();
    select(ids[to], true);
  };

  const tabClass = (on: boolean) =>
    variant === "segmented"
      ? `min-h-11 flex-1 whitespace-nowrap rounded-[10px] px-3 text-sm font-semibold transition-colors ${
          on ? "bg-jobs-surface text-jobs-text shadow-sm" : "text-jobs-muted hover:text-jobs-text"
        }`
      : `min-h-11 whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors ${
          on
            ? "border-jobs-primary text-jobs-primary"
            : "border-transparent text-jobs-muted hover:text-jobs-text"
        }`;

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className={
          variant === "segmented"
            ? "flex gap-1 overflow-x-auto rounded-xl bg-jobs-bg p-1"
            : "flex gap-1 overflow-x-auto border-b border-jobs-border"
        }
      >
        {tabs.map((tab, i) => {
          const on = tab.id === selected;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              aria-selected={on}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(tab.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={tabClass(on)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${base}-panel-${tab.id}`}
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={tab.id !== selected}
          tabIndex={0}
          className="pt-3 focus-visible:rounded-lg"
        >
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
