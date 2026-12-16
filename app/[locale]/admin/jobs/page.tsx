import Link from "next/link";
import { openRequestCounts } from "@/lib/jobs/curated";
import { pendingModerationCount } from "@/lib/jobs/posting";

export const metadata = { title: "Admin · Jobs" };
export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  const [c, pending] = await Promise.all([
    openRequestCounts(),
    pendingModerationCount(),
  ]);
  const cards = [
    {
      href: "/admin/jobs/moderation",
      title: "Moderation",
      text: "Employer jobs waiting for a check, and take-downs.",
      badge: pending ? `${pending} waiting` : null,
    },
    {
      href: "/admin/jobs/curated",
      title: "Curated listings",
      text: "Jobs the team lists from public sources.",
      badge: c.deadLinks
        ? `${c.deadLinks} dead source link${c.deadLinks === 1 ? "" : "s"}`
        : null,
    },
    {
      href: "/admin/jobs/claims",
      title: "Claim requests",
      text: "Employers asking to take over a curated listing.",
      badge: c.claims ? `${c.claims} open` : null,
    },
    {
      href: "/admin/jobs/removals",
      title: "Removal requests",
      text: "Target: every request handled within 24 hours.",
      badge: c.removals ? `${c.removals} open` : null,
    },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-gray-900">Jobs</h1>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((k) => (
          <Link
            key={k.href}
            href={k.href}
            className="rounded-xl border border-gray-200 bg-white p-5 hover:border-blue-300"
          >
            <p className="font-semibold text-gray-900">{k.title}</p>
            <p className="mt-1 text-sm text-gray-600">{k.text}</p>
            {k.badge && (
              <p className="mt-3 inline-block rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                {k.badge}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
