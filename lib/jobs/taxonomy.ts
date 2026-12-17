import type {
  JobEmploymentType,
  JobExperienceLevel,
  JobWorkMode,
} from "@prisma/client";

/*
 * Job categories, quick tiles and benefits. Ids are stable (stored in
 * job_postings and used in URLs such as /driver-jobs); labels are
 * translation keys in messages/{en,si,ta}/jobs.json, never text here.
 */

export type JobCategory = {
  id: string;
  labelKey: string;
  icon: string; // lucide-react icon name
};

const category = (id: string, icon: string): JobCategory => ({
  id,
  labelKey: `categories.${id}`,
  icon,
});

export const JOB_CATEGORIES: readonly JobCategory[] = [
  category("driver", "Car"),
  category("sales", "ShoppingCart"),
  category("it", "Laptop"),
  category("accounting", "Calculator"),
  category("hotel-restaurant", "ConciergeBell"),
  category("delivery", "Truck"),
  category("teaching", "GraduationCap"),
  category("customer-service", "Headset"),
  category("admin-office", "Briefcase"),
  category("healthcare", "Stethoscope"),
  category("construction", "HardHat"),
  category("manufacturing", "Factory"),
  category("garment", "Shirt"),
  category("security", "ShieldCheck"),
  category("retail", "Store"),
  category("beauty", "Scissors"),
  category("domestic", "House"),
  category("agriculture", "Sprout"),
  category("engineering", "Wrench"),
  category("other", "Ellipsis"),
];

// Shown first: the header's Jobs menu and the hero's quick links.
export const POPULAR_CATEGORY_IDS = [
  "driver",
  "sales",
  "it",
  "accounting",
  "hotel-restaurant",
  "delivery",
  "teaching",
  "customer-service",
] as const;

const CATEGORY_IDS = new Set(JOB_CATEGORIES.map((c) => c.id));

export function isJobCategory(id: string): boolean {
  return CATEGORY_IDS.has(id);
}

export function jobCategory(id: string): JobCategory | undefined {
  return JOB_CATEGORIES.find((c) => c.id === id);
}

// What a quick tile or a legacy marketplace subcategory selects.
export type JobFilterPreset = {
  category?: string;
  employmentType?: JobEmploymentType;
  workMode?: JobWorkMode;
  foreign?: true;
};

export type QuickTile = {
  id: string;
  labelKey: string;
  icon: string;
  filter: JobFilterPreset;
  verifiedBadge?: true; // "Foreign (verified)": licensed agencies only
};

// The home page tiles, in display order.
export const QUICK_TILES: readonly QuickTile[] = [
  ...["driver", "sales", "it", "accounting", "hotel-restaurant", "delivery", "teaching"].map(
    (id): QuickTile => {
      const c = jobCategory(id)!;
      return { id, labelKey: c.labelKey, icon: c.icon, filter: { category: id } };
    },
  ),
  {
    id: "part-time",
    labelKey: "tiles.partTime",
    icon: "Clock",
    filter: { employmentType: "PART_TIME" },
  },
  {
    id: "remote",
    labelKey: "tiles.remote",
    icon: "House",
    filter: { workMode: "REMOTE" },
  },
  {
    id: "foreign",
    labelKey: "tiles.foreign",
    icon: "ShieldCheck",
    filter: { foreign: true },
    verifiedBadge: true,
  },
];

export const JOB_BENEFITS = [
  "epf-etf",
  "transport",
  "meals",
  "accommodation",
  "uniform",
  "overtime",
  "medical",
  "bonus",
  "training",
  "insurance",
] as const;

export type JobBenefit = (typeof JOB_BENEFITS)[number];

export function isJobBenefit(id: string): id is JobBenefit {
  return (JOB_BENEFITS as readonly string[]).includes(id);
}

export const benefitLabelKey = (id: JobBenefit) => `benefits.${id}`;

export const EXPERIENCE_LEVELS: readonly JobExperienceLevel[] = [
  "NONE",
  "UNDER_1_YEAR",
  "ONE_TO_3_YEARS",
  "THREE_TO_5_YEARS",
  "FIVE_PLUS_YEARS",
];

// The marketplace's old jobs subcategories (config/const/navLinks.ts) and
// what each becomes on the jobs site. Used by the Phase 6 redirects and the
// listing migration script.
export const LEGACY_SUBCATEGORY_MAP: Readonly<Record<string, JobFilterPreset>> = {
  "full-time": { employmentType: "FULL_TIME" },
  "part-time": { employmentType: "PART_TIME" },
  internships: { employmentType: "INTERNSHIP" },
  "work-from-home": { workMode: "REMOTE" },
  drivers: { category: "driver" },
  "domestic-staff": { category: "domestic" },
  hospitality: { category: "hotel-restaurant" },
  "sales-marketing": { category: "sales" },
};
