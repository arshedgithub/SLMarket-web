import { describe, expect, it } from "vitest";
import { profileCompleteness, type CompletenessInput } from "./completeness";

const full: CompletenessInput = {
  fullName: "Nimal Perera",
  emailVerifiedAt: new Date("2026-12-01"),
  hasPhone: true,
  district: "Colombo",
  experienceLevel: "ONE_TO_3_YEARS",
  currentJobTitle: "Store assistant",
  education: null,
  skills: ["Customer service", "Cash handling", "Stock keeping"],
};

describe("profileCompleteness", () => {
  it("is complete with every required field", () => {
    expect(profileCompleteness(full)).toEqual({
      complete: true,
      missing: [],
      percent: 100,
    });
  });

  it("accepts education instead of a job title", () => {
    expect(
      profileCompleteness({
        ...full,
        currentJobTitle: "",
        education: "GCE A/L, Commerce",
      }).complete,
    ).toBe(true);
  });

  it("needs a verified email; an unverified phone is fine", () => {
    const r = profileCompleteness({ ...full, emailVerifiedAt: null });
    expect(r.missing).toEqual(["emailVerified"]);
  });

  it("counts distinct skills only", () => {
    const r = profileCompleteness({
      ...full,
      skills: ["Driving", "driving ", " DRIVING", "Navigation"],
    });
    expect(r.missing).toEqual(["skills"]);
  });

  it("lists missing fields in form order, with a percentage", () => {
    const r = profileCompleteness({
      fullName: " ",
      emailVerifiedAt: undefined,
      hasPhone: false,
      district: null,
      experienceLevel: null,
      currentJobTitle: null,
      education: null,
      skills: [],
    });
    expect(r.missing).toEqual([
      "fullName",
      "emailVerified",
      "phone",
      "district",
      "experienceLevel",
      "titleOrEducation",
      "skills",
    ]);
    expect(r.percent).toBe(0);
    expect(profileCompleteness({ ...full, district: "" }).percent).toBe(86);
  });
});
