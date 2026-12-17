import { notFound, permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";
import { getPublicJob } from "@/lib/jobs/queries";
import { jobPath, parseJobParam } from "@/lib/jobs/routes";
import { employerName } from "@/lib/jobs/card";
import { Link } from "@/i18n/navigation";

// The job behind a /job/{slug}/claim or /remove page.
export async function loadRequestJob(param: string, sub: "claim" | "remove") {
  const parsed = parseJobParam(param);
  if (!parsed) notFound();
  const job = await getPublicJob(parsed.id);
  if (!job) notFound();
  if (parsed.slug !== job.slug) permanentRedirect(`${jobPath(job)}/${sub}`);
  return job;
}

export function RequestPage({
  job,
  title,
  intro,
  children,
}: {
  job: {
    slug: string;
    id: string;
    title: string;
    business: { name: string } | null;
    companyName: string | null;
  };
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link
        href={jobPath(job)}
        className="text-sm font-medium text-jobs-primary hover:underline"
      >
        {job.title}
        {employerName(job) ? ` · ${employerName(job)}` : ""}
      </Link>
      <h1 className="mt-2 font-heading text-2xl font-bold text-jobs-text">
        {title}
      </h1>
      <p className="mt-2 text-jobs-body">{intro}</p>
      <div className="mt-6 rounded-2xl border border-jobs-border bg-jobs-surface p-5 sm:p-6">
        {children}
      </div>
    </div>
  );
}
