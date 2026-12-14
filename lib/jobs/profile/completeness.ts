import type { JobExperienceLevel } from "@prisma/client";

/*
 * When a candidate profile is complete enough for Easy apply. Incomplete:
 * the job page sends the candidate to /me/profile/complete (with returnTo
 * and action=easy-apply), and the first missing field is focused there.
 *
 * Required: full name, a verified email, a phone number (unverified is
 * fine), district, experience level, a current/last job title or an
 * education entry, and at least MIN_SKILLS skills.
 */

export const MIN_SKILLS = 3;

export type CompletenessInput = {
  fullName: string | null | undefined;
  emailVerifiedAt: Date | null | undefined; // User.emailVerified
  hasPhone: boolean; // phoneEncrypted is set; never pass the number here
  district: string | null | undefined;
  experienceLevel: JobExperienceLevel | null | undefined;
  currentJobTitle: string | null | undefined;
  education: string | null | undefined;
  skills: readonly string[] | null | undefined;
};

// In the order the completion form asks for them.
export const PROFILE_FIELDS = [
  "fullName",
  "emailVerified",
  "phone",
  "district",
  "experienceLevel",
  "titleOrEducation",
  "skills",
] as const;

export type ProfileField = (typeof PROFILE_FIELDS)[number];

export type Completeness = {
  complete: boolean;
  missing: ProfileField[];
  percent: number; // 0 to 100, for a progress bar
};

const filled = (s: string | null | undefined) => !!s && s.trim().length > 0;

export function distinctSkills(skills: readonly string[] | null | undefined) {
  return new Set(
    (skills ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean),
  ).size;
}

export function profileCompleteness(p: CompletenessInput): Completeness {
  const ok: Record<ProfileField, boolean> = {
    fullName: filled(p.fullName) && p.fullName!.trim().length >= 2,
    emailVerified: !!p.emailVerifiedAt,
    phone: p.hasPhone,
    district: filled(p.district),
    experienceLevel: !!p.experienceLevel,
    titleOrEducation: filled(p.currentJobTitle) || filled(p.education),
    skills: distinctSkills(p.skills) >= MIN_SKILLS,
  };
  const missing = PROFILE_FIELDS.filter((f) => !ok[f]);
  return {
    complete: missing.length === 0,
    missing,
    percent: Math.round(
      ((PROFILE_FIELDS.length - missing.length) / PROFILE_FIELDS.length) * 100,
    ),
  };
}
