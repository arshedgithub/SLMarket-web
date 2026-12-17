import { describe, expect, it } from "vitest";
import {
  calendarDaysBetween,
  capitalizeFirst,
  formatPlace,
  startOfSlDay,
  closingState,
  formatPostedAgo,
  formatCompactCount,
  formatSalary,
  formatSalaryLabel,
  formatShortDate,
  slDayKey,
} from "./format";

const salary = (
  salaryMin: number | null,
  salaryMax: number | null,
  extra: Partial<Parameters<typeof formatSalary>[0]> = {},
) => ({
  salaryMin,
  salaryMax,
  salaryPeriod: "MONTH" as const,
  salaryVisible: true,
  ...extra,
});

describe("formatSalary", () => {
  it("formats a range with a spaced en dash", () => {
    expect(formatSalary(salary(60000, 80000))).toBe(
      "Rs. 60,000 \u2013 80,000 / month",
    );
  });

  it("formats open-ended and single values", () => {
    expect(formatSalary(salary(45000, null))).toBe("From Rs. 45,000 / month");
    expect(formatSalary(salary(null, 1500, { salaryPeriod: "DAY" }))).toBe(
      "Up to Rs. 1,500 / day",
    );
    expect(formatSalary(salary(50000, 50000))).toBe("Rs. 50,000 / month");
  });

  it("swaps a reversed range", () => {
    expect(formatSalary(salary(80000, 60000))).toBe(
      "Rs. 60,000 \u2013 80,000 / month",
    );
  });

  it("shows other currencies by their code", () => {
    expect(formatSalary(salary(1500, null, { salaryCurrency: "SAR" }))).toBe(
      "From SAR 1,500 / month",
    );
    expect(formatSalary(salary(1500, 1500, { salaryCurrency: "sar" }))).toBe(
      "SAR 1,500 / month",
    );
    expect(formatSalary(salary(2000, 2500, { salaryCurrency: "AED" }))).toBe(
      "AED 2,000 \u2013 2,500 / month",
    );
    expect(
      formatSalary(
        salary(5000, null, { salaryCurrency: "LKR", salaryPeriod: "HOUR" }),
      ),
    ).toBe("From Rs. 5,000 / hour");
  });

  it("is null when hidden or missing", () => {
    expect(
      formatSalary(salary(60000, 80000, { salaryVisible: false })),
    ).toBeNull();
    expect(formatSalary(salary(null, null))).toBeNull();
    expect(formatSalary(salary(0, 0))).toBeNull();
  });

  it("uses the en dash only between numbers, never an em dash", () => {
    const text = formatSalary(salary(1, 2))!;
    expect(text).not.toMatch(/\u2014/);
    expect(text).toMatch(/\d \u2013 \d/);
    expect(formatSalary(salary(45000, null))).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("formatSalaryLabel", () => {
  it("reads a range in words", () => {
    expect(formatSalaryLabel(salary(60000, 80000))).toBe(
      "Rs. 60,000 to 80,000 per month",
    );
    expect(
      formatSalaryLabel(
        salary(2000, 2500, { salaryCurrency: "AED", salaryPeriod: "DAY" }),
      ),
    ).toBe("AED 2,000 to 2,500 per day");
  });

  it("reads single and open-ended values", () => {
    expect(formatSalaryLabel(salary(45000, null))).toBe(
      "From Rs. 45,000 per month",
    );
    expect(formatSalaryLabel(salary(null, 900, { salaryPeriod: "HOUR" }))).toBe(
      "Up to Rs. 900 per hour",
    );
  });

  it("has no dashes or slashes and is null when hidden", () => {
    expect(formatSalaryLabel(salary(1, 2))).not.toMatch(/[\u2013\u2014/]/);
    expect(
      formatSalaryLabel(salary(1, 2, { salaryVisible: false })),
    ).toBeNull();
  });
});

describe("formatCompactCount", () => {
  it("is exact below a thousand, then rounds down to K+", () => {
    expect(formatCompactCount(100)).toBe("100");
    expect(formatCompactCount(999)).toBe("999");
    expect(formatCompactCount(1000)).toBe("1K+");
    expect(formatCompactCount(12_999)).toBe("12K+");
  });
});

describe("Sri Lanka calendar days", () => {
  it("uses Asia/Colombo, not UTC", () => {
    // 20:00 UTC on 30 Dec is 01:30 on 31 Dec in Colombo.
    expect(slDayKey(new Date("2026-12-30T20:00:00Z"))).toBe("2026-12-31");
  });

  it("counts calendar days", () => {
    const a = new Date("2026-12-14T03:00:00Z");
    expect(calendarDaysBetween(a, new Date("2026-12-14T17:00:00Z"))).toBe(0);
    expect(calendarDaysBetween(a, new Date("2026-12-16T01:00:00Z"))).toBe(2);
    expect(calendarDaysBetween(a, new Date("2026-12-10T01:00:00Z"))).toBe(-4);
  });
});

describe("closingState", () => {
  const now = new Date("2026-12-14T06:00:00Z");

  it("none, open, soon and closed", () => {
    expect(closingState(null, now)).toEqual({ kind: "none" });
    expect(closingState(new Date("2026-12-30T06:00:00Z"), now)).toEqual({
      kind: "open",
      daysLeft: 16,
    });
    expect(closingState(new Date("2026-12-17T06:00:00Z"), now)).toEqual({
      kind: "soon",
      daysLeft: 3,
    });
    expect(closingState(new Date("2026-12-14T15:00:00Z"), now)).toEqual({
      kind: "soon",
      daysLeft: 0,
    });
    expect(closingState(new Date("2026-12-13T06:00:00Z"), now)).toEqual({
      kind: "closed",
    });
  });
});

describe("formatShortDate and formatPostedAgo", () => {
  const now = new Date("2026-12-14T06:00:00Z");

  it("short date, with the year only when it differs", () => {
    expect(formatShortDate(new Date("2026-12-30T06:00:00Z"), "en", now)).toBe(
      "30 Dec",
    );
    expect(formatShortDate(new Date("2027-01-02T06:00:00Z"), "en", now)).toBe(
      "2 Jan 2027",
    );
  });

  it("relative posted time", () => {
    expect(formatPostedAgo(new Date("2026-12-14T01:00:00Z"), "en", now)).toBe(
      "today",
    );
    expect(formatPostedAgo(new Date("2026-12-13T06:00:00Z"), "en", now)).toBe(
      "1 day ago",
    );
    expect(formatPostedAgo(new Date("2026-12-12T06:00:00Z"), "en", now)).toBe(
      "2 days ago",
    );
    expect(formatPostedAgo(new Date("2026-11-20T06:00:00Z"), "en", now)).toBe(
      "3 weeks ago",
    );
  });

  it("formats Sinhala and Tamil without throwing", () => {
    const d = new Date("2026-12-12T06:00:00Z");
    expect(formatPostedAgo(d, "si", now).length).toBeGreaterThan(0);
    expect(formatPostedAgo(d, "ta", now).length).toBeGreaterThan(0);
  });

  it("capitalises a relative date that starts a line", () => {
    expect(
      capitalizeFirst(
        formatPostedAgo(new Date("2026-12-14T01:00:00Z"), "en", now),
        "en",
      ),
    ).toBe("Today");
    expect(capitalizeFirst("2 days ago", "en")).toBe("2 days ago");
    expect(capitalizeFirst("", "en")).toBe("");
    const si = formatPostedAgo(new Date("2026-12-12T06:00:00Z"), "si", now);
    expect(capitalizeFirst(si, "si")).toBe(si);
  });
});

describe("formatPlace", () => {
  it("shows town and district when they differ", () => {
    expect(formatPlace("Peradeniya", "Kandy")).toBe("Peradeniya, Kandy");
  });
  it("never repeats the district", () => {
    expect(formatPlace("Kandy", "Kandy")).toBe("Kandy");
    expect(formatPlace("kandy ", "Kandy")).toBe("kandy");
    expect(formatPlace("Nuwara Eliya", "Nuwara Eliya")).toBe("Nuwara Eliya");
  });
  it("falls back to the district alone", () => {
    expect(formatPlace(null, "Galle")).toBe("Galle");
    expect(formatPlace(undefined, "Galle")).toBe("Galle");
    expect(formatPlace("  ", "Galle")).toBe("Galle");
  });
});

describe("startOfSlDay", () => {
  it("is midnight in Sri Lanka, not UTC", () => {
    // 20:00 UTC on the 13th is already 01:30 on the 14th in Colombo.
    expect(startOfSlDay(new Date("2026-12-13T20:00:00Z")).toISOString()).toBe(
      "2026-12-13T18:30:00.000Z",
    );
    expect(startOfSlDay(new Date("2026-12-14T06:00:00Z")).toISOString()).toBe(
      "2026-12-13T18:30:00.000Z",
    );
  });
});
