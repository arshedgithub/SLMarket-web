import { describe, expect, it } from "vitest";
import { needsReview, parseAdPayload, type AdPayload } from "./adPayload";
import { listingToDraft } from "./editDraft";

const valid: AdPayload = {
  categoryId: "vehicles",
  subcategoryId: "cars",
  title: "Toyota Aqua 2016 G grade",
  description: "One owner, full service record, new tyres.",
  attributes: {
    condition: "Used",
    brand: "Toyota",
    model: "Aqua",
    year: 2016,
    mileage: 98000,
    fuelType: "Hybrid",
    transmission: "Automatic",
  },
  images: ["/a.webp"],
  pricingType: "fixed",
  price: "299000",
  negotiable: true,
  city: "Colombo",
  district: "Colombo",
};

describe("photo limits per category", () => {
  // Closed categories are checked as an edit of an ad already there.
  const withImages = (categoryId: string, subcategoryId: string, n: number) =>
    parseAdPayload(
      {
        ...valid,
        categoryId,
        subcategoryId,
        attributes: {},
        images: Array.from({ length: n }, (_, i) => `/p${i}.webp`),
      },
      { keepCategoryId: categoryId },
    );

  it("jobs and education: optional, at most 1", () => {
    for (const [cat, sub] of [
      ["jobs", "full-time"],
      ["education", "tuition-classes"],
    ]) {
      const jobAttrs = { employmentType: "Full-time", workMode: "On-site" };
      const run = (n: number) =>
        cat === "jobs"
          ? parseAdPayload(
              {
                ...valid,
                categoryId: cat,
                subcategoryId: sub,
                attributes: jobAttrs,
                images: Array.from({ length: n }, (_, i) => `/p${i}.webp`),
              },
              { keepCategoryId: cat },
            )
          : withImages(cat, sub, n);
      expect(run(0).ok).toBe(true);
      expect(run(1).ok).toBe(true);
      const two = run(2);
      expect(two.ok).toBe(false);
      if (!two.ok) expect(two.errors.images).toMatch(/Only 1 photo/);
    }
  });

  it("services: exactly 1", () => {
    // Required service details aside, only the photo count fails.
    const photoErrors = (n: number) => {
      const r = withImages("services", "cleaning", n);
      return r.ok ? [] : Object.keys(r.errors).filter((k) => k === "images");
    };
    expect(photoErrors(0)).toEqual(["images"]);
    expect(photoErrors(1)).toEqual([]);
    expect(photoErrors(2)).toEqual(["images"]);
  });

  it("other categories: 1 to 5", () => {
    const run = (n: number) =>
      parseAdPayload({
        ...valid,
        images: Array.from({ length: n }, (_, i) => `/p${i}.webp`),
      });
    expect(run(0).ok).toBe(false);
    expect(run(5).ok).toBe(true);
    const six = run(6);
    expect(six.ok).toBe(false);
    if (!six.ok) expect(six.errors.images).toMatch(/Up to 5 photos/);
  });
});

