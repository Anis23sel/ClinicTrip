export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Skeleton */}
      <section className="bg-gradient-to-br from-primary/80 to-primary/60 py-24 px-4 md:py-32 animate-pulse">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl space-y-6">
            <div className="h-12 w-3/4 rounded-lg bg-primary-foreground/20 md:h-14" />
            <div className="space-y-3">
              <div className="h-5 w-full rounded-lg bg-primary-foreground/20" />
              <div className="h-5 w-2/3 rounded-lg bg-primary-foreground/20" />
            </div>
            <div className="h-14 w-48 rounded-lg bg-background/80" />
          </div>
        </div>
      </section>

      {/* How It Works Skeleton */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 h-10 w-56 rounded-lg bg-muted animate-pulse" />
          <div className="grid gap-8 md:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="space-y-3 text-center">
                <div className="mx-auto h-16 w-16 rounded-full bg-muted animate-pulse" />
                <div className="mx-auto h-6 w-24 rounded-md bg-muted animate-pulse" />
                <div className="mx-auto h-4 w-4/5 rounded-md bg-muted animate-pulse" />
                <div className="mx-auto h-4 w-3/5 rounded-md bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Procedures Skeleton */}
      <section className="bg-card px-4 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 h-10 w-64 rounded-lg bg-muted animate-pulse" />
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-lg border border-border bg-background shadow-sm"
              >
                <div className="aspect-video w-full bg-muted animate-pulse" />
                <div className="space-y-3 p-6">
                  <div className="h-6 w-2/3 rounded-md bg-muted animate-pulse" />
                  <div className="h-4 w-full rounded-md bg-muted animate-pulse" />
                  <div className="h-4 w-4/5 rounded-md bg-muted animate-pulse" />
                  <div className="h-5 w-32 rounded-md bg-primary/20 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call To Action Skeleton */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-4xl space-y-6 text-center">
          <div className="mx-auto h-10 w-80 max-w-full rounded-lg bg-muted animate-pulse" />
          <div className="mx-auto h-5 w-2/3 rounded-md bg-muted animate-pulse" />
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <div className="h-14 w-44 rounded-lg bg-primary/20 animate-pulse" />
            <div className="h-14 w-44 rounded-lg bg-muted animate-pulse" />
          </div>
        </div>
      </section>
    </div>
  );
}
