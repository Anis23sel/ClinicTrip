export default function AboutLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* About Hero Skeleton */}
      <section className="bg-gradient-to-br from-primary/80 to-primary/60 px-4 py-20 animate-pulse">
        <div className="mx-auto max-w-4xl space-y-4 text-center">
          <div className="mx-auto h-12 w-80 max-w-full rounded-lg bg-primary-foreground/20" />
          <div className="mx-auto h-6 w-2/3 rounded-lg bg-primary-foreground/20" />
        </div>
      </section>

      {/* Story Card Skeleton */}
      <section className="px-4 pt-16 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-lg border border-border bg-card p-8 space-y-6">
            <div className="mx-auto h-8 w-40 rounded-md bg-muted animate-pulse" />
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="h-4 w-full rounded-md bg-muted animate-pulse" />
              <div className="h-4 w-11/12 rounded-md bg-muted animate-pulse" />
              <div className="h-4 w-full rounded-md bg-muted animate-pulse" />
              <div className="h-4 w-5/6 rounded-md bg-muted animate-pulse" />
              <div className="h-4 w-4/5 rounded-md bg-muted animate-pulse" />
            </div>
          </div>
        </div>
      </section>

      {/* Mission Skeleton */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          <div className="mx-auto h-8 w-44 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-full rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-11/12 mx-auto rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-5/6 mx-auto rounded-md bg-muted animate-pulse" />
        </div>
      </section>

      {/* Values Skeleton */}
      <section className="px-4 pt-16 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="space-y-3 text-center">
                <div className="mx-auto h-16 w-16 rounded-full bg-muted animate-pulse" />
                <div className="mx-auto h-6 w-32 rounded-md bg-muted animate-pulse" />
                <div className="mx-auto h-4 w-5/6 rounded-md bg-muted animate-pulse" />
                <div className="mx-auto h-4 w-2/3 rounded-md bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Join Community Skeleton */}
      <section className="px-4 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-lg bg-gradient-to-br from-primary/80 to-primary/60 p-12 text-center animate-pulse">
            <div className="mx-auto mb-4 h-9 w-80 max-w-full rounded-lg bg-primary-foreground/20" />
            <div className="mx-auto mb-8 h-5 w-2/3 rounded-lg bg-primary-foreground/20" />
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <div className="mx-auto h-14 w-44 rounded-lg bg-background/80 sm:mx-0" />
              <div className="mx-auto h-14 w-48 rounded-lg bg-primary-foreground/20 sm:mx-0" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
