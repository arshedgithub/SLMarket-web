import { z } from "zod";

/*
 * Validation for job posting fields. Phase 3 (the posting form) builds the
 * full schema on top of this; the overseas rules live here now so the seed,
 * the admin tools and the form all agree:
 *   - an overseas job names its destination country (ISO 3166-1 alpha-2,
 *     not Sri Lanka) and the recruiting agency's licence number
 *   - salaries carry an ISO 4217 currency (LKR unless set)
 */

const countryCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/, "Use a two-letter country code, such as AE.")
  .refine((c) => c !== "LK", "An overseas job must be outside Sri Lanka.");

const currencyCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a three-letter currency code, such as LKR.");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const jobLocationSalarySchema = z
  .object({
    isForeignEmployment: z.boolean().default(false),
    agencyLicenseNo: optionalText(60),
    destinationCountry: countryCode.optional().nullable(),
    destinationCity: optionalText(80),
    salaryCurrency: currencyCode.default("LKR"),
    salaryMin: z.number().int().positive().optional().nullable(),
    salaryMax: z.number().int().positive().optional().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.isForeignEmployment) {
      if (!v.destinationCountry)
        ctx.addIssue({
          code: "custom",
          path: ["destinationCountry"],
          message: "Choose the country the job is in.",
        });
    } else if (v.destinationCountry || v.destinationCity) {
      ctx.addIssue({
        code: "custom",
        path: ["destinationCountry"],
        message: "Only overseas jobs have a destination.",
      });
    }
    if (v.salaryMin && v.salaryMax && v.salaryMin > v.salaryMax)
      ctx.addIssue({
        code: "custom",
        path: ["salaryMax"],
        message: "The highest salary must not be below the lowest.",
      });
  });

export type JobLocationSalaryInput = z.input<typeof jobLocationSalarySchema>;
export type JobLocationSalary = z.output<typeof jobLocationSalarySchema>;

// ─── How to apply ────────────────────────────────────────────────────────────

/*
 * A post offers one or more ways to apply:
 *   EASY_APPLY, CV_APPLY  in the app; the candidate must be signed in
 *   EXTERNAL              the employer's own https page
 *   WHATSAPP              a chat with the employer's Sri Lankan mobile
 *   EMAIL                 an email to the employer
 * The last three work without an account. There is no guest application
 * and no guest CV upload.
 */

export const APPLY_METHODS = [
  "EASY_APPLY",
  "CV_APPLY",
  "EXTERNAL",
  "WHATSAPP",
  "EMAIL",
] as const;

// "071 234 5678", "+94 71 234 5678", "94712345678" -> "94712345678".
// Sri Lankan mobiles only (07X), since WhatsApp needs a mobile.
export function normalizeSlMobile(raw: string): string | null {
  const digits = raw.replace(/[\s()-]/g, "").replace(/^\+/, "");
  const m = digits.match(/^(?:94|0)(7\d{8})$/);
  return m ? `94${m[1]}` : null;
}

const httpsUrl = z
  .string()
  .trim()
  .url()
  .refine(
    (u) => u.startsWith("https://"),
    "The link must start with https://.",
  );

export const jobApplySchema = z
  .object({
    applyMethods: z
      .array(z.enum(APPLY_METHODS))
      .min(1, "Choose at least one way to apply."),
    externalUrl: httpsUrl.optional().nullable(),
    applyWhatsapp: z
      .string()
      .optional()
      .nullable()
      .transform((v, ctx) => {
        if (!v?.trim()) return null;
        const n = normalizeSlMobile(v);
        if (!n) {
          ctx.addIssue({
            code: "custom",
            message: "Use a Sri Lankan mobile number, such as 071 234 5678.",
          });
          return z.NEVER;
        }
        return n;
      }),
    applyEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address.")
      .max(254)
      .optional()
      .nullable(),
  })
  .superRefine((v, ctx) => {
    const needs = [
      ["EXTERNAL", "externalUrl", "Add the link to apply on your site."],
      ["WHATSAPP", "applyWhatsapp", "Add the WhatsApp number."],
      ["EMAIL", "applyEmail", "Add the email address."],
    ] as const;
    for (const [method, field, message] of needs) {
      const has = !!v[field];
      if (v.applyMethods.includes(method) && !has)
        ctx.addIssue({ code: "custom", path: [field], message });
      if (!v.applyMethods.includes(method) && has)
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: "Remove this, or choose it as a way to apply.",
        });
    }
  })
  .transform((v) => ({
    ...v,
    applyMethods: [...new Set(v.applyMethods)],
    externalDomain: v.externalUrl ? new URL(v.externalUrl).hostname : null,
  }));

