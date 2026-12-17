import { describe, expect, it } from "vitest";
import { canExtend, deletesOn, purgeCutoff } from "./lifecycle";

const now = new Date("2026-12-17T06:00:00Z");
const days = (n: number) => new Date(now.getTime() + n * 86_400_000);
const job = (
  status: "ACTIVE" | "PENDING_REVIEW" | "CLOSED" | "EXPIRED" | "REJECTED",
  over: object = {},
) => ({
  status,
  endedAt: null,
  closingDate: days(-2),
  updatedAt: days(-1),
  ...over,
});

describe("job lifecycle", () => {
  it("open jobs can always be extended", () => {
    expect(canExtend(job("ACTIVE"), now)).toBe(true);
    expect(canExtend(job("PENDING_REVIEW"), now)).toBe(true);
    expect(deletesOn(job("ACTIVE"))).toBeNull();
  });
  it("ended jobs can be reopened for 7 days, then go", () => {
    expect(canExtend(job("EXPIRED", { endedAt: days(-6) }), now)).toBe(true);
    expect(canExtend(job("CLOSED", { endedAt: days(-8) }), now)).toBe(false);
    expect(deletesOn(job("CLOSED", { endedAt: days(-1) }))).toEqual(days(6));
  });
  it("older rows without endedAt fall back to the closing date", () => {
    expect(deletesOn(job("EXPIRED", { closingDate: days(-3) }))).toEqual(
      days(4),
    );
    expect(canExtend(job("EXPIRED", { closingDate: days(-10) }), now)).toBe(
      false,
    );
  });
  it("rejected jobs are neither extended nor purged", () => {
    expect(canExtend(job("REJECTED"), now)).toBe(false);
    expect(deletesOn(job("REJECTED"))).toBeNull();
    expect(purgeCutoff(now)).toEqual(days(-7));
  });
});
