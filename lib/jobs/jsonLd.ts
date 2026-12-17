import type {
  JobApplyMethod,
  JobEmploymentType,
  JobSalaryPeriod,
  JobSourceType,
} from "@prisma/client";

/*
 * schema.org JobPosting for a job page (Google for Jobs).
 *   directApply  true only when the candidate can apply on this page:
 *                in-app apply is switched on and the job offers it.
 *                Curated listings are always false (apply at the source).
 *   hiringOrganization  the business, or a curated listing's company name;
 *                never a logo for curated listings.
 */

const EMPLOYMENT: Record<JobEmploymentType, string> = {
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
  CONTRACT: "CONTRACTOR",
  INTERNSHIP: "INTERN",
  TEMPORARY: "TEMPORARY",
};

const UNIT: Record<JobSalaryPeriod, string> = {
  HOUR: "HOUR",
  DAY: "DAY",
  MONTH: "MONTH",
  YEAR: "YEAR",
};

export type JsonLdJob = {
  title: string;
  description: string;
  publishedAt: Date | null;
  closingDate: Date | null;
  employmentType: JobEmploymentType;
  workMode: "ONSITE" | "HYBRID" | "REMOTE";
  district: string | null;
  city: string | null;
  isForeignEmployment: boolean;
  destinationCountry: string | null;
  destinationCity: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryPeriod: JobSalaryPeriod;
  salaryVisible: boolean;
  applyMethods: JobApplyMethod[];
  sourceType: JobSourceType;
  companyName: string | null;
  business: { name: string; logoUrl: string | null } | null;
};

export function jobPostingJsonLd(
  job: JsonLdJob,
  url: string,
  opts: { inAppApply: boolean },
) {
  const curated = job.sourceType === "CURATED";
  const directApply =
    !curated &&
    opts.inAppApply &&
    job.applyMethods.some((m) => m === "EASY_APPLY" || m === "CV_APPLY");
  const orgName = job.business?.name ?? job.companyName ?? "Private employer";
  const address = job.isForeignEmployment
    ? {
        "@type": "PostalAddress",
        addressLocality: job.destinationCity ?? undefined,
        addressCountry: job.destinationCountry ?? undefined,
      }
    : {
        "@type": "PostalAddress",
        addressLocality: job.city ?? job.district ?? undefined,
        addressRegion: job.district ?? undefined,
        addressCountry: "LK",
      };
  const salary =
    job.salaryVisible && (job.salaryMin || job.salaryMax)
      ? {
          "@type": "MonetaryAmount",
          currency: job.salaryCurrency,
          value: {
            "@type": "QuantitativeValue",
            ...(job.salaryMin ? { minValue: job.salaryMin } : {}),
            ...(job.salaryMax ? { maxValue: job.salaryMax } : {}),
            unitText: UNIT[job.salaryPeriod],
          },
        }
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    url,
    datePosted: job.publishedAt?.toISOString(),
    validThrough: job.closingDate?.toISOString(),
    employmentType: EMPLOYMENT[job.employmentType],
    hiringOrganization: {
      "@type": "Organization",
      name: orgName,
      ...(!curated && job.business?.logoUrl
        ? { logo: job.business.logoUrl }
        : {}),
    },
    jobLocation: { "@type": "Place", address },
    ...(job.workMode === "REMOTE"
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "LK" },
        }
      : {}),
    ...(salary ? { baseSalary: salary } : {}),
    directApply,
  };
}

// For a <script type="application/ld+json">: "<" escaped so the text can
// never close the script tag.
export const jsonLdText = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
