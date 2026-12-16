import { cookies } from "next/headers";
import { districtFromSlug } from "@/lib/business/directory/geo";
import {
  LOCATION_COOKIE,
  originFromDistrict,
  parseLocationCookie,
  type Origin,
} from "./distance";

// Where distances are measured from: the district the visitor searched in,
// else the position they shared with "Use my location". Never guessed.
export async function visitorOrigin(
  locationSlug?: string | null,
): Promise<Origin | null> {
  const district = locationSlug ? districtFromSlug(locationSlug) : null;
  if (district) return originFromDistrict(district);
  const jar = await cookies();
  return parseLocationCookie(jar.get(LOCATION_COOKIE)?.value);
}
