import { describe, expect, it } from "vitest";
import {
  directApplyTarget,
  jobApplySchema,
  jobLocationSalarySchema,
  normalizeSlMobile,
  parseJobPosting,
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

  it("requires a destination for overseas jobs; the licence is optional for now", () => {
    const r = parse({ isForeignEmployment: true });
    expect(r.success).toBe(false);
    if (!r.success) {
      const paths = r.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("destinationCountry");
      expect(paths).not.toContain("agencyLicenseNo");
    }
    expect(
      parse({ isForeignEmployment: true, destinationCountry: "AE" }).success,
    ).toBe(true);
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

describe("parseJobPosting", () => {
  const NOW = new Date("2026-12-16T06:00:00Z");
  const ctx = {
    now: NOW,
    inAppApply: false,
    isCategory: (id: string) => ["driver", "sales"].includes(id),
    isDistrict: (d: string) => ["Colombo", "Kandy"].includes(d),
    isBenefit: (b: string) => ["epf-etf", "meals"].includes(b),
  };
  const BASE = {
    title: "Delivery Driver",
    category: "driver",
    employmentType: "FULL_TIME",
    district: "Colombo",
    description:
      "Deliver parcels around Colombo on set routes in a company van. Fuel and maintenance are covered by the company.",
    applyMethods: ["WHATSAPP"],
    applyWhatsapp: "071 234 5678",
  };

  it("accepts a minimal posting and fills defaults", () => {
    const r = parseJobPosting(BASE, ctx);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.closingDate.toISOString()).toBe("2027-01-15T06:00:00.000Z"); // +30 days
    expect(r.data.applyWhatsapp).toBe("94712345678");
    expect(r.data.vacancies).toBe(1);
    expect(r.data.salaryVisible).toBe(false); // no salary given
    expect(r.data.salaryCurrency).toBe("LKR");
  });

  it("reports every problem at once", () => {
    const r = parseJobPosting(
      { ...BASE, category: "x", district: "Atlantis", title: "" },
      ctx,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.issues.map((i) => i.path)).toEqual(
      expect.arrayContaining(["title"]),
    );
  });

  it("checks category, district and benefits against the lists", () => {
    const r = parseJobPosting(
      { ...BASE, category: "x", district: "Atlantis", benefits: ["free-car"] },
      ctx,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.issues.map((i) => i.path).sort()).toEqual([
      "benefits",
      "category",
      "district",
    ]);
  });

  it("rejects phone numbers in the text", () => {
    const r = parseJobPosting(
      { ...BASE, description: `${BASE.description} Call 0771234567.` },
      ctx,
    );
    expect(r.ok).toBe(false);
  });

  it("limits the closing date to the next 60 days", () => {
    expect(
      parseJobPosting({ ...BASE, closingDate: "2026-12-10" }, ctx).ok,
    ).toBe(false);
    expect(
      parseJobPosting({ ...BASE, closingDate: "2027-03-01" }, ctx).ok,
    ).toBe(false);
    expect(
      parseJobPosting({ ...BASE, closingDate: "2027-01-31" }, ctx).ok,
    ).toBe(true);
  });

  it("walk-ins need a future date before closing, and a place", () => {
    expect(parseJobPosting({ ...BASE, isWalkIn: true }, ctx).ok).toBe(false);
    expect(
      parseJobPosting(
        {
          ...BASE,
          isWalkIn: true,
          walkInAt: "2027-01-20T09:00:00+05:30",
          closingDate: "2027-01-10",
          walkInLocation: "Office",
        },
        ctx,
      ).ok,
    ).toBe(false);
    const ok = parseJobPosting(
      {
        ...BASE,
        isWalkIn: true,
        walkInAt: "2026-12-20T09:00:00+05:30",
        walkInLocation: "Head office, Colombo 03",
      },
      ctx,
    );
    expect(ok.ok).toBe(true);
  });

  it("allows in-app apply methods only while in-app apply is on", () => {
    const easy = { ...BASE, applyMethods: ["EASY_APPLY"], applyWhatsapp: null };
    expect(parseJobPosting(easy, ctx).ok).toBe(false);
    expect(parseJobPosting(easy, { ...ctx, inAppApply: true }).ok).toBe(true);
  });

  it("keeps the overseas rules", () => {
    const r = parseJobPosting({ ...BASE, isForeignEmployment: true }, ctx);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.issues.map((i) => i.path)).toEqual(["destinationCountry"]);
  });

  it("district is needed only for on-site and hybrid jobs in Sri Lanka", () => {
    const paths = (input: object) => {
      const r = parseJobPosting({ ...BASE, ...input }, ctx);
      return r.ok ? [] : r.issues.map((i) => i.path);
    };
    expect(paths({ district: "" })).toContain("district");
    expect(paths({ district: null, workMode: "HYBRID" })).toContain("district");
    expect(paths({ district: "", workMode: "REMOTE" })).toEqual([]);
    expect(
      paths({
        district: null,
        isForeignEmployment: true,
        destinationCountry: "AE",
      }),
    ).toEqual([]);
  });

  it("experience and salary are optional", () => {
    const r = parseJobPosting(
      { ...BASE, experienceLevel: "", salaryMin: null, salaryMax: null },
      ctx,
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.experienceLevel).toBeNull();
      expect(r.data.salaryVisible).toBe(false);
    }
  });
});
