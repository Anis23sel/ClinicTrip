function PartnerDashboardShellSkeleton({
  navItemsCount,
  showHelpBox = false,
}: {
  navItemsCount: number;
  showHelpBox?: boolean;
}) {
  return (
    <main className="min-h-screen bg-accent/40 pb-12">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-primary/20 animate-pulse" />
            <div className="space-y-2">
              <div className="h-3 w-32 rounded bg-muted animate-pulse" />
              <div className="h-6 w-48 rounded-md bg-muted animate-pulse" />
            </div>
          </div>
          <div className="h-9 w-24 rounded-lg bg-muted animate-pulse" />
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="h-fit rounded-xl border border-border bg-card p-3">
            <div className="flex gap-2 overflow-x-auto lg:flex-col">
              {Array.from({ length: navItemsCount }).map((_, index) => (
                <div
                  key={index}
                  className={`h-11 shrink-0 rounded-lg animate-pulse lg:w-full ${
                    index === 0 ? "w-28 bg-primary/20" : "w-32 bg-muted"
                  }`}
                />
              ))}
            </div>
            {showHelpBox && (
              <div className="mt-5 hidden rounded-lg bg-accent p-4 lg:block space-y-2">
                <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                <div className="h-3 w-full rounded bg-muted animate-pulse" />
                <div className="h-3 w-4/5 rounded bg-muted animate-pulse" />
              </div>
            )}
          </aside>

          <section className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-2">
                <div className="h-4 w-36 rounded bg-muted animate-pulse" />
                <div className="h-8 w-52 rounded-md bg-muted animate-pulse" />
              </div>
              <div className="h-9 w-32 rounded-lg bg-card border border-border animate-pulse" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-border bg-card p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                    <div className="h-5 w-5 rounded bg-muted animate-pulse" />
                  </div>
                  <div className="h-8 w-16 rounded-md bg-muted animate-pulse" />
                  <div className="h-3 w-28 rounded bg-muted animate-pulse" />
                </div>
              ))}
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-5 w-40 rounded bg-muted animate-pulse" />
                  <div className="h-4 w-16 rounded bg-primary/20 animate-pulse" />
                </div>
                <div className="space-y-3">
                  <div className="h-16 rounded-lg bg-muted/50 border border-border animate-pulse" />
                  <div className="h-16 rounded-lg bg-muted/50 border border-border animate-pulse" />
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-muted animate-pulse" />
                  <div className="space-y-2">
                    <div className="h-4 w-28 rounded bg-muted animate-pulse" />
                    <div className="h-3 w-20 rounded bg-muted animate-pulse" />
                  </div>
                </div>
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="h-4 w-40 rounded bg-muted animate-pulse" />
                  <div className="h-3 w-full rounded bg-muted animate-pulse" />
                  <div className="h-3 w-4/5 rounded bg-muted animate-pulse" />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export function AccommodationDashboardSkeleton() {
  return <PartnerDashboardShellSkeleton navItemsCount={5} showHelpBox />;
}

export function AdminDashboardSkeleton() {
  return <PartnerDashboardShellSkeleton navItemsCount={5} />;
}

export function ClinicContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-gradient-to-br from-primary/80 to-primary/60 p-6 animate-pulse">
        <div className="h-4 w-28 rounded bg-primary-foreground/20" />
        <div className="mt-3 h-7 w-64 rounded-md bg-primary-foreground/20" />
        <div className="mt-2 h-4 w-48 rounded bg-primary-foreground/20" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="rounded-lg border border-border bg-card p-5 space-y-3">
            <div className="h-4 w-28 rounded bg-muted animate-pulse" />
            <div className="h-8 w-16 rounded-md bg-muted animate-pulse" />
            <div className="h-3 w-36 rounded bg-muted animate-pulse" />
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card p-6 space-y-4">
        <div className="h-6 w-48 rounded-md bg-muted animate-pulse" />
        <div className="space-y-3">
          <div className="h-20 rounded-xl bg-muted/50 border border-border animate-pulse" />
          <div className="h-20 rounded-xl bg-muted/50 border border-border animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function ClinicDashboardSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-gradient-to-br from-primary/80 to-primary/60 px-4 py-8 text-primary-foreground animate-pulse">
        <div className="mx-auto max-w-7xl space-y-3">
          <div className="h-9 w-56 rounded-lg bg-primary-foreground/20" />
          <div className="h-5 w-44 rounded-md bg-primary-foreground/20" />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          <aside className="w-full shrink-0 lg:w-64">
            <div className="rounded-lg border border-border bg-card p-4 space-y-2">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className={`h-11 w-full rounded-lg animate-pulse ${
                    index === 0 ? "bg-primary/20" : "bg-muted"
                  }`}
                />
              ))}
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <ClinicContentSkeleton />
          </div>
        </div>
      </main>
    </div>
  );
}

