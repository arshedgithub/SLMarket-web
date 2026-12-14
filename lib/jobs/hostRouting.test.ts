import { describe, expect, it } from "vitest";
import {
  isInternalJobsPath,
  isJobsHost,
  parseJobsHosts,
  routeJobsHost,
} from "./hostRouting";

describe("jobs host detection", () => {
  const hosts = parseJobsHosts(" jobs.slmarket.lk, Jobs.Localhost:3000 ,,");

  it("parses a comma list, lowercased, empties dropped", () => {
    expect(hosts).toEqual(["jobs.slmarket.lk", "jobs.localhost:3000"]);
    expect(parseJobsHosts(undefined)).toEqual([]);
  });

  it("matches exact hosts only", () => {
    expect(isJobsHost("jobs.slmarket.lk", hosts)).toBe(true);
    expect(isJobsHost("JOBS.localhost:3000", hosts)).toBe(true);
    expect(isJobsHost("slmarket.lk", hosts)).toBe(false);
    expect(isJobsHost("jobs.slmarket.lk.evil.com", hosts)).toBe(false);
    expect(isJobsHost(null, hosts)).toBe(false);
  });
});

describe("routeJobsHost", () => {
  it("rewrites pages to the internal segment", () => {
    expect(routeJobsHost("en", "/")).toEqual({ kind: "rewrite", path: "/en/jobs-host" });
    expect(routeJobsHost("si", "/search")).toEqual({ kind: "rewrite", path: "/si/jobs-host/search" });
    expect(routeJobsHost("en", "/job/driver-c123/")).toEqual({
      kind: "rewrite",
      path: "/en/jobs-host/job/driver-c123",
    });
  });

  it("passes sign-in pages through", () => {
    expect(routeJobsHost("en", "/login")).toEqual({ kind: "pass" });
    expect(routeJobsHost("en", "/register")).toEqual({ kind: "pass" });
    expect(routeJobsHost("en", "/dashboard/settings")).toEqual({ kind: "pass" });
    expect(routeJobsHost("en", "/loginx")).toMatchObject({ kind: "rewrite" });
  });

  it("never exposes the internal segment directly", () => {
    expect(routeJobsHost("en", "/jobs-host")).toEqual({ kind: "notFound" });
    expect(routeJobsHost("en", "/jobs-host/search")).toEqual({ kind: "notFound" });
    expect(isInternalJobsPath("/jobs-host/job/x")).toBe(true);
    expect(isInternalJobsPath("/jobs-hosting")).toBe(false);
    expect(isInternalJobsPath("/jobs")).toBe(false);
  });
});
