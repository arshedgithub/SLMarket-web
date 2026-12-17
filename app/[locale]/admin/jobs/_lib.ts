import { getTranslations } from "next-intl/server";
import { DISTRICT_CENTRES } from "@/lib/business/directory/geo";
import { JOB_CATEGORIES } from "@/lib/jobs/taxonomy";

export const DISTRICTS = Object.keys(DISTRICT_CENTRES).sort();

export async function categoryOptions() {
  const t = await getTranslations("jobs");
  return JOB_CATEGORIES.map((c) => ({ value: c.id, label: t(c.labelKey) }));
}

export const fmtDate = (d: Date | null) =>
  d
    ? d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Colombo",
      })
    : "";

export function hoursAgo(d: Date, now = new Date()) {
  const h = Math.floor((now.getTime() - d.getTime()) / 3_600_000);
  return h < 1 ? "under 1 hour" : h === 1 ? "1 hour" : `${h} hours`;
}
