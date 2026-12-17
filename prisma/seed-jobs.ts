import type { Prisma } from "@prisma/client";
import { db } from "../lib/db";
import {
  curatedJobSchema,
  type CuratedJobInput,
} from "../lib/jobs/curatedSchema";
import { SYSTEM_JOBS_EMAIL, SYSTEM_JOBS_NAME } from "../lib/jobs/curated";
import {
  jobApplySchema,
  jobLocationSalarySchema,
} from "../lib/jobs/postingSchema";

/*
 * Demo jobs and government items for the DEVELOPMENT database only (run by
 * the "Seed dev database" workflow). Employers are the seed's own fictional
 * businesses; government items are clearly marked "(Demo)" and link to the
 * public gazette site rather than inventing an official notice URL.
 * Safe to run again: everything is upserted by slug.
 */

const DAY = 24 * 60 * 60 * 1000;
const at = (days: number, hour = 9) => {
  const d = new Date(Date.now() + days * DAY);
  d.setUTCHours(hour - 5, 30, 0, 0); // hh:00 in Sri Lanka (UTC+5:30)
  return d;
};
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

type SeedJob = Omit<
  Prisma.JobPostingUncheckedCreateInput,
  "slug" | "postedById" | "businessProfileId" | "status"
> & { business: string | null; postedDaysAgo: number };

