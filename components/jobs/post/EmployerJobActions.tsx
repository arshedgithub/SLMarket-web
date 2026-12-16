"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";

// Close an open job, or repost a closed or expired one for 30 days.
export function EmployerJobActions({
  id,
  status,
  labels,
}: {
  id: string;
  status: string;
  labels: { close: string; repost: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const action =
    status === "ACTIVE" || status === "PENDING_REVIEW"
      ? "close"
      : status === "CLOSED" || status === "EXPIRED"
        ? "repost"
        : null;
  if (!action) return null;
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const res = await fetch(`/api/jobs/postings/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action }),
          }).catch(() => null);
          setBusy(false);
          if (res?.ok) return router.refresh();
          const data = (await res?.json().catch(() => null)) as {
            message?: string;
          } | null;
          setError(data?.message ?? "Something went wrong.");
        }}
        className="font-semibold text-jobs-muted hover:text-jobs-text hover:underline disabled:opacity-50"
      >
        {labels[action]}
      </button>
      {error && (
        <span role="alert" className="w-full text-sm text-jobs-danger">
          {error}
        </span>
      )}
    </>
  );
}
