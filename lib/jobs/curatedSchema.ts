import { z } from "zod";
import { DISTRICT_CENTRES } from "@/lib/business/directory/geo";
import { isJobCategory } from "./taxonomy";
import { containsPhoneNumber } from "./postingSchema";

/*
 * Rules for curated listings: jobs the SLMarket Jobs team finds on a public
 * source (a company careers page, a newspaper, an official gazette) and
 * lists in its own words. Pure, so it is unit tested; the database side is
 * lib/jobs/curated.ts.
 *
 *   - apply only where the source says: the company website / gazette link
 *     (EXTERNAL) or a published company email (EMAIL). Never Easy apply,
 *     Apply with CV or WhatsApp, and never a phone number.
 *   - no logo and no verified tick (there is no business profile)
 *   - the source is named and linked (https)
 *   - a closing date is required, so the weekly cron can close it
 */

export const CURATED_APPLY_METHODS = ["EXTERNAL", "EMAIL"] as const;

const EMPLOYMENT = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY",
] as const;
const WORK_MODES = ["ONSITE", "HYBRID", "REMOTE"] as const;
const PERIODS = ["HOUR", "DAY", "MONTH", "YEAR"] as const;
const EXPERIENCE = [
  "NONE",
  "UNDER_1_YEAR",
  "ONE_TO_3_YEARS",
  "THREE_TO_5_YEARS",
  "FIVE_PLUS_YEARS",
] as const;

const DISTRICTS = Object.keys(DISTRICT_CENTRES);

// A public https address on a real host name: no IP addresses, no
// localhost, no ports. The weekly cron sends requests to these, so this
// also keeps it off internal addresses.
export function isPublicHttpsUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.port || u.username || u.password)
    return false;
  const host = u.hostname.toLowerCase();
  if (
    !host.includes(".") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  )
    return false;
  if (/^[\d.]+$/.test(host) || host.startsWith("[")) return false; // IPv4 / IPv6 literal
  return true;
}

const publicUrl = z
  .string()
  .trim()
  .max(500)
  .refine(isPublicHttpsUrl, "Use a public https:// link.");

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
const lines = z
  .array(z.string().trim().max(200))
  .max(15)
  .default([])
  .transform((a) => a.filter(Boolean));

// Phone numbers are never stored on a curated listing, not even in the text.
const noPhone = (v: string) => !containsPhoneNumber(v);

export const curatedJobSchema = z
  .object({
    title: text(3, 120),
    companyName: text(2, 120),
    category: z.string().refine(isJobCategory, "Choose a category."),
    employmentType: z.enum(EMPLOYMENT),
    workMode: z.enum(WORK_MODES).default("ONSITE"),
    // Empty means "not specified".
    experienceLevel: z
      .enum(EXPERIENCE)
      .or(z.literal(""))
      .nullable()
      .default(null)
      .transform((v) => v || null),
    // Optional for remote jobs only.
    district: z
      .string()
      .nullable()
      .default(null)
      .transform((d) => d || null)
      .refine((d) => d === null || DISTRICTS.includes(d), "Choose a district."),
    city: optional(80),
    salaryMin: z.number().int().positive().optional().nullable(),
    salaryMax: z.number().int().positive().optional().nullable(),
    salaryPeriod: z.enum(PERIODS).default("MONTH"),
    closingDate: z.coerce.date(),
    description: text(80, 5000).refine(
      noPhone,
      "Remove phone numbers from the description.",
    ),
    responsibilities: lines,
    requirements: lines,
    sourceName: text(2, 120),
    sourceUrl: publicUrl,
    applyMethods: z
      .array(z.enum(CURATED_APPLY_METHODS))
      .min(1, "Choose how to apply: the website link or a published email."),
    externalUrl: publicUrl.optional().nullable(),
    applyEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email()
      .max(254)
      .optional()
      .nullable(),
  })
  .superRefine((v, ctx) => {
    if (!v.district && v.workMode !== "REMOTE")
      ctx.addIssue({
        code: "custom",
        path: ["district"],
        message: "Choose a district (only remote jobs can leave it out).",
      });
    if (v.salaryMin && v.salaryMax && v.salaryMin > v.salaryMax)
      ctx.addIssue({
        code: "custom",
        path: ["salaryMax"],
        message: "The maximum must be at least the minimum.",
      });
    if (v.applyMethods.includes("EXTERNAL") && !v.externalUrl)
      ctx.addIssue({
        code: "custom",
        path: ["externalUrl"],
        message: "Add the link to apply (website or gazette).",
      });
    if (v.applyMethods.includes("EMAIL") && !v.applyEmail)
      ctx.addIssue({
        code: "custom",
        path: ["applyEmail"],
        message: "Add the published email address.",
      });
    for (const field of ["title", "companyName", "sourceName"] as const)
      if (!noPhone(v[field]))
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: "Remove the phone number.",
        });
  })
  .transform((v) => ({
    ...v,
    applyMethods: [...new Set(v.applyMethods)],
    externalUrl: v.applyMethods.includes("EXTERNAL")
      ? (v.externalUrl ?? null)
      : null,
    externalDomain:
      v.applyMethods.includes("EXTERNAL") && v.externalUrl
        ? new URL(v.externalUrl).hostname
        : null,
    applyEmail: v.applyMethods.includes("EMAIL")
      ? (v.applyEmail ?? null)
      : null,
  }));

export type CuratedJobInput = z.input<typeof curatedJobSchema>;
export type CuratedJobFields = z.output<typeof curatedJobSchema>;

// A new listing must close in the future; an edit may keep a past date
// (the cron then closes it).
export const closesInFuture = (d: Date, now = new Date()) =>
  d.getTime() > now.getTime();

// ─── Claim and removal requests ──────────────────────────────────────────────

export const claimRequestSchema = z
  .object({
    businessProfileId: z.string().trim().max(40).optional().nullable(),
    businessEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email()
      .max(254)
      .optional()
      .nullable(),
    message: optional(1000),
  })
  .refine((v) => v.businessProfileId || v.businessEmail, {
    message: "Choose your business profile or give your business email.",
    path: ["businessEmail"],
  });

export const REMOVAL_REASONS = [
  "filled",
  "not-ours",
  "wrong-details",
  "copyright",
  "other",
] as const;
export type RemovalReason = (typeof REMOVAL_REASONS)[number];

export const removalRequestSchema = z.object({
  reason: z.enum(REMOVAL_REASONS),
  details: optional(1000),
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(254)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
});

// Removal requests are handled within this many hours.
export const REMOVAL_TARGET_HOURS = 24;
export const removalOverdue = (createdAt: Date, now = new Date()) =>
  now.getTime() - createdAt.getTime() > REMOVAL_TARGET_HOURS * 60 * 60 * 1000;

// ─── Source link check (weekly cron) ─────────────────────────────────────────

export type LinkState = "ok" | "dead" | "unknown";

// 404 and 410 mean the page is gone; a host that does not resolve or
// refuses the connection counts as gone too. Anything else (403, 405, 429,
// 5xx, a timeout) proves nothing, so the listing is left alone.
export function linkStateFromStatus(status: number): LinkState {
  if (status >= 200 && status < 400) return "ok";
  if (status === 404 || status === 410) return "dead";
  return "unknown";
}

export function linkStateFromError(err: unknown): LinkState {
  const code = (err as { cause?: { code?: string } })?.cause?.code;
  return code === "ENOTFOUND" || code === "ECONNREFUSED" ? "dead" : "unknown";
}
