import { describe, expect, it } from "vitest";
import { STEPS, STEP_FIELDS, emptyPostJob, fromJob, toPayload } from "./value";
import { parseJobPosting } from "@/lib/jobs/postingSchema";

const ctx = {
  now: new Date("2026-12-16T06:00:00Z"),
  inAppApply: false,
  isCategory: () => true,
  isDistrict: () => true,
  isBenefit: () => true,
};

describe("post-a-job form value", () => {
  it("a filled form becomes a payload the server accepts", () => {
    const v = {
      ...emptyPostJob(),
      title: "Delivery Driver",
      category: "driver",
      district: "Colombo",
      description:
        "Deliver parcels around Colombo on set routes in a company van. Fuel and servicing are paid by us.",
      applyWhatsapp: "071 234 5678",
      salaryMin: "60,000",
      responsibilities: "Deliver parcels\n\n  Collect payments ",
      skills: "driving, customer service, ",
      closingDate: "2027-01-10",
    };
    const p = toPayload(v);
    expect(p.salaryMin).toBe(60000);
    expect(p.responsibilities).toEqual(["Deliver parcels", "Collect payments"]);
    expect(p.skills).toEqual(["driving", "customer service"]);
    expect(p.closingDate).toBe("2027-01-10T23:59:59+05:30");
    expect(p.applyEmail).toBeNull();
    expect(parseJobPosting(p, ctx).ok).toBe(true);
  });

  it("drops overseas fields for a local job and contacts for unchosen methods", () => {
    const p = toPayload({
      ...emptyPostJob(),
      destinationCountry: "AE",
      applyEmail: "x@example.com",
    });
    expect(p.destinationCountry).toBeNull();
    expect(p.applyEmail).toBeNull();
  });

  it("round-trips a saved job, showing the WhatsApp number in local form", () => {
    const v = fromJob({
      businessProfileId: null,
      title: "Cook",
      category: "hotel-restaurant",
      employmentType: "FULL_TIME",
      workMode: "ONSITE",
      experienceLevel: "NONE",
      vacancies: 2,
      district: "Galle",
      city: null,
      isForeignEmployment: false,
      destinationCountry: null,
      destinationCity: null,
      agencyLicenseNo: null,
      salaryMin: 50000,
      salaryMax: null,
      salaryCurrency: "LKR",
      salaryPeriod: "MONTH",
      salaryVisible: true,
      benefits: ["meals"],
      description: "x",
      responsibilities: ["a", "b"],
      requirements: [],
      skills: ["cooking"],
      education: null,
      shiftDetails: null,
      applyMethods: ["WHATSAPP"],
      applyWhatsapp: "94712345678",
      applyEmail: null,
      externalUrl: null,
      closingDate: new Date("2027-01-10T18:29:59Z"), // 23:59:59 in Colombo
      isWalkIn: true,
      walkInAt: new Date("2026-12-20T03:30:00Z"), // 09:00 in Colombo
      walkInLocation: "Office",
      isUrgent: false,
    });
    expect(v.applyWhatsapp).toBe("0712345678");
    expect(v.closingDate).toBe("2027-01-10");
    expect(v.walkInAt).toBe("2026-12-20T09:00");
    expect(v.responsibilities).toBe("a\nb");
    expect(toPayload(v).walkInAt).toBe("2026-12-20T09:00:00+05:30");
  });

  it("every step except review owns fields, and no field is on two steps", () => {
    const all = STEPS.flatMap((s) => STEP_FIELDS[s]);
    expect(new Set(all).size).toBe(all.length);
    for (const k of Object.keys(toPayload(emptyPostJob())))
      expect(all).toContain(k);
  });
});
