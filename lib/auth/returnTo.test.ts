import { describe, expect, it } from "vitest";
import { authReturnPath } from "./returnTo";

describe("authReturnPath", () => {
  it("drops a leading locale, which the router adds back", () => {
    expect(authReturnPath("/en/employer/jobs/new")).toBe("/employer/jobs/new");
    expect(authReturnPath("/si/me?tab=saved")).toBe("/me?tab=saved");
    expect(authReturnPath("/ta")).toBe("/");
    expect(authReturnPath("/en?x=1")).toBe("/?x=1");
  });
  it("keeps paths without a locale", () => {
    expect(authReturnPath("/post-ad")).toBe("/post-ad");
    expect(authReturnPath("/entertainment")).toBe("/entertainment");
  });
  it("refuses other sites", () => {
    for (const bad of [
      "//evil.example",
      "https://evil.example",
      "/\\evil.example",
      "",
      null,
    ])
      expect(authReturnPath(bad)).toBeNull();
  });
});
