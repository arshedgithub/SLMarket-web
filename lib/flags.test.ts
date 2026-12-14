import { afterEach, describe, expect, it, vi } from "vitest";
import { isEnabled, jobsRedirectsEnabled, parseFlag } from "./flags";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("parseFlag", () => {
  it("is on only for the exact word true", () => {
    expect(parseFlag("true")).toBe(true);
    expect(parseFlag(" TRUE ")).toBe(true);
    for (const v of [undefined, "", "false", "1", "yes", "on", "truee"]) {
      expect(parseFlag(v)).toBe(false);
    }
  });
});

describe("isEnabled", () => {
  it("defaults every flag to off", () => {
    expect(isEnabled("JOBS_ENABLED", {})).toBe(false);
    expect(isEnabled("PAYMENTS_ENABLED", {})).toBe(false);
  });

  it("reads the given environment", () => {
    expect(isEnabled("JOBS_ENABLED", { JOBS_ENABLED: "true" })).toBe(true);
  });
});

describe("jobsRedirectsEnabled", () => {
  it("needs the jobs site on as well", () => {
    vi.stubEnv("JOBS_REDIRECTS_ENABLED", "true");
    vi.stubEnv("JOBS_ENABLED", "false");
    expect(jobsRedirectsEnabled()).toBe(false);
    vi.stubEnv("JOBS_ENABLED", "true");
    expect(jobsRedirectsEnabled()).toBe(true);
  });
});
