import { listRemovalRequests } from "@/lib/jobs/curated";
import { REMOVAL_TARGET_HOURS, removalOverdue } from "@/lib/jobs/curatedSchema";
import { jobsUrl } from "@/lib/site/config";
import { jobPath } from "@/lib/jobs/routes";
import { RemovalActions } from "@/components/admin/jobs/RequestActions";
import { fmtDate, hoursAgo } from "../_lib";

export const metadata = { title: "Admin · Removal requests" };
export const dynamic = "force-dynamic";

const REASON: Record<string, string> = {
  filled: "Filled or closed",
  "not-ours": "Company says they did not post it",
  "wrong-details": "Details are wrong",
  copyright: "Copies their content",
  other: "Something else",
};

export default async function JobRemovalsPage() {
  const [open, done] = await Promise.all([
    listRemovalRequests("PENDING"),
    listRemovalRequests("DONE"),
  ]);
  const now = new Date();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">
          Removal requests
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Oldest first. Target: handled within {REMOVAL_TARGET_HOURS} hours.
          &quot;Remove job&quot; takes it down (it can be restored) and closes
          every open request on that job.
        </p>
      </div>
      {open.length === 0 && (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600">
          No open requests.
        </p>
      )}
      <ul className="space-y-4">
        {open.map((r) => {
          const late = removalOverdue(r.createdAt, now);
          return (
            <li
              key={r.id}
              className={`grid gap-4 rounded-xl border bg-white p-5 md:grid-cols-[1fr_20rem] ${late ? "border-red-300" : "border-gray-200"}`}
            >
              <div className="space-y-1 text-sm text-gray-800">
                <a
                  href={jobsUrl(jobPath(r.job), "en")}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-gray-900 hover:underline"
                >
                  {r.job.title}
                </a>
                <p className="text-gray-600">
                  {r.job.business?.name ??
                    r.job.companyName ??
                    "Private employer"}{" "}
                  ·{" "}
                  {r.job.sourceType === "CURATED"
                    ? "curated"
                    : "employer listing"}{" "}
                  · {r.job.status.toLowerCase()}
                </p>
                <p className="font-medium">{REASON[r.reason] ?? r.reason}</p>
                {r.details && (
                  <p className="whitespace-pre-line rounded-lg bg-gray-50 p-3">
                    {r.details}
                  </p>
                )}
                {r.contactEmail && <p>Reply to: {r.contactEmail}</p>}
                <p
                  className={`text-xs ${late ? "font-semibold text-red-700" : "text-gray-500"}`}
                >
                  Waiting {hoursAgo(r.createdAt, now)}
                  {late ? " (over target)" : ""}
                </p>
              </div>
              <RemovalActions id={r.id} />
            </li>
          );
        })}
      </ul>
      {done.length > 0 && (
        <details className="rounded-xl border border-gray-200 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-gray-900">
            Recently handled ({done.length})
          </summary>
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {done.map((r) => (
              <li key={r.id} className="py-2 text-gray-700">
                {r.status === "APPROVED" ? "Removed" : "Kept"}: {r.job.title} ·{" "}
                {fmtDate(r.resolvedAt)}
                {r.resolution ? ` · ${r.resolution}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