export type JobApplyFields = z.output<typeof jobApplySchema>;

// Where a direct-contact button sends the visitor. Pure, so it is tested;
// the contact itself only ever leaves the server inside this redirect.
export function directApplyTarget(
  via: "whatsapp" | "email",
  job: {
    title: string;
    applyWhatsapp: string | null;
    applyEmail: string | null;
  },
  jobUrl: string,
): string | null {
  const message = `Hello, I would like to apply for "${job.title}" (seen on SLMarket Jobs: ${jobUrl}).`;
  if (via === "whatsapp" && job.applyWhatsapp)
    return `https://wa.me/${job.applyWhatsapp}?text=${encodeURIComponent(message)}`;
  if (via === "email" && job.applyEmail) {
    const subject = encodeURIComponent(`Application: ${job.title}`);
    return `mailto:${job.applyEmail}?subject=${subject}&body=${encodeURIComponent(message)}`;
  }
  return null;
}

// ─── Phone numbers in free text ──────────────────────────────────────────────

// Sri Lankan mobiles (07X..., +94 7X...) and landlines (0XX XXX XXXX).
// Phone numbers are never shown publicly: employers offer WhatsApp as an
// apply method instead (it goes through a redirect).
const PHONE =
  /(?:\+?94|0)\s*7\d(?:[\s-]?\d){7}|\b0\d{2}[\s-]?\d{3}[\s-]?\d{4}\b|\+?94\s*\d{2}\s*\d{3}\s*\d{4}/;
export const containsPhoneNumber = (v: string) => PHONE.test(v);

// ─── The whole employer posting ──────────────────────────────────────────────

export const DEFAULT_OPEN_DAYS = 30;
export const MAX_OPEN_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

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

const noPhoneText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine(
      (v) => !containsPhoneNumber(v),
      "Remove phone numbers. Add WhatsApp as a way to apply instead.",
    );
const optionalClean = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !containsPhoneNumber(v), "Remove phone numbers.")
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
const textList = (maxItems: number, maxLen: number) =>
  z
    .array(
      z
        .string()
        .trim()
        .max(maxLen)
        .refine((v) => !containsPhoneNumber(v), "Remove phone numbers."),
    )
    .max(maxItems)
    .default([])
    .transform((a) => a.filter(Boolean));

// The fields that are not overseas, salary-currency or apply rules (those
// are jobLocationSalarySchema and jobApplySchema above).
export const jobBasicsSchema = z.object({
  title: noPhoneText(3, 120),
  category: z.string().min(1, "Choose a category."),
  employmentType: z.enum(EMPLOYMENT),
  workMode: z.enum(WORK_MODES).default("ONSITE"),
  // Empty or null: not specified.
  experienceLevel: z
    .enum(EXPERIENCE)
    .or(z.literal(""))
    .nullable()
    .default(null)
    .transform((v) => v || null),
  vacancies: z.number().int().min(1).max(500).default(1),
  education: optionalClean(120),
  shiftDetails: optionalClean(120),
  // Required unless the job is remote or overseas (checked in parseJobPosting).
  district: z
    .string()
    .nullable()
    .default(null)
    .transform((v) => v || null),
  city: optionalClean(80),
  salaryPeriod: z.enum(PERIODS).default("MONTH"),
  salaryVisible: z.boolean().default(true),
  benefits: z.array(z.string()).max(10).default([]),
  description: noPhoneText(80, 5000),
  responsibilities: textList(15, 200),
  requirements: textList(15, 200),
  skills: textList(15, 40),
  closingDate: z.coerce.date().optional().nullable(),
  isWalkIn: z.boolean().default(false),
  walkInAt: z.coerce.date().optional().nullable(),
  walkInLocation: optionalClean(160),
  isUrgent: z.boolean().default(false),
});

