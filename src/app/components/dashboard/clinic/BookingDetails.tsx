import { ArrowLeft } from "lucide-react";
import type { Booking } from "./bookingTypes";
import { Status } from "./BookingList";

type BookingDetailsProps = {
  booking: Booking;
  priceInput: string;
  treatmentDaysInput: string;
  savingPrice: boolean;
  savingTreatmentDays: boolean;
  accepting: boolean;
  cancelling: boolean;
  contacting: boolean;
  sending: boolean;
  subject: string;
  message: string;
  priceError: string | null;
  priceSuccess: string | null;
  treatmentDaysError: string | null;
  treatmentDaysSuccess: string | null;
  sendError: string;
  sendSuccess: string;
  onBack: () => void;
  onPriceChange: (value: string) => void;
  onSavePrice: () => void;
  onTreatmentDaysChange: (value: string) => void;
  onSaveTreatmentDays: () => void;
  onContact: () => void;
  onAccept: () => void;
  onCancel: () => void;
  onSubjectChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onCloseContact: () => void;
  onSendEmail: () => void;
  onOpenMessages?: (requestId: string) => void;
};

export default function BookingDetails({
  booking,
  priceInput,
  treatmentDaysInput,
  savingPrice,
  savingTreatmentDays,
  accepting,
  cancelling,
  contacting,
  sending,
  subject,
  message,
  priceError,
  priceSuccess,
  treatmentDaysError,
  treatmentDaysSuccess,
  sendError,
  sendSuccess,
  onBack,
  onPriceChange,
  onSavePrice,
  onTreatmentDaysChange,
  onSaveTreatmentDays,
  onContact,
  onAccept,
  onCancel,
  onSubjectChange,
  onMessageChange,
  onCloseContact,
  onSendEmail,
  onOpenMessages,
}: BookingDetailsProps) {
  const awaitingPatientDates = booking.clinicDecision && !booking.finalStartDate && !booking.finalEndDate;
  const reviewingPatientDates = !booking.clinicDecision && Boolean(booking.finalStartDate && booking.finalEndDate);
  const finalDatesSubmitted = Boolean(booking.finalStartDate && booking.finalEndDate);

  return (
    <div>
      <section className="mb-5 rounded-lg border border-border bg-card p-6">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-3.5 text-sm font-semibold text-deep-clay-brown shadow-sm transition-colors hover:border-primary/30 hover:bg-soft-clay/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          <span>Back to consultations</span>
        </button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-2xl font-bold">{booking.patientName}</h3>
            <p className="mt-1 text-muted-foreground">{booking.procedure || "Procedure not specified"}</p>
          </div>
          <Status
            clinicDecision={booking.clinicDecision}
            cancelledAt={booking.cancelledAt}
            finalStartDate={booking.finalStartDate}
            finalEndDate={booking.finalEndDate}
          />
        </div>
      </section>

      <section className="mb-5 rounded-lg border border-border bg-card p-6">
        <h4 className="mb-4 text-lg font-semibold">Request Information</h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Procedure" value={booking.procedure || "Not specified"} />
          <Metric label="Requested Start" value={booking.startDate || "Not specified"} />
          <Metric label="Requested End" value={booking.endDate || "Not specified"} />
          <Metric
            label="Patient Final Dates"
            value={booking.finalStartDate && booking.finalEndDate
              ? `${booking.finalStartDate} – ${booking.finalEndDate}`
              : "Not submitted"}
          />
          <Metric label="Assigned Doctor" value={booking.doctorName || "Not assigned"} />
          <Metric label="Proposed Price" value={booking.price !== null ? `$${booking.price.toLocaleString()}` : "TBD"} />
          {/* Placeholder cell keeps Treatment Duration under Patient Final Dates (4th column) */}
          <div></div>
          <Metric
            label="Treatment Duration"
            value={booking.treatmentDays > 0
              ? `${booking.treatmentDays} day${booking.treatmentDays === 1 ? "" : "s"}`
              : "Not set"}
          />
        </div>
      </section>

      {!finalDatesSubmitted && !reviewingPatientDates && !awaitingPatientDates && (
        <section className="mb-5 rounded-lg border border-border bg-card p-6">
          <h4 className="mb-3 font-semibold">Set Treatment Price</h4>
          <p className="mb-3 text-sm text-muted-foreground">Enter the price you want to propose to the patient.</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label htmlFor={`price-${booking.id}`} className="flex-1 text-sm font-medium">
              Price
              <span className="relative mt-1 block">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                <input id={`price-${booking.id}`} type="text" inputMode="decimal" value={priceInput} onChange={(event) => onPriceChange(event.target.value)} placeholder={booking.price !== null ? String(booking.price) : "Enter price"} disabled={savingPrice || Boolean(booking.cancelledAt)} className="w-full rounded-md border border-border bg-background py-2 pl-7 pr-3 outline-none focus:ring-2 focus:ring-primary disabled:opacity-50" />
              </span>
            </label>
            <button type="button" onClick={onSavePrice} disabled={savingPrice || Boolean(booking.cancelledAt)} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {savingPrice ? "Saving..." : booking.price !== null ? "Update Price" : "Set Price"}
            </button>
          </div>
          <Feedback error={priceError} success={priceSuccess} />
        </section>
      )}

      {!finalDatesSubmitted && !reviewingPatientDates && !awaitingPatientDates && (
        <section className="mb-5 rounded-lg border border-border bg-card p-6">
          <h4 className="mb-3 font-semibold">Set Treatment Duration</h4>
          <p className="mb-3 text-sm text-muted-foreground">Specify the total number of days required on site for the procedure and follow-up care.</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label htmlFor={`treatment-days-${booking.id}`} className="flex-1 text-sm font-medium">
              Treatment days
              <input id={`treatment-days-${booking.id}`} type="number" min={0} step={1} value={treatmentDaysInput} onChange={(event) => onTreatmentDaysChange(event.target.value)} disabled={savingTreatmentDays || Boolean(booking.cancelledAt)} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary disabled:opacity-50" />
            </label>
            <button type="button" onClick={onSaveTreatmentDays} disabled={savingTreatmentDays || Boolean(booking.cancelledAt)} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {savingTreatmentDays ? "Saving..." : "Save Treatment Duration"}
            </button>
          </div>
          <Feedback error={treatmentDaysError} success={treatmentDaysSuccess} />
        </section>
      )}

      <div className="mb-5 flex flex-wrap gap-3">
        <button 
          type="button" 
          onClick={() => {
            if (onOpenMessages) {
              onOpenMessages(String(booking.id));
            }
          }} 
          disabled={Boolean(booking.cancelledAt)}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Contact Patient
        </button>

        {(!booking.clinicDecision || reviewingPatientDates) && !booking.cancelledAt && (
          <button type="button" onClick={onAccept} disabled={accepting} className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
            {accepting
              ? "Accepting..."
              : booking.finalStartDate && booking.finalEndDate
                ? "Accept final dates"
                : "Accept consultation"}
          </button>
        )}
        {!booking.cancelledAt && !booking.clinicTripPaidAt && (
          <button
            type="button"
            onClick={onCancel}
            disabled={cancelling}
            className="rounded-md border border-destructive px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground disabled:opacity-50"
          >
            {cancelling ? "Cancelling..." : "Cancel before payment"}
          </button>
        )}
        {booking.cancelledAt && (
          <p className="self-center text-sm text-muted-foreground">
            Declined by {booking.cancelledBy || "a participant"} on{" "}
            {new Date(booking.cancelledAt).toLocaleDateString()}.
          </p>
        )}
      </div>

      {/* Form to send email */}
      {/* 
      {contacting && (
        <section className="rounded-lg border border-border bg-card p-5">
          <h4 className="mb-4 text-lg font-semibold">Contact {booking.patientName}</h4>
          <div className="space-y-4">
            <label className="block text-sm font-medium">Subject
              <input type="text" value={subject} onChange={(event) => onSubjectChange(event.target.value)} placeholder="Email subject" disabled={sending} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
            </label>
            <label className="block text-sm font-medium">Message
              <textarea value={message} onChange={(event) => onMessageChange(event.target.value)} rows={6} placeholder="Write your message to the patient..." disabled={sending} className="mt-1 w-full resize-none rounded-md border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
            </label>
            <Feedback error={sendError} success={sendSuccess} />
            <div className="flex gap-3">
              <button type="button" onClick={onCloseContact} disabled={sending} className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50">Cancel</button>
              <button type="button" onClick={onSendEmail} disabled={sending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">{sending ? "Sending..." : "Send Email"}</button>
            </div>
          </div>
        </section>
      )} 
      */}
    </div>
  );
}

function Feedback({ error, success }: { error?: string | null; success?: string | null }) {
  if (error) return <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>;
  if (success) return <p className="mt-3 text-sm text-green-600">{success}</p>;
  return null;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div><p className="text-sm text-muted-foreground">{label}</p><p className="font-medium">{value}</p></div>;
}
