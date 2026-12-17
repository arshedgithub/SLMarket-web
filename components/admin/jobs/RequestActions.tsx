"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Approve/reject a claim, or remove/keep for a removal request.
export function ClaimActions({
  id,
  suggestedSlug,
}: {
  id: string;
  suggestedSlug: string;
}) {
  const [slug, setSlug] = useState(suggestedSlug);
  return (
    <Actions
      endpoint={`/api/admin/jobs/claims/${id}`}
      primary={{
        label: "Approve",
        body: () => ({ action: "approve", businessSlug: slug }),
      }}
      secondary={{
        label: "Reject",
        body: (note) => ({ action: "reject", note }),
      }}
    >
      <label className="block text-xs font-medium text-gray-700">
        Business profile address (slug)
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="e.g. harbourline-trading"
          className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
        />
      </label>
    </Actions>
  );
}

export function RemovalActions({ id }: { id: string }) {
  return (
    <Actions
      endpoint={`/api/admin/jobs/removals/${id}`}
      primary={{
        label: "Remove job",
        body: (note) => ({ action: "remove", note }),
      }}
      secondary={{
        label: "Keep job",
        body: (note) => ({ action: "keep", note }),
      }}
    />
  );
}

export function CuratedStatusButton({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const next = status === "ACTIVE" ? "CLOSED" : "ACTIVE";
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/admin/jobs/curated/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: next }),
        }).catch(() => null);
        setBusy(false);
        router.refresh();
      }}
      className="text-sm font-medium text-blue-700 hover:underline disabled:opacity-50"
    >
      {next === "CLOSED" ? "Close" : "Reopen"}
    </button>
  );
}

function Actions({
  endpoint,
  primary,
  secondary,
  children,
}: {
  endpoint: string;
  primary: { label: string; body: (note: string) => object };
  secondary: { label: string; body: (note: string) => object };
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(body: object) {
    setBusy(true);
    setError(null);
    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) return router.refresh();
    const data = (await res?.json().catch(() => null)) as {
      message?: string;
    } | null;
    setError(data?.message ?? "Failed. Try again.");
  }

  return (
    <div className="space-y-2">
      {children}
      <label className="block text-xs font-medium text-gray-700">
        Note (optional, kept on the record)
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
        />
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => send(primary.body(note))}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {primary.label}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => send(secondary.body(note))}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
        >
          {secondary.label}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
