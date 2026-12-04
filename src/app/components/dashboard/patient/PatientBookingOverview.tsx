import {
  BedDouble,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock3,
  Hotel,
  MapPin,
  Plane,
  Flag,
  CircleDollarSign,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";

const timeline = [
  { label: "Consultation requested", date: "March 18, 2026", complete: true, icon: Stethoscope },
  { label: "Clinic proposal accepted", date: "March 20, 2026", complete: true, icon: BedDouble },
  { label: "Processing fee payment", date: "Due now", complete: false, icon: CircleDollarSign },
  { label: "Surgery and arrival", date: "May 15, 2026", complete: false, icon: Flag },
];

export default function PatientBookingOverview() {
  return (
    <section aria-labelledby="overview-heading">
      <div className="mb-6">
        <p className="mb-2 text-sm font-medium uppercase tracking-widest text-muted-foreground">
          Your trip
        </p>
        <h2 id="overview-heading" className="text-2xl font-bold">
          Booking overview
        </h2>
        <p className="mt-2 text-muted-foreground">
          Everything you need for your upcoming surgery in one place.
        </p>
      </div>

      <div className="mb-6 rounded-lg bg-primary p-6 text-primary-foreground">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-primary-foreground/75">Upcoming surgery</p>
            <h3 className="mt-1 text-2xl font-bold">May 15, 2026</h3>
            <p className="mt-2 text-primary-foreground/80">Rhinoplasty · Confirmed booking</p>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-medium">Confirmed</span>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-3">
            <Stethoscope className="text-primary" size={21} />
            <h3 className="font-semibold">Clinic and doctor</h3>
          </div>
          <p className="font-medium">Istanbul Medical Center</p>
          <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <UserRound size={15} /> Dr. Mehmet Yilmaz
          </div>
          <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin size={15} /> Istanbul, Turkey
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-3">
            <Hotel className="text-primary" size={21} />
            <h3 className="font-semibold">Stay and transfer</h3>
          </div>
          <p className="font-medium">Partner Hotel Premium</p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <BedDouble size={15} /> Room · 5 nights
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <Plane size={15} /> Airport transfer selected
          </p>
        </div>
      </div>

      {/* BOOKING TIMELINE */}
      <div className="overflow-hidden rounded-lg border border-border bg-card p-5">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CalendarCheck2 className="text-primary" size={21} strokeWidth={1.8} aria-hidden="true" />
            <h3 className="font-semibold">Booking status</h3>
          </div>
          <Clock3 className="text-muted-foreground" size={21} aria-hidden="true" />
        </div>

        <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-4 sm:gap-3">
          {timeline.map((step, index) => (
            <div key={step.label} className="relative flex min-w-0 flex-col items-start sm:items-center">
              {index > 0 && (
                <div
                  className={`absolute bottom-auto left-4 top-[-1.5rem] h-6 w-0.5 sm:left-1/2 sm:top-5 sm:h-0.5 sm:w-full ${
                    timeline[index - 1].complete ? "bg-primary" : "bg-border"
                  }`}
                  aria-hidden="true"
                />
              )}

              {index < timeline.length - 1 && (
                <div
                  className={`absolute left-1/2 top-5 hidden h-0.5 w-full sm:block ${
                    step.complete ? "bg-primary" : "bg-border"
                  }`}
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10 mb-3 flex items-center sm:justify-center">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 shadow-sm transition-colors ${
                    step.complete
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-soft-clay bg-soft-clay text-primary"
                  }`}
                >
                  {step.complete ? <Check size={18} strokeWidth={2.5} /> : <step.icon size={18} strokeWidth={1.8} />}
                </span>
              </div>

              <div className="sm:px-2 sm:text-center">
                <p className="font-medium text-sm">{step.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{step.date}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        <CheckCircle2 className="mt-0.5 shrink-0 text-green-600" size={18} />
        Your final surgery dates are confirmed. Review your invoices before completing payment.
      </div>
    </section>
  );
}
