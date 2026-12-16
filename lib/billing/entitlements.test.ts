import { describe, expect, it } from "vitest";
import {
  DEFAULT_JOB_LIMITS,
  checkJobLimits,
  jobLimitsFrom,
} from "./entitlements";

describe("jobLimitsFrom", () => {
  it("reads the plan JSON and falls back per field", () => {
    expect(jobLimitsFrom({ jobPostsPerDay: 50, activeJobs: 200 })).toEqual({
      jobPostsPerDay: 50,
      activeJobs: 200,
    });
    expect(jobLimitsFrom({ jobPostsPerDay: 10 })).toEqual({
      jobPostsPerDay: 10,
      activeJobs: 20,
    });
    expect(jobLimitsFrom(null)).toEqual(DEFAULT_JOB_LIMITS);
    expect(jobLimitsFrom({ jobPostsPerDay: -1, activeJobs: "9" })).toEqual(
      DEFAULT_JOB_LIMITS,
    );
    expect(jobLimitsFrom({ jobPostsPerDay: 1.5 })).toEqual(DEFAULT_JOB_LIMITS);
  });
});

describe("checkJobLimits", () => {
  const limits = { jobPostsPerDay: 5, activeJobs: 20 };
  it("allows within limits", () => {
    expect(
      checkJobLimits(
        limits,
        { postedLast24h: 4, activeOrPending: 19 },
        { creating: true },
      ),
    ).toEqual({ ok: true });
  });
  it("stops the sixth post in a day", () => {
    expect(
      checkJobLimits(
        limits,
        { postedLast24h: 5, activeOrPending: 0 },
        { creating: true },
      ),
    ).toEqual({
      ok: false,
      code: "daily_posts",
      limit: 5,
    });
  });
  it("the daily limit does not apply to reposting, the active limit does", () => {
    expect(
      checkJobLimits(
        limits,
        { postedLast24h: 9, activeOrPending: 3 },
        { creating: false },
      ).ok,
    ).toBe(true);
    expect(
      checkJobLimits(
        limits,
        { postedLast24h: 0, activeOrPending: 20 },
        { creating: false },
      ),
    ).toMatchObject({
      code: "active_jobs",
    });
  });
});
