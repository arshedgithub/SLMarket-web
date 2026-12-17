"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

/*
 * Create or edit a curated listing. The description must be the team's own
 * words (never pasted from the source), and the form has no logo or phone
 * field on purpose: curated listings never carry either. The server
 * re-checks everything (lib/jobs/curatedSchema.ts).
 */

export type CuratedFormValue = {
  title: string;
  companyName: string;
  category: string;
  employmentType: string;
  workMode: string;
  experienceLevel: string;
  district: string;
  city: string;
  salaryMin: string;
  salaryMax: string;
  salaryPeriod: string;
  closingDate: string; // yyyy-mm-dd
  description: string;
  responsibilities: string; // one per line
  requirements: string;
  sourceName: string;
  sourceUrl: string;
  applyExternal: boolean;
  externalUrl: string;
  applyEmailOn: boolean;
  applyEmail: string;
};

export const EMPTY_CURATED: CuratedFormValue = {
  title: "",
  companyName: "",
  category: "",
  employmentType: "FULL_TIME",
  workMode: "ONSITE",
  experienceLevel: "NONE",
  district: "",
  city: "",
  salaryMin: "",
  salaryMax: "",
  salaryPeriod: "MONTH",
  closingDate: "",
  description: "",
  responsibilities: "",
  requirements: "",
  sourceName: "",
  sourceUrl: "",
  applyExternal: true,
  externalUrl: "",
  applyEmailOn: false,
  applyEmail: "",
};

type Option = { value: string; label: string };

const input =
  "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
const label = "block text-sm font-medium text-gray-800";
const help = "mt-1 block text-xs font-normal text-gray-500";

const toInt = (v: string) =>
  v.trim() ? Number(v.replace(/[^\d]/g, "")) : null;
