import {
  DISTRICT_CENTRES,
  haversineKm,
  type LatLng,
} from "@/lib/business/directory/geo";

/*
 * "12 km" on a job card. Only ever shown when the visitor chose where they
 * are: a district in the search, or "Use my location" (which stores a
 * rounded position in a cookie). Jobs are placed at their district's
 * centre, so the distance is approximate and never shown below 1 km.
 */

export const LOCATION_COOKIE = "jobs_near";

export type Origin = { point: LatLng; district?: string };

export function originFromDistrict(
  district: string | null | undefined,
): Origin | null {
  if (!district) return null;
  const point = DISTRICT_CENTRES[district];
  return point ? { point, district } : null;
}

// Cookie value "6.93,79.86". Two decimals (about 1 km) is all that is kept.
export function parseLocationCookie(
  value: string | null | undefined,
): Origin | null {
  const m = /^(-?\d{1,2}(?:\.\d{1,2})?),(-?\d{1,3}(?:\.\d{1,2})?)$/.exec(
    value?.trim() ?? "",
  );
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  // Sri Lanka and a margin around it; anything else is ignored.
  if (lat < 5 || lat > 10.5 || lng < 79 || lng > 82.5) return null;
  return { point: { lat, lng } };
}

export const locationCookieValue = (p: LatLng) =>
  `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`;

// Kilometres from the origin to the job's district centre, or null when it
// would mean nothing (same district as the chosen one, overseas, unknown).
export function jobDistanceKm(
  origin: Origin | null,
  job: { district: string | null; isForeignEmployment?: boolean },
): number | null {
  if (!origin || job.isForeignEmployment || !job.district) return null;
  if (origin.district && origin.district === job.district) return null;
  const centre = DISTRICT_CENTRES[job.district];
  if (!centre) return null;
  const km = haversineKm(origin.point, centre);
  return km < 1 ? null : km;
}

// "4.6 km" under 10 km, then whole kilometres ("94 km").
export const formatKm = (km: number) =>
  km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
