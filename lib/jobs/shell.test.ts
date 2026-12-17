import { describe, expect, it } from "vitest";
import { bottomNavHidden } from "./shell";

describe("bottomNavHidden", () => {
  it("hides the bottom nav on job pages and in apply flows", () => {
    expect(bottomNavHidden("/job/driver-c123456789012345678901234")).toBe(true);
    expect(bottomNavHidden("/apply")).toBe(true);
    expect(bottomNavHidden("/job/x-c1/apply")).toBe(true);
    expect(bottomNavHidden("/apply/step-2")).toBe(true);
  });
  it("shows it everywhere else", () => {
    for (const p of ["/", "/search", "/government", "/me/saved", "/companies", "/applying-tips"])
      expect(bottomNavHidden(p)).toBe(false);
  });
});
