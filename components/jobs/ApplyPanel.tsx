import { getLocale, getTranslations } from "next-intl/server";
import {
  Bell,
  Bookmark,
  ExternalLink,
  Mail,
  MessageCircle,
  UserRoundCheck,
} from "lucide-react";
import { inAppApplyEnabled } from "@/lib/flags";
import { Link } from "@/i18n/navigation";
import type { JobApplyMethod } from "@prisma/client";

type Props = {
  jobId: string;
  methods: JobApplyMethod[];
  externalUrl: string | null;
  externalDomain: string | null;
  open: boolean;
  signedIn: boolean;
  returnTo: string;
};

const primary =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-jobs-primary text-base font-semibold text-jobs-primary-text transition-colors hover:bg-jobs-primary-hover";
const secondary =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-jobs-primary-border bg-jobs-surface text-base font-semibold text-jobs-primary hover:bg-jobs-primary-soft";

/*
 * How to apply, in this order:
 *   1. In the app (Easy apply, Apply with CV), only while
 *      JOBS_IN_APP_APPLY_ENABLED is on. Needs an account: a visitor gets
 *      "Sign in to apply". While it is off these methods are not shown at
 *      all (never a disabled button).
 *   2. Straight to the employer, no account needed: WhatsApp, email, or the
 *      company's own site. WhatsApp and email go through /api/jobs/apply,
 *      which redirects, so the employer's number and address are never in
 *      this page's HTML.
 * A visitor also sees why a profile is worth it. There is no guest
 * application and no guest CV upload.
 */
export async function ApplyButtons({
  jobId,
  methods,
  externalUrl,
  externalDomain,
  open,
  signedIn,
  returnTo,
}: Props) {
  const t = await getTranslations("jobs.job");
  const locale = await getLocale();
  if (!open)
    return <p className="text-sm text-jobs-muted">{t("closedNotice")}</p>;

  const inApp = inAppApplyEnabled()
    ? methods.filter((m) => m === "EASY_APPLY" || m === "CV_APPLY")
    : [];
  const direct: {
    key: string;
    href: string;
    label: string;
    icon: typeof Mail;
    external: boolean;
  }[] = [];
  if (methods.includes("WHATSAPP"))
    direct.push({
      key: "wa",
      href: `/api/jobs/apply/${jobId}?via=whatsapp&lang=${locale}`,
      label: t("applyOnWhatsapp"),
      icon: MessageCircle,
      external: true,
    });
  if (methods.includes("EMAIL"))
    direct.push({
      key: "email",
      href: `/api/jobs/apply/${jobId}?via=email&lang=${locale}`,
      label: t("applyByEmail"),
      icon: Mail,
      external: false,
    });
  if (methods.includes("EXTERNAL") && externalUrl)
    direct.push({
      key: "site",
      href: externalUrl,
      label: t("external"),
      icon: ExternalLink,
      external: true,
    });

  const loginHref = `/login?callbackUrl=${encodeURIComponent(returnTo)}`;
  const registerHref = `/register?callbackUrl=${encodeURIComponent(returnTo)}`;
  // The very first button on the panel is the filled one.
  let first = true;
  const cls = () => {
    const c = first ? primary : secondary;
    first = false;
    return c;
  };

  return (
    <div className="space-y-2.5">
      {inApp.length > 0 &&
        (signedIn ? (
          // The in-app apply steps (Phase 5) plug in here.
          inApp.map((m) => (
            <Link
              key={m}
              href={`${returnTo}/apply?method=${m === "EASY_APPLY" ? "easy" : "cv"}`}
              className={cls()}
            >
              {m === "EASY_APPLY" ? t("easyApply") : t("cvApply")}
            </Link>
          ))
        ) : (
          <Link href={loginHref} className={cls()}>
            {t("signInApply")}
          </Link>
        ))}

      {inApp.length === 0 && direct.length === 0 && (
        <p className="text-sm text-jobs-body">{t("noApplyOnline")}</p>
      )}

      {direct.length > 0 && inApp.length > 0 && (
        <p className="pt-1 text-center text-xs font-medium text-jobs-muted">
          {t("orContactDirectly")}
        </p>
      )}
      {direct.map(({ key, href, label, icon: Icon, external }) => (
        <a
          key={key}
          href={href}
          rel="nofollow noopener noreferrer"
          target={external ? "_blank" : undefined}
          className={cls()}
        >
          <Icon aria-hidden className="size-5" />
          {label}
          {key === "site" && externalDomain && (
            <span className="sr-only">
              {t("externalNote", { domain: externalDomain })}
            </span>
          )}
        </a>
      ))}
      {direct.length > 0 && (
        <p className="text-center text-xs text-jobs-muted">
          {t("noAccountNeeded")}
        </p>
      )}

      {!signedIn && (
        <div className="mt-3 rounded-xl border border-jobs-primary-border bg-jobs-primary-soft p-4">
          <p className="font-semibold text-jobs-text">
            {t("profileNudge.title")}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-jobs-body">
            {(
              [
                [Bookmark, "save"],
                [Bell, "alerts"],
                [UserRoundCheck, "details"],
              ] as const
            ).map(([Icon, k]) => (
              <li key={k} className="flex items-start gap-2">
                <Icon
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-jobs-primary"
                />
                {t(`profileNudge.${k}`)}
              </li>
            ))}
          </ul>
          <Link
            href={registerHref}
            className={`${secondary} mt-3 h-11 text-sm`}
          >
            {t("profileNudge.cta")}
          </Link>
        </div>
      )}
    </div>
  );
}
