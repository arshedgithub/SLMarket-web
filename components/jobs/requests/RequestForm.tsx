"use client";

import { useState, type FormEvent, type ReactNode } from "react";

/*
 * Shared shell for the claim and removal forms: posts the form's fields as
 * JSON, shows the server's message on error, and swaps to the thank-you
 * text once sent.
 */
export function RequestForm({
  endpoint,
  jobId,
  submitLabel,
  sentText,
  children,
}: {
  endpoint: string;
  jobId: string;
  submitLabel: string;
  sentText: string;
  children: ReactNode;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError(null);
    const fields = Object.fromEntries(
      [...new FormData(e.currentTarget).entries()].map(([k, v]) => [
        k,
        String(v).trim() || null,
      ]),
    );
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, jobId }),
    }).catch(() => null);
    if (res?.ok) return setState("sent");
    const body = (await res?.json().catch(() => null)) as {
      message?: string;
    } | null;
    setError(body?.message ?? "Something went wrong. Please try again.");
    setState("idle");
  }

  if (state === "sent")
    return (
      <p
        role="status"
        className="rounded-xl bg-jobs-success-soft p-4 font-medium text-jobs-success"
      >
        {sentText}
      </p>
    );

  return (
    <form onSubmit={submit} className="space-y-4">
      {children}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-jobs-danger-soft p-3 text-sm text-jobs-danger"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={state === "sending"}
        className="h-12 w-full rounded-xl bg-jobs-primary px-6 font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover disabled:opacity-60 sm:w-auto"
      >
        {submitLabel}
      </button>
    </form>
  );
}

export const fieldClass =
  "mt-1 block w-full rounded-xl border border-jobs-border bg-jobs-surface px-3 py-2.5 text-jobs-text focus:border-jobs-primary focus:outline-none focus:ring-2 focus:ring-jobs-primary-border";
export const labelClass = "block text-sm font-medium text-jobs-text";
