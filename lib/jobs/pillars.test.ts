import { describe, expect, it } from "vitest";
import {
  PILLARS,
  PILLAR_IDS,
  PILLAR_LIST,
  PUBLIC_COUNT_MIN,
  pillarCountDisplay,
  publicCount,
} from "./pillars";

describe("pillars", () => {
  it("defines all five, in order, each with a message key and a link", () => {
    expect(PILLAR_LIST.map((p) => p.id)).toEqual([
      "private",
      "government",
      "overseas",
      "gazettes",
      "walkins",
    ]);
    for (const id of PILLAR_IDS) {
      expect(PILLARS[id].labelKey).toBe(`pillars.${id}`);
      expect(PILLARS[id].href.startsWith("/")).toBe(true);
    }
  });

  it("links each pillar to the right listing", () => {
    expect(PILLARS.private.href).toBe("/search?local=1");
    expect(PILLARS.government.href).toBe("/government");
    expect(PILLARS.overseas.href).toBe("/overseas");
    expect(PILLARS.gazettes.href).toBe("/government/gazettes");
    expect(PILLARS.walkins.href).toBe("/search?walkIn=week");
  });

  it("marks only overseas with the licensed check", () => {
    expect(PILLAR_LIST.filter((p) => p.checkBadge).map((p) => p.id)).toEqual([
      "overseas",
    ]);
  });
});

describe("pillarCountDisplay", () => {
  it("shows the total from PUBLIC_COUNT_MIN up", () => {
    expect(PUBLIC_COUNT_MIN).toBe(100);
    expect(pillarCountDisplay({ total: 100, newToday: 4 })).toEqual({
      kind: "total",
      count: 100,
    });
    expect(pillarCountDisplay({ total: 2481, newToday: 0 })).toEqual({
      kind: "total",
      count: 2481,
    });
  });

  it("shows new today instead of a small total", () => {
    expect(pillarCountDisplay({ total: 99, newToday: 3 })).toEqual({
      kind: "newToday",
      count: 3,
    });
    expect(pillarCountDisplay({ total: 10, newToday: 1 })).toEqual({
      kind: "newToday",
      count: 1,
    });
  });

  it("shows nothing for a small total with nothing new", () => {
    expect(pillarCountDisplay({ total: 10, newToday: 0 })).toEqual({
      kind: "none",
    });
    expect(pillarCountDisplay({ total: 0, newToday: 0 })).toEqual({
      kind: "none",
    });
    expect(pillarCountDisplay(undefined)).toEqual({ kind: "none" });
  });
});

describe("publicCount", () => {
  it("hides counts below 100", () => {
    expect(publicCount(99)).toBeNull();
    expect(publicCount(0)).toBeNull();
    expect(publicCount(null)).toBeNull();
    expect(publicCount(undefined)).toBeNull();
    expect(publicCount(100)).toBe(100);
    expect(publicCount(15230)).toBe(15230);
  });
});
