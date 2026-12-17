"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronLeft, Loader2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { employerJobsPath } from "@/lib/jobs/routes";
import {
  STEP_FIELDS,
  STEPS,
  toPayload,
  type PostJobValue,
  type Step,
} from "./value";

/*
 * Post or edit a job: six short steps, built for phones first (one column,
 * big targets, Back/Next in a bar at the bottom). Nothing is saved until
 * the last step; the server validates everything (lib/jobs/postingSchema)
 * and any problem sends the employer back to the step that holds it, with
 * the field marked.
 */

type Option = { value: string; label: string };

const input =
  "mt-1 block w-full rounded-xl border border-jobs-border bg-jobs-surface px-3 py-3 text-base text-jobs-text focus:border-jobs-primary focus:outline-none focus:ring-2 focus:ring-jobs-primary-border";
const labelCls = "block text-sm font-medium text-jobs-text";
const helpCls = "mt-1 block text-xs font-normal text-jobs-muted";
const checkRow =
  "flex min-h-11 items-center gap-3 rounded-xl border border-jobs-border px-3 text-jobs-text";

// Common destinations for Sri Lankan foreign employment; names from the
// browser in the visitor's language.
const COUNTRIES = [
  "AE",
  "SA",
  "QA",
  "KW",
  "OM",
  "BH",
  "MV",
  "JO",
  "IL",
  "CY",
  "RO",
  "IT",
  "JP",
  "KR",
  "MY",
  "SG",
  "AU",
  "NZ",
  "CA",
  "GB",
];
const CURRENCIES = [
  "LKR",
  "AED",
  "SAR",
  "QAR",
  "KWD",
  "OMR",
  "BHD",
  "USD",
  "EUR",
  "JPY",
  "KRW",
  "MYR",
  "SGD",
  "AUD",
  "CAD",
  "GBP",
];

