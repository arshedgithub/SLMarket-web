"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { signInHref } from "./signIn";
import { showToast } from "./Toaster";

/*
 * The heart on a job card. Signed in: a toggle button (aria-pressed) that
 * updates at once and rolls back with a message if the save fails.
 * Signed out: a link to sign in that returns to this page.
 */
export function SaveJobButton({
  jobId,
  jobTitle,
  initialSaved,
  signedIn,
}: {
  jobId: string;
  jobTitle: string;
  initialSaved: boolean;
  signedIn: boolean;
}) {
  const t = useTranslations("jobs.card");
  const locale = useLocale();
  const pathname = usePathname();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const box =
    "relative z-10 inline-flex size-11 items-center justify-center rounded-full text-jobs-muted transition-colors hover:bg-jobs-primary-soft hover:text-jobs-primary";

  if (!signedIn)
    return (
      <Link
        href={signInHref(locale, pathname)}
        aria-label={`${t("signInToSave")}: ${jobTitle}`}
        className={box}
      >
        <Heart aria-hidden className="size-5" />
      </Link>
    );

  const toggle = async () => {
    if (busy) return;
    const next = !saved;
    setSaved(next);
    setBusy(true);
    try {
      const res = next
        ? await fetch("/api/jobs/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jobId }),
          })
        : await fetch(`/api/jobs/saved?jobId=${encodeURIComponent(jobId)}`, {
            method: "DELETE",
          });
      if (!res.ok) throw new Error(String(res.status));
      showToast(next ? t("savedToast") : t("unsavedToast"));
    } catch {
      setSaved(!next);
      showToast(t("saveFailed"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={`${t("save")}: ${jobTitle}`}
      className={`${box} ${saved ? "text-jobs-danger hover:text-jobs-danger" : ""}`}
    >
      <Heart aria-hidden className={`size-5 ${saved ? "fill-current" : ""}`} />
    </button>
  );
}
