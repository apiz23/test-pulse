import { PageHeaderSkeleton, StatGridSkeleton, TableSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <PageHeaderSkeleton />
      <StatGridSkeleton />
      <TableSkeleton />
    </div>
  );
}