export function PatientDashboardSkeleton() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-8 w-48 rounded-lg bg-muted animate-pulse" />

        <div className="rounded-lg bg-gradient-to-br from-primary/80 to-primary/60 p-6 animate-pulse">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="h-4 w-32 rounded bg-primary-foreground/20" />
              <div className="h-7 w-44 rounded-md bg-primary-foreground/20" />
              <div className="h-4 w-56 rounded bg-primary-foreground/20" />
            </div>
            <div className="h-7 w-24 rounded-full bg-primary-foreground/20" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((item) => (
            <div key={item} className="rounded-lg border border-border bg-card p-5 space-y-3">
              <div className="h-5 w-40 rounded bg-muted animate-pulse" />
              <div className="h-4 w-48 rounded bg-muted animate-pulse" />
              <div className="h-4 w-36 rounded bg-muted animate-pulse" />
              <div className="h-4 w-44 rounded bg-muted animate-pulse" />
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-card p-5 space-y-6">
          <div className="h-5 w-36 rounded bg-muted animate-pulse" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="space-y-2">
                <div className="h-10 w-10 rounded-full bg-muted animate-pulse" />
                <div className="h-4 w-28 rounded bg-muted animate-pulse" />
                <div className="h-3 w-20 rounded bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export function ProfileFormSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-40 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-64 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-9 w-24 rounded-lg bg-muted animate-pulse" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {[1, 2, 3, 4].map((field) => (
          <div key={field} className="space-y-2">
            <div className="h-4 w-24 rounded bg-muted animate-pulse" />
            <div className="h-11 w-full rounded-lg bg-muted/70 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardsListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-border bg-card p-6 space-y-4 animate-pulse"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="h-6 w-52 rounded-md bg-muted" />
              <div className="h-4 w-36 rounded-md bg-muted" />
            </div>
            <div className="h-7 w-28 rounded-full bg-primary/20" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="h-12 rounded-lg bg-muted/60" />
            <div className="h-12 rounded-lg bg-muted/60" />
            <div className="h-12 rounded-lg bg-muted/60" />
          </div>
          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <div className="h-9 w-28 rounded-lg bg-muted" />
            <div className="h-9 w-32 rounded-lg bg-primary/20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FavoritesGridSkeleton() {
  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-36 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-24 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-4 w-20 rounded-md bg-primary/20 animate-pulse" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="h-44 w-full bg-muted animate-pulse" />
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="h-5 w-40 rounded bg-muted animate-pulse" />
                <div className="h-6 w-12 rounded-md bg-muted animate-pulse" />
              </div>
              <div className="h-4 w-32 rounded bg-muted animate-pulse" />
              <div className="h-4 w-24 rounded bg-primary/20 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function MessagesPanelSkeleton() {
  return (
    <div className="grid h-[650px] grid-cols-1 overflow-hidden rounded-lg border border-border bg-card shadow-sm md:grid-cols-12">
      {/* Conversations list skeleton */}
      <div className="flex h-full flex-col border-r border-border bg-card md:col-span-3">
        <div className="border-b border-border p-4">
          <div className="h-6 w-32 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="space-y-1 p-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className={`rounded-lg p-3 space-y-2 animate-pulse ${
                item === 1 ? "bg-accent/70" : "bg-muted/30"
              }`}
            >
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="h-3 w-1/2 rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>

      {/* Chat area skeleton */}
      <div className="flex h-full flex-col justify-between bg-muted/5 md:col-span-9">
        <div className="flex items-center justify-between border-b border-border bg-card p-4">
          <div className="space-y-2">
            <div className="h-5 w-40 rounded bg-muted animate-pulse" />
            <div className="h-3 w-28 rounded bg-muted animate-pulse" />
          </div>
          <div className="h-8 w-40 rounded-md bg-muted animate-pulse" />
        </div>

        <div className="flex-1 space-y-4 p-4">
          <div className="h-14 w-2/3 max-w-md rounded-2xl bg-muted animate-pulse" />
          <div className="ml-auto h-12 w-1/2 max-w-sm rounded-2xl bg-primary/20 animate-pulse" />
          <div className="h-16 w-3/5 max-w-md rounded-2xl bg-muted animate-pulse" />
        </div>

        <div className="flex gap-3 border-t border-border bg-card p-4">
          <div className="h-11 flex-1 rounded-lg bg-muted/70 animate-pulse" />
          <div className="h-11 w-24 rounded-lg bg-primary/20 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function RequestDetailsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {[1, 2].map((card) => (
          <div
            key={card}
            className="rounded-xl border border-border bg-card p-5 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-muted animate-pulse" />
              <div className="space-y-2">
                <div className="h-5 w-44 rounded bg-muted animate-pulse" />
                <div className="h-3 w-56 rounded bg-muted animate-pulse" />
              </div>
            </div>
            <div className="space-y-3 pt-2">
              <div className="h-16 rounded-lg bg-muted/50 border border-border animate-pulse" />
              <div className="h-16 rounded-lg bg-muted/50 border border-border animate-pulse" />
              <div className="h-12 rounded-lg bg-muted/50 border border-border animate-pulse" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="h-6 w-48 rounded-md bg-muted animate-pulse" />
        <div className="h-4 w-full rounded bg-muted animate-pulse" />
        <div className="h-4 w-2/3 rounded bg-muted animate-pulse" />
        <div className="h-11 w-48 rounded-lg bg-primary/20 animate-pulse" />
      </div>
    </div>
  );
}

export function ReservationPageSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-label="Loading reservation">
      <div className="mb-6 flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-36 rounded bg-muted animate-pulse" />
          <div className="h-8 w-64 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-9 w-20 rounded-lg border border-border bg-card animate-pulse" />
      </div>

      <div className="mb-6 rounded-2xl border border-border bg-card px-5 py-5 sm:px-7">
        <div className="grid grid-cols-3 items-center">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`flex items-center ${step === 2 ? "justify-center" : step === 3 ? "justify-end" : "justify-start"}`}
            >
              {step > 1 && step === 2 && <div className="h-px w-full bg-primary/20 animate-pulse" />}
              <div
                className={`mx-2 h-8 w-8 shrink-0 rounded-full animate-pulse ${
                  step === 1 || step === 2 ? "bg-primary/30" : "border-2 border-border bg-card"
                }`}
              />
              {step < 3 && <div className="h-px w-full bg-primary/20 animate-pulse" />}
            </div>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-24">
          {[1, 2].map((card) => (
            <div key={card} className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border bg-soft-clay/40 px-5 py-3">
                <div className="h-9 w-9 rounded-full bg-muted animate-pulse" />
                <div className="space-y-2">
                  <div className="h-3 w-16 rounded bg-muted animate-pulse" />
                  <div className="h-4 w-36 rounded bg-muted animate-pulse" />
                </div>
              </div>
              <div className="space-y-3 p-5">
                {card === 1 ? (
                  <>
                    <div className="h-36 rounded-xl bg-muted animate-pulse" />
                    <div className="h-5 w-40 rounded bg-muted animate-pulse" />
                    <div className="h-4 w-28 rounded bg-muted animate-pulse" />
                    <div className="h-4 w-full rounded bg-muted animate-pulse" />
                    <div className="h-12 rounded-xl bg-muted/60 border border-border animate-pulse" />
                  </>
                ) : (
                  <>
                    <div className="h-36 rounded-xl bg-muted animate-pulse" />
                    <div className="h-5 w-44 rounded bg-muted animate-pulse" />
                    <div className="h-4 w-52 rounded bg-muted animate-pulse" />
                    <div className="h-16 rounded-xl bg-muted/60 border border-border animate-pulse" />
                    <div className="h-12 rounded-xl bg-muted/60 border border-border animate-pulse" />
                  </>
                )}
              </div>
            </div>
          ))}
        </aside>

        <div className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="space-y-2">
            <div className="h-6 w-40 rounded bg-muted animate-pulse" />
            <div className="h-4 w-64 rounded bg-muted animate-pulse" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                <div className="h-11 rounded-lg bg-muted/70 animate-pulse" />
              </div>
            ))}
          </div>
          <div className="flex justify-end border-t border-border pt-5">
            <div className="h-12 w-44 rounded-xl bg-primary/20 animate-pulse" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function GalleryGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="overflow-hidden rounded-lg border border-border bg-card"
        >
          <div className="aspect-video w-full bg-muted animate-pulse" />
          <div className="flex items-center justify-between gap-3 p-3">
            <div className="h-4 w-32 rounded bg-muted animate-pulse" />
            <div className="h-8 w-8 rounded-lg bg-muted animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}
