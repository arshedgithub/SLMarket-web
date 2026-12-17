import type {
  JobApplyMethod,
  JobEmploymentType,
  JobExperienceLevel,
  JobWorkMode,
} from "@prisma/client";

/*
 * What a job card shows, decided here so the rules are tested once:
 * at most one badge, and at most three facts.
 */

export type CardBadge = "featured" | "urgent" | "walkIn";

// Featured beats Urgent beats Walk-in; a card never shows more than one.
export function cardBadge(
  job: { featuredUntil: Date | null; isUrgent: boolean; isWalkIn: boolean },
  now: Date = new Date(),
): CardBadge | null {
  if (job.featuredUntil && job.featuredUntil > now) return "featured";
  if (job.isUrgent) return "urgent";
  if (job.isWalkIn) return "walkIn";
  return null;
}

export type CardFact =
  | { kind: "type"; value: JobEmploymentType }
  | { kind: "mode"; value: JobWorkMode }
  | { kind: "experience"; value: JobExperienceLevel };

// "Full time · On site · 1 to 3 yrs": type, mode, experience, in that
// order, never more than three.
export function cardFacts(job: {
  employmentType: JobEmploymentType;
  workMode: JobWorkMode;
  experienceLevel: JobExperienceLevel | null;
}): CardFact[] {
  const facts: CardFact[] = [
    { kind: "type", value: job.employmentType },
    { kind: "mode", value: job.workMode },
  ];
  // Experience is optional; left out when the employer did not say.
  if (job.experienceLevel)
    facts.push({ kind: "experience", value: job.experienceLevel });
  return facts.slice(0, 3);
}

export const hasEasyApply = (methods: readonly JobApplyMethod[]) =>
  methods.includes("EASY_APPLY");

// The name shown for who is hiring: the business profile, or for a curated
// listing the company name the team entered; null means "Private employer".
export const employerName = (job: {
  business?: { name: string } | null;
  companyName?: string | null;
}): string | null => job.business?.name ?? job.companyName ?? null;