export type PostingIssue = { path: string; message: string };
export type JobPostingFields = z.output<typeof jobBasicsSchema> &
  z.output<typeof jobLocationSalarySchema> &
  JobApplyFields & { closingDate: Date };

/*
 * Validates a whole posting from the form or the API and returns the
 * cleaned fields, or every problem at once (field path + message).
 *   - categories, districts and benefits are checked against the lists
 *     passed in (taxonomy and geo live outside this pure module)
 *   - closing date: optional, defaults to 30 days; never more than 60 days
 *     ahead, never in the past
 *   - walk-ins need a date (before the closing date) and a place
 *   - Easy apply / Apply with CV only while in-app apply is on
 */
export function parseJobPosting(
  input: unknown,
  ctx: {
    now?: Date;
    inAppApply: boolean;
    isCategory: (id: string) => boolean;
    isDistrict: (name: string) => boolean;
    isBenefit: (id: string) => boolean;
  },
):
  | { ok: true; data: JobPostingFields }
  | { ok: false; issues: PostingIssue[] } {
  const now = ctx.now ?? new Date();
  const issues: PostingIssue[] = [];
  const collect = (r: { success: boolean; error?: z.ZodError }) => {
    if (!r.success)
      for (const i of r.error!.issues)
        issues.push({
          path: i.path.map(String).join(".") || "form",
          message: i.message,
        });
  };
  const basics = jobBasicsSchema.safeParse(input);
  const location = jobLocationSalarySchema.safeParse(input);
  const apply = jobApplySchema.safeParse(input);
  collect(basics);
  collect(location);
  collect(apply);

  if (basics.success) {
    const b = basics.data;
    if (!ctx.isCategory(b.category))
      issues.push({ path: "category", message: "Choose a category." });
    const overseas =
      typeof input === "object" &&
      input !== null &&
      (input as { isForeignEmployment?: unknown }).isForeignEmployment === true;
    if (
      b.district
        ? !ctx.isDistrict(b.district)
        : b.workMode !== "REMOTE" && !overseas
    )
      issues.push({ path: "district", message: "Choose a district." });
    if (b.benefits.some((x) => !ctx.isBenefit(x)))
      issues.push({ path: "benefits", message: "Unknown benefit." });
    if (b.closingDate) {
      if (b.closingDate.getTime() <= now.getTime())
        issues.push({
          path: "closingDate",
          message: "The closing date must be in the future.",
        });
      if (b.closingDate.getTime() > now.getTime() + MAX_OPEN_DAYS * DAY_MS)
        issues.push({
          path: "closingDate",
          message: `A job can stay open for up to ${MAX_OPEN_DAYS} days.`,
        });
    }
    if (b.isWalkIn) {
      if (!b.walkInAt)
        issues.push({
          path: "walkInAt",
          message: "Give the walk-in date and time.",
        });
      else if (b.walkInAt.getTime() <= now.getTime())
        issues.push({
          path: "walkInAt",
          message: "The walk-in date must be in the future.",
        });
      else if (b.closingDate && b.walkInAt.getTime() > b.closingDate.getTime())
        issues.push({
          path: "walkInAt",
          message: "The walk-in must be before the closing date.",
        });
      if (!b.walkInLocation)
        issues.push({
          path: "walkInLocation",
          message: "Say where the walk-in is.",
        });
    }
  }
  if (
    apply.success &&
    !ctx.inAppApply &&
    apply.data.applyMethods.some((m) => m === "EASY_APPLY" || m === "CV_APPLY")
  )
    issues.push({
      path: "applyMethods",
      message: "Choose WhatsApp, email or your website for now.",
    });

  if (issues.length || !basics.success || !location.success || !apply.success)
    return { ok: false, issues };
  const b = basics.data;
  return {
    ok: true,
    data: {
      ...b,
      ...location.data,
      ...apply.data,
      closingDate:
        b.closingDate ?? new Date(now.getTime() + DEFAULT_OPEN_DAYS * DAY_MS),
      walkInAt: b.isWalkIn ? b.walkInAt : null,
      walkInLocation: b.isWalkIn ? b.walkInLocation : null,
      salaryVisible:
        b.salaryVisible &&
        !!(location.data.salaryMin || location.data.salaryMax),
    },
  };
}
