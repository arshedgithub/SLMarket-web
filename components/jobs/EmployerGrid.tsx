import { getTranslations } from "next-intl/server";
import { BadgeCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { searchPath } from "@/lib/jobs/routes";
import { EmployerMark } from "./EmployerMark";

export type EmployerTile = {
  name: string;
  slug: string;
  logoUrl: string | null;
  isVerified: boolean;
  jobCount: number;
};

export async function EmployerGrid({ employers }: { employers: EmployerTile[] }) {
  const t = await getTranslations("jobs");
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {employers.map((e) => (
        <li key={e.slug}>
          <Link
            href={searchPath({ q: e.name })}
            className="flex items-center gap-3 rounded-2xl border border-jobs-border bg-jobs-surface p-4 transition-colors hover:border-jobs-primary-border"
          >
            <EmployerMark name={e.name} logoUrl={e.logoUrl} size={44} />
            <span className="min-w-0">
              <span className="flex items-center gap-1 truncate text-sm font-semibold text-jobs-text">
                <span className="truncate">{e.name}</span>
                {e.isVerified && (
                  <BadgeCheck aria-label={t("card.verified")} className="size-4 shrink-0 text-jobs-primary" />
                )}
              </span>
              <span className="text-xs text-jobs-muted">
                {t("home.openJobs", { count: e.jobCount })}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
