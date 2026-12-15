import { describe, expect, it } from "vitest";
import { cardBadge, cardFacts, hasEasyApply } from "./card";

const now = new Date("2026-12-14T06:00:00Z");
const base = { featuredUntil: null, isUrgent: false, isWalkIn: false };

describe("cardBadge", () => {
  it("shows Featured over Urgent over Walk-in", () => {
    const future = new Date("2026-12-20T00:00:00Z");
    expect(cardBadge({ featuredUntil: future, isUrgent: true, isWalkIn: true }, now)).toBe("featured");
    expect(cardBadge({ ...base, isUrgent: true, isWalkIn: true }, now)).toBe("urgent");
    expect(cardBadge({ ...base, isWalkIn: true }, now)).toBe("walkIn");
    expect(cardBadge(base, now)).toBeNull();
  });

  it("ignores a featured period that has ended", () => {
    const past = new Date("2026-12-01T00:00:00Z");
    expect(cardBadge({ ...base, featuredUntil: past, isUrgent: true }, now)).toBe("urgent");
    expect(cardBadge({ ...base, featuredUntil: past }, now)).toBeNull();
  });
});

describe("cardFacts", () => {
  it("gives type, mode and experience, never more than three", () => {
    const facts = cardFacts({
      employmentType: "FULL_TIME",
      workMode: "ONSITE",
      experienceLevel: "ONE_TO_3_YEARS",
    });
    expect(facts).toEqual([
      { kind: "type", value: "FULL_TIME" },
      { kind: "mode", value: "ONSITE" },
      { kind: "experience", value: "ONE_TO_3_YEARS" },
    ]);
    expect(facts.length).toBeLessThanOrEqual(3);
  });
});

describe("hasEasyApply", () => {
  it("is true only when the job takes easy applications", () => {
    expect(hasEasyApply(["EASY_APPLY", "EXTERNAL"])).toBe(true);
    expect(hasEasyApply(["CV_APPLY"])).toBe(false);
    expect(hasEasyApply([])).toBe(false);
  });
});