const JOBS: SeedJob[] = [
  {
    business: "techzone-sri-lanka",
    title: "Showroom Sales Executive",
    description:
      "Help customers choose phones, laptops and accessories in our Colombo showroom. Full product training is given in the first two weeks.",
    responsibilities: [
      "Greet and advise walk-in customers",
      "Prepare quotations and invoices",
      "Keep displays stocked and tidy",
    ],
    requirements: [
      "Passed O/L",
      "Good spoken English and Sinhala",
      "Interest in technology",
    ],
    skills: ["sales", "customer service", "product knowledge"],
    category: "sales",
    employmentType: "FULL_TIME",
    district: "Colombo",
    city: "Colombo 03",
    salaryMin: 55000,
    salaryMax: 75000,
    experienceLevel: "UNDER_1_YEAR",
    benefits: ["epf-etf", "bonus", "training"],
    applyMethods: ["EASY_APPLY", "CV_APPLY"],
    isUrgent: true,
    closingDate: at(12),
    postedDaysAgo: 0,
  },
  {
    business: "digital-hub",
    title: "Junior Web Developer",
    description:
      "Build and maintain websites for local businesses using React and Next.js, working alongside two senior developers.",
    responsibilities: [
      "Build pages from designs",
      "Fix bugs reported by clients",
      "Write simple tests",
    ],
    requirements: [
      "Basic HTML, CSS and JavaScript",
      "A portfolio or GitHub profile",
    ],
    skills: ["javascript", "react", "html", "css"],
    category: "it",
    employmentType: "FULL_TIME",
    workMode: "HYBRID",
    district: "Colombo",
    city: "Nugegoda",
    salaryMin: 90000,
    salaryMax: 130000,
    experienceLevel: "UNDER_1_YEAR",
    education: "Diploma or degree in IT",
    benefits: ["epf-etf", "medical", "training"],
    applyMethods: ["CV_APPLY", "EXTERNAL"],
    externalUrl: "https://example.com/careers/junior-web-developer",
    externalDomain: "example.com",
    closingDate: at(20),
    postedDaysAgo: 1,
  },
  {
    business: "autohub-lk",
    title: "Delivery Driver (Light Vehicle)",
    description:
      "Deliver vehicle parts to garages across Gampaha district in a company van. Fuel and phone allowance included.",
    requirements: [
      "Valid light vehicle licence",
      "Good knowledge of Gampaha roads",
    ],
    skills: ["driving", "route planning", "customer service"],
    category: "driver",
    employmentType: "FULL_TIME",
    district: "Gampaha",
    city: "Kadawatha",
    salaryMin: 60000,
    salaryMax: 70000,
    experienceLevel: "ONE_TO_3_YEARS",
    benefits: ["epf-etf", "overtime", "uniform"],
    applyMethods: ["EASY_APPLY", "WHATSAPP"],
    applyWhatsapp: "0711000020", // demo number, same range as the seed businesses
    isWalkIn: true,
    walkInAt: at(4, 10),
    walkInLocation: "AutoHub, Kandy Road, Kadawatha",
    closingDate: at(6),
    postedDaysAgo: 2,
  },
  {
    business: "homestyle",
    title: "Accounts Assistant",
    description:
      "Handle day-to-day bookkeeping, supplier payments and monthly reconciliations for our furniture showrooms.",
    requirements: [
      "AAT part qualified or similar",
      "Working knowledge of Excel",
    ],
    skills: ["bookkeeping", "excel", "reconciliation"],
    category: "accounting",
    employmentType: "FULL_TIME",
    district: "Kandy",
    city: "Kandy",
    salaryMin: 65000,
    salaryMax: 85000,
    experienceLevel: "ONE_TO_3_YEARS",
    benefits: ["epf-etf", "meals", "bonus"],
    applyMethods: ["CV_APPLY", "EMAIL"],
    applyEmail: "careers@example.com", // reserved demo domain
    closingDate: at(2),
    postedDaysAgo: 5,
  },
  {
    business: "fixit-services",
    title: "Electrician",
    description:
      "Carry out house wiring, repairs and installations for home service customers in the Colombo suburbs.",
    requirements: [
      "NVQ Level 3 or above in electrical work",
      "Own transport preferred",
    ],
    skills: ["wiring", "repairs", "safety"],
    category: "construction",
    employmentType: "CONTRACT",
    district: "Colombo",
    city: "Maharagama",
    salaryMin: 3500,
    salaryMax: 5000,
    salaryPeriod: "DAY",
    experienceLevel: "THREE_TO_5_YEARS",
    benefits: ["transport", "overtime"],
    applyMethods: ["EASY_APPLY"],
    isWalkIn: true,
    walkInAt: at(3, 9),
    walkInLocation: "FixIt office, High Level Road, Maharagama",
    postedDaysAgo: 3,
  },
  {
    business: "glamour-lk",
    title: "Beauty Therapist",
    description:
      "Provide skin, hair and nail treatments in a busy salon. Commission on top of salary.",
    skills: ["skin care", "hair styling", "customer care"],
    category: "beauty",
    employmentType: "FULL_TIME",
    district: "Galle",
    city: "Galle",
    salaryMin: 45000,
    salaryMax: 60000,
    experienceLevel: "ONE_TO_3_YEARS",
    benefits: ["training", "bonus"],
    applyMethods: ["EASY_APPLY", "CV_APPLY"],
    closingDate: at(25),
    postedDaysAgo: 6,
  },
  {
    business: "prime-estates",
    title: "Customer Service Agent (Part Time)",
    description:
      "Answer calls and WhatsApp messages from property buyers and tenants, evenings and weekends.",
    skills: ["communication", "customer service", "computer literacy"],
    category: "customer-service",
    employmentType: "PART_TIME",
    workMode: "REMOTE",
    district: "Colombo",
    salaryMin: 30000,
    salaryMax: 40000,
    experienceLevel: "NONE",
    languages: ["Sinhala", "English"],
    applyMethods: ["EASY_APPLY"],
    closingDate: at(15),
    postedDaysAgo: 1,
  },
  {
    business: "petcare-lanka",
    title: "Veterinary Nurse",
    description:
      "Assist our vets with consultations, surgery preparation and in-patient care.",
    skills: ["animal care", "first aid", "record keeping"],
    category: "healthcare",
    employmentType: "FULL_TIME",
    district: "Gampaha",
    city: "Negombo",
    salaryMin: 50000,
    salaryMax: 65000,
    experienceLevel: "UNDER_1_YEAR",
    benefits: ["epf-etf", "medical"],
    applyMethods: ["CV_APPLY"],
    closingDate: at(18),
    postedDaysAgo: 4,
  },
  {
    business: null,
    title: "Hotel Kitchen Helper",
    description:
      "Help the kitchen team with preparation and cleaning at a beach hotel. Meals and accommodation provided.",
    skills: ["food preparation", "hygiene", "teamwork"],
    category: "hotel-restaurant",
    employmentType: "FULL_TIME",
    district: "Matara",
    city: "Mirissa",
    salaryMin: 40000,
    salaryVisible: true,
    experienceLevel: "NONE",
    benefits: ["meals", "accommodation", "uniform"],
    applyMethods: ["EASY_APPLY"],
    closingDate: at(9),
    postedDaysAgo: 2,
  },
  {
    business: "digital-hub",
    title: "Social Media Intern",
    description:
      "Six-month internship creating posts and short videos for client brands.",
    skills: ["social media", "canva", "copywriting"],
    category: "sales",
    employmentType: "INTERNSHIP",
    workMode: "HYBRID",
    district: "Colombo",
    city: "Nugegoda",
    salaryMin: 25000,
    salaryMax: 25000,
    experienceLevel: "NONE",
    applyMethods: ["EASY_APPLY", "CV_APPLY"],
    closingDate: at(10),
    postedDaysAgo: 8,
  },
];

