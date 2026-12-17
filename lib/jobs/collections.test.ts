import { describe, expect, it } from "vitest";
import {
  COLLECTIONS,
  findCollection,
  govCollectionWhere,
  jobsCollectionOrder,
  jobsCollectionWhere,
  parseSource,
} from "./collections";

const now = new Date("2026-12-15T06:00:00Z");

describe("collections", () => {
  it("defines the four launch collections with message keys", () => {
    expect(COLLECTIONS.map((c) => c.slug)).toEqual([
      "today",
      "walk-ins-this-week",
      "overseas-licensed",
      "government-closing-this-week",
    ]);
    for (const c of COLLECTIONS)
      expect(c.titleKey).toBe(`collections.${c.slug}.title`);
    expect(findCollection("nope")).toBeNull();
  });

  it("today means since midnight in Sri Lanka", () => {
    const f = findCollection("today")!.filter;
    if (f.kind !== "jobs") throw new Error("kind");
    expect(jobsCollectionWhere(f, now)).toEqual({
      publishedAt: { gte: new Date("2026-12-14T18:30:00.000Z") },
    });
  });

  it("walk-ins this week are upcoming within 7 days, soonest first", () => {
    const f = findCollection("walk-ins-this-week")!.filter;
    if (f.kind !== "jobs") throw new Error("kind");
    const w = jobsCollectionWhere(f, now);
    expect(w.isWalkIn).toBe(true);
    expect(w.walkInAt).toEqual({
      gte: now,
      lte: new Date("2026-12-22T06:00:00.000Z"),
    });
    expect(jobsCollectionOrder(f)).toEqual([{ walkInAt: "asc" }]);
  });

  it("overseas-licensed keeps licensed agencies only", () => {
    const f = findCollection("overseas-licensed")!.filter;
    if (f.kind !== "jobs") throw new Error("kind");
    expect(jobsCollectionWhere(f, now)).toEqual({
      isForeignEmployment: true,
      agencyLicenseNo: { not: null },
    });
  });

  it("government closing this week", () => {
    const f = findCollection("government-closing-this-week")!.filter;
    if (f.kind !== "gov") throw new Error("kind");
    expect(govCollectionWhere(f, now)).toEqual({
      status: "PUBLISHED",
      type: "VACANCY",
      applicationClosesAt: {
        gte: now,
        lte: new Date("2026-12-22T06:00:00.000Z"),
      },
    });
  });

  it("accepts only short, plain source tags", () => {
    expect(parseSource("WhatsApp")).toBe("whatsapp");
    expect(parseSource(["fb-post_12", "x"])).toBe("fb-post_12");
    expect(parseSource("<script>")).toBeNull();
    expect(parseSource("a".repeat(33))).toBeNull();
    expect(parseSource(undefined)).toBeNull();
  });
});
