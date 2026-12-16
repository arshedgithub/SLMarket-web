import { describe, expect, it } from "vitest";
import {
  claimRequestSchema,
  curatedJobSchema,
  isPublicHttpsUrl,
  linkStateFromError,
  linkStateFromStatus,
  removalOverdue,
  removalRequestSchema,
} from "./curatedSchema";

const VALID = {
  title: "Accounts Executive",
  companyName: "Harbourline Trading",
  category: "accounting",
  employmentType: "FULL_TIME",
  district: "Colombo",
  closingDate: "2027-01-20",
  description:
    "Keeps the company's books, prepares monthly reports and supports the yearly audit. Written by the SLMarket Jobs team from the company's careers page.",
  sourceName: "Company careers page",
  sourceUrl: "https://careers.example.com/accounts-executive",
  applyMethods: ["EXTERNAL"],
  externalUrl: "https://careers.example.com/apply/123",
};

describe("curatedJobSchema", () => {
  it("accepts a complete listing and fills defaults", () => {
    const r = curatedJobSchema.parse(VALID);
    expect(r.workMode).toBe("ONSITE");
    expect(r.externalDomain).toBe("careers.example.com");
    expect(r.applyEmail).toBeNull();
    expect(r.closingDate).toBeInstanceOf(Date);
  });

  it("allows only website/gazette link and published email to apply", () => {
    for (const m of ["EASY_APPLY", "CV_APPLY", "WHATSAPP"])
      expect(
        curatedJobSchema.safeParse({ ...VALID, applyMethods: [m] }).success,
      ).toBe(false);
    expect(
      curatedJobSchema.safeParse({ ...VALID, applyMethods: [] }).success,
    ).toBe(false);
  });

  it("needs the link or email for the chosen method", () => {
    expect(
      curatedJobSchema.safeParse({ ...VALID, externalUrl: null }).success,
    ).toBe(false);
    expect(
      curatedJobSchema.safeParse({ ...VALID, applyMethods: ["EMAIL"] }).success,
    ).toBe(false);
    const r = curatedJobSchema.parse({
      ...VALID,
      applyMethods: ["EMAIL"],
      applyEmail: "HR@Example.com",
    });
    expect(r.applyEmail).toBe("hr@example.com");
    expect(r.externalUrl).toBeNull(); // dropped: not a chosen method
  });

  it("rejects phone numbers anywhere in the text", () => {
    const desc = `${VALID.description} Call 077 123 4567 for details.`;
    expect(
      curatedJobSchema.safeParse({ ...VALID, description: desc }).success,
    ).toBe(false);
    expect(
      curatedJobSchema.safeParse({
        ...VALID,
        companyName: "Harbourline 0112345678",
      }).success,
    ).toBe(false);
    expect(
      curatedJobSchema.safeParse({
        ...VALID,
        description: `${VALID.description} +94771234567`,
      }).success,
    ).toBe(false);
  });

  it("needs a source, an https link and a real category and district", () => {
    expect(
      curatedJobSchema.safeParse({
        ...VALID,
        sourceUrl: "http://example.com/x",
      }).success,
    ).toBe(false);
    expect(
      curatedJobSchema.safeParse({ ...VALID, sourceName: "" }).success,
    ).toBe(false);
    expect(
      curatedJobSchema.safeParse({ ...VALID, category: "nope" }).success,
    ).toBe(false);
    expect(
      curatedJobSchema.safeParse({ ...VALID, district: "Atlantis" }).success,
    ).toBe(false);
  });

  it("rejects a short description and an upside-down salary", () => {
    expect(
      curatedJobSchema.safeParse({ ...VALID, description: "Too short." })
        .success,
    ).toBe(false);
    expect(
      curatedJobSchema.safeParse({
        ...VALID,
        salaryMin: 90000,
        salaryMax: 50000,
      }).success,
    ).toBe(false);
  });
});

describe("isPublicHttpsUrl", () => {
  it("allows public https hosts only", () => {
    expect(isPublicHttpsUrl("https://www.gazette.example.lk/notice/1")).toBe(
      true,
    );
    for (const bad of [
      "http://example.com",
      "https://localhost/x",
      "https://127.0.0.1/x",
      "https://10.0.0.5/x",
      "https://[::1]/x",
      "https://example.com:8443/x",
      "https://user:pw@example.com/x",
      "https://printer.local/x",
      "not a url",
    ])
      expect(isPublicHttpsUrl(bad)).toBe(false);
  });
});

describe("claim and removal requests", () => {
  it("a claim names a business profile or a business email", () => {
    expect(claimRequestSchema.safeParse({}).success).toBe(false);
    expect(
      claimRequestSchema.safeParse({ businessEmail: "hr@example.com" }).success,
    ).toBe(true);
    expect(
      claimRequestSchema.safeParse({ businessProfileId: "cabc" }).success,
    ).toBe(true);
  });

  it("a removal needs a known reason; email is optional", () => {
    expect(removalRequestSchema.safeParse({ reason: "filled" }).success).toBe(
      true,
    );
    expect(
      removalRequestSchema.parse({ reason: "other", contactEmail: "" })
        .contactEmail,
    ).toBeNull();
    expect(removalRequestSchema.safeParse({ reason: "spam" }).success).toBe(
      false,
    );
  });

  it("a removal request is overdue after 24 hours", () => {
    const now = new Date("2026-12-16T12:00:00Z");
    expect(removalOverdue(new Date("2026-12-15T13:00:00Z"), now)).toBe(false);
    expect(removalOverdue(new Date("2026-12-15T11:00:00Z"), now)).toBe(true);
  });
});

describe("source link states", () => {
  it("reads HTTP status codes", () => {
    expect(linkStateFromStatus(200)).toBe("ok");
    expect(linkStateFromStatus(301)).toBe("ok");
    expect(linkStateFromStatus(404)).toBe("dead");
    expect(linkStateFromStatus(410)).toBe("dead");
    for (const s of [403, 405, 429, 500, 503])
      expect(linkStateFromStatus(s)).toBe("unknown");
  });

  it("counts a missing host as dead and a timeout as unknown", () => {
    expect(linkStateFromError({ cause: { code: "ENOTFOUND" } })).toBe("dead");
    expect(
      linkStateFromError(new DOMException("timeout", "TimeoutError")),
    ).toBe("unknown");
  });
});