type SeedGov = Omit<
  Prisma.GovGazetteItemUncheckedCreateInput,
  "slug" | "issuingAuthorityId" | "publishedById" | "status" | "officialUrl"
> & { authority: string };

const AUTHORITIES = [
  {
    slug: "demo-public-service-commission",
    name: "Public Service Commission (Demo)",
    level: "CENTRAL" as const,
  },
  {
    slug: "demo-provincial-education",
    name: "Provincial Department of Education (Demo)",
    level: "PROVINCIAL" as const,
  },
  {
    slug: "demo-health-services",
    name: "Department of Health Services (Demo)",
    level: "CENTRAL" as const,
  },
];

const GOV: SeedGov[] = [
  {
    authority: "demo-public-service-commission",
    type: "VACANCY",
    title: "Management Assistant, Grade III (Demo)",
    summary:
      "Demo listing for the development site. Open competitive recruitment to the Management Assistants' Service.",
    qualifications: [
      "Six passes at G.C.E. O/L including Sinhala or Tamil and Mathematics",
      "Three passes at G.C.E. A/L",
    ],
    vacancies: 250,
    districts: ["ALL"],
    applicationClosesAt: at(9),
    gazetteDate: at(-12),
    languagesAvailable: ["EN", "SI", "TA"],
  },
  {
    authority: "demo-provincial-education",
    type: "VACANCY",
    title: "Graduate Teacher, Science (Demo)",
    summary:
      "Demo listing for the development site. Recruitment of science graduates to provincial schools.",
    qualifications: [
      "A degree in a science subject from a recognised university",
    ],
    vacancies: 120,
    districts: ["Kandy", "Matale", "Nuwara Eliya"],
    applicationClosesAt: at(2),
    gazetteDate: at(-20),
    languagesAvailable: ["EN", "SI"],
  },
  {
    authority: "demo-health-services",
    type: "VACANCY",
    title: "Nursing Officer Trainee (Demo)",
    summary:
      "Demo listing for the development site. Intake to the basic nursing training course.",
    vacancies: 400,
    districts: ["ALL"],
    applicationClosesAt: at(16),
    gazetteDate: at(-6),
    languagesAvailable: ["EN", "SI", "TA"],
  },
  {
    authority: "demo-public-service-commission",
    type: "EXAM",
    title: "Limited Competitive Examination for Development Officers (Demo)",
    summary:
      "Demo listing for the development site. Examination for serving officers.",
    districts: ["ALL"],
    applicationClosesAt: at(5),
    examDate: at(40),
    gazetteDate: at(-10),
    languagesAvailable: ["EN", "SI", "TA"],
  },
];

