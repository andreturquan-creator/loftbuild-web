import { Skeleton } from '@/components/ui/skeleton';

export default function LeadsLoading() {
  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-3 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-32" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[92px] rounded-xl" />
        ))}
      </div>

      <div className="flex gap-2">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-9 w-32" />
        <Skeleton className="ml-auto h-9 w-24" />
      </div>

      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 4 }).map((_, column) => (
          <div key={column} className="w-[286px] shrink-0 space-y-2 rounded-xl border border-white/6 p-2">
            <Skeleton className="mb-2 h-6 w-full" />
            {Array.from({ length: 3 }).map((_, card) => (
              <Skeleton key={card} className="h-[132px] rounded-lg" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
