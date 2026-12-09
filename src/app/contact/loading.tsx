export default function ContactLoading() {
  return (
    <section className="bg-background px-4 py-14 sm:py-20">
      <div className="mx-auto max-w-7xl">
        {/* Header Skeleton */}
        <div className="mx-auto mb-10 max-w-2xl space-y-4 text-center sm:mb-14">
          <div className="mx-auto h-4 w-36 rounded-md bg-muted animate-pulse" />
          <div className="mx-auto h-11 w-72 max-w-full rounded-lg bg-muted animate-pulse" />
          <div className="mx-auto h-5 w-5/6 rounded-md bg-muted animate-pulse" />
        </div>

        {/* Main Card Skeleton */}
        <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-deep-clay-brown/5 md:grid-cols-[0.85fr_1.15fr]">
          {/* Left Primary Panel Skeleton */}
          <aside className="bg-gradient-to-br from-primary/80 to-primary/60 p-8 sm:p-10 lg:p-12 animate-pulse">
            <div className="space-y-4">
              <div className="h-4 w-28 rounded-md bg-primary-foreground/20" />
              <div className="h-9 w-4/5 rounded-lg bg-primary-foreground/20" />
              <div className="h-4 w-full rounded-md bg-primary-foreground/20" />
              <div className="h-4 w-3/4 rounded-md bg-primary-foreground/20" />
            </div>

            <div className="mt-10 space-y-4">
              <div className="h-20 w-full rounded-2xl bg-primary-foreground/15" />
              <div className="h-20 w-full rounded-2xl bg-primary-foreground/15" />
            </div>

            <div className="mt-8 border-t border-primary-foreground/15 pt-6 space-y-2">
              <div className="h-4 w-full rounded-md bg-primary-foreground/20" />
              <div className="h-4 w-2/3 rounded-md bg-primary-foreground/20" />
            </div>
          </aside>

          {/* Right Form Skeleton */}
          <div className="p-6 sm:p-10 lg:p-12">
            <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="h-7 w-52 rounded-md bg-muted animate-pulse" />
                <div className="h-4 w-64 rounded-md bg-muted animate-pulse" />
              </div>
              <div className="h-7 w-32 rounded-full bg-muted animate-pulse" />
            </div>

            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="h-4 w-24 rounded-md bg-muted animate-pulse" />
                  <div className="h-12 w-full rounded-xl bg-muted/70 animate-pulse" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-28 rounded-md bg-muted animate-pulse" />
                  <div className="h-12 w-full rounded-xl bg-muted/70 animate-pulse" />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="h-4 w-32 rounded-md bg-muted animate-pulse" />
                  <div className="h-12 w-full rounded-xl bg-muted/70 animate-pulse" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-20 rounded-md bg-muted animate-pulse" />
                  <div className="h-12 w-full rounded-xl bg-muted/70 animate-pulse" />
                </div>
                <div className="sm:col-span-2 h-11 w-full rounded-xl bg-muted/50 animate-pulse" />
              </div>

              <div className="space-y-2">
                <div className="h-4 w-20 rounded-md bg-muted animate-pulse" />
                <div className="h-32 w-full rounded-xl bg-muted/70 animate-pulse" />
              </div>

              <div className="flex justify-end pt-1">
                <div className="h-12 w-40 rounded-xl bg-primary/20 animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
