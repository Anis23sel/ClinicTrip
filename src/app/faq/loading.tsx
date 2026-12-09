export default function FaqLoading() {
  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Header Skeleton */}
        <div className="mb-12 space-y-3 text-center">
          <div className="mx-auto h-10 w-80 max-w-full rounded-lg bg-muted animate-pulse" />
          <div className="mx-auto h-4 w-2/3 rounded-md bg-muted animate-pulse" />
          <div className="mx-auto h-4 w-1/2 rounded-md bg-muted animate-pulse" />
        </div>

        {/* Category Filters Skeleton */}
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className={`h-9 rounded-full animate-pulse ${
                item === 1 ? "w-16 bg-primary/20" : "w-36 bg-muted"
              }`}
            />
          ))}
        </div>

        {/* FAQ Accordion Skeleton */}
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="h-6 w-3/4 rounded-md bg-muted animate-pulse" />
                <div className="h-6 w-6 rounded-md bg-muted animate-pulse" />
              </div>
              {item === 1 && (
                <div className="mt-4 space-y-2 border-t border-border/50 pt-4">
                  <div className="h-4 w-full rounded-md bg-muted animate-pulse" />
                  <div className="h-4 w-5/6 rounded-md bg-muted animate-pulse" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Still Have Questions Banner Skeleton */}
        <div className="mt-16 rounded-2xl border border-border bg-card p-8 text-center">
          <div className="mx-auto mb-3 h-7 w-52 rounded-md bg-muted animate-pulse" />
          <div className="mx-auto mb-6 h-4 w-80 max-w-full rounded-md bg-muted animate-pulse" />
          <div className="mx-auto h-11 w-40 rounded-lg bg-primary/20 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