// Overseas jobs from the seed's fictional licensed agencies. Licence
// numbers start with DEMO- so they can never be mistaken for real ones.
const OVERSEAS_JOBS: SeedJob[] = [
  {
    business: "bluehaven-overseas",
    title: "Warehouse Supervisor",
    description:
      "Run a shift team of twelve in a distribution warehouse: receiving, picking, dispatch and stock counts. Two-year contract.",
    responsibilities: [
      "Plan and supervise each shift",
      "Keep stock records accurate",
      "Train new pickers",
    ],
    requirements: [
      "Two years of warehouse experience",
      "Basic English",
      "Valid passport",
    ],
    skills: ["warehouse", "inventory", "team leading"],
    category: "delivery",
    employmentType: "CONTRACT",
    district: "Colombo",
    city: "Colombo",
    isForeignEmployment: true,
    agencyLicenseNo: "DEMO-FE-1001",
    destinationCountry: "AE",
    destinationCity: "Dubai",
    salaryCurrency: "AED",
    salaryMin: 2500,
    salaryMax: 3200,
    experienceLevel: "ONE_TO_3_YEARS",
    applyMethods: ["EASY_APPLY", "CV_APPLY"],
    closingDate: at(20),
    postedDaysAgo: 0,
  },
  {
    business: "meridian-crest",
    title: "Mechanical Technician",
    description:
      "Service and repair cooling and pumping equipment for a facilities company. Two-year renewable contract.",
    responsibilities: [
      "Planned maintenance",
      "Fault finding and repairs",
      "Daily job reports",
    ],
    requirements: [
      "NVQ Level 4 or diploma in mechanical engineering",
      "Three years of experience",
    ],
    skills: ["hvac", "pumps", "maintenance"],
    category: "engineering",
    employmentType: "CONTRACT",
    district: "Gampaha",
    city: "Negombo",
    isForeignEmployment: true,
    agencyLicenseNo: "DEMO-FE-1002",
    destinationCountry: "QA",
    destinationCity: "Doha",
    salaryCurrency: "QAR",
    salaryMin: 2200,
    salaryMax: 2800,
    experienceLevel: "THREE_TO_5_YEARS",
    applyMethods: ["CV_APPLY"],
    closingDate: at(25),
    postedDaysAgo: 1,
  },
  {
    business: "palmshore-workforce",
    title: "Caregiver",
    description:
      "Care for an elderly person at home: daily routines, meals, medication reminders and light housekeeping.",
    responsibilities: [
      "Personal care and mobility help",
      "Meals and medication reminders",
      "Keep a daily care log",
    ],
    requirements: ["Caregiver certificate (NVQ Level 3)", "Basic English"],
    skills: ["elderly care", "first aid"],
    category: "healthcare",
    employmentType: "CONTRACT",
    district: "Kurunegala",
    city: "Kurunegala",
    isForeignEmployment: true,
    agencyLicenseNo: "DEMO-FE-1003",
    destinationCountry: "SA",
    destinationCity: "Riyadh",
    salaryCurrency: "SAR",
    salaryMin: 1500,
    experienceLevel: "UNDER_1_YEAR",
    applyMethods: ["EASY_APPLY"],
    closingDate: at(2),
    postedDaysAgo: 0,
  },
  {
    business: "bluehaven-overseas",
    title: "Commis Chef",
    description:
      "Prepare breakfast and buffet stations in a resort kitchen under the sous chef. One-year contract.",
    responsibilities: [
      "Prepare stations before service",
      "Follow recipes and hygiene rules",
      "Help with stock rotation",
    ],
    requirements: ["Culinary certificate", "One year in a hotel kitchen"],
    skills: ["cooking", "food hygiene"],
    category: "hotel-restaurant",
    employmentType: "CONTRACT",
    district: "Colombo",
    city: "Colombo",
    isForeignEmployment: true,
    agencyLicenseNo: "DEMO-FE-1001",
    destinationCountry: "MV",
    destinationCity: null,
    salaryCurrency: "USD",
    salaryMin: 600,
    salaryMax: 800,
    experienceLevel: "ONE_TO_3_YEARS",
    applyMethods: ["EASY_APPLY", "CV_APPLY"],
    closingDate: at(30),
    postedDaysAgo: 3,
  },
  {
    business: "meridian-crest",
    title: "Heavy Vehicle Driver",
    description:
      "Drive a heavy goods vehicle between depots and construction sites. Two-year contract.",
    responsibilities: [
      "Daily deliveries on set routes",
      "Vehicle checks before each trip",
      "Delivery paperwork",
    ],
    requirements: [
      "Sri Lankan heavy vehicle licence",
      "Three years of heavy vehicle driving",
    ],
    skills: ["heavy vehicle", "logistics"],
    category: "driver",
    employmentType: "CONTRACT",
    district: "Gampaha",
    city: "Negombo",
    isForeignEmployment: true,
    agencyLicenseNo: "DEMO-FE-1002",
    destinationCountry: "KW",
    destinationCity: "Kuwait City",
    salaryCurrency: "KWD",
    salaryMin: 220,
    salaryMax: 280,
    experienceLevel: "THREE_TO_5_YEARS",
    applyMethods: ["CV_APPLY"],
    closingDate: at(18),
    postedDaysAgo: 2,
  },
];

