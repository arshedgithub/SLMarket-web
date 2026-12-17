import {
  gazettesPath,
  governmentPath,
  overseasPath,
  searchPath,
} from "./routes";

/*
 * The five pillars of the jobs site, defined once. Every chip, badge, tab
 * and section header takes its label, link, icon and colour from here.
 * Labels are keys in messages/{en,si,ta}/jobs.json ("pillars.<id>").
 * Icons are lucide-react names, mapped to components in
 * components/jobs/pillars/icons.ts.
 */

export const PILLAR_IDS = [
  "private",
  "government",
  "overseas",
  "gazettes",
  "walkins",
] as const;

export type PillarId = (typeof PILLAR_IDS)[number];

export type Pillar = {
  id: PillarId;
  labelKey: string;
  href: string; // without the locale prefix
  icon: "Briefcase" | "Landmark" | "Globe" | "FileBadge" | "CalendarClock";
  // Overseas shows a small check on its globe: licensed agencies only.
  checkBadge?: true;
};

export const PILLARS: Readonly<Record<PillarId, Pillar>> = {
  private: {
    id: "private",
    labelKey: "pillars.private",
    href: searchPath({ local: true }),
    icon: "Briefcase",
  },
  government: {
    id: "government",
    labelKey: "pillars.government",
    href: governmentPath(),
    icon: "Landmark",
  },
  overseas: {
    id: "overseas",
    labelKey: "pillars.overseas",
    href: overseasPath(),
    icon: "Globe",
    checkBadge: true,
  },
  gazettes: {
    id: "gazettes",
    labelKey: "pillars.gazettes",
    href: gazettesPath(),
    icon: "FileBadge",
  },
  walkins: {
    id: "walkins",
    labelKey: "pillars.walkins",
    href: searchPath({ walkIn: "week" }),
    icon: "CalendarClock",
  },
};

export const PILLAR_LIST: readonly Pillar[] = PILLAR_IDS.map(
  (id) => PILLARS[id],
);

// ─── Counts ──────────────────────────────────────────────────────────────────

// Totals below this are never shown: "10 live jobs" reads as an empty site.
export const PUBLIC_COUNT_MIN = 100;

export type PillarCount = { total: number; newToday: number };
export type PillarCounts = Record<PillarId, PillarCount>;

export type CountDisplay =
  | { kind: "total"; count: number }
  | { kind: "newToday"; count: number }
  | { kind: "none" };

// The rule for every count next to a pillar: the total once it is at least
// PUBLIC_COUNT_MIN, else "N new today" when there are any, else nothing.
export function pillarCountDisplay(c: PillarCount | undefined): CountDisplay {
  if (!c) return { kind: "none" };
  if (c.total >= PUBLIC_COUNT_MIN) return { kind: "total", count: c.total };
  if (c.newToday > 0) return { kind: "newToday", count: c.newToday };
  return { kind: "none" };
}

// For counts that have no "new today" (the app switcher): shown or not.
export const publicCount = (n: number | null | undefined): number | null =>
  n != null && n >= PUBLIC_COUNT_MIN ? n : null;
