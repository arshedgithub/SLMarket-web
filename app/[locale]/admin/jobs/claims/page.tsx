import { listClaimRequests } from "@/lib/jobs/curated";
import { jobsUrl } from "@/lib/site/config";
import { jobPath } from "@/lib/jobs/routes";
import { ClaimActions } from "@/components/admin/jobs/RequestActions";
import { fmtDate, hoursAgo } from "../_lib";

export const metadata = { title: "Admin · Job claims" };
export const dynamic = "force-dynamic";

// Approving moves the listing to the business profile you name (the
// requester's own profile is filled in when they chose one).
export default async function JobClaimsPage() {
  const [open, done] = await Promise.all([
    listClaimRequests("PENDING"),
    listClaimRequests("DONE"),
  ]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Claim requests</h1>
        <p className="mt-1 text-sm text-gray-600">
          Check the requester really works for the company (business email on
          the company domain, or a matching business profile) before approving.
        </p>
      </div>
      {open.length === 0 && (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600">
          No open claims.
        </p>
      )}
      <ul className="space-y-4">
        {open.map((c) => (
          <li
            key={c.id}
            className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 md:grid-cols-[1fr_20rem]"
          >
            <div className="space-y-1 text-sm text-gray-800">
              <a
                href={jobsUrl(jobPath(c.job), "en")}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-gray-900 hover:underline"
              >
                {c.job.title}
              </a>
              <p className="text-gray-600">Listed as: {c.job.companyName}</p>
              <p>
                From: {c.requester.name} ({c.requester.email})
              </p>
              {c.businessProfile && (
                <p>
                  Their business profile: {c.businessProfile.name} (
                  {c.businessProfile.slug})
                </p>
              )}
              {c.businessEmail && <p>Business email: {c.businessEmail}</p>}
              {c.message && (
                <p className="whitespace-pre-line rounded-lg bg-gray-50 p-3">
                  {c.message}
                </p>
              )}
              <p className="text-xs text-gray-500">
                Sent {hoursAgo(c.createdAt)} ago
              </p>
            </div>
            <ClaimActions
              id={c.id}
              suggestedSlug={c.businessProfile?.slug ?? ""}
            />
          </li>
        ))}
      </ul>
      {done.length > 0 && (
        <details className="rounded-xl border border-gray-200 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-gray-900">
            Recently handled ({done.length})
          </summary>
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {done.map((c) => (
              <li key={c.id} className="py-2 text-gray-700">
                {c.status === "APPROVED" ? "Approved" : "Rejected"}:{" "}
                {c.job.title} · {fmtDate(c.createdAt)}
                {c.reviewNote ? ` · ${c.reviewNote}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
