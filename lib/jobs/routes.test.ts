import { describe, expect, it } from "vitest";
import {
  EMPLOYER_PATH,
  GOV_RESERVED_SLUGS,
  employerPath,
  govItemPath,
  isSafeReturnPath,
  jobPath,
  landingPath,
  meProfileCompletePath,
  parseJobParam,
  parseLandingSegment,
  searchPath,
} from "./routes";

const ID = "clx0b2c3d4e5f6g7h8i9j0k1l";

describe("job paths", () => {
  it("round-trips slug and id", () => {
    const path = jobPath({ slug: "warehouse-assistant", id: ID });
    expect(path).toBe(`/job/warehouse-assistant-${ID}`);
    expect(parseJobParam(`warehouse-assistant-${ID}`)).toEqual({
      slug: "warehouse-assistant",
      id: ID,
    });
  });

  it("accepts a bare id and rejects anything that is not a cuid", () => {
    expect(parseJobParam(ID)).toEqual({ slug: "", id: ID });
    expect(parseJobParam("warehouse-assistant")).toBeNull();
    expect(parseJobParam("x-123")).toBeNull();
    expect(parseJobParam("")).toBeNull();
  });
});

describe("searchPath", () => {
  it("orders keys and drops defaults", () => {
    expect(
      searchPath({
        page: 1,
        sort: "relevance",
        location: "colombo",
        q: "driver",
      }),
    ).toBe("/search?q=driver&location=colombo");
  });

  it("keeps the page number from 2 on, and encodes flags as 1", () => {
    expect(searchPath({ q: "part time", page: 3, walkIn: true })).toBe(
      "/search?q=part+time&walkIn=1&page=3",
    );
  });

  it("is plain /search with nothing set", () => {
    expect(searchPath()).toBe("/search");
    expect(searchPath({ q: "", foreign: false })).toBe("/search");
  });
});

describe("landing pages", () => {
  it("builds the three shapes", () => {
    expect(landingPath({ category: "driver" })).toBe("/driver-jobs");
    expect(landingPath({ district: "Nuwara Eliya" })).toBe(
      "/jobs-in-nuwara-eliya",
    );
    expect(
      landingPath({ category: "hotel-restaurant", district: "Kandy" }),
    ).toBe("/hotel-restaurant-jobs-in-kandy");
  });

  it("parses them back", () => {
    expect(parseLandingSegment("driver-jobs")).toEqual({ category: "driver" });
    expect(parseLandingSegment("jobs-in-nuwara-eliya")).toEqual({
      district: "Nuwara Eliya",
    });
    expect(parseLandingSegment("hotel-restaurant-jobs-in-kandy")).toEqual({
      category: "hotel-restaurant",
      district: "Kandy",
    });
  });

  it("rejects unknown categories and districts", () => {
    expect(parseLandingSegment("astronaut-jobs")).toBeNull();
    expect(parseLandingSegment("jobs-in-atlantis")).toBeNull();
    expect(parseLandingSegment("driver-jobs-in-atlantis")).toBeNull();
    expect(parseLandingSegment("search")).toBeNull();
  });
});

describe("employer and government paths", () => {
  it("use the employer path constant", () => {
    expect(EMPLOYER_PATH).toBe("at");
    expect(employerPath("lanka-tech-hub")).toBe("/at/lanka-tech-hub");
  });

  it("reserve the tab names so no item can shadow a tab", () => {
    expect(GOV_RESERVED_SLUGS.has("vacancies")).toBe(true);
    expect(GOV_RESERVED_SLUGS.has("authority")).toBe(true);
    expect(govItemPath("development-officer-2027")).toBe(
      "/government/development-officer-2027",
    );
  });
});

describe("returnTo safety", () => {
  it("allows local paths only", () => {
    expect(isSafeReturnPath(`/job/x-${ID}`)).toBe(true);
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/javascript:alert(1)",
      "job/x",
    ])
      expect(isSafeReturnPath(bad)).toBe(false);
  });

  it("drops an unsafe returnTo from the profile link", () => {
    expect(
      meProfileCompletePath({
        returnTo: "//evil.example",
        action: "easy-apply",
      }),
    ).toBe("/me/profile/complete?action=easy-apply");
    expect(meProfileCompletePath({ returnTo: "/job/a-b" })).toBe(
      "/me/profile/complete?returnTo=%2Fjob%2Fa-b",
    );
  });
});

describe("overseas, gazettes and collections paths", () => {
  it("builds the overseas page with filters", async () => {
    const { overseasPath } = await import("./routes");
    expect(overseasPath()).toBe("/overseas");
    expect(overseasPath({ country: "AE", page: 2 })).toBe(
      "/overseas?country=AE&page=2",
    );
  });

  it("builds the gazettes hub and collections", async () => {
    const { gazettesPath, collectionPath, GOV_RESERVED_SLUGS } = await import(
      "./routes"
    );
    expect(gazettesPath()).toBe("/government/gazettes");
    expect(gazettesPath("exam")).toBe("/government/gazettes?type=exam");
    expect(GOV_RESERVED_SLUGS.has("gazettes")).toBe(true);
    expect(collectionPath("today")).toBe("/collections/today");
    expect(collectionPath("today", "whatsapp")).toBe(
      "/collections/today?src=whatsapp",
    );
  });
});
