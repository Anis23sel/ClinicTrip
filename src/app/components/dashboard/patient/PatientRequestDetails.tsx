"use client";

import { useEffect, useState } from "react";
import { BedDouble, CalendarDays, Car, Check, Clock3, MapPin, Stethoscope } from "lucide-react";
import { createClient } from "@/app/utils/supabase/client";

type RequestDetails = {
  id: string;
  clinicId: string;
  clinicName: string;
  address: string;
  country: string;
  procedure: string;
  doctor: string;
  startDate: string | null;
  endDate: string | null;
  finalStartDate: string | null;
  finalEndDate: string | null;
  price: number | null;
  recoveryDays: number;
  clinicApproved: boolean;
};

type AccommodationOption = {
  id: string;
  name: string;
  detail: string;
  roomName: string;
  price: number;
};

function formatDate(value: string | null) {
  if (!value) return "Not specified";
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}

function addDays(value: string | null, days: number) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysBetween(startDate: string | null, endDate: string | null) {
  if (!startDate || !endDate) return null;
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

function SelectionRadio({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
        selected ? "border-primary" : "border-muted-foreground"
      }`}
    >
      {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
    </span>
  );
}

export default function PatientRequestDetails({ requestId }: { requestId: string | null }) {
  const [supabase] = useState(() => createClient());
  const [details, setDetails] = useState<RequestDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accommodationId, setAccommodationId] = useState("");
  const [accommodationOptions, setAccommodationOptions] = useState<AccommodationOption[]>([]);
  const [accommodationsLoading, setAccommodationsLoading] = useState(true);
  const [accommodationError, setAccommodationError] = useState("");
  const [accommodationNotNeeded, setAccommodationNotNeeded] = useState(false);
  const [checkOutByRequest, setCheckOutByRequest] = useState<Record<string, string>>({});
  const [transferChoice, setTransferChoice] = useState<"needed" | "not_needed" | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadDetails = async () => {
      if (!requestId) {
        setError("No consultation was specified.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user) throw new Error("Please sign in to view this consultation.");

        const { data: profile, error: profileError } = await supabase.from("profiles").select("id").eq("user_id", user.id).single();
        if (profileError || !profile) throw new Error("We could not find your patient profile.");
        const { data: patient, error: patientError } = await supabase.from("patients").select("id").eq("profile_id", profile.id).maybeSingle();
        if (patientError || !patient) throw new Error("No patient record is linked to your account.");

        const { data: request, error: requestError } = await supabase
          .from("Patient_request")
          .select("id, id_clinic, id_patient, procedure, start_date, end_date, final_start_date, final_end_date, doctor_id, price, recovery_days, clinic_decision")
          .eq("id", requestId)
          .eq("id_patient", patient.id)
          .maybeSingle();
        if (requestError || !request) throw new Error("This consultation could not be found.");

        const [{ data: clinic, error: clinicError }, doctorResult] = await Promise.all([
          supabase.from("clinics").select("id, clinic_name, address, country").eq("id", request.id_clinic).maybeSingle(),
          request.doctor_id
            ? supabase.from("doctors").select("first_name, last_name").eq("id", request.doctor_id).maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        ]);
        if (clinicError) throw clinicError;
        if (doctorResult.error) throw doctorResult.error;
        if (!clinic) throw new Error("The clinic linked to this consultation could not be found.");

        if (!cancelled) setDetails({
          id: String(request.id),
          clinicId: String(request.id_clinic),
          clinicName: clinic.clinic_name || "Clinic",
          address: clinic.address || "",
          country: clinic.country || "",
          procedure: request.procedure || "Consultation",
          doctor: doctorResult.data ? `${doctorResult.data.first_name || ""} ${doctorResult.data.last_name || ""}`.trim() : "Not assigned",
          startDate: request.start_date,
          endDate: request.end_date,
          finalStartDate: request.final_start_date,
          finalEndDate: request.final_end_date,
          price: request.price === null ? null : Number(request.price),
          recoveryDays: Number(request.recovery_days ?? 0),
          clinicApproved: request.clinic_decision ?? false,
        });
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "We could not load this consultation.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadDetails();
    return () => { cancelled = true; };
  }, [requestId, supabase]);

  useEffect(() => {
    let cancelled = false;
    const loadAccommodations = async () => {
      try {
        const [{ data: properties, error: propertyError }, { data: rooms, error: roomsError }] = await Promise.all([
          supabase
            .from("accommodations")
            .select("id, name, city, distance_from_clinic")
            .eq("is_active", true)
            .order("name"),
          supabase
            .from("accommodation_rooms")
            .select("id, accommodation_id, room_name, price_per_night, available_rooms")
            .eq("is_active", true)
            .gt("available_rooms", 0)
            .order("price_per_night"),
        ]);
        if (propertyError) throw propertyError;
        if (roomsError) throw roomsError;

        const availableOptions = (properties ?? []).flatMap((property) => {
          const location = [property.city, property.distance_from_clinic].filter(Boolean).join(" · ");
          return (rooms ?? [])
            .filter((room) => room.accommodation_id === property.id)
            .map((room) => ({
              id: room.id,
              name: property.name,
              detail: [room.room_name, `${room.available_rooms} available`, location].filter(Boolean).join(" · "),
              roomName: room.room_name,
              price: Number(room.price_per_night),
            }));
        });

        if (!cancelled) {
          setAccommodationOptions(availableOptions);
          setAccommodationId((current) => availableOptions.some((option) => option.id === current) ? current : "");
          setAccommodationError("");
        }
      } catch (loadError) {
        if (!cancelled) setAccommodationError(loadError instanceof Error ? loadError.message : "We couldn't load accommodation options.");
      } finally {
        if (!cancelled) setAccommodationsLoading(false);
      }
    };

    void loadAccommodations();
    const channel = supabase
      .channel("patient-accommodations")
      .on("postgres_changes", { event: "*", schema: "public", table: "accommodations" }, () => {
        void loadAccommodations();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "accommodation_rooms" }, () => {
        void loadAccommodations();
      })
      .subscribe((status) => {
        if ((status === "CHANNEL_ERROR" || status === "TIMED_OUT") && !cancelled) {
          setAccommodationError("Live accommodation updates are unavailable. Refresh to reload the latest options.");
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [supabase]);

  const clinicIntervalNights = daysBetween(details?.finalStartDate ?? null, details?.finalEndDate ?? null);
  const hasConfirmedInterval = clinicIntervalNights !== null && clinicIntervalNights >= 0;
  const minimumNights = hasConfirmedInterval
    ? clinicIntervalNights + (details?.recoveryDays ?? 0) + 1
    : 0;

  if (loading) return <p className="py-12 text-center text-muted-foreground">Loading consultation details...</p>;
  if (error || !details) return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-destructive">{error || "Consultation not found."}</p>;

  const checkInDate = hasConfirmedInterval ? details.finalStartDate : null;
  const minimumCheckOutDate = checkInDate
    ? addDays(checkInDate, minimumNights)
    : null;
  const selectedCheckOutDate =
    checkOutByRequest[details.id] && minimumCheckOutDate
      ? checkOutByRequest[details.id] >= minimumCheckOutDate
        ? checkOutByRequest[details.id]
        : minimumCheckOutDate
      : minimumCheckOutDate;
  const nights = daysBetween(checkInDate, selectedCheckOutDate) ?? 0;
  const accommodation = hasConfirmedInterval && !accommodationNotNeeded
    ? accommodationOptions.find((option) => option.id === accommodationId)
    : undefined;
  const extraNights = Math.max(0, nights - minimumNights);
  const checkOutDate = selectedCheckOutDate;
  const accommodationTotal = accommodation ? accommodation.price * nights : 0;
  const clinicTripFee = 100;
  const transferSelected = transferChoice === "needed";
  const clinicPaymentAtClinic =
    details.price === null
      ? null
      : Math.max(0, details.price - clinicTripFee) + accommodationTotal + (transferSelected ? 80 : 0);
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
  const optionalLocked = !details.clinicApproved;

  return (
    <section aria-labelledby="request-details-heading" className="space-y-6">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <header>
            <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Consultation</p>
            <h2 id="request-details-heading" className="mt-1 text-2xl font-bold">Request details</h2>
            <p className="mt-2 text-muted-foreground">Your clinic has to approve the consultation before you can add accommodation or transfers.</p>
          </header>

      <div className="flex flex-col gap-5">
        <article className="rounded-xl border-2 border-primary bg-card p-5 shadow-sm shadow-deep-clay-brown/5 transition-shadow hover:shadow-lg hover:shadow-deep-clay-brown/10">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-lg bg-primary/10 p-2 text-primary"><Stethoscope size={20} /></span>
            <div><h3 className="text-lg font-semibold">Clinic</h3><p className="text-sm text-muted-foreground">Your selected consultation</p></div>
          </div>
          <div className="space-y-4">
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Clinic</p><p className="mt-1 font-semibold">{details.clinicName}</p></div>
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Procedure</p><p className="mt-1 font-medium">{details.procedure}</p></div>
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Doctor</p><p className="mt-1 font-medium">{details.doctor}</p></div>
            <div className="flex gap-2 text-sm text-muted-foreground"><MapPin size={16} className="mt-0.5 shrink-0 text-primary" />{[details.address, details.country].filter(Boolean).join(", ") || "Location not specified"}</div>
            <div className="flex gap-2 text-sm text-muted-foreground"><CalendarDays size={16} className="mt-0.5 shrink-0 text-primary" /><span>Requested: {formatDate(details.startDate)}{details.endDate && details.endDate !== details.startDate ? ` – ${formatDate(details.endDate)}` : ""}</span></div>
            {(details.finalStartDate || details.finalEndDate) && <div className="flex gap-2 text-sm text-muted-foreground"><CalendarDays size={16} className="mt-0.5 shrink-0 text-primary" /><span>Clinic dates: {formatDate(details.finalStartDate)}{details.finalEndDate && details.finalEndDate !== details.finalStartDate ? ` – ${formatDate(details.finalEndDate)}` : ""}</span></div>}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm text-muted-foreground">Consultation price</span><span className="font-bold text-primary">{details.price === null ? "Pending" : money(details.price)}</span>
          </div>
          <div className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${details.clinicApproved ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
            {details.clinicApproved ? <Check size={15} /> : <Clock3 size={15} />}{details.clinicApproved ? "Approved by clinic" : "Awaiting clinic approval"}
          </div>
        </article>

        <article className={`relative rounded-xl border border-border bg-card p-5 shadow-sm shadow-deep-clay-brown/5 transition-all hover:shadow-lg hover:shadow-deep-clay-brown/10 ${optionalLocked ? "pointer-events-none select-none opacity-45 grayscale" : ""}`}>
          <div className="mb-5 flex items-center gap-3"><span className="rounded-lg bg-primary/10 p-2 text-primary"><BedDouble size={20} /></span><div><h3 className="text-lg font-semibold">Accommodation</h3><p className="text-sm text-muted-foreground">Choose a partner hotel</p></div></div>
          <div className="space-y-3">
            {accommodationsLoading && <p className="py-3 text-sm text-muted-foreground">Loading available accommodations...</p>}
            {accommodationError && <p role="alert" className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">{accommodationError}</p>}
            {!accommodationsLoading && !accommodationError && accommodationOptions.length === 0 && (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No partner accommodations with available rooms are listed right now.</p>
            )}
            {accommodationOptions.map((option) => (
              <button
                type="button"
                key={option.id}
                aria-pressed={!accommodationNotNeeded && accommodationId === option.id}
                disabled={!hasConfirmedInterval || accommodationsLoading}
                onClick={() => {
                  setAccommodationNotNeeded(false);
                  setAccommodationId(option.id);
                }}
                className={`w-full rounded-xl border p-4 text-left transition-all hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 ${!accommodationNotNeeded && accommodationId === option.id ? "border-2 border-primary bg-soft-clay" : "border-border bg-card"}`}
              >
                <span className="flex items-start gap-4">
                  <span className="mt-1"><SelectionRadio selected={!accommodationNotNeeded && accommodationId === option.id} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{option.name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{option.detail}</span>
                    <span className="mt-3 block font-semibold text-primary">{money(option.price)} / night</span>
                  </span>
                </span>
              </button>
            ))}
            <button
              type="button"
              aria-pressed={accommodationNotNeeded}
              disabled={!hasConfirmedInterval}
              onClick={() => {
                setAccommodationNotNeeded(true);
                setAccommodationId("");
              }}
              className={`w-full rounded-xl border p-4 text-left transition-all hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 ${accommodationNotNeeded ? "border-2 border-primary bg-soft-clay" : "border-border bg-card"}`}
            >
              <span className="flex items-start gap-4">
                <span className="mt-1"><SelectionRadio selected={accommodationNotNeeded} /></span>
                <span>
                  <span className="block font-semibold">Accommodation not needed</span>
                  <span className="mt-1 block text-xs text-muted-foreground">I will arrange my own accommodation.</span>
                </span>
              </span>
            </button>
          </div>
          {!hasConfirmedInterval && <p role="status" className="mt-3 text-sm text-muted-foreground">Accommodation dates will be available after the clinic confirms both procedure dates.</p>}
          {accommodation && (
            <div className="mt-4 space-y-2">
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-sm font-medium">Agreed stay</p>
                <p className="mt-1 text-sm text-primary">
                  {minimumNights} night{minimumNights === 1 ? "" : "s"}
                </p>
              </div>
              <label htmlFor="accommodation-check-out" className="block text-sm">
                Extend stay until
                <input
                  id="accommodation-check-out"
                  type="date"
                  min={minimumCheckOutDate ?? undefined}
                  value={checkOutDate ?? ""}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    if (!value || (minimumCheckOutDate && value < minimumCheckOutDate)) return;
                    setCheckOutByRequest((current) => ({
                      ...current,
                      [details.id]: value,
                    }));
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2"
                />
              </label>
              {extraNights > 0 && (
                <p className="text-xs font-medium text-primary">
                  Extended by {extraNights} night{extraNights === 1 ? "" : "s"}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Agreed stay is fixed at {minimumNights} nights. Use the calendar only to extend beyond the agreed checkout date.
              </p>
              <p className="text-xs text-muted-foreground">
                Clinic-confirmed check-in: {formatDate(checkInDate)}
                {checkOutDate ? ` · Check-out after recovery: ${formatDate(checkOutDate)}` : ""}
              </p>
            </div>
          )}
          {optionalLocked && <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/20 p-5 text-center"><p className="rounded-lg bg-card/95 px-4 py-3 text-sm font-medium shadow">Available after clinic approval</p></div>}
        </article>


<article className={`relative rounded-xl border border-border bg-card p-5 shadow-sm shadow-deep-clay-brown/5 transition-all hover:shadow-lg hover:shadow-deep-clay-brown/10 ${optionalLocked ? "pointer-events-none select-none opacity-45 grayscale" : ""}`}>
  <div className="mb-5 flex items-center gap-3">
    <span className="rounded-lg bg-primary/10 p-2 text-primary">
      <Car size={20} />
    </span>
    <div>
      <h3 className="text-lg font-semibold">Transfer</h3>
      <p className="text-sm text-muted-foreground">Airport and clinic rides</p>
    </div>
  </div>

  <div className="space-y-3">
    <button
      type="button"
      aria-pressed={transferChoice === "needed"}
      onClick={() => setTransferChoice("needed")}
      className={`w-full rounded-xl border p-4 text-left transition-all hover:border-primary/50 ${transferChoice === "needed" ? "border-2 border-primary bg-soft-clay" : "border-border bg-card"}`}
    >
      <span className="flex items-start gap-4">
        <span className="mt-1"><SelectionRadio selected={transferChoice === "needed"} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Complete transfer package</span>
          <span className="mt-1 block text-xs leading-5 text-muted-foreground">
            Round-trip airport pickup and daily hotel to clinic rides.
          </span>
          <span className="mt-3 block text-lg font-bold text-primary">
            {money(80)} total
          </span>
        </span>
      </span>
    </button>

    <button
      type="button"
      aria-pressed={transferChoice === "not_needed"}
      onClick={() => setTransferChoice("not_needed")}
      className={`w-full rounded-xl border p-4 text-left transition-all hover:border-primary/50 ${transferChoice === "not_needed" ? "border-2 border-primary bg-soft-clay" : "border-border bg-card"}`}
    >
      <span className="flex items-start gap-4">
        <span className="mt-1"><SelectionRadio selected={transferChoice === "not_needed"} /></span>
        <span>
          <span className="block font-semibold">Clinic transfers not needed</span>
          <span className="mt-1 block text-xs text-muted-foreground">
            I will arrange my own airport and clinic transportation.
          </span>
        </span>
      </span>
    </button>
  </div>

  {optionalLocked && (
    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/20 p-5 text-center">
      <p className="rounded-lg bg-card/95 px-4 py-3 text-sm font-medium shadow">
        Available after clinic approval
      </p>
    </div>
  )}
</article>

      </div>
        </div>




<aside
  className="overflow-hidden rounded-2xl border border-border bg-card shadow-md shadow-primary/5 transition-shadow hover:shadow-xl hover:shadow-primary/10 xl:sticky xl:top-24"
  aria-live="polite"
>
  <div className="border-b border-border bg-primary/[0.04] px-5 py-4 sm:px-6">
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
      Booking summary
    </p>
    <h3 className="mt-1 text-2xl font-bold">Your booking</h3>
  </div>

  <div className="space-y-4 p-5 sm:p-6">
    <div className="space-y-1 border-b border-border pb-4">
      <div className="flex items-center justify-between gap-4 text-sm">
        <span className="text-muted-foreground">Clinic treatment</span>
        <span className="font-semibold">
          {details.price === null ? "Pending" : money(details.price)}
        </span>
      </div>
      <p className="font-semibold">{details.procedure}</p>
      <p className="text-sm text-muted-foreground">{details.clinicName}</p>
      <p className="text-xs text-muted-foreground">
        {formatDate(details.finalStartDate || details.startDate)}
        {(details.finalEndDate || details.endDate)
          ? ` – ${formatDate(details.finalEndDate || details.endDate)}`
          : ""}
      </p>
    </div>

    {accommodation && (
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4 text-sm">
        <span>
          <span className="block font-medium">Accommodation</span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {accommodation.name} · {nights} night{nights === 1 ? "" : "s"}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
          {accommodation.roomName}
          </span>
        </span>
        <span className="font-semibold">{money(accommodationTotal)}</span>
      </div>
    )}

    {transferSelected && (
      <div className="flex justify-between gap-4 border-b border-border pb-4 text-sm">
        <span className="font-medium">Transfer package</span>
        <span className="font-semibold">{money(80)}</span>
      </div>
    )}

    {details.price === null && (
      <p className="text-xs text-muted-foreground">
        The clinic has not set the consultation price yet.
      </p>
    )}

    {/* Total amount payable directly at the clinic */}
    <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
      <div>
        <p className="text-sm font-semibold text-muted-foreground">
          Total payment at clinic
        </p>
        <p className="text-xs text-muted-foreground">
          {details.price === null
            ? "Processing fee deduction pending"
            : `Procedure ${money(details.price)} - processing fee ${money(clinicTripFee)}${accommodationTotal > 0 || transferSelected ? " + selected extras" : ""}`}
        </p>
      </div>
      <span className="text-sm font-semibold text-muted-foreground">
        {clinicPaymentAtClinic === null ? "Pending" : money(clinicPaymentAtClinic)}
      </span>
    </div>

    {/* Highlighted ClinicTrip processing fee */}
    <div className="flex items-center justify-between gap-4 rounded-xl border border-primary/25 bg-primary/5 p-4">
      <span>
        <span className="block text-base font-bold">
          ClinicTrip processing fee
        </span>
        <span className="text-xs text-muted-foreground">
          Service fee to be paid through ClinicTrip.
        </span>
      </span>
      <span className="text-2xl font-extrabold text-primary">
        {money(clinicTripFee)}
      </span>
    </div>

    <button
      type="button"
      className="w-full rounded-xl bg-orange-500 px-5 py-4 text-base font-bold text-white shadow-md shadow-orange-500/20 transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
    >
      Reserve
    </button>
  </div>
</aside>



      </div>
    </section>
  );
}
