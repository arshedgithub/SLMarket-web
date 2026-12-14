import { describe, expect, it } from "vitest";
import { normalizeBaseUrl, withBase } from "./config";

describe("normalizeBaseUrl", () => {
  it("keeps protocol and host, drops paths and trailing slashes", () => {
    expect(normalizeBaseUrl("https://jobs.slmarket.lk/", "x")).toBe(
      "https://jobs.slmarket.lk",
    );
    expect(normalizeBaseUrl("http://jobs.localhost:3000/en", "x")).toBe(
      "http://jobs.localhost:3000",
    );
  });

  it("falls back when unset, blank or not a URL", () => {
    expect(normalizeBaseUrl(undefined, "https://slmarket.lk")).toBe(
      "https://slmarket.lk",
    );
    expect(normalizeBaseUrl("   ", "https://slmarket.lk")).toBe(
      "https://slmarket.lk",
    );
    expect(normalizeBaseUrl("not a url", "https://slmarket.lk")).toBe(
      "https://slmarket.lk",
    );
  });
});

describe("withBase", () => {
  const base = "https://jobs.slmarket.lk";

  it("adds the locale prefix", () => {
    expect(withBase(base, "/search?q=driver", "si")).toBe(
      "https://jobs.slmarket.lk/si/search?q=driver",
    );
    expect(withBase(base, "job/x-1", "ta")).toBe(
      "https://jobs.slmarket.lk/ta/job/x-1",
    );
  });

  it("maps the home path to the locale root", () => {
    expect(withBase(base, "/", "en")).toBe("https://jobs.slmarket.lk/en");
    expect(withBase(base, "", "en")).toBe("https://jobs.slmarket.lk/en");
  });

  it("uses the default locale for an unknown one", () => {
    expect(withBase(base, "/x", "fr")).toBe("https://jobs.slmarket.lk/en/x");
  });
});
