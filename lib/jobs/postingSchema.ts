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
      if (!v.agencyLicenseNo)
        ctx.addIssue({
          code: "custom",
          path: ["agencyLicenseNo"],
          message: "Overseas jobs need the agency's licence number.",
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
