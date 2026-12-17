import type {
  JobApplyMethod,
  JobEmploymentType,
  JobExperienceLevel,
  JobSalaryPeriod,
  JobWorkMode,
} from "@prisma/client";

/*
 * The post-a-job form's state (strings, as inputs hold them) and its
 * conversion to the API payload. Pure, so it is tested; shared by the new
 * and edit pages.
 */

export const STEPS = [
  "job",
  "where",
  "pay",
  "details",
  "apply",
  "review",
] as const;
export type Step = (typeof STEPS)[number];

// Which fields live on which step: a server error on a field sends the
// employer back to its step.
export const STEP_FIELDS: Record<Step, readonly string[]> = {
  job: [
    "businessProfileId",
    "title",
    "category",
    "employmentType",
    "workMode",
    "experienceLevel",
    "vacancies",
  ],
  where: [
    "district",
    "city",
    "isForeignEmployment",
    "destinationCountry",
    "destinationCity",
    "agencyLicenseNo",
  ],
  pay: [
    "salaryMin",
    "salaryMax",
    "salaryCurrency",
    "salaryPeriod",
    "salaryVisible",
    "benefits",
  ],
  details: [
    "description",
    "responsibilities",
    "requirements",
    "skills",
    "education",
    "shiftDetails",
  ],
  apply: [
    "applyMethods",
    "applyWhatsapp",
    "applyEmail",
    "externalUrl",
    "closingDate",
    "isWalkIn",
    "walkInAt",
    "walkInLocation",
    "isUrgent",
  ],
  review: ["form"],
};

export type PostJobValue = {
  businessProfileId: string; // "" = private employer
  title: string;
  category: string;
  employmentType: JobEmploymentType;
  workMode: JobWorkMode;
  experienceLevel: JobExperienceLevel | ""; // "" = not specified
  vacancies: string;
  district: string;
  city: string;
  isForeignEmployment: boolean;
  destinationCountry: string;
  destinationCity: string;
  agencyLicenseNo: string;
  salaryMin: string;
  salaryMax: string;
  salaryCurrency: string;
  salaryPeriod: JobSalaryPeriod;
  salaryVisible: boolean;
  benefits: string[];
  description: string;
  responsibilities: string; // one per line
  requirements: string;
  skills: string; // comma separated
  education: string;
  shiftDetails: string;
  applyMethods: JobApplyMethod[];
  applyWhatsapp: string;
  applyEmail: string;
  externalUrl: string;
  closingDate: string; // yyyy-mm-dd ("" = 30 days)
  isWalkIn: boolean;
  walkInAt: string; // yyyy-mm-ddThh:mm, Sri Lanka time
  walkInLocation: string;
  isUrgent: boolean;
};

export const emptyPostJob = (businessProfileId = ""): PostJobValue => ({
  businessProfileId,
  title: "",
  category: "",
  employmentType: "FULL_TIME",
  workMode: "ONSITE",
  experienceLevel: "",
  vacancies: "1",
  district: "",
  city: "",
  isForeignEmployment: false,
  destinationCountry: "",
  destinationCity: "",
  agencyLicenseNo: "",
  salaryMin: "",
  salaryMax: "",
  salaryCurrency: "LKR",
  salaryPeriod: "MONTH",
  salaryVisible: true,
  benefits: [],
  description: "",
  responsibilities: "",
  requirements: "",
  skills: "",
  education: "",
  shiftDetails: "",
  applyMethods: ["WHATSAPP"],
  applyWhatsapp: "",
  applyEmail: "",
  externalUrl: "",
  closingDate: "",
  isWalkIn: false,
  walkInAt: "",
  walkInLocation: "",
  isUrgent: false,
});

const int = (v: string) => {
  const n = Number(v.replace(/[^\d]/g, ""));
  return v.trim() && Number.isFinite(n) && n > 0 ? n : null;
};
const lines = (v: string) =>
  v
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
const orNull = (v: string) => (v.trim() ? v.trim() : null);

