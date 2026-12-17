"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Approve / reject a waiting job, take down a live one, or restore it.
// Reject and take down need a reason (the employer sees it).
export function ModerationActions({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(action: "approve" | "reject" | "suspend" | "restore") {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/jobs/moderation/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason: reason || undefined }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) return router.refresh();
    const data = (await res?.json().catch(() => null)) as {
      message?: string;
    } | null;
    setError(data?.message ?? "Failed. Try again.");
  }

  const btn =
    "rounded-md px-3 py-1.5 text-sm font-semibold disabled:opacity-50";
  return (
    <div className="space-y-2">
      {status !== "SUSPENDED" && (
        <label className="block text-xs font-medium text-gray-700">
          Reason (needed to reject or take down; the employer sees it)
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
          />
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        {status === "PENDING_REVIEW" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => send("approve")}
              className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}
            >
              Approve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => send("reject")}
              className={`${btn} border border-gray-300 text-gray-800 hover:bg-gray-50`}
            >
              Reject
            </button>
          </>
        )}
        {(status === "ACTIVE" || status === "PENDING_REVIEW") && (
          <button
            type="button"
            disabled={busy}
            onClick={() => send("suspend")}
            className={`${btn} border border-red-300 text-red-800 hover:bg-red-50`}
          >
            Take down
          </button>
        )}
        {status === "SUSPENDED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => send("restore")}
            className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}
          >
            Restore
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
