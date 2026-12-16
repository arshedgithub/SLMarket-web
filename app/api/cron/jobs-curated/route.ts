import { NextRequest, NextResponse } from "next/server";
import { jobsEnabled } from "@/lib/flags";
import { checkCuratedSources, closeExpiredCurated } from "@/lib/jobs/curated";

// Weekly (cron-job.org, x-cron-secret header like the other crons):
//   1. close curated listings past their closing date
//   2. HEAD their source links, at most 40 per run, one every 1.5s;
//      gone links are flagged for the team in /admin/jobs/curated
export const maxDuration = 120;

export async function GET(req: NextRequest): Promise<NextResponse> {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("x-cron-secret") !== process.env.CRON_SECRET
  )
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!jobsEnabled())
    return NextResponse.json({ skipped: "JOBS_ENABLED is off" });
  const closed = await closeExpiredCurated();
  const links = await checkCuratedSources();
  return NextResponse.json({ closed, links });
}
