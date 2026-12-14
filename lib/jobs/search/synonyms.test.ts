import { describe, expect, it } from "vitest";
import { SYNONYM_GROUPS, expandSynonyms, normalizeTerm } from "./synonyms";

describe("normalizeTerm", () => {
  it("folds case, hyphens and spaces", () => {
    expect(normalizeTerm("  Part-Time   DRIVER ")).toBe("part time driver");
  });
});

describe("SYNONYM_GROUPS", () => {
  it("never repeats a term across groups", () => {
    const seen = new Map<string, number>();
    SYNONYM_GROUPS.forEach((group, i) => {
      for (const term of group.map(normalizeTerm)) {
        expect(seen.has(term), `"${term}" is in two groups`).toBe(false);
        seen.set(term, i);
      }
    });
  });
});

describe("expandSynonyms", () => {
  it("finds each group once and lists the other members", () => {
    const r = expandSynonyms("part-time driver");
    expect(r.map((x) => x.phrase)).toEqual(["driver", "part time"]);
    const driver = r.find((x) => x.phrase === "driver")!;
    expect(driver.alternatives).toContain("රියදුරු");
    expect(driver.alternatives).toContain("ஓட்டுநர்");
    expect(driver.alternatives).not.toContain("driver");
  });

  it("matches Sinhala and Tamil input", () => {
    expect(expandSynonyms("රියදුරු")[0].alternatives).toContain("driver");
    expect(expandSynonyms("காசாளர் வேலை")[0].alternatives).toContain("cashier");
  });

  it("prefers the longest phrase and needs whole words", () => {
    expect(expandSynonyms("delivery rider colombo")[0].phrase).toBe(
      "delivery rider",
    );
    expect(expandSynonyms("drivers")).toEqual([]);
    expect(expandSynonyms("")).toEqual([]);
  });
});