// Dates are entered in Sri Lanka time (+05:30). A closing date closes at
// the end of that day.
export function toPayload(v: PostJobValue) {
  const foreign = v.isForeignEmployment;
  const methods = v.applyMethods;
  return {
    businessProfileId: v.businessProfileId || null,
    title: v.title,
    category: v.category,
    employmentType: v.employmentType,
    workMode: v.workMode,
    experienceLevel: v.experienceLevel || null,
    vacancies: int(v.vacancies) ?? 1,
    district: v.district || null,
    city: orNull(v.city),
    isForeignEmployment: foreign,
    destinationCountry: foreign ? orNull(v.destinationCountry) : null,
    destinationCity: foreign ? orNull(v.destinationCity) : null,
    agencyLicenseNo: foreign ? orNull(v.agencyLicenseNo) : null,
    salaryMin: int(v.salaryMin),
    salaryMax: int(v.salaryMax),
    salaryCurrency: v.salaryCurrency || "LKR",
    salaryPeriod: v.salaryPeriod,
    salaryVisible: v.salaryVisible,
    benefits: v.benefits,
    description: v.description,
    responsibilities: lines(v.responsibilities),
    requirements: lines(v.requirements),
    skills: v.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    education: orNull(v.education),
    shiftDetails: orNull(v.shiftDetails),
    applyMethods: methods,
    applyWhatsapp: methods.includes("WHATSAPP")
      ? orNull(v.applyWhatsapp)
      : null,
    applyEmail: methods.includes("EMAIL") ? orNull(v.applyEmail) : null,
    externalUrl: methods.includes("EXTERNAL") ? orNull(v.externalUrl) : null,
    closingDate: v.closingDate ? `${v.closingDate}T23:59:59+05:30` : null,
    isWalkIn: v.isWalkIn,
    walkInAt: v.isWalkIn && v.walkInAt ? `${v.walkInAt}:00+05:30` : null,
    walkInLocation: v.isWalkIn ? orNull(v.walkInLocation) : null,
    isUrgent: v.isUrgent,
  };
}

const slParts = (d: Date) =>
  new Date(d.getTime() + 5.5 * 3_600_000).toISOString();

// A saved job back into form state (edit page). Contact fields are filled
// in on the server only for the job's own employer.
export function fromJob(job: {
  businessProfileId: string | null;
  title: string;
  category: string;
  employmentType: JobEmploymentType;
  workMode: JobWorkMode;
  experienceLevel: JobExperienceLevel | null;
  vacancies: number;
  district: string | null;
  city: string | null;
  isForeignEmployment: boolean;
  destinationCountry: string | null;
  destinationCity: string | null;
  agencyLicenseNo: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryPeriod: JobSalaryPeriod;
  salaryVisible: boolean;
  benefits: string[];
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  education: string | null;
  shiftDetails: string | null;
  applyMethods: JobApplyMethod[];
  applyWhatsapp: string | null;
  applyEmail: string | null;
  externalUrl: string | null;
  closingDate: Date | null;
  isWalkIn: boolean;
  walkInAt: Date | null;
  walkInLocation: string | null;
  isUrgent: boolean;
}): PostJobValue {
  return {
    businessProfileId: job.businessProfileId ?? "",
    title: job.title,
    category: job.category,
    employmentType: job.employmentType,
    workMode: job.workMode,
    experienceLevel: job.experienceLevel ?? "",
    vacancies: String(job.vacancies),
    district: job.district ?? "",
    city: job.city ?? "",
    isForeignEmployment: job.isForeignEmployment,
    destinationCountry: job.destinationCountry ?? "",
    destinationCity: job.destinationCity ?? "",
    agencyLicenseNo: job.agencyLicenseNo ?? "",
    salaryMin: job.salaryMin?.toString() ?? "",
    salaryMax: job.salaryMax?.toString() ?? "",
    salaryCurrency: job.salaryCurrency,
    salaryPeriod: job.salaryPeriod,
    salaryVisible: job.salaryVisible,
    benefits: job.benefits,
    description: job.description,
    responsibilities: job.responsibilities.join("\n"),
    requirements: job.requirements.join("\n"),
    skills: job.skills.join(", "),
    education: job.education ?? "",
    shiftDetails: job.shiftDetails ?? "",
    applyMethods: job.applyMethods,
    // Stored as 94XXXXXXXXX; shown as 0XX XXX XXXX.
    applyWhatsapp: job.applyWhatsapp ? `0${job.applyWhatsapp.slice(2)}` : "",
    applyEmail: job.applyEmail ?? "",
    externalUrl: job.externalUrl ?? "",
    closingDate: job.closingDate ? slParts(job.closingDate).slice(0, 10) : "",
    isWalkIn: job.isWalkIn,
    walkInAt: job.walkInAt ? slParts(job.walkInAt).slice(0, 16) : "",
    walkInLocation: job.walkInLocation ?? "",
    isUrgent: job.isUrgent,
  };
}
