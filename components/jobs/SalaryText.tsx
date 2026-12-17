import {
  formatSalary,
  formatSalaryLabel,
  type SalaryInput,
  type SalaryWords,
} from "@/lib/jobs/format";

// A salary as people read it ("Rs. 60,000 – 80,000 / month") with the
// spoken version for screen readers ("Rs. 60,000 to 80,000 per month").
export function SalaryText({
  salary,
  words,
  className,
}: {
  salary: SalaryInput;
  words: SalaryWords;
  className?: string;
}) {
  const text = formatSalary(salary, words);
  if (!text) return null;
  return (
    <span className={className}>
      <span aria-hidden>{text}</span>
      <span className="sr-only">{formatSalaryLabel(salary, words)}</span>
    </span>
  );
}
