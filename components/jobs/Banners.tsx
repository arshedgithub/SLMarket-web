import { getTranslations } from "next-intl/server";
import { BriefcaseBusiness, MessageCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { WHATSAPP_CHANNEL_URL } from "@/components/layout/WhatsAppFollow";

// The two closing calls to action: follow on WhatsApp, and post a job.
export async function JobsBanners() {
  const t = await getTranslations("jobs.home");
  return (
    <section className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:px-6 md:grid-cols-2">
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-jobs-border bg-jobs-surface p-6">
        <span className="flex size-11 items-center justify-center rounded-xl bg-jobs-success-soft text-jobs-success">
          <MessageCircle aria-hidden className="size-5" />
        </span>
        <h2 className="text-lg font-bold text-jobs-text">{t("whatsappTitle")}</h2>
        <p className="text-sm text-jobs-muted">{t("whatsappBody")}</p>
        <a
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex h-10 items-center rounded-lg border border-jobs-border px-4 text-sm font-semibold text-jobs-text hover:bg-jobs-bg"
        >
          {t("whatsappCta")}
        </a>
      </div>
      <div className="jobs-hero flex flex-col items-start gap-3 rounded-2xl p-6">
        <span className="flex size-11 items-center justify-center rounded-xl bg-white/10">
          <BriefcaseBusiness aria-hidden className="size-5" />
        </span>
        <h2 className="text-lg font-bold">{t("hiringTitle")}</h2>
        <p className="text-sm text-white/80">{t("hiringBody")}</p>
        <Link
          href="/employers"
          className="mt-1 inline-flex h-10 items-center rounded-lg bg-white px-4 text-sm font-semibold text-[#0b2545] hover:bg-white/90"
        >
          {t("hiringCta")}
        </Link>
      </div>
    </section>
  );
}
