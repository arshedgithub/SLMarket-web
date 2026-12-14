// Shown while a jobs page loads its data: the space a results list takes,
// so nothing jumps when it arrives.
export default function JobsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-busy="true">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-jobs-border" />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-jobs-surface" />
        ))}
      </div>
    </div>
  );
}
