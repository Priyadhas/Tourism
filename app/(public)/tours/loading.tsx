import { CardGridSkeleton, LoadingSkeleton } from "@/components/shared/states";

export default function Loading() {
  return (
    <>
      <div className="min-h-[52svh] bg-forest/90 pt-32 pb-12 lg:min-h-[58svh]">
        <div className="container-page">
          <LoadingSkeleton className="h-3 w-40 opacity-30" />
          <LoadingSkeleton className="mt-6 h-12 w-3/4 max-w-2xl opacity-30" />
          <LoadingSkeleton className="mt-4 h-4 w-2/3 max-w-xl opacity-25" />
        </div>
      </div>

      <div className="section-y">
        <div className="container-page">
          <LoadingSkeleton className="mb-10 h-10 w-64" />
          <CardGridSkeleton />
        </div>
      </div>
    </>
  );
}
