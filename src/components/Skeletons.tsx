export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-[rgba(246,238,230,0.1)] bg-[#231916] animate-pulse"
        >
          <div className="aspect-square bg-[#2d201c]" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-24 rounded bg-[#362722]" />
            <div className="h-6 w-3/4 rounded bg-[#362722]" />
            <div className="h-3 w-1/2 rounded bg-[#362722]" />
            <div className="flex justify-between pt-4">
              <div className="h-5 w-16 rounded bg-[#362722]" />
              <div className="h-8 w-20 rounded-full bg-[#362722]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageBlockSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 animate-pulse">
      <div className="h-10 w-64 rounded bg-[#2d201c]" />
      <div className="h-4 w-96 max-w-full rounded bg-[#2d201c]" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-72 rounded-2xl bg-[#231916]" />
        <div className="h-72 rounded-2xl bg-[#231916]" />
      </div>
    </div>
  );
}