// Curated listings: fictional companies, sources on the reserved
// example.com domain. Posted by the system account, as in production.
const CURATED_JOBS: (CuratedJobInput & {
  closesInDays: number;
  postedDaysAgo: number;
})[] = [
  {
    title: "Accounts Executive",
    companyName: "Harbourline Trading (Demo)",
    category: "accounting",
    employmentType: "FULL_TIME",
    experienceLevel: "ONE_TO_3_YEARS",
    district: "Colombo",
    city: "Colombo 02",
    salaryMin: 85000,
    salaryMax: 110000,
    closingDate: "",
    closesInDays: 12,
    postedDaysAgo: 1,
    description:
      "An import and distribution company is hiring an accounts executive to run day-to-day bookkeeping, supplier payments and monthly reconciliations, and to help prepare for the yearly audit.",
    requirements: [
      "Part qualified in accounting",
      "Two years in a similar role",
    ],
    sourceName: "Company careers page",
    sourceUrl: "https://careers.example.com/harbourline/accounts-executive",
    applyMethods: ["EXTERNAL"],
    externalUrl: "https://careers.example.com/harbourline/apply",
  },
  {
    title: "Front Office Associate",
    companyName: "Seaview Bay Hotels (Demo)",
    category: "hotel-restaurant",
    employmentType: "FULL_TIME",
    district: "Galle",
    city: "Unawatuna",
    closingDate: "",
    closesInDays: 9,
    postedDaysAgo: 2,
    description:
      "A beach hotel needs a front office associate to check guests in and out, handle reservations and answer guest questions in English. Shift work, including weekends.",
    requirements: ["Good spoken English", "Hotel school certificate preferred"],
    sourceName: "Newspaper advertisement",
    sourceUrl: "https://news.example.com/classifieds/front-office-associate",
    applyMethods: ["EMAIL"],
    applyEmail: "careers@example.com",
  },
  {
    title: "Warehouse Assistant",
    companyName: "Lakeside Logistics (Demo)",
    category: "delivery",
    employmentType: "CONTRACT",
    district: "Gampaha",
    city: "Biyagama",
    salaryMin: 55000,
    salaryMax: 65000,
    closingDate: "",
    closesInDays: 5,
    postedDaysAgo: 0,
    description:
      "A logistics firm in the free trade zone is taking on warehouse assistants for a six-month contract: receiving goods, picking orders and keeping stock records up to date.",
    sourceName: "Company website",
    sourceUrl: "https://www.example.com/lakeside/vacancies",
    applyMethods: ["EXTERNAL"],
    externalUrl:
      "https://www.example.com/lakeside/vacancies/warehouse-assistant",
  },
];

async function seedCuratedJobs() {
  console.log("Seeding curated demo jobs...");
  const system = await db.user.upsert({
    where: { email: SYSTEM_JOBS_EMAIL },
    update: {},
    create: { email: SYSTEM_JOBS_EMAIL, name: SYSTEM_JOBS_NAME, role: "USER" },
  });
  for (const { closesInDays, postedDaysAgo, ...raw } of CURATED_JOBS) {
    const f = curatedJobSchema.parse({ ...raw, closingDate: at(closesInDays) });
    const slug = slugify(`${f.title} ${f.companyName}`);
    const data = {
      ...f,
      slug,
      salaryVisible: !!(f.salaryMin || f.salaryMax),
      sourceType: "CURATED" as const,
      postedById: system.id,
      businessProfileId: null,
      status: "ACTIVE" as const,
      publishedAt: at(-postedDaysAgo, 9),
      lastVerifiedAt: at(-postedDaysAgo, 9),
    };
    await db.jobPosting.upsert({ where: { slug }, update: data, create: data });
  }
}

export async function seedJobs(
  owners: Record<string, string>,
  businesses: Record<string, string>,
) {
  console.log("Seeding demo jobs...");
  const fallbackOwner = Object.values(owners)[0];
  for (const { business, postedDaysAgo, ...job } of [
    ...JOBS,
    ...OVERSEAS_JOBS,
  ]) {
    // The same overseas and salary rules a real posting must pass.
    jobLocationSalarySchema.parse(job);
    // And the apply rules; the cleaned values (e.g. 94XXXXXXXXX) are stored.
    const apply = jobApplySchema.parse(job);
    const slug = slugify(job.title);
    const data = {
      ...job,
      ...apply,
      slug,
      postedById: business ? owners[business] : fallbackOwner,
      businessProfileId: business ? businesses[business] : null,
      status: "ACTIVE" as const,
      publishedAt: at(-postedDaysAgo, 8),
    };
    await db.jobPosting.upsert({ where: { slug }, update: data, create: data });
  }

  await seedCuratedJobs();

  console.log("Seeding demo government items...");
  const authorityIds: Record<string, string> = {};
  for (const a of AUTHORITIES) {
    const row = await db.govAuthority.upsert({
      where: { slug: a.slug },
      update: a,
      create: a,
    });
    authorityIds[a.slug] = row.id;
  }
  for (const { authority, ...item } of GOV) {
    const slug = slugify(item.title);
    const data = {
      ...item,
      slug,
      issuingAuthorityId: authorityIds[authority],
      publishedById: fallbackOwner,
      officialUrl: "https://www.documents.gov.lk/",
      status: "PUBLISHED" as const,
    };
    await db.govGazetteItem.upsert({
      where: { slug },
      update: data,
      create: data,
    });
  }
}
