import Link from "next/link";
import { listJobsForModeration } from "@/lib/jobs/posting";
import { jobsUrl } from "@/lib/site/config";
import { jobPath } from "@/lib/jobs/routes";
import { ModerationActions } from "@/components/admin/jobs/ModerationActions";
import { hoursAgo } from "../_lib";

export const metadata = { title: "Admin · Job moderation" };
export const dynamic = "force-dynamic";

/*
 * Jobs waiting for a check (oldest first), and live jobs to take down if
 * needed. Check: a real employer, a real job, no fees asked of candidates,
 * no phone numbers in the text, and for overseas jobs a valid agency
 * licence number.
 */
export default async function JobModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const view = (await searchParams).view === "live" ? "live" : "pending";
  const jobs = await listJobsForModeration(view);
  const tab = (v: string, label: string) => (
    <Link
      href={`/admin/jobs/moderation${v === "live" ? "?view=live" : ""}`}
      className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${view === v ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-100"}`}
    >
      {label}
    </Link>
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Job moderation</h1>
        <p className="mt-1 text-sm text-gray-600">
          Check: a real employer and job, no fees asked of candidates, no phone
          numbers in the text, and for overseas jobs a valid licence number.
          Reject and take-down reasons are shown to the employer.
        </p>
      </div>
      <div className="flex gap-2">
        {tab("pending", "Waiting")}
        {tab("live", "Live and taken down")}
      </div>
      {jobs.length === 0 && (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600">
          Nothing here.
        </p>
      )}
      <ul className="space-y-4">
        {jobs.map((j) => (
          <li
            key={j.id}
            className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 lg:grid-cols-[1fr_20rem]"
          >
            <div className="min-w-0 space-y-1 text-sm text-gray-800">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-gray-900">{j.title}</span>
                {j.status !== "PENDING_REVIEW" && (
                  <a
                    href={jobsUrl(jobPath(j), "en")}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-blue-700 hover:underline"
                  >
                    open
                  </a>
                )}
                {j.isForeignEmployment && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    Overseas {j.destinationCountry} · licence{" "}
                    {j.agencyLicenseNo}
                  </span>
                )}
                {j.status === "SUSPENDED" && (
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800">
                    taken down
                  </span>
                )}
              </p>
              <p className="text-gray-600">
                {j.business
                  ? `${j.business.name}${j.business.isVerified ? " (verified)" : ""}`
                  : "Private employer"}{" "}
                · posted by {j.postedBy.name} ({j.postedBy.email})
              </p>
              <p className="text-gray-600">
                {j.category} · {[j.city, j.district].filter(Boolean).join(", ")}
                {j.salaryMin || j.salaryMax
                  ? ` · ${j.salaryCurrency} ${[j.salaryMin, j.salaryMax].filter(Boolean).join(" to ")}`
                  : ""}
                {` · apply: ${j.applyMethods.join(", ").toLowerCase()}`}
                {j.externalUrl ? ` (${j.externalUrl})` : ""}
              </p>
              <p className="line-clamp-6 whitespace-pre-line rounded-lg bg-gray-50 p-3">
                {j.description}
              </p>
              <p className="text-xs text-gray-500">
                Updated {hoursAgo(j.updatedAt)} ago
              </p>
            </div>
            <ModerationActions id={j.id} status={j.status} />
          </li>
        ))}
      </ul>
    </div>
  );
}
