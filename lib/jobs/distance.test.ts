import { describe, expect, it } from "vitest";
import {
  formatKm,
  jobDistanceKm,
  locationCookieValue,
  originFromDistrict,
  parseLocationCookie,
} from "./distance";

describe("distance", () => {
  it("is null without an origin, for overseas jobs and in the same district", () => {
    const colombo = originFromDistrict("Colombo");
    expect(jobDistanceKm(null, { district: "Kandy" })).toBeNull();
    expect(
      jobDistanceKm(colombo, { district: "Kandy", isForeignEmployment: true }),
    ).toBeNull();
    expect(jobDistanceKm(colombo, { district: "Colombo" })).toBeNull();
    expect(jobDistanceKm(colombo, { district: "Nowhere" })).toBeNull();
  });

  it("measures between district centres", () => {
    const km = jobDistanceKm(originFromDistrict("Colombo"), {
      district: "Kandy",
    })!;
    expect(km).toBeGreaterThan(80);
    expect(km).toBeLessThan(110);
  });

  it("reads only a rounded position inside Sri Lanka from the cookie", () => {
    expect(parseLocationCookie("6.93,79.86")?.point).toEqual({
      lat: 6.93,
      lng: 79.86,
    });
    expect(parseLocationCookie("51.50,-0.12")).toBeNull();
    expect(parseLocationCookie("6.9312345,79.86")).toBeNull();
    expect(parseLocationCookie("junk")).toBeNull();
    expect(parseLocationCookie(undefined)).toBeNull();
    expect(locationCookieValue({ lat: 6.93123, lng: 79.8612 })).toBe(
      "6.93,79.86",
    );
  });

  it("formats kilometres", () => {
    expect(formatKm(2.34)).toBe("2.3 km");
    expect(formatKm(94.4)).toBe("94 km");
  });
});
