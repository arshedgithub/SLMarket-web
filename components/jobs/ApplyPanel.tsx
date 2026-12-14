import { getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { JobApplyMethod } from "@prisma/client";

type Props = {
  methods: JobApplyMethod[];
  externalUrl: string | null;
  externalDomain: string | null;
  open: boolean;
  signedIn: boolean;
  returnTo: string;
};

const primary =
  "flex h-12 w-full items-center justify-center rounded-xl bg-jobs-primary text-base font-semibold text-jobs-primary-text transition-colors hover:bg-jobs-primary-hover";
const secondary =
  "flex h-12 w-full items-center justify-center rounded-xl border border-jobs-primary-border bg-jobs-surface text-base font-semibold text-jobs-primary hover:bg-jobs-primary-soft";

// Easy apply first, then CV, then the company site as a plain text link.
// The in-app apply steps are the next phase; until then a signed-in user
// sees the options with a note, and a visitor is sent to sign in.
export async function ApplyButtons({ methods, externalUrl, externalDomain, open, signedIn, returnTo }: Props) {
  const t = await getTranslations("jobs.job");
  if (!open) return <p className="text-sm text-jobs-muted">{t("closedNotice")}</p>;
  const inApp = methods.filter((m) => m !== "EXTERNAL");
  const loginHref = `/login?callbackUrl=${encodeURIComponent(returnTo)}`;

  return (
    <div className="space-y-2.5">
      {inApp.map((m, i) => {
        const label = m === "EASY_APPLY" ? t("easyApply") : t("cvApply");
        const cls = i === 0 ? primary : secondary;
        return signedIn ? (
          <button key={m} type="button" disabled aria-describedby="apply-soon" className={`${cls} cursor-not-allowed opacity-70`}>
            {label}
          </button>
        ) : (
          <Link key={m} href={loginHref} className={cls}>{label}</Link>
        );
      })}
      {methods.includes("EXTERNAL") && externalUrl && (
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="flex items-center justify-center gap-1.5 py-2 text-sm font-semibold text-jobs-primary hover:underline"
        >
          {t("external")}
          <ExternalLink aria-hidden className="size-4" />
          <span className="sr-only">{t("externalNote", { domain: externalDomain ?? "" })}</span>
        </a>
      )}
      {inApp.length > 0 && (
        <p id="apply-soon" className="text-center text-xs text-jobs-muted">
          {signedIn ? t("applyingSoon") : t("signInToApply")}
        </p>
      )}
    </div>
  );
}
