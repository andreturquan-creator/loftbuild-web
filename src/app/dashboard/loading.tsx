import { Skeleton } from '@/components/ui/skeleton';

export default function CommandCenterLoading() {
  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-2.5 w-28" />
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-3 w-80 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-32" />
        </div>
      </div>

      <div className="flex gap-1.5">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-6 w-36 rounded-full" />
        <Skeleton className="h-6 w-28 rounded-full" />
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[124px] rounded-xl" />
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-12">
        <Skeleton className="h-[420px] rounded-xl xl:col-span-8" />
        <Skeleton className="h-[420px] rounded-xl xl:col-span-4" />
        <Skeleton className="h-[300px] rounded-xl xl:col-span-7" />
        <Skeleton className="h-[300px] rounded-xl xl:col-span-5" />
      </div>
    </div>
  );
}
