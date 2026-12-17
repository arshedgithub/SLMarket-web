import { describe, expect, it } from "vitest";
import { parseSearchParams } from "./searchParams";
import { searchPath } from "./routes";

describe("parseSearchParams", () => {
  it("keeps valid values", () => {
    expect(
      parseSearchParams({
        q: " driver ",
        category: "driver",
        location: "colombo",
        type: "PART_TIME",
        mode: "REMOTE",
        walkIn: "1",
        sort: "salary",
        page: "2",
      }),
    ).toMatchObject({
      q: "driver",
      category: "driver",
      location: "colombo",
      type: "PART_TIME",
      mode: "REMOTE",
      walkIn: true,
      sort: "salary",
      page: 2,
    });
  });

  it("drops unknown or malformed values", () => {
    const p = parseSearchParams({
      category: "astronaut",
      location: "atlantis",
      type: "SOMETIMES",
      page: "-3",
      salaryMin: "1e9",
      foreign: "yes",
    });
    expect(Object.values(p).filter((v) => v !== undefined)).toEqual([]);
  });

  it("takes the first of repeated keys and caps the query length", () => {
    const p = parseSearchParams({
      q: ["a".repeat(300), "b"],
      page: ["3", "9"],
    });
    expect(p.q).toHaveLength(100);
    expect(p.page).toBe(3);
  });

  it("round-trips through searchPath", () => {
    const params = {
      q: "sales",
      category: "sales",
      walkIn: true as const,
      page: 2,
    };
    const qs = new URLSearchParams(searchPath(params).split("?")[1]);
    expect(parseSearchParams(Object.fromEntries(qs))).toMatchObject(params);
  });

  it("reads walk-ins this week and local-only", () => {
    expect(parseSearchParams({ walkIn: "week" }).walkIn).toBe("week");
    expect(parseSearchParams({ walkIn: "1" }).walkIn).toBe(true);
    expect(parseSearchParams({ walkIn: "month" }).walkIn).toBeUndefined();
    expect(parseSearchParams({ local: "1" }).local).toBe(true);
    expect(parseSearchParams({ local: "yes" }).local).toBeUndefined();
  });

  it("round-trips the pillar filters", () => {
    for (const params of [
      { walkIn: "week" as const },
      { local: true as const },
    ]) {
      const qs = new URLSearchParams(searchPath(params).split("?")[1]);
      expect(parseSearchParams(Object.fromEntries(qs))).toMatchObject(params);
    }
  });

  it("treats the Overseas location as the overseas filter", () => {
    const p = parseSearchParams({ location: "overseas" });
    expect(p.foreign).toBe(true);
    expect(p.location).toBeUndefined();
  });

  it("accepts only two-letter destination codes", () => {
    expect(parseSearchParams({ country: "ae" }).country).toBe("AE");
    expect(parseSearchParams({ country: "UAE" }).country).toBeUndefined();
  });
});
