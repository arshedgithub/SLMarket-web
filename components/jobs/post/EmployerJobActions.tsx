"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";

// Close an open job; move the closing date of an open job, or reopen one
// that ended in the last 7 days with a new date (lib/jobs/lifecycle.ts).
export function EmployerJobActions({
  id,
  open,
  extendable,
  minDate,
  maxDate,
  labels,
}: {
  id: string;
  open: boolean;
  extendable: boolean;
  minDate: string; // yyyy-mm-dd, Sri Lanka time
  maxDate: string;
  labels: {
    close: string;
    extend: string;
    reopen: string;
    newDate: string;
    save: string;
    cancel: string;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [date, setDate] = useState("");

  async function send(body: object) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/jobs/postings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setPicking(false);
      return router.refresh();
    }
    const data = (await res?.json().catch(() => null)) as {
      message?: string;
    } | null;
    setError(data?.message ?? "Something went wrong.");
  }

  const link =
    "font-semibold text-jobs-muted hover:text-jobs-text hover:underline disabled:opacity-50";
  return (
    <>
      {extendable && !picking && (
        <button type="button" onClick={() => setPicking(true)} className={link}>
          {open ? labels.extend : labels.reopen}
        </button>
      )}
      {open && !picking && (
        <button
          type="button"
          disabled={busy}
          onClick={() => send({ action: "close" })}
          className={link}
        >
          {labels.close}
        </button>
      )}
      {picking && (
        <form
          className="flex w-full flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (date)
              void send({
                action: "extend",
                closingDate: `${date}T23:59:59+05:30`,
              });
          }}
        >
          <label className="text-sm font-medium text-jobs-text">
            {labels.newDate}
            <input
              type="date"
              required
              min={minDate}
              max={maxDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 block h-11 rounded-xl border border-jobs-border bg-jobs-surface px-3 text-base text-jobs-text focus:border-jobs-primary focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !date}
            className="h-11 rounded-xl bg-jobs-primary px-4 font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover disabled:opacity-60"
          >
            {labels.save}
          </button>
          <button
            type="button"
            onClick={() => setPicking(false)}
            className="h-11 rounded-xl px-3 font-semibold text-jobs-muted hover:text-jobs-text"
          >
            {labels.cancel}
          </button>
        </form>
      )}
      {error && (
        <span role="alert" className="w-full text-sm text-jobs-danger">
          {error}
        </span>
      )}
    </>
  );
}
