import type { JobCardData } from "@/lib/jobs/queries";
import { getViewer, viewerSavedIds } from "@/lib/jobs/viewer";
import { JobCard } from "./JobCard";

// Job cards with each heart's saved state, read in one query per list.
export async function JobCards({ jobs }: { jobs: JobCardData[] }) {
  const [viewer, saved] = await Promise.all([
    getViewer(),
    viewerSavedIds(jobs.map((j) => j.id)),
  ]);
  const now = new Date();
  return jobs.map((job) => (
    <JobCard key={job.id} job={job} saved={saved.has(job.id)} signedIn={!!viewer} now={now} />
  ));
}
