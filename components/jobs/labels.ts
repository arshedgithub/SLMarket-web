import type { SalaryWords } from "@/lib/jobs/format";

type T = (key: string) => string;

// Salary words from the jobs.salary messages, for formatSalary.
export const salaryWords = (t: T): SalaryWords => ({
  currency: "Rs.",
  from: t("salary.from"),
  upTo: t("salary.upTo"),
  to: t("salary.to"),
  perWord: t("salary.per"),
  per: {
    HOUR: t("salary.HOUR"),
    DAY: t("salary.DAY"),
    MONTH: t("salary.MONTH"),
    YEAR: t("salary.YEAR"),
  },
});
