import { describe, expect, it } from "vitest";
import {
  directApplyTarget,
  jobApplySchema,
  jobLocationSalarySchema,
  normalizeSlMobile,
} from "./postingSchema";

const parse = (v: object) => jobLocationSalarySchema.safeParse(v);

describe("jobLocationSalarySchema", () => {
  it("accepts a local job with defaults", () => {
    const r = parse({ salaryMin: 40000, salaryMax: 55000 });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.salaryCurrency).toBe("LKR");
      expect(r.data.destinationCountry ?? null).toBeNull();
    }
  });

  it("requires a destination and a licence for overseas jobs", () => {
    const r = parse({ isForeignEmployment: true });
    expect(r.success).toBe(false);
    if (!r.success) {
      const paths = r.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("destinationCountry");
      expect(paths).toContain("agencyLicenseNo");
    }
  });

  it("accepts a complete overseas job and normalises codes", () => {
    const r = parse({
      isForeignEmployment: true,
      agencyLicenseNo: "DEMO-0001",
      destinationCountry: "ae",
      destinationCity: "Dubai",
      salaryCurrency: "aed",
      salaryMin: 2500,
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.destinationCountry).toBe("AE");
      expect(r.data.salaryCurrency).toBe("AED");
    }
  });

  it("rejects Sri Lanka, bad codes and a destination on a local job", () => {
    const base = { isForeignEmployment: true, agencyLicenseNo: "X" };
    expect(parse({ ...base, destinationCountry: "LK" }).success).toBe(false);
    expect(parse({ ...base, destinationCountry: "UAE" }).success).toBe(false);
    expect(parse({ salaryCurrency: "RS" }).success).toBe(false);
    expect(parse({ destinationCountry: "AE" }).success).toBe(false);
  });

  it("rejects a minimum above the maximum", () => {
    expect(parse({ salaryMin: 90000, salaryMax: 50000 }).success).toBe(false);
  });
});

describe("jobApplySchema", () => {
  it("normalises Sri Lankan mobiles", () => {
    expect(normalizeSlMobile("071 234 5678")).toBe("94712345678");
    expect(normalizeSlMobile("+94 71-234-5678")).toBe("94712345678");
    expect(normalizeSlMobile("94712345678")).toBe("94712345678");
    expect(normalizeSlMobile("011 234 5678")).toBeNull();
    expect(normalizeSlMobile("0712")).toBeNull();
  });

  it("requires the contact for each direct method", () => {
    const r = jobApplySchema.safeParse({
      applyMethods: ["WHATSAPP", "EMAIL", "EXTERNAL"],
    });
    expect(r.success).toBe(false);
    const paths = r.error?.issues.map((i) => i.path[0]);
    expect(paths).toEqual(
      expect.arrayContaining(["applyWhatsapp", "applyEmail", "externalUrl"]),
    );
  });

  it("rejects a contact for a method that is not chosen", () => {
    const r = jobApplySchema.safeParse({
      applyMethods: ["EASY_APPLY"],
      applyEmail: "jobs@example.com",
    });
    expect(r.success).toBe(false);
  });

  it("accepts and cleans a full set", () => {
    const r = jobApplySchema.parse({
      applyMethods: ["EASY_APPLY", "WHATSAPP", "EMAIL", "EXTERNAL", "EMAIL"],
      applyWhatsapp: "0712345678",
      applyEmail: " Jobs@Example.com ",
      externalUrl: "https://example.com/careers/1",
    });
    expect(r.applyMethods).toEqual([
      "EASY_APPLY",
      "WHATSAPP",
      "EMAIL",
      "EXTERNAL",
    ]);
    expect(r.applyWhatsapp).toBe("94712345678");
    expect(r.applyEmail).toBe("jobs@example.com");
    expect(r.externalDomain).toBe("example.com");
  });

  it("rejects http links and an empty method list", () => {
    expect(
      jobApplySchema.safeParse({
        applyMethods: ["EXTERNAL"],
        externalUrl: "http://example.com",
      }).success,
    ).toBe(false);
    expect(jobApplySchema.safeParse({ applyMethods: [] }).success).toBe(false);
  });
});

describe("directApplyTarget", () => {
  const job = {
    title: "Cook & Helper",
    applyWhatsapp: "94712345678",
    applyEmail: "jobs@example.com",
  };
  it("builds a wa.me link with the job named", () => {
    const url = directApplyTarget(
      "whatsapp",
      job,
      "https://jobs.slmarket.lk/en/job/x",
    )!;
    expect(url.startsWith("https://wa.me/94712345678?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toContain(
      '"Cook & Helper"',
    );
  });
  it("builds a mailto link", () => {
    const url = directApplyTarget("email", job, "u")!;
    expect(
      url.startsWith(
        "mailto:jobs@example.com?subject=Application%3A%20Cook%20%26%20Helper",
      ),
    ).toBe(true);
  });
  it("returns null when the job has no such contact", () => {
    expect(
      directApplyTarget("whatsapp", { ...job, applyWhatsapp: null }, "u"),
    ).toBeNull();
  });
});
