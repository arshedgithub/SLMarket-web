import Link from "next/link";
import { Plus } from "lucide-react";
import { listCuratedJobs } from "@/lib/jobs/curated";
import { jobsUrl } from "@/lib/site/config";
import { jobPath } from "@/lib/jobs/routes";
import { CuratedStatusButton } from "@/components/admin/jobs/RequestActions";
import { fmtDate } from "../_lib";

export const metadata = { title: "Admin · Curated jobs" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-800",
  EXPIRED: "bg-gray-100 text-gray-700",
  CLOSED: "bg-gray-100 text-gray-700",
  SUSPENDED: "bg-red-50 text-red-800",
};

export default async function CuratedJobsPage() {
  const jobs = await listCuratedJobs();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Curated listings
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Posted as &quot;SLMarket Jobs&quot;, apply at the source only. A
            weekly check closes them after their closing date and flags source
            links that are gone (listed first).
          </p>
        </div>
        <Link
          href="/admin/jobs/curated/new"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus aria-hidden className="h-4 w-4" />
          New listing
        </Link>
      </div>
      {jobs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600">
          No curated listings yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Closes</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td className="px-4 py-3">
                    <a
                      href={jobsUrl(jobPath(j), "en")}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-gray-900 hover:underline"
                    >
                      {j.title}
                    </a>
                    <p className="text-xs text-gray-600">
                      {j.companyName} · {j.district}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[j.status] ?? STATUS.CLOSED}`}
                    >
                      {j.status.toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-800">
                    {fmtDate(j.closingDate)}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={j.sourceUrl ?? "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gray-800 hover:underline"
                    >
                      {j.sourceName}
                    </a>
                    {j.sourceDeadAt ? (
                      <p className="text-xs font-semibold text-red-700">
                        Link gone since {fmtDate(j.sourceDeadAt)}
                      </p>
                    ) : (
                      j.lastVerifiedAt && (
                        <p className="text-xs text-gray-500">
                          Checked {fmtDate(j.lastVerifiedAt)}
                        </p>
                      )
                    )}
                  </td>
                  <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      href={`/admin/jobs/curated/${j.id}`}
                      className="text-sm font-medium text-blue-700 hover:underline"
                    >
                      Edit
                    </Link>
                    {(j.status === "ACTIVE" || j.status === "CLOSED") && (
                      <CuratedStatusButton id={j.id} status={j.status} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
