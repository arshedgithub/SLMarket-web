import { describe, expect, it } from "vitest";
import { categories } from "@/config/const/navLinks";
import {
  JOB_BENEFITS,
  JOB_CATEGORIES,
  LEGACY_SUBCATEGORY_MAP,
  QUICK_TILES,
  isJobBenefit,
  isJobCategory,
} from "./taxonomy";

const URL_SAFE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe("job categories", () => {
  it("have unique, URL-safe ids and translation keys", () => {
    const ids = JOB_CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of JOB_CATEGORIES) {
      expect(c.id).toMatch(URL_SAFE);
      expect(c.labelKey).toBe(`categories.${c.id}`);
    }
  });

  it("never end in -jobs or contain -in- (landing page URLs parse them)", () => {
    for (const c of JOB_CATEGORIES) {
      expect(c.id.endsWith("-jobs")).toBe(false);
      expect(c.id.includes("-in-")).toBe(false);
    }
  });

  it("isJobCategory", () => {
    expect(isJobCategory("driver")).toBe(true);
    expect(isJobCategory("vehicles")).toBe(false);
  });
});

describe("quick tiles", () => {
  it("are the 10 home tiles in order", () => {
    expect(QUICK_TILES.map((t) => t.id)).toEqual([
      "driver",
      "sales",
      "it",
      "accounting",
      "hotel-restaurant",
      "delivery",
      "teaching",
      "part-time",
      "remote",
      "foreign",
    ]);
  });

  it("each select something, and category tiles use real categories", () => {
    for (const t of QUICK_TILES) {
      expect(Object.keys(t.filter).length).toBeGreaterThan(0);
      if (t.filter.category) expect(isJobCategory(t.filter.category)).toBe(true);
    }
  });
});

describe("benefits", () => {
  it("are URL-safe and recognised", () => {
    for (const b of JOB_BENEFITS) {
      expect(b).toMatch(URL_SAFE);
      expect(isJobBenefit(b)).toBe(true);
    }
    expect(isJobBenefit("free-money")).toBe(false);
  });
});

describe("legacy marketplace subcategories", () => {
  it("map every old jobs subcategory", () => {
    const jobs = categories.find((c) => c.id === "jobs");
    expect(jobs).toBeDefined();
    for (const sub of jobs!.subcategories)
      expect(LEGACY_SUBCATEGORY_MAP[sub.id]).toBeDefined();
  });

  it("only point at real categories", () => {
    for (const preset of Object.values(LEGACY_SUBCATEGORY_MAP))
      if (preset.category) expect(isJobCategory(preset.category)).toBe(true);
  });
});
