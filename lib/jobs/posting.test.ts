import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/messaging/server", () => ({ createNotification: vi.fn() }));
const { needsReview, moderateJob } = await import("./posting");

describe("needsReview", () => {
  it("verified businesses publish straight away, except overseas jobs", () => {
    expect(
      needsReview({ businessVerified: true, isForeignEmployment: false }),
    ).toBe(false);
    expect(
      needsReview({ businessVerified: true, isForeignEmployment: true }),
    ).toBe(true);
    expect(
      needsReview({ businessVerified: false, isForeignEmployment: false }),
    ).toBe(true);
  });
});

describe("moderateJob", () => {
  it("is for admins only", async () => {
    expect(await moderateJob(null, "x", "approve", null)).toMatchObject({
      ok: false,
      status: 403,
    });
    expect(
      await moderateJob({ userId: "u", role: "USER" }, "x", "approve", null),
    ).toMatchObject({ ok: false, status: 403 });
  });
});