const toLines = (v: string) =>
  v
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export function CuratedForm({
  id,
  initial,
  categories,
  districts,
}: {
  id?: string;
  initial: CuratedFormValue;
  categories: Option[];
  districts: string[];
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<{
    message: string;
    field?: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof CuratedFormValue>(
    k: K,
    value: CuratedFormValue[K],
  ) => setV((s) => ({ ...s, [k]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      title: v.title,
      companyName: v.companyName,
      category: v.category,
      employmentType: v.employmentType,
      workMode: v.workMode,
      experienceLevel: v.experienceLevel,
      district: v.district,
      city: v.city || null,
      salaryMin: toInt(v.salaryMin),
      salaryMax: toInt(v.salaryMax),
      salaryPeriod: v.salaryPeriod,
      // Closes at the end of that day in Sri Lanka.
      closingDate: v.closingDate ? `${v.closingDate}T23:59:59+05:30` : "",
      description: v.description,
      responsibilities: toLines(v.responsibilities),
      requirements: toLines(v.requirements),
      sourceName: v.sourceName,
      sourceUrl: v.sourceUrl,
      applyMethods: [
        ...(v.applyExternal ? ["EXTERNAL"] : []),
        ...(v.applyEmailOn ? ["EMAIL"] : []),
      ],
      externalUrl: v.applyExternal ? v.externalUrl : null,
      applyEmail: v.applyEmailOn ? v.applyEmail : null,
    };
    const res = await fetch(
      id ? `/api/admin/jobs/curated/${id}` : "/api/admin/jobs/curated",
      {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    ).catch(() => null);
    setSaving(false);
    if (res?.ok) {
      router.push("/admin/jobs/curated");
      router.refresh();
      return;
    }
    const data = (await res?.json().catch(() => null)) as {
      message?: string;
      field?: string;
    } | null;
    setError({
      message: data?.message ?? "Could not save. Try again.",
      field: data?.field,
    });
  }

  const err = (field: string) =>
    error?.field === field ? (
      <span className="mt-1 block text-xs font-medium text-red-700">
        {error.message}
      </span>
    ) : null;

  return (
    <form onSubmit={submit} className="space-y-8">
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">The job</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Job title
            <input
              required
              value={v.title}
              onChange={(e) => set("title", e.target.value)}
              maxLength={120}
              className={input}
            />
            {err("title")}
          </label>
          <label className={label}>
            Company name
            <input
              required
              value={v.companyName}
              onChange={(e) => set("companyName", e.target.value)}
              maxLength={120}
              className={input}
            />
            <span className={help}>
              Text only. Curated listings never show a logo.
            </span>
            {err("companyName")}
          </label>
          <label className={label}>
            Category
            <select
              required
              value={v.category}
              onChange={(e) => set("category", e.target.value)}
              className={input}
            >
              <option value="">Choose</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            {err("category")}
          </label>
          <label className={label}>
            Closing date
            <input
              required
              type="date"
              value={v.closingDate}
              onChange={(e) => set("closingDate", e.target.value)}
              className={input}
            />
            <span className={help}>
              The weekly check closes the listing after this date.
            </span>
            {err("closingDate")}
          </label>
          <label className={label}>
            District{v.workMode === "REMOTE" ? " (optional for remote)" : ""}
            <select
              required={v.workMode !== "REMOTE"}
              value={v.district}
              onChange={(e) => set("district", e.target.value)}
              className={input}
            >
              <option value="">Choose</option>
              {districts.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            {err("district")}
          </label>
          <label className={label}>
            Town (optional)
            <input
              value={v.city}
              onChange={(e) => set("city", e.target.value)}
              maxLength={80}
              className={input}
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">Facts</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={label}>
            Job type
            <select
              value={v.employmentType}
              onChange={(e) => set("employmentType", e.target.value)}
              className={input}
            >
              <option value="FULL_TIME">Full time</option>
              <option value="PART_TIME">Part time</option>
              <option value="CONTRACT">Contract</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="TEMPORARY">Temporary</option>
            </select>
          </label>
          <label className={label}>
            Work mode
            <select
              value={v.workMode}
              onChange={(e) => set("workMode", e.target.value)}
              className={input}
            >
              <option value="ONSITE">On site</option>
              <option value="HYBRID">Hybrid</option>
              <option value="REMOTE">Remote</option>
            </select>
          </label>
          <label className={label}>
            Experience
            <select
              value={v.experienceLevel}
              onChange={(e) => set("experienceLevel", e.target.value)}
              className={input}
            >
              <option value="">Not specified</option>
              <option value="NONE">No experience needed</option>
              <option value="UNDER_1_YEAR">Under 1 year</option>
              <option value="ONE_TO_3_YEARS">1 to 3 years</option>
              <option value="THREE_TO_5_YEARS">3 to 5 years</option>
              <option value="FIVE_PLUS_YEARS">5+ years</option>
            </select>
          </label>
          <label className={label}>
            Salary from (Rs., optional)
            <input
              inputMode="numeric"
              value={v.salaryMin}
              onChange={(e) => set("salaryMin", e.target.value)}
              className={input}
            />
          </label>
          <label className={label}>
            Salary to (Rs., optional)
            <input
              inputMode="numeric"
              value={v.salaryMax}
              onChange={(e) => set("salaryMax", e.target.value)}
              className={input}
            />
            {err("salaryMax")}
          </label>
          <label className={label}>
            Per
            <select
              value={v.salaryPeriod}
              onChange={(e) => set("salaryPeriod", e.target.value)}
              className={input}
            >
              <option value="MONTH">Month</option>
              <option value="DAY">Day</option>
              <option value="HOUR">Hour</option>
              <option value="YEAR">Year</option>
            </select>
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">
          Description, in your own words
        </h2>
        <p className="text-sm text-gray-600">
          Summarise the job yourself. Do not paste the source text, and leave
          out phone numbers and personal names.
        </p>
        <label className={label}>
          Description
          <textarea
            required
            rows={6}
            value={v.description}
            onChange={(e) => set("description", e.target.value)}
            maxLength={5000}
            className={input}
          />
          <span className={help}>At least 80 characters.</span>
          {err("description")}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            What they will do (one per line, optional)
            <textarea
              rows={4}
              value={v.responsibilities}
              onChange={(e) => set("responsibilities", e.target.value)}
              className={input}
            />
          </label>
          <label className={label}>
            What they need (one per line, optional)
            <textarea
              rows={4}
              value={v.requirements}
              onChange={(e) => set("requirements", e.target.value)}
              className={input}
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">Source and how to apply</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Source name
            <input
              required
              value={v.sourceName}
              onChange={(e) => set("sourceName", e.target.value)}
              placeholder="Company careers page"
              maxLength={120}
              className={input}
            />
            <span className={help}>
              Shown as &quot;Source: ...&quot; on the job page.
            </span>
            {err("sourceName")}
          </label>
          <label className={label}>
            Source link
            <input
              required
              type="url"
              value={v.sourceUrl}
              onChange={(e) => set("sourceUrl", e.target.value)}
              placeholder="https://"
              className={input}
            />
            <span className={help}>Where you found it. Checked weekly.</span>
            {err("sourceUrl")}
          </label>
        </div>
        <fieldset className="space-y-3">
          <legend className={label}>
            How to apply (the source&apos;s own method only)
          </legend>
          <label className="flex items-center gap-2 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={v.applyExternal}
              onChange={(e) => set("applyExternal", e.target.checked)}
            />
            Company website or official gazette link
          </label>
          {v.applyExternal && (
            <label className={label}>
              Apply link
              <input
                type="url"
                value={v.externalUrl}
                onChange={(e) => set("externalUrl", e.target.value)}
                placeholder="https://"
                className={input}
              />
              {err("externalUrl")}
            </label>
          )}
          <label className="flex items-center gap-2 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={v.applyEmailOn}
              onChange={(e) => set("applyEmailOn", e.target.checked)}
            />
            Published company email
          </label>
          {v.applyEmailOn && (
            <label className={label}>
              Email
              <input
                type="email"
                value={v.applyEmail}
                onChange={(e) => set("applyEmail", e.target.value)}
                className={input}
              />
              <span className={help}>
                Only an address the company published for applications, never a
                personal one.
              </span>
              {err("applyEmail")}
            </label>
          )}
          {err("applyMethods")}
        </fieldset>
      </section>

      {error && !error.field && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error.message}
        </p>
      )}
      {error?.field && (
        <p role="alert" className="text-sm text-red-800">
          Check the highlighted field: {error.message}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {saving && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
        {id ? "Save changes" : "Publish listing"}
      </button>
    </form>
  );
}
