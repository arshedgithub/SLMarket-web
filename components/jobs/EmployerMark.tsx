import Image from "next/image";

// Employer logo, or the first letter on a tinted square when there is none.
export function EmployerMark({
  name,
  logoUrl,
  size = 48,
}: {
  name: string;
  logoUrl: string | null;
  size?: number;
}) {
  const box = "shrink-0 overflow-hidden rounded-xl border border-jobs-border bg-jobs-surface";
  if (logoUrl)
    return (
      <Image
        src={logoUrl}
        alt=""
        width={size}
        height={size}
        className={`${box} object-contain p-1`}
        style={{ width: size, height: size }}
      />
    );
  return (
    <span
      aria-hidden
      className={`${box} flex items-center justify-center bg-jobs-primary-soft font-bold text-jobs-primary`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
