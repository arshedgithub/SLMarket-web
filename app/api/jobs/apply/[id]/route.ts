import { NextRequest, NextResponse } from "next/server";
import { jobsEnabled } from "@/lib/flags";
import { rateLimit, redis } from "@/lib/redis";
import { getDirectApplyContact } from "@/lib/jobs/queries";
import { directApplyTarget } from "@/lib/jobs/postingSchema";
import { jobPath, parseJobParam } from "@/lib/jobs/routes";
import { jobsUrl } from "@/lib/site/config";
import { routing } from "@/i18n/routing";

/*
 * GET /api/jobs/apply/{jobId}?via=whatsapp|email[&lang=en]
 * The "Apply on WhatsApp" and "Apply by email" buttons. Redirects (302) to
 * wa.me or mailto: for a live job that offers that method. The employer's
 * number and email are only ever in this redirect, never in page HTML, so
 * they cannot be scraped from the job pages. No account needed. Rate
 * limited per IP; each click is counted per job, method and day for the
 * employer's stats (no personal data stored).
 */

const VIA = ["whatsapp", "email"] as const;
type Via = (typeof VIA)[number];
const METHOD: Record<Via, "WHATSAPP" | "EMAIL"> = {
  whatsapp: "WHATSAPP",
  email: "EMAIL",
};

const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
};
const fail = (status: number) => NextResponse.json({}, { status, headers });

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  if (!jobsEnabled()) return fail(404);
  const { id } = await params;
  const via = req.nextUrl.searchParams.get("via") as Via | null;
  if (parseJobParam(id)?.id !== id || !via || !VIA.includes(via))
    return fail(404);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = await rateLimit(`jobs-apply:${ip}`, 30, 600).catch(() => ({
    allowed: true,
  }));
  if (!limit.allowed) return fail(429);

  const job = await getDirectApplyContact(id);
  if (!job || !job.applyMethods.includes(METHOD[via])) return fail(404);

  const lang = req.nextUrl.searchParams.get("lang") ?? routing.defaultLocale;
  const target = directApplyTarget(via, job, jobsUrl(jobPath(job), lang));
  if (!target) return fail(404);

  const day = new Date().toISOString().slice(0, 10);
  const key = `jobs:apply-clicks:${job.id}:${via}:${day}`;
  void redis
    .incr(key)
    .then(() => redis.expire(key, 60 * 60 * 24 * 90))
    .catch(() => {});

  return NextResponse.redirect(target, { status: 302, headers });
}
