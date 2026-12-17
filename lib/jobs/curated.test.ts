import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
const update = vi.fn();
const updateMany = vi.fn();
vi.mock("@/lib/db", () => ({
  db: {
    jobPosting: {
      findMany: (...a: unknown[]) => findMany(...a),
      update: (...a: unknown[]) => update(...a),
      updateMany: (...a: unknown[]) => updateMany(...a),
    },
  },
}));

const { checkCuratedSources, closeExpiredCurated } = await import("./curated");

const NOW = new Date("2026-12-20T00:00:00Z");

describe("weekly curated cron", () => {
  beforeEach(() => vi.resetAllMocks());

  it("closes live curated listings past their closing date only", async () => {
    updateMany.mockResolvedValue({ count: 2 });
    expect(await closeExpiredCurated(NOW)).toBe(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        sourceType: "CURATED",
        status: "ACTIVE",
        closingDate: { lt: NOW },
      },
      data: { status: "EXPIRED", endedAt: NOW },
    });
  });

  it("HEADs each source link and records ok / dead, leaving unknown alone", async () => {
    findMany.mockResolvedValue([
      {
        id: "a",
        sourceUrl: "https://ok.example.com",
        sourceDeadAt: new Date("2026-12-01"),
      },
      { id: "b", sourceUrl: "https://gone.example.com", sourceDeadAt: null },
      { id: "c", sourceUrl: "https://blocked.example.com", sourceDeadAt: null },
      { id: "d", sourceUrl: "https://nohost.example.com", sourceDeadAt: null },
    ]);
    const fetchFn = vi.fn(async (url: string, init: RequestInit) => {
      expect(init.method).toBe("HEAD");
      if (url.includes("nohost"))
        throw Object.assign(new Error("fetch failed"), {
          cause: { code: "ENOTFOUND" },
        });
      return {
        status: url.includes("gone")
          ? 404
          : url.includes("blocked")
            ? 403
            : 200,
      };
    });
    const res = await checkCuratedSources({ fetchFn, pauseMs: 0, now: NOW });
    expect(res).toEqual({ checked: 4, ok: 1, dead: 2, unknown: 1 });
    expect(update).toHaveBeenCalledWith({
      where: { id: "a" },
      data: { lastVerifiedAt: NOW, sourceDeadAt: null },
    });
    expect(update).toHaveBeenCalledWith({
      where: { id: "b" },
      data: { sourceDeadAt: NOW },
    });
    expect(update).toHaveBeenCalledWith({
      where: { id: "d" },
      data: { sourceDeadAt: NOW },
    });
    expect(update).toHaveBeenCalledTimes(3); // nothing written for "c"
  });

  it("checks at most `limit` links, oldest check first", async () => {
    findMany.mockResolvedValue([]);
    await checkCuratedSources({ fetchFn: vi.fn(), limit: 7, pauseMs: 0 });
    expect(findMany.mock.calls[0][0]).toMatchObject({
      take: 7,
      orderBy: { lastVerifiedAt: { sort: "asc", nulls: "first" } },
      where: { sourceType: "CURATED", status: "ACTIVE" },
    });
  });
});
