import {
  CuratedForm,
  EMPTY_CURATED,
} from "@/components/admin/jobs/CuratedForm";
import { DISTRICTS, categoryOptions } from "../../_lib";

export const metadata = { title: "Admin · New curated job" };

export default async function NewCuratedJobPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">
          New curated listing
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Shown as &quot;Listed by SLMarket Jobs · Source: ...&quot;. No logo,
          no verified tick, no phone numbers. Employers can claim it, and anyone
          can ask for it to be removed.
        </p>
      </div>
      <CuratedForm
        initial={EMPTY_CURATED}
        categories={await categoryOptions()}
        districts={DISTRICTS}
      />
    </div>
  );
}
