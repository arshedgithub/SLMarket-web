import { describe, expect, it } from "vitest";
import { countryName, govRowDate, overseasRowText } from "./rows";

const now = new Date("2026-12-15T06:00:00Z");

describe("govRowDate", () => {
  it("says Closes with the date while applications are open", () => {
    const d = new Date("2026-12-31T12:00:00Z");
    expect(
      govRowDate({ applicationClosesAt: d, gazetteDate: null }, now),
    ).toEqual({
      kind: "closes",
      date: d,
    });
  });

  it("flags the last three days", () => {
    const d = new Date("2026-12-17T12:00:00Z");
    expect(
      govRowDate({ applicationClosesAt: d, gazetteDate: null }, now)?.kind,
    ).toBe("closesSoon");
  });

  it("falls back to the gazette date when closed or not applicable", () => {
    const g = new Date("2026-12-02T00:00:00Z");
    expect(
      govRowDate(
        {
          applicationClosesAt: new Date("2026-12-01T00:00:00Z"),
          gazetteDate: g,
        },
        now,
      ),
    ).toEqual({ kind: "published", date: g });
    expect(
      govRowDate({ applicationClosesAt: null, gazetteDate: g }, now)?.kind,
    ).toBe("published");
    expect(
      govRowDate({ applicationClosesAt: null, gazetteDate: null }, now),
    ).toBeNull();
  });
});

describe("overseasRowText", () => {
  it("puts the destination after the title", () => {
    expect(
      overseasRowText(
        {
          title: "Warehouse Supervisor",
          destinationCountry: "AE",
          destinationCity: "Dubai",
        },
        "en",
      ),
    ).toEqual({
      title: "Warehouse Supervisor",
      destination: "Dubai, United Arab Emirates",
      line: "Warehouse Supervisor · Dubai, United Arab Emirates",
    });
    expect(
      overseasRowText(
        { title: "Caregiver", destinationCountry: "sa", destinationCity: null },
        "en",
      ).line,
    ).toBe("Caregiver · Saudi Arabia");
  });

  it("copes with no destination", () => {
    expect(
      overseasRowText(
        { title: "Driver", destinationCountry: null, destinationCity: null },
        "en",
      ),
    ).toEqual({ title: "Driver", destination: null, line: "Driver" });
  });

  it("never invents a country name", () => {
    expect(countryName("XX", "en")).toBe("XX");
    expect(countryName("UAE", "en")).toBeNull();
    expect(countryName(null, "en")).toBeNull();
  });
});
