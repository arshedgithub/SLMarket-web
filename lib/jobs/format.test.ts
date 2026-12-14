import { describe, expect, it } from "vitest";
import {
  calendarDaysBetween,
  closingState,
  formatPostedAgo,
  formatSalary,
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
  it("formats a range with a plain hyphen", () => {
    expect(formatSalary(salary(60000, 80000))).toBe(
      "Rs. 60,000 - 80,000 / month",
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
      "Rs. 60,000 - 80,000 / month",
    );
  });

  it("is null when hidden or missing", () => {
    expect(formatSalary(salary(60000, 80000, { salaryVisible: false }))).toBeNull();
    expect(formatSalary(salary(null, null))).toBeNull();
    expect(formatSalary(salary(0, 0))).toBeNull();
  });

  it("never contains an en or em dash", () => {
    expect(formatSalary(salary(1, 2))).not.toMatch(/[\u2013\u2014]/);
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
});
