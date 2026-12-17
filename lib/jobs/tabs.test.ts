import { describe, expect, it } from "vitest";
import { hrefWithTab, tabFromParam } from "./tabs";

const TABS = ["latest", "government", "overseas", "gazettes"] as const;

describe("tabFromParam", () => {
  it("uses the URL value when it is a known tab", () => {
    expect(tabFromParam(TABS, "overseas")).toBe("overseas");
  });
  it("falls back to the first tab", () => {
    expect(tabFromParam(TABS, null)).toBe("latest");
    expect(tabFromParam(TABS, undefined)).toBe("latest");
    expect(tabFromParam(TABS, "nope")).toBe("latest");
  });
});

describe("hrefWithTab", () => {
  it("sets the tab and keeps other values and the hash", () => {
    expect(hrefWithTab("/en?x=1#top", "tab", "government", "latest")).toBe(
      "/en?x=1&tab=government#top",
    );
  });
  it("replaces an existing tab", () => {
    expect(hrefWithTab("/en?tab=overseas", "tab", "gazettes", "latest")).toBe("/en?tab=gazettes");
  });
  it("drops the parameter for the default tab", () => {
    expect(hrefWithTab("/en?tab=overseas", "tab", "latest", "latest")).toBe("/en");
    expect(hrefWithTab("/en?q=driver&tab=overseas", "tab", "latest", "latest")).toBe("/en?q=driver");
  });
});
