import type { Booking } from "./bookingTypes";

export default function BookingList({
  bookings,
  onManage,
}: {
  bookings: Booking[];
  onManage: (booking: Booking) => void;
}) {
  const sortedBookings = [...bookings].sort((a, b) => {
    const getPriority = (booking: typeof a) => {
      if (booking.cancelledAt) return 5;
      if (booking.clinicDecision && booking.finalStartDate && booking.finalEndDate) return 0;
      if (booking.finalStartDate && booking.finalEndDate) return 1;
      if (booking.clinicDecision) return 2;
      return 3;
    };
    return getPriority(a) - getPriority(b);
  });

  return (
    <div className="space-y-3">
      {sortedBookings.map((booking) => (
        <div key={booking.id} className="rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/50">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-3">
                <h3 className="text-lg font-semibold">{booking.patientName}</h3>
                <Status
                  clinicDecision={booking.clinicDecision}
                  cancelledAt={booking.cancelledAt}
                  finalStartDate={booking.finalStartDate}
                  finalEndDate={booking.finalEndDate}
                />
              </div>
              <p className="mb-2 text-sm text-muted-foreground">
                {booking.procedure || "Procedure not specified"}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                <span>
                  Requested: {booking.startDate || "Not specified"} - {booking.endDate || "Not specified"}
                </span>
                {booking.price !== null && <span>Price: ${booking.price.toLocaleString()}</span>}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onManage(booking)}
              className="shrink-0 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Manage consultation
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Status({
  clinicDecision,
  cancelledAt,
  finalStartDate,
  finalEndDate,
}: {
  clinicDecision: boolean;
  cancelledAt?: string | null;
  finalStartDate?: string | null;
  finalEndDate?: string | null;
}) {
  if (cancelledAt) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-blush-terracotta/60 px-3 py-1 text-sm text-deep-clay-brown">
        <span aria-hidden="true">×</span>
        <span>Declined</span>
      </div>
    );
  }

  if (clinicDecision && finalStartDate && finalEndDate) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">
        <span aria-hidden="true">&#10003;</span>
        <span>Confirmed</span>
      </div>
    );
  }

  if (finalStartDate && finalEndDate) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-blush-terracotta/35 px-3 py-1 text-sm text-burnt-sienna">
        <span aria-hidden="true">&#9679;</span>
        <span>Reviewing Case</span>
      </div>
    );
  }

  if (clinicDecision) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm text-muted-foreground">
        <span aria-hidden="true">&#9679;</span>
        <span>Awaiting Patient</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm text-muted-foreground">
      <span aria-hidden="true">&#9679;</span>
      <span>New Request</span>
    </div>
  );
}
