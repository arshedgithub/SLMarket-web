import type { GovItemType } from "@prisma/client";
import { closingState, type ClosingState } from "./format";

/*
 * What the compact government and overseas rows say, decided here so the
 * wording rules are tested once.
 */

// ─── Government ──────────────────────────────────────────────────────────────

export type GovRowDate =
  | { kind: "closes"; date: Date } // "Closes 31 Dec"
  | { kind: "closesSoon"; date: Date } // amber "Closes 31 Dec" within 3 days
  | { kind: "published"; date: Date } // results and notices: "Published 2 Dec"
  | null;

export function govRowDate(
  item: { applicationClosesAt: Date | null; gazetteDate: Date | null },
  now: Date = new Date(),
): GovRowDate {
  const c: ClosingState = closingState(item.applicationClosesAt, now);
  if (item.applicationClosesAt && c.kind === "soon")
    return { kind: "closesSoon", date: item.applicationClosesAt };
  if (item.applicationClosesAt && c.kind === "open")
    return { kind: "closes", date: item.applicationClosesAt };
  if (item.gazetteDate) return { kind: "published", date: item.gazetteDate };
  return null;
}

// Message keys for the small type label (jobs.gov.type.*).
export const GOV_TYPE_LABEL: Record<GovItemType, string> = {
  VACANCY: "vacancy",
  EXAM: "exam",
  SELECTION_RESULT: "result",
  NOTICE: "notice",
};

// ─── Overseas ────────────────────────────────────────────────────────────────

// The destination country's name in the page language, from its ISO code.
export function countryName(
  code: string | null | undefined,
  locale: string,
): string | null {
  const c = code?.trim().toUpperCase();
  if (!c || !/^[A-Z]{2}$/.test(c)) return null;
  try {
    const name = new Intl.DisplayNames(
      [locale === "en" ? "en-GB" : locale, "en"],
      {
        type: "region",
      },
    ).of(c);
    return name && name !== c ? name : c;
  } catch {
    return c;
  }
}

// "Warehouse Supervisor · United Arab Emirates": title, then where. The
// city is shown with the country when given ("Dubai, United Arab Emirates").
export function overseasRowText(
  job: {
    title: string;
    destinationCountry: string | null;
    destinationCity: string | null;
  },
  locale: string,
): { title: string; destination: string | null; line: string } {
  const country = countryName(job.destinationCountry, locale);
  const city = job.destinationCity?.trim() || null;
  const destination = country ? (city ? `${city}, ${country}` : country) : city;
  return {
    title: job.title,
    destination,
    line: destination ? `${job.title} · ${destination}` : job.title,
  };
}
