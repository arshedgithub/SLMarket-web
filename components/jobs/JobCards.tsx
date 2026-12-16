import type { JobCardData } from "@/lib/jobs/queries";
import { getViewer, viewerSavedIds } from "@/lib/jobs/viewer";
import { jobDistanceKm, type Origin } from "@/lib/jobs/distance";
import { JobCard } from "./JobCard";

// Job cards with each heart's saved state, read in one query per list.
// With an origin (a chosen district or "Use my location"), each card also
// shows how far away the job is.
export async function JobCards({
  jobs,
  origin = null,
}: {
  jobs: JobCardData[];
  origin?: Origin | null;
}) {
  const [viewer, saved] = await Promise.all([
    getViewer(),
    viewerSavedIds(jobs.map((j) => j.id)),
  ]);
  const now = new Date();
  return jobs.map((job) => (
    <JobCard
      key={job.id}
      job={job}
      saved={saved.has(job.id)}
      signedIn={!!viewer}
      now={now}
      distanceKm={jobDistanceKm(origin, job)}
    />
  ));
}