export function PostJobForm({
  jobId,
  initial,
  businesses,
  categories,
  districts,
  benefits,
  inAppApply,
  locale,
}: {
  jobId?: string;
  initial: PostJobValue;
  businesses: { id: string; name: string; isVerified: boolean }[];
  categories: Option[];
  districts: string[];
  benefits: Option[];
  inAppApply: boolean;
  locale: string;
}) {
  const t = useTranslations("jobs");
  const tp = useTranslations("jobs.post");
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [step, setStep] = useState<Step>("job");
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const set = <K extends keyof PostJobValue>(k: K, value: PostJobValue[K]) =>
    setV((s) => ({ ...s, [k]: value }));
  const index = STEPS.indexOf(step);
  const districtOptional = v.workMode === "REMOTE" || v.isForeignEmployment;
  const countryName = useMemo(() => {
    try {
      const dn = new Intl.DisplayNames([locale], { type: "region" });
      return (c: string) => dn.of(c) ?? c;
    } catch {
      return (c: string) => c;
    }
  }, [locale]);

  const err = (field: string) =>
    issues[field] ? (
      <span
        role="alert"
        className="mt-1 block text-sm font-medium text-jobs-danger"
      >
        {issues[field]}
      </span>
    ) : null;

  async function submit() {
    setSaving(true);
    setIssues({});
    setNotice(null);
    const res = await fetch(
      jobId ? `/api/jobs/postings/${jobId}` : "/api/jobs/postings",
      {
        method: jobId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(v)),
      },
    ).catch(() => null);
    setSaving(false);
    const data = (await res?.json().catch(() => null)) as {
      status?: string;
      message?: string;
      issues?: { path: string; message: string }[];
    } | null;
    if (res?.ok) {
      const pending = data?.status === "PENDING_REVIEW";
      const key = jobId
        ? pending
          ? "savedPending"
          : "saved"
        : pending
          ? "pending"
          : "live";
      router.push(`${employerJobsPath()}?done=${key}`);
      router.refresh();
      return;
    }
    if (data?.issues?.length) {
      const map: Record<string, string> = {};
      for (const i of data.issues) map[i.path.split(".")[0]] ??= i.message;
      setIssues(map);
      // Go back to the first step with a problem.
      const first = STEPS.find((s) => STEP_FIELDS[s].some((f) => map[f]));
      if (first) setStep(first);
    }
    setNotice(data?.message ?? tp("fixErrors"));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (step === "review") void submit();
    else setStep(STEPS[index + 1]);
  }

  const methodBox = (
    m: PostJobValue["applyMethods"][number],
    label: string,
  ) => (
    <label className={checkRow}>
      <input
        type="checkbox"
        className="size-5 accent-[var(--jobs-primary)]"
        checked={v.applyMethods.includes(m)}
        onChange={(e) =>
          set(
            "applyMethods",
            e.target.checked
              ? [...v.applyMethods, m]
              : v.applyMethods.filter((x) => x !== m),
          )
        }
      />
      {label}
    </label>
  );

  const panels: Record<Step, ReactNode> = {
    job: (
      <>
        {businesses.length > 0 && (
          <label className={labelCls}>
            {tp("postAs")}
            <select
              value={v.businessProfileId}
              onChange={(e) => set("businessProfileId", e.target.value)}
              className={input}
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.isVerified ? ` (${tp("verified")})` : ""}
                </option>
              ))}
              <option value="">{tp("privateEmployer")}</option>
            </select>
          </label>
        )}
        <label className={labelCls}>
          {tp("title")}
          <input
            required
            value={v.title}
            onChange={(e) => set("title", e.target.value)}
            maxLength={120}
            className={input}
          />
          <span className={helpCls}>{tp("titleHelp")}</span>
          {err("title")}
        </label>
        <label className={labelCls}>
          {tp("category")}
          <select
            required
            value={v.category}
            onChange={(e) => set("category", e.target.value)}
            className={input}
          >
            <option value="">{tp("choose")}</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          {err("category")}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            {tp("type")}
            <select
              value={v.employmentType}
              onChange={(e) =>
                set(
                  "employmentType",
                  e.target.value as PostJobValue["employmentType"],
                )
              }
              className={input}
            >
              {(
                [
                  "FULL_TIME",
                  "PART_TIME",
                  "CONTRACT",
                  "INTERNSHIP",
                  "TEMPORARY",
                ] as const
              ).map((x) => (
                <option key={x} value={x}>
                  {t(`types.${x}`)}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            {tp("mode")}
            <select
              value={v.workMode}
              onChange={(e) =>
                set("workMode", e.target.value as PostJobValue["workMode"])
              }
              className={input}
            >
              {(["ONSITE", "HYBRID", "REMOTE"] as const).map((x) => (
                <option key={x} value={x}>
                  {t(`modes.${x}`)}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            {tp("experience")}
            <select
              value={v.experienceLevel}
              onChange={(e) =>
                set(
                  "experienceLevel",
                  e.target.value as PostJobValue["experienceLevel"],
                )
              }
              className={input}
            >
              <option value="">{tp("notSpecified")}</option>
              {(
                [
                  "NONE",
                  "UNDER_1_YEAR",
                  "ONE_TO_3_YEARS",
                  "THREE_TO_5_YEARS",
                  "FIVE_PLUS_YEARS",
                ] as const
              ).map((x) => (
                <option key={x} value={x}>
                  {t(`experience.${x}`)}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            {tp("vacancies")}
            <input
              type="number"
              min={1}
              max={500}
              inputMode="numeric"
              value={v.vacancies}
              onChange={(e) => set("vacancies", e.target.value)}
              className={input}
            />
            {err("vacancies")}
          </label>
        </div>
      </>
    ),
    where: (
      <>
        <label className={labelCls}>
          {districtOptional ? tp("districtOptional") : tp("district")}
          <select
            required={!districtOptional}
            value={v.district}
            onChange={(e) => set("district", e.target.value)}
            className={input}
          >
            <option value="">
              {districtOptional ? tp("anywhere") : tp("choose")}
            </option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          {err("district")}
        </label>
        <label className={labelCls}>
          {tp("city")}
          <input
            value={v.city}
            onChange={(e) => set("city", e.target.value)}
            maxLength={80}
            className={input}
          />
          {err("city")}
        </label>
        <label className={checkRow}>
          <input
            type="checkbox"
            className="size-5 accent-[var(--jobs-primary)]"
            checked={v.isForeignEmployment}
            onChange={(e) => set("isForeignEmployment", e.target.checked)}
          />
          {tp("overseas")}
        </label>
        {v.isForeignEmployment && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              {tp("country")}
              <select
                value={v.destinationCountry}
                onChange={(e) => set("destinationCountry", e.target.value)}
                className={input}
              >
                <option value="">{tp("choose")}</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {countryName(c)}
                  </option>
                ))}
              </select>
              {err("destinationCountry")}
            </label>
            <label className={labelCls}>
              {tp("destCity")}
              <input
                value={v.destinationCity}
                onChange={(e) => set("destinationCity", e.target.value)}
                maxLength={80}
                className={input}
              />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              {tp("licence")}
              <input
                value={v.agencyLicenseNo}
                onChange={(e) => set("agencyLicenseNo", e.target.value)}
                maxLength={60}
                className={input}
              />
              <span className={helpCls}>{tp("licenceHelp")}</span>
              {err("agencyLicenseNo")}
            </label>
          </div>
        )}
      </>
    ),
    pay: (
      <>
        <div className="grid grid-cols-2 gap-4">
          <label className={labelCls}>
            {tp("salaryMin")}
            <input
              inputMode="numeric"
              value={v.salaryMin}
              onChange={(e) => set("salaryMin", e.target.value)}
              className={input}
            />
          </label>
          <label className={labelCls}>
            {tp("salaryMax")}
            <input
              inputMode="numeric"
              value={v.salaryMax}
              onChange={(e) => set("salaryMax", e.target.value)}
              className={input}
            />
            {err("salaryMax")}
          </label>
          <label className={labelCls}>
            {tp("currency")}
            <select
              value={v.salaryCurrency}
              onChange={(e) => set("salaryCurrency", e.target.value)}
              className={input}
            >
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            {tp("period")}
            <select
              value={v.salaryPeriod}
              onChange={(e) =>
                set(
                  "salaryPeriod",
                  e.target.value as PostJobValue["salaryPeriod"],
                )
              }
              className={input}
            >
              {(["MONTH", "DAY", "HOUR", "YEAR"] as const).map((x) => (
                <option key={x} value={x}>
                  {t(`salary.${x}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className={checkRow}>
          <input
            type="checkbox"
            className="size-5 accent-[var(--jobs-primary)]"
            checked={v.salaryVisible}
            onChange={(e) => set("salaryVisible", e.target.checked)}
          />
          {tp("showSalary")}
        </label>
        <fieldset>
          <legend className={labelCls}>{tp("benefits")}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {benefits.map((b) => (
              <label key={b.value} className={checkRow}>
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--jobs-primary)]"
                  checked={v.benefits.includes(b.value)}
                  onChange={(e) =>
                    set(
                      "benefits",
                      e.target.checked
                        ? [...v.benefits, b.value]
                        : v.benefits.filter((x) => x !== b.value),
                    )
                  }
                />
                <span className="text-sm">{b.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </>
    ),
    details: (
      <>
        <label className={labelCls}>
          {tp("description")}
          <textarea
            required
            rows={7}
            value={v.description}
            onChange={(e) => set("description", e.target.value)}
            maxLength={5000}
            className={input}
          />
          <span className={helpCls}>
            {tp("descriptionHelp")} ({v.description.trim().length})
          </span>
          {err("description")}
        </label>
        <label className={labelCls}>
          {tp("responsibilities")}
          <textarea
            rows={4}
            value={v.responsibilities}
            onChange={(e) => set("responsibilities", e.target.value)}
            className={input}
          />
          <span className={helpCls}>{tp("responsibilitiesHelp")}</span>
          {err("responsibilities")}
        </label>
        <label className={labelCls}>
          {tp("requirements")}
          <textarea
            rows={4}
            value={v.requirements}
            onChange={(e) => set("requirements", e.target.value)}
            className={input}
          />
          <span className={helpCls}>{tp("requirementsHelp")}</span>
          {err("requirements")}
        </label>
        <label className={labelCls}>
          {tp("skills")}
          <input
            value={v.skills}
            onChange={(e) => set("skills", e.target.value)}
            className={input}
          />
          <span className={helpCls}>{tp("skillsHelp")}</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            {tp("education")}
            <input
              value={v.education}
              onChange={(e) => set("education", e.target.value)}
              maxLength={120}
              className={input}
            />
          </label>
          <label className={labelCls}>
            {tp("shift")}
            <input
              value={v.shiftDetails}
              onChange={(e) => set("shiftDetails", e.target.value)}
              maxLength={120}
              className={input}
            />
          </label>
        </div>
      </>
    ),
    apply: (
      <>
        <fieldset className="space-y-2">
          <legend className={labelCls}>{tp("methods")}</legend>
          {inAppApply && methodBox("EASY_APPLY", tp("methodEasy"))}
          {inAppApply && methodBox("CV_APPLY", tp("methodCv"))}
          {methodBox("WHATSAPP", tp("methodWhatsapp"))}
          {v.applyMethods.includes("WHATSAPP") && (
            <label className={labelCls}>
              {tp("whatsapp")}
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={v.applyWhatsapp}
                onChange={(e) => set("applyWhatsapp", e.target.value)}
                placeholder="07X XXX XXXX"
                className={input}
              />
              <span className={helpCls}>{tp("whatsappHelp")}</span>
              {err("applyWhatsapp")}
            </label>
          )}
          {methodBox("EMAIL", tp("methodEmail"))}
          {v.applyMethods.includes("EMAIL") && (
            <label className={labelCls}>
              {tp("email")}
              <input
                type="email"
                autoComplete="email"
                value={v.applyEmail}
                onChange={(e) => set("applyEmail", e.target.value)}
                className={input}
              />
              {err("applyEmail")}
            </label>
          )}
          {methodBox("EXTERNAL", tp("methodExternal"))}
          {v.applyMethods.includes("EXTERNAL") && (
            <label className={labelCls}>
              {tp("external")}
              <input
                type="url"
                value={v.externalUrl}
                onChange={(e) => set("externalUrl", e.target.value)}
                placeholder="https://"
                className={input}
              />
              <span className={helpCls}>{tp("externalHelp")}</span>
              {err("externalUrl")}
            </label>
          )}
          {err("applyMethods")}
        </fieldset>
        <label className={labelCls}>
          {tp("closing")}
          <input
            type="date"
            value={v.closingDate}
            onChange={(e) => set("closingDate", e.target.value)}
            className={input}
          />
          <span className={helpCls}>{tp("closingHelp")}</span>
          {err("closingDate")}
        </label>
        <label className={checkRow}>
          <input
            type="checkbox"
            className="size-5 accent-[var(--jobs-primary)]"
            checked={v.isWalkIn}
            onChange={(e) => set("isWalkIn", e.target.checked)}
          />
          {tp("walkIn")}
        </label>
        {v.isWalkIn && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              {tp("walkInAt")}
              <input
                type="datetime-local"
                value={v.walkInAt}
                onChange={(e) => set("walkInAt", e.target.value)}
                className={input}
              />
              {err("walkInAt")}
            </label>
            <label className={labelCls}>
              {tp("walkInWhere")}
              <input
                value={v.walkInLocation}
                onChange={(e) => set("walkInLocation", e.target.value)}
                maxLength={160}
                className={input}
              />
              {err("walkInLocation")}
            </label>
          </div>
        )}
        <label className={checkRow}>
          <input
            type="checkbox"
            className="size-5 accent-[var(--jobs-primary)]"
            checked={v.isUrgent}
            onChange={(e) => set("isUrgent", e.target.checked)}
          />
          {tp("urgent")}
        </label>
      </>
    ),
    review: (
      <>
        <dl className="divide-y divide-jobs-border rounded-xl border border-jobs-border text-sm">
          {(
            [
              [tp("title"), v.title],
              [
                tp("category"),
                categories.find((c) => c.value === v.category)?.label ?? "",
              ],
              [tp("type"), t(`types.${v.employmentType}`)],
              [tp("district"), [v.city, v.district].filter(Boolean).join(", ")],
              [
                tp("salaryMin"),
                [v.salaryMin, v.salaryMax].filter(Boolean).join(" to ")
                  ? `${v.salaryCurrency} ${[v.salaryMin, v.salaryMax].filter(Boolean).join(" to ")}`
                  : "",
              ],
              [tp("methods"), v.applyMethods.length.toString()],
            ] as const
          ).map(([k, val]) => (
            <div key={k} className="flex justify-between gap-4 px-3 py-2.5">
              <dt className="text-jobs-muted">{k}</dt>
              <dd className="text-right font-medium text-jobs-text">{val}</dd>
            </div>
          ))}
        </dl>
        <p className="rounded-xl bg-jobs-primary-soft p-3 text-sm text-jobs-body">
          {tp("reviewNote")}
        </p>
      </>
    ),
  };

  return (
    <form onSubmit={onSubmit} noValidate className="pb-28 lg:pb-0">
      <ol
        className="mb-5 flex gap-1.5"
        aria-label={tp("stepOf", { step: index + 1, total: STEPS.length })}
      >
        {STEPS.map((s, i) => {
          const bad = STEP_FIELDS[s].some((f) => issues[f]);
          return (
            <li key={s} className="flex-1">
              <button
                type="button"
                onClick={() => setStep(s)}
                aria-current={s === step ? "step" : undefined}
                className={`h-1.5 w-full rounded-full ${bad ? "bg-jobs-danger" : i <= index ? "bg-jobs-primary" : "bg-jobs-border"}`}
              >
                <span className="sr-only">{tp(`steps.${s}`)}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-jobs-muted">
        {tp("stepOf", { step: index + 1, total: STEPS.length })}
      </p>
      <h2 className="mb-4 font-heading text-xl font-bold text-jobs-text">
        {tp(`steps.${step}`)}
      </h2>

      <div className="space-y-4">{panels[step]}</div>

      {notice && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-jobs-danger-soft p-3 text-sm text-jobs-danger"
        >
          {notice}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-14 z-30 flex gap-3 border-t border-jobs-border bg-jobs-surface p-3 lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
        {index > 0 && (
          <button
            type="button"
            onClick={() => setStep(STEPS[index - 1])}
            className="inline-flex h-12 items-center justify-center gap-1 rounded-xl border border-jobs-border px-4 font-semibold text-jobs-text hover:bg-jobs-bg"
          >
            <ChevronLeft aria-hidden className="size-5" />
            {tp("back")}
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-jobs-primary px-6 font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover disabled:opacity-60 lg:flex-none"
        >
          {saving && <Loader2 aria-hidden className="size-5 animate-spin" />}
          {step === "review" && !saving && (
            <Check aria-hidden className="size-5" />
          )}
          {saving
            ? tp("saving")
            : step === "review"
              ? jobId
                ? tp("save")
                : tp("submit")
              : tp("next")}
        </button>
      </div>
    </form>
  );
}
