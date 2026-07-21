import { BreadcrumbSkeleton, FormCardSkeleton, PageTitleSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-8">
      <BreadcrumbSkeleton />
      <PageTitleSkeleton />
      <div className="flex w-full max-w-4xl flex-col gap-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <FormCardSkeleton fields={2} />
          <FormCardSkeleton fields={2} />
        </div>
        <FormCardSkeleton fields={2} />
        <FormCardSkeleton fields={3} />
      </div>
    </div>
  );
}
