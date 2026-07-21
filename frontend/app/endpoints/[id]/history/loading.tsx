import { Skeleton } from "@/components/ui/skeleton";
import { BreadcrumbSkeleton, TableSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <BreadcrumbSkeleton />
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-14 shrink-0 rounded-md" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3 w-64" />
        </div>
      </div>
      <Skeleton className="h-16 w-full rounded-lg" />
      <TableSkeleton rows={5} />
    </div>
  );
}
