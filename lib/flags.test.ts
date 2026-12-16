import { afterEach, describe, expect, it, vi } from "vitest";
import {
  inAppApplyEnabled,
  ecosystemSwitcherEnabled,
  isEnabled,
  jobsRedirectsEnabled,
  parseFlag,
  sharedLoginEnabled,
} from "./flags";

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

describe("inAppApplyEnabled", () => {
  it("is off by default and needs the jobs site on", () => {
    vi.stubEnv("JOBS_ENABLED", "true");
    vi.stubEnv("JOBS_IN_APP_APPLY_ENABLED", "");
    expect(inAppApplyEnabled()).toBe(false);
    vi.stubEnv("JOBS_IN_APP_APPLY_ENABLED", "true");
    expect(inAppApplyEnabled()).toBe(true);
    vi.stubEnv("JOBS_ENABLED", "false");
    expect(inAppApplyEnabled()).toBe(false);
  });
});

describe("ecosystem switcher and shared login", () => {
  it("keeps the marketplace switcher off unless set", () => {
    vi.stubEnv("ECOSYSTEM_SWITCHER_ENABLED", "");
    expect(ecosystemSwitcherEnabled()).toBe(false);
    vi.stubEnv("ECOSYSTEM_SWITCHER_ENABLED", "true");
    expect(ecosystemSwitcherEnabled()).toBe(true);
  });

  it("treats login as shared only when a cookie domain is set", () => {
    expect(sharedLoginEnabled({})).toBe(false);
    expect(sharedLoginEnabled({ AUTH_COOKIE_DOMAIN: "  " })).toBe(false);
    expect(sharedLoginEnabled({ AUTH_COOKIE_DOMAIN: ".slmarket.lk" })).toBe(
      true,
    );
  });
});
