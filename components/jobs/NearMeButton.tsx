"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LocateFixed, X } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { LOCATION_COOKIE, locationCookieValue } from "@/lib/jobs/distance";
import { showToast } from "./Toaster";

/*
 * "Use my location": asks for the position only when pressed (never on
 * page load), keeps it rounded to two decimals (about 1 km) in a cookie
 * for 30 days so cards can show distances, and can be switched off again.
 */
export function NearMeButton({ active }: { active: boolean }) {
  const t = useTranslations("jobs.home");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const setCookie = (value: string, maxAge: number) => {
    document.cookie = `${LOCATION_COOKIE}=${value}; path=/; max-age=${maxAge}; samesite=lax${
      location.protocol === "https:" ? "; secure" : ""
    }`;
  };

  if (active)
    return (
      <p className="jobs-small flex flex-wrap items-center gap-x-2 text-jobs-muted">
        <LocateFixed aria-hidden className="size-4 text-jobs-primary" />
        {t("nearMeOn")}
        <button
          type="button"
          onClick={() => {
            setCookie("", 0);
            router.refresh();
          }}
          className="inline-flex min-h-11 items-center gap-1 font-semibold text-jobs-primary hover:underline"
        >
          <X aria-hidden className="size-4" />
          {t("nearMeOff")}
        </button>
      </p>
    );

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (!("geolocation" in navigator))
            return showToast(t("nearMeFailed"), "error");
          setBusy(true);
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setCookie(
                locationCookieValue({
                  lat: pos.coords.latitude,
                  lng: pos.coords.longitude,
                }),
                30 * 24 * 60 * 60,
              );
              setBusy(false);
              router.refresh();
            },
            () => {
              setBusy(false);
              showToast(t("nearMeFailed"), "error");
            },
            {
              enableHighAccuracy: false,
              maximumAge: 10 * 60 * 1000,
              timeout: 10_000,
            },
          );
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-jobs-border bg-jobs-surface px-3 text-sm font-semibold text-jobs-text hover:border-jobs-primary-border disabled:opacity-60"
      >
        <LocateFixed aria-hidden className="size-4 text-jobs-primary" />
        {t("nearMe")}
      </button>
      <p className="jobs-small mt-1 text-jobs-muted">{t("nearMeHint")}</p>
    </div>
  );
}