describe("parseAdPayload", () => {
  it("maps a valid payload to listing columns", () => {
    const r = parseAdPayload(valid);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.fields).toMatchObject({
      title: "Toyota Aqua 2016 G grade",
      pricingType: "FIXED",
      price: 299000,
      negotiable: true,
      promotionType: "NONE",
      locationType: "SINGLE",
      showContactPhone: true,
      allowWhatsapp: true,
    });
  });

  it("reports each problem by field", () => {
    const r = parseAdPayload({
      ...valid,
      categoryId: "nope",
      title: "Short",
      images: [],
      city: "",
      price: "0",
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual([
      "category",
      "city",
      "images",
      "price",
      "title",
    ]);
  });

  it("accepts only the open categories for new ads", () => {
    const r = parseAdPayload({
      ...valid,
      categoryId: "electronics",
      subcategoryId: "computers",
      attributes: {},
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.category).toMatch(/opens soon/);
    // An ad already in a closed category can still be edited.
    const edit = parseAdPayload(
      {
        ...valid,
        categoryId: "electronics",
        subcategoryId: "computers",
        attributes: { condition: "Used", deviceType: "Laptop" },
      },
      { keepCategoryId: "electronics" },
    );
    expect(edit.ok).toBe(true);
  });

  it("sends new job ads to the jobs site while it is on", () => {
    const job = {
      ...valid,
      categoryId: "jobs",
      subcategoryId: "full-time",
      attributes: { employmentType: "Full-time", workMode: "On-site" },
    };
    expect(parseAdPayload(job).ok).toBe(true);
    const r = parseAdPayload(job, { jobsSiteOn: true });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.category).toMatch(/SLMarket Jobs/);
  });

  it("checks the subcategory's own details", () => {
    // A car needs its mileage; an auto part needs no fuel or mileage.
    const noMileage = { ...(valid.attributes as Record<string, unknown>) };
    delete noMileage.mileage;
    const car = parseAdPayload({ ...valid, attributes: noMileage });
    expect(car.ok).toBe(false);
    if (!car.ok) expect(Object.keys(car.errors)).toEqual(["attr.mileage"]);

    const part = parseAdPayload({
      ...valid,
      subcategoryId: "auto-parts",
      attributes: { partType: "Batteries", condition: "Brand new" },
    });
    expect(part.ok).toBe(true);

    const wrongOption = parseAdPayload({
      ...valid,
      attributes: { ...valid.attributes, fuelType: "Steam" },
    });
    expect(wrongOption.ok).toBe(false);
  });

  it("rejects a subcategory from another category and odd details", () => {
    const r = parseAdPayload({ ...valid, subcategoryId: "land-sale" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.subcategory).toBeDefined();
    const bad = parseAdPayload({
      ...valid,
      attributes: { ...valid.attributes, nested: { a: 1 } } as never,
    });
    expect(bad.ok).toBe(false);
  });

  it("drops the price for free and contact-for-price ads", () => {
    for (const pricingType of ["free", "contact"] as const) {
      const r = parseAdPayload({ ...valid, pricingType, price: "" });
      expect(r.ok && r.fields.price).toBeNull();
    }
  });
});

describe("needsReview", () => {
  const before = parseAdPayload(valid);
  if (!before.ok) throw new Error("fixture");

  it("is false for price and contact changes", () => {
    const after = parseAdPayload({
      ...valid,
      price: "279000",
      whatsapp: false,
    });
    expect(after.ok && needsReview(before.fields, after.fields)).toBe(false);
  });

  it("is true when the ad itself changes", () => {
    for (const change of [
      { title: "Toyota Aqua 2017 S grade" },
      { images: ["/b.webp"] },
      {
        subcategoryId: "rentals",
        attributes: {
          vehicleType: "Car",
          driver: "Self drive",
          priceUnit: "Per day",
        },
      },
    ]) {
      const after = parseAdPayload({ ...valid, ...change });
      expect(after.ok && needsReview(before.fields, after.fields)).toBe(true);
    }
  });
});

describe("listingToDraft (editing)", () => {
  const listing = {
    title: "Dell XPS 13 Laptop",
    description: "Lightly used, excellent condition, with charger.",
    categoryId: "electronics",
    subcategoryId: "computers",
    attributes: {
      highlights: ["i7"],
      condition: "Used",
      deviceType: "Laptop",
      brand: "Dell",
    },
    images: ["/a.webp", "/b.webp"],
    videoUrl: null,
    pricingType: "STARTING_FROM" as const,
    price: 299000 as unknown as never,
    negotiable: true,
    promotionType: "COUPON" as const,
    promotionDetail: "10% off",
    locationType: "SINGLE" as const,
    district: "Colombo",
    city: "Colombo",
    area: null,
    deliveryAvailable: true,
    islandwideDelivery: false,
    businessProfileId: "biz1",
    contactPhone: null,
    showContactPhone: true,
    allowWhatsapp: false,
  };

  it("fills the flow's draft from the listing", () => {
    const d = listingToDraft(listing);
    expect(d).toMatchObject({
      pricingType: "startingFrom",
      price: "299000",
      promotionType: "coupon",
      locationType: "single",
      sellerMode: "shop",
      shopId: "biz1",
      whatsapp: false,
      policyAccepted: true,
    });
    expect(d.attributes).toEqual({
      condition: "Used",
      deviceType: "Laptop",
      brand: "Dell",
    }); // highlights kept out
  });

  it("round-trips through the payload check unchanged", () => {
    // An ad in a category that is not open yet, being edited.
    const r = parseAdPayload(listingToDraft(listing) as unknown as AdPayload, {
      keepCategoryId: "electronics",
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.fields).toMatchObject({
      pricingType: "STARTING_FROM",
      price: 299000,
      promotionType: "COUPON",
      promotionDetail: "10% off",
      allowWhatsapp: false,
      images: ["/a.webp", "/b.webp"],
    });
  });
});
