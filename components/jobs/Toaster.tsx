"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";

/*
 * One small toast at a time, announced politely to screen readers.
 * Anything on the page can show one with showToast("...").
 */

const EVENT = "jobs:toast";

export function showToast(message: string, tone: "info" | "error" = "info") {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { message, tone } }));
}

type Toast = { message: string; tone: "info" | "error"; key: number };

export function Toaster() {
  const t = useTranslations("jobs.card");
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onToast = (e: Event) => {
      const { message, tone } = (e as CustomEvent<Omit<Toast, "key">>).detail;
      setToast({ message, tone, key: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 3500);
    };
    window.addEventListener(EVENT, onToast);
    return () => {
      window.removeEventListener(EVENT, onToast);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6"
    >
      {toast && (
        <div
          key={toast.key}
          className={`pointer-events-auto flex items-center gap-2 rounded-[10px] px-4 py-2.5 text-sm font-medium shadow-lg ${
            toast.tone === "error"
              ? "bg-jobs-danger text-white"
              : "bg-jobs-navy text-white"
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label={t("dismiss")}
            className="-mr-1 inline-flex size-7 items-center justify-center rounded-md hover:bg-white/15"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
