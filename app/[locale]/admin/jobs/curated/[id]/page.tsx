import { notFound } from "next/navigation";
import { getCuratedJobForEdit } from "@/lib/jobs/curated";
import { CuratedForm } from "@/components/admin/jobs/CuratedForm";
import { DISTRICTS, categoryOptions } from "../../_lib";

export const metadata = { title: "Admin · Edit curated job" };
export const dynamic = "force-dynamic";

// yyyy-mm-dd in Sri Lanka time, for <input type="date">.
const slDate = (d: Date | null) =>
  d ? new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10) : "";

export default async function EditCuratedJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const j = await getCuratedJobForEdit(id);
  if (!j) notFound();
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-gray-900">Edit: {j.title}</h1>
      <CuratedForm
        id={j.id}
        categories={await categoryOptions()}
        districts={DISTRICTS}
        initial={{
          title: j.title,
          companyName: j.companyName ?? "",
          category: j.category,
          employmentType: j.employmentType,
          workMode: j.workMode,
          experienceLevel: j.experienceLevel ?? "",
          district: j.district ?? "",
          city: j.city ?? "",
          salaryMin: j.salaryMin?.toString() ?? "",
          salaryMax: j.salaryMax?.toString() ?? "",
          salaryPeriod: j.salaryPeriod,
          closingDate: slDate(j.closingDate),
          description: j.description,
          responsibilities: j.responsibilities.join("\n"),
          requirements: j.requirements.join("\n"),
          sourceName: j.sourceName ?? "",
          sourceUrl: j.sourceUrl ?? "",
          applyExternal: j.applyMethods.includes("EXTERNAL"),
          externalUrl: j.externalUrl ?? "",
          applyEmailOn: j.applyMethods.includes("EMAIL"),
          applyEmail: j.applyEmail ?? "",
        }}
      />
    </div>
  );
}
