import { describe, expect, it } from "vitest";
import { checkSlug, RESERVED_SLUGS } from "./slug";

describe("RESERVED_SLUGS", () => {
  it("covers existing routes, including /categories", () => {
    for (const s of ["ads", "business", "businesses", "categories", "dashboard"])
      expect(RESERVED_SLUGS.has(s)).toBe(true);
  });

  it("covers the jobs paths on their own, not only via the jobs category", () => {
    for (const s of [
      "jobs",
      "jobs-host",
      "at",
      "employers",
      "companies",
      "company",
      "candidates",
      "cv",
      "apply",
      "directory",
      "government",
    ])
      expect(RESERVED_SLUGS.has(s)).toBe(true);
  });

  it("covers category ids and district names", () => {
    expect(RESERVED_SLUGS.has("vehicles")).toBe(true);
    expect(RESERVED_SLUGS.has("colombo")).toBe(true);
  });
});

describe("checkSlug", () => {
  it("rejects reserved names", () => {
    expect(checkSlug("companies")).toBe("reserved");
    expect(checkSlug("government")).toBe("reserved");
  });

  it("accepts an ordinary business name", () => {
    expect(checkSlug("lanka-tech-hub")).toBe("ok");
  });
});
