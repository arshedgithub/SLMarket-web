import { describe, expect, it } from "vitest";
import { jobPostingJsonLd, jsonLdText, type JsonLdJob } from "./jsonLd";

const JOB: JsonLdJob = {
  title: "Accounts Executive",
  description: "Keeps the books.",
  publishedAt: new Date("2026-12-10T00:00:00Z"),
  closingDate: new Date("2027-01-10T00:00:00Z"),
  employmentType: "CONTRACT",
  workMode: "ONSITE",
  district: "Colombo",
  city: "Colombo 03",
  isForeignEmployment: false,
  destinationCountry: null,
  destinationCity: null,
  salaryMin: 60000,
  salaryMax: 80000,
  salaryCurrency: "LKR",
  salaryPeriod: "MONTH",
  salaryVisible: true,
  applyMethods: ["EASY_APPLY", "EXTERNAL"],
  sourceType: "EMPLOYER",
  companyName: null,
  business: {
    name: "Harbourline Trading",
    logoUrl: "https://cdn.example.com/logo.png",
  },
};

describe("jobPostingJsonLd", () => {
  it("maps the basics", () => {
    const ld = jobPostingJsonLd(JOB, "https://jobs.example/en/job/x", {
      inAppApply: true,
    });
    expect(ld.employmentType).toBe("CONTRACTOR");
    expect(ld.jobLocation.address).toMatchObject({
      addressRegion: "Colombo",
      addressCountry: "LK",
    });
    expect(ld.baseSalary?.value).toMatchObject({
      minValue: 60000,
      maxValue: 80000,
      unitText: "MONTH",
    });
    expect(ld.hiringOrganization).toMatchObject({
      name: "Harbourline Trading",
      logo: "https://cdn.example.com/logo.png",
    });
    expect(ld.directApply).toBe(true);
  });

  it("directApply is false while in-app apply is off", () => {
    expect(jobPostingJsonLd(JOB, "u", { inAppApply: false }).directApply).toBe(
      false,
    );
  });

  it("curated listings: company name, no logo, never directApply", () => {
    const ld = jobPostingJsonLd(
      {
        ...JOB,
        sourceType: "CURATED",
        business: null,
        companyName: "Seaview Hotels",
        applyMethods: ["EXTERNAL"],
      },
      "u",
      { inAppApply: true },
    );
    expect(ld.hiringOrganization).toEqual({
      "@type": "Organization",
      name: "Seaview Hotels",
    });
    expect(ld.directApply).toBe(false);
  });

  it("hides a hidden salary and places overseas jobs abroad", () => {
    const ld = jobPostingJsonLd(
      {
        ...JOB,
        salaryVisible: false,
        isForeignEmployment: true,
        destinationCountry: "AE",
        destinationCity: "Dubai",
      },
      "u",
      { inAppApply: false },
    );
    expect(ld.baseSalary).toBeUndefined();
    expect(ld.jobLocation.address).toMatchObject({
      addressLocality: "Dubai",
      addressCountry: "AE",
    });
  });

  it("escapes < so a title cannot close the script tag", () => {
    expect(jsonLdText({ t: "</script><x>" })).not.toContain("</script>");
  });
});
