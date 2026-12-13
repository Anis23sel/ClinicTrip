"use client";

import { useEffect, useState } from "react";
import { Plane, BedDouble, CalendarCheck2, CalendarDays, Car, Check, CircleHelp, Clock3, Image as ImageIcon, MapPin, ShieldCheck, Stethoscope, X } from "lucide-react";
import { createClient } from "@/app/utils/supabase/client";
import { RequestDetailsSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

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
  inquiryCompleted: boolean;
  clinicApproved: boolean;
  patientAccepted: boolean;
  cancelledAt: string | null;
};

type ConsultationStatus = {
  label: "Request submitted" | "Under review" | "Confirmation required" | "Case declined" | "Confirmed";
  color: string;
  icon: "clock" | "check" | "declined";
};

function getConsultationStatus(details: Pick<RequestDetails, "inquiryCompleted" | "clinicApproved" | "patientAccepted" | "cancelledAt">): ConsultationStatus {
  if (details.cancelledAt) {
    return { label: "Case declined", color: "bg-accent text-muted-foreground", icon: "declined" };
  }

  if (details.clinicApproved && details.patientAccepted) {
    return { label: "Confirmed", color: "bg-primary text-primary-foreground", icon: "check" };
  }

  if (details.clinicApproved) {
    return { label: "Confirmation required", color: "bg-blush-terracotta/60 text-deep-clay-brown", icon: "check" };
  }

  if (details.inquiryCompleted) {
    return { label: "Under review", color: "bg-blush-terracotta/35 text-burnt-sienna", icon: "clock" };
  }

  return { label: "Request submitted", color: "bg-blush-terracotta/60 text-deep-clay-brown", icon: "clock" };
}

type AccommodationOption = {
  id: string;
  name: string;
  city: string;
  distanceFromClinic: string;
  rooms: RoomOption[];
  services: ServiceOption[];
  transfers: TransferOption[];
};

type RoomOption = {
  id: string;
  name: string;
  price: number;
  available: number;
};

type ServiceOption = {
  id: string;
  name: string;
  isIncluded: boolean;
  price: number;
};

type TransferOption = {
  id: string;
  name: string;
  description: string;
  price: number;
};

type TransferSelection =
  | { type: "transfer"; transferId: string }
  | { type: "not_needed" }
  | null;

type PaymentVerification = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  companionFirstName: string;
  companionLastName: string;
  companionEmail: string;
  companionPhone: string;
  hasCompanion: boolean;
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
  const [roomId, setRoomId] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [accommodationOptions, setAccommodationOptions] = useState<AccommodationOption[]>([]);
  const [previewAccommodation, setPreviewAccommodation] = useState<AccommodationOption | null>(null);
  const [accommodationsLoading, setAccommodationsLoading] = useState(true);
  const [accommodationError, setAccommodationError] = useState("");
  const [accommodationNotNeeded, setAccommodationNotNeeded] = useState(true);
  const [checkOutByRequest, setCheckOutByRequest] = useState<Record<string, string>>({});
  const [transferSelection, setTransferSelection] = useState<TransferSelection>(null);
  const [paymentVerificationOpen, setPaymentVerificationOpen] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState("");
  const [verification, setVerification] = useState<PaymentVerification>({
    firstName: "", lastName: "", email: "", phone: "", city: "", country: "",
    companionFirstName: "", companionLastName: "", companionEmail: "", companionPhone: "", hasCompanion: false,
  });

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
        const { data: patient, error: patientError } = await supabase.from("patients").select("id, first_name, last_name, phone").eq("profile_id", profile.id).maybeSingle();
        if (patientError || !patient) throw new Error("No patient record is linked to your account.");
        const userMetadata = user.user_metadata ?? {};
        setVerification((current) => ({
          ...current,
          firstName: patient.first_name ?? "",
          lastName: patient.last_name ?? "",
          email: user.email ?? "",
          phone: patient.phone ?? "",
          city: typeof userMetadata.city === "string" ? userMetadata.city : "",
          country: typeof userMetadata.country === "string" ? userMetadata.country : "",
        }));

        const { data: request, error: requestError } = await supabase
          .from("Patient_request")
          .select("id, id_clinic, id_patient, procedure, start_date, end_date, final_start_date, final_end_date, doctor_id, price, recovery_days, inquiry_completed, clinic_decision, patient_decision, cancelled_at")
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
          inquiryCompleted: request.inquiry_completed ?? false,
          clinicApproved: request.clinic_decision ?? false,
          patientAccepted: request.patient_decision ?? false,
          cancelledAt: request.cancelled_at,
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
      if (!details?.clinicId) return;
      try {
        const { data: links, error: linksError } = await supabase
          .from("clinic_accommodations")
          .select("accommodation_id")
          .eq("clinic_id", details.clinicId);
        if (linksError) throw linksError;

        const accommodationIds = [...new Set((links ?? []).map((link) => String(link.accommodation_id)))];
        if (accommodationIds.length === 0) {
          if (!cancelled) {
            setAccommodationOptions([]);
            setAccommodationId("");
            setRoomId("");
            setSelectedServiceIds([]);
            setAccommodationError("");
          }
          return;
        }

        const [
          { data: properties, error: propertyError },
          { data: rooms, error: roomsError },
          { data: transfers, error: transfersError },
          { data: services, error: servicesError },
        ] = await Promise.all([
          supabase
            .from("accommodations")
            .select("id, name, city, distance_from_clinic")
            .in("id", accommodationIds)
            .eq("is_active", true)
            .order("name"),
          supabase
            .from("accommodation_rooms")
            .select("id, accommodation_id, room_name, price_per_night, available_rooms")
            .in("accommodation_id", accommodationIds)
            .eq("is_active", true)
            .gt("available_rooms", 0)
            .order("price_per_night"),
          supabase
            .from("accommodation_transfers")
            .select("id, accommodation_id, name, description, price")
            .in("accommodation_id", accommodationIds)
            .eq("is_active", true)
            .order("name"),
          supabase
            .from("accommodation_services")
            .select("id, accommodation_id, name, is_included, price")
            .in("accommodation_id", accommodationIds)
            .eq("is_active", true)
            .order("name"),
        ]);
        if (propertyError) throw propertyError;
        if (roomsError) throw roomsError;
        if (transfersError) throw transfersError;
        if (servicesError) throw servicesError;

        const roomsByAccommodation = new Map<string, RoomOption[]>();
        (rooms ?? []).forEach((room) => {
          const accommodationId = String(room.accommodation_id);
          const availableRooms = roomsByAccommodation.get(accommodationId) ?? [];
          availableRooms.push({
            id: String(room.id),
            name: room.room_name,
            price: Number(room.price_per_night),
            available: Number(room.available_rooms),
          });
          roomsByAccommodation.set(accommodationId, availableRooms);
        });

        const transfersByAccommodation = new Map<string, TransferOption[]>();
        (transfers ?? []).forEach((transfer) => {
          const accommodationId = String(transfer.accommodation_id);
          const options = transfersByAccommodation.get(accommodationId) ?? [];
          options.push({
            id: String(transfer.id),
            name: transfer.name,
            description: transfer.description ?? "",
            price: Number(transfer.price),
          });
          transfersByAccommodation.set(accommodationId, options);
        });

        const servicesByAccommodation = new Map<string, ServiceOption[]>();
        (services ?? []).forEach((service) => {
          const accommodationId = String(service.accommodation_id);
          const accommodationServices = servicesByAccommodation.get(accommodationId) ?? [];
          accommodationServices.push({
            id: String(service.id),
            name: service.name,
            isIncluded: Boolean(service.is_included),
            price: Number(service.price),
          });
          servicesByAccommodation.set(accommodationId, accommodationServices);
        });

        const availableOptions = (properties ?? [])
          .map((property) => ({
            id: String(property.id),
            name: property.name,
            city: property.city ?? "",
            distanceFromClinic: property.distance_from_clinic === null
              ? ""
              : String(property.distance_from_clinic),
            rooms: roomsByAccommodation.get(String(property.id)) ?? [],
            transfers: transfersByAccommodation.get(String(property.id)) ?? [],
            services: servicesByAccommodation.get(String(property.id)) ?? [],
          }))
          .filter((property) => property.rooms.length > 0);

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
      .on("postgres_changes", { event: "*", schema: "public", table: "clinic_accommodations" }, () => {
        void loadAccommodations();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "accommodations" }, () => {
        void loadAccommodations();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "accommodation_rooms" }, () => {
        void loadAccommodations();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "accommodation_transfers" }, () => {
        void loadAccommodations();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "accommodation_services" }, () => {
        void loadAccommodations();
      })
      .subscribe((status) => {
        if ((status === "CHANNEL_ERROR" || status === "TIMED_OUT") && !cancelled) {
          setAccommodationError("Live trip option updates are unavailable. Refresh to reload the latest options.");
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [details?.clinicId, supabase]);

  const clinicIntervalNights = daysBetween(details?.finalStartDate ?? null, details?.finalEndDate ?? null);
  const hasConfirmedInterval = clinicIntervalNights !== null && clinicIntervalNights >= 0;
  const minimumNights = hasConfirmedInterval
    ? clinicIntervalNights + (details?.recoveryDays ?? 0) + 1
    : 0;

  if (loading) return <RequestDetailsSkeleton />;
  if (error || !details) return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-destructive">{error || "Consultation not found."}</p>;
  const requestDetailsId = details.id;
  const consultationStatus = getConsultationStatus(details);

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
  const selectedRoom = accommodation?.rooms.find((room) => room.id === roomId);
  const selectedServices = selectedRoom
    ? accommodation?.services.filter((service) => selectedServiceIds.includes(service.id)) ?? []
    : [];
  const extraNights = Math.max(0, nights - minimumNights);
  const checkOutDate = selectedCheckOutDate;
  const roomTotal = selectedRoom ? selectedRoom.price * nights : 0;
  const serviceTotal = selectedServices.reduce((total, service) => total + (service.isIncluded ? 0 : service.price), 0) * nights;
  const accommodationTotal = roomTotal + serviceTotal;
  const selectedTransfer = accommodation && transferSelection?.type === "transfer"
    ? accommodation.transfers.find((transfer) => transfer.id === transferSelection.transferId)
    : undefined;
  const clinicTripFee = 120;
  const transferSelected = Boolean(selectedTransfer);
  const transferTotal = selectedTransfer?.price ?? 0;
  const hotelPaymentTotal = accommodationTotal + transferTotal;
  const bookingAccepted = details.clinicApproved && details.patientAccepted && !details.cancelledAt;
  const lockedOptionsMessage = details.cancelledAt
    ? "Consultation cancelled"
    : !details.clinicApproved
      ? "Available after clinic approval"
      : "Available after patient acceptance";
  const paymentLockMessage = details.cancelledAt
    ? "This consultation is cancelled. Payment and add-ons are unavailable."
    : details.clinicApproved && !details.patientAccepted
      ? "Accept the clinic's proposal to unlock payment and add-ons."
      : "Payment and add-ons are available once the consultation is accepted.";
  const clinicPaymentAtClinic = details.price === null || !bookingAccepted ? null : details.price;
  const money = (value: number, currency = "USD") => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  const optionalLocked = !bookingAccepted;
  const paymentVerificationInputClass = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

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
            <span className="rounded-full bg-soft-clay p-2 text-primary"><Stethoscope size={20} /></span>
            <div><h3 className="text-lg font-semibold">Clinic</h3><p className="text-sm text-muted-foreground">Your selected consultation</p></div>
          </div>
          <div className="space-y-4">
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Clinic</p><p className="mt-1 font-semibold">{details.clinicName}</p></div>
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Procedure</p><p className="mt-1 font-medium">{details.procedure}</p></div>
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Doctor</p><p className="mt-1 font-medium">{details.doctor}</p></div>
            <div className="flex gap-2 text-sm text-muted-foreground"><MapPin size={16} className="mt-0.5 shrink-0 text-primary" />{[details.address, details.country].filter(Boolean).join(", ") || "Location not specified"}</div>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm text-muted-foreground">Consultation price</span><span className="font-bold text-primary">{details.price === null ? "Pending" : money(details.price)}</span>
          </div>
          <div className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${consultationStatus.color}`}>
            {consultationStatus.icon === "check" ? <Check size={15} /> : consultationStatus.icon === "declined" ? <X size={15} /> : <Clock3 size={15} />}
            {consultationStatus.label}
          </div>
        </article>

        <article className={`relative rounded-xl border border-border bg-card p-5 shadow-sm shadow-deep-clay-brown/5 transition-all hover:shadow-lg hover:shadow-deep-clay-brown/10 ${optionalLocked ? "pointer-events-none select-none opacity-45 grayscale" : ""}`}>
          <div className="mb-5 flex items-center gap-3"><span className="rounded-full bg-soft-clay p-2 text-primary"><Plane size={20} /></span><div><h3 className="text-lg font-semibold">Trip (Hotel &amp; Transfer)</h3><p className="text-sm text-muted-foreground">Choose a hotel, room type, services and transfer.</p></div></div>
          <div className="space-y-3">
            {accommodationsLoading && (
              <div className="space-y-3 py-1">
                {[1, 2].map((item) => (
                  <div key={item} className="flex items-center gap-4 rounded-xl border border-border p-4 animate-pulse">
                    <div className="h-20 w-24 shrink-0 rounded-lg bg-muted sm:h-24 sm:w-32" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 w-40 rounded bg-muted" />
                      <div className="h-3 w-56 rounded bg-muted" />
                      <div className="h-4 w-24 rounded bg-primary/20" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {accommodationError && <p role="alert" className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">{accommodationError}</p>}
            {!accommodationsLoading && !accommodationError && accommodationOptions.length === 0 && (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No partner accommodations with available rooms are listed right now.</p>
            )}
            {accommodationOptions.map((option) => {
              const isSelected = !accommodationNotNeeded && accommodationId === option.id;
              const selectedRoomForOption = isSelected
                ? option.rooms.find((room) => room.id === roomId)
                : undefined;

              return (
                <article
                  key={option.id}
                  className={`rounded-xl border p-3 transition-all sm:p-4 ${isSelected ? "border-2 border-primary" : "border-border bg-card hover:border-primary/50"}`}
                >
                  <div className={`flex items-center gap-3 rounded-lg border p-3 transition-all sm:gap-4 ${isSelected ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"}`}>
                    <button
                      type="button"
                      aria-label={`Preview photo for ${option.name}`}
                      onClick={() => setPreviewAccommodation(option)}
                      className="flex h-20 w-24 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-background shadow-md shadow-primary/10 transition hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-24 sm:w-32"
                    >
                      <ImageIcon size={28} strokeWidth={1.5} className="text-primary/50" />
                    </button>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      disabled={!hasConfirmedInterval || accommodationsLoading}
                      onClick={() => {
                        if (!isSelected) {
                          setRoomId("");
                          setSelectedServiceIds([]);
                          setTransferSelection(null);
                        }
                        setAccommodationNotNeeded(false);
                        setAccommodationId(option.id);
                      }}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left disabled:cursor-not-allowed disabled:opacity-50 sm:gap-4"
                    >
                      <span className="mt-1 shrink-0"><SelectionRadio selected={isSelected} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{option.name}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {[option.city, option.distanceFromClinic].filter(Boolean).join(" · ") || "Location unavailable"}
                        </span>
                        <span className="mt-2 block text-sm font-medium text-primary">
                          {option.rooms.length} room type{option.rooms.length === 1 ? "" : "s"} available
                        </span>
                      </span>
                    </button>
                  </div>

                  {isSelected && (
                    <div className="mt-4 space-y-5 border-t border-border pt-4">
                      <section aria-label={`Room types at ${option.name}`}>
                        <h4 className="mb-2 text-sm font-semibold">Choose a room type</h4>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {option.rooms.map((room) => {
                            const selected = roomId === room.id;
                            return (
                              <button
                                key={room.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setRoomId(room.id)}
                                className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-all hover:border-primary/50 ${selected ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"}`}
                              >
                                <span className="mt-1"><SelectionRadio selected={selected} /></span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-semibold">{room.name}</span>
                                  <span className="mt-1 block text-xs text-muted-foreground">{room.available} available</span>
                                </span>
                                <span className="shrink-0 text-sm font-bold text-primary">{money(room.price)} / night</span>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {selectedRoomForOption && (
                        <div className="space-y-2">
                          <div className="rounded-lg border border-border bg-background p-3">
                            <p className="text-sm font-medium">Agreed stay</p>
                            <p className="mt-1 text-sm text-primary">
                              {minimumNights} night{minimumNights === 1 ? "" : "s"}
                            </p>
                          </div>
                          <label htmlFor={`accommodation-check-out-${option.id}`} className="block text-sm">
                            Extend stay until
                            <input
                              id={`accommodation-check-out-${option.id}`}
                              type="date"
                              min={minimumCheckOutDate ?? undefined}
                              value={checkOutDate ?? ""}
                              onChange={(event) => {
                                const value = event.currentTarget.value;
                                if (!value || (minimumCheckOutDate && value < minimumCheckOutDate)) return;
                                setCheckOutByRequest((current) => ({ ...current, [requestDetailsId]: value }));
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

                      <section aria-label={`Services at ${option.name}`}>
                        <h4 className="mb-2 text-sm font-semibold">Hotel services</h4>
                        {option.services.length > 0 ? (
                          <div className="space-y-2">
                            {option.services.map((service) => {
                              const selected = selectedServiceIds.includes(service.id);
                              return service.isIncluded ? (
                                <div key={service.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3">
                                  <span className="text-sm">{service.name}</span>
                                  <span className="shrink-0 text-sm font-semibold text-primary">Included</span>
                                </div>
                              ) : (
                                <label
                                  key={service.id}
                                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 ${selected ? "border-primary bg-soft-clay" : "border-border bg-background"} ${!selectedRoomForOption ? "cursor-not-allowed opacity-60" : ""}`}
                                >
                                  <span className="flex min-w-0 items-center gap-3">
                                    <input
                                      type="checkbox"
                                      checked={selected}
                                      disabled={!selectedRoomForOption}
                                      onChange={(event) => setSelectedServiceIds((current) =>
                                        event.target.checked
                                          ? [...current, service.id]
                                          : current.filter((id) => id !== service.id)
                                      )}
                                      className="h-4 w-4 accent-primary"
                                    />
                                    <span className="text-sm">{service.name}</span>
                                  </span>
                                  <span className="shrink-0 text-sm font-semibold text-primary">+{money(service.price)} / night</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
                            No hotel services are listed.
                          </p>
                        )}
                        {!selectedRoomForOption && option.services.some((service) => !service.isIncluded) && (
                          <p className="mt-2 text-xs text-muted-foreground">Choose a room type before adding paid services.</p>
                        )}
                      </section>

                      <section className="border-t border-border pt-4" aria-label={`Transfers from ${option.name}`}>
                        <div className="mb-3 flex items-center gap-2">
                          <Car size={18} className="text-primary" aria-hidden="true" />
                          <div>
                            <h4 className="text-sm font-semibold">Transfer</h4>
                            <p className="text-xs text-muted-foreground">Airport and clinic rides</p>
                          </div>
                        </div>
                        {option.transfers.map((transfer) => {
                          const selected = transferSelection?.type === "transfer"
                            && transferSelection.transferId === transfer.id;
                          return (
                            <button
                              key={transfer.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setTransferSelection({ type: "transfer", transferId: transfer.id })}
                              className={`mb-2 w-full rounded-lg border p-3 text-left transition-all hover:border-primary/50 ${selected ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"}`}
                            >
                              <span className="flex items-start gap-3">
                                <span className="mt-1"><SelectionRadio selected={selected} /></span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-semibold">{transfer.name}</span>
                                  {transfer.description && <span className="mt-1 block text-xs leading-5 text-muted-foreground">{transfer.description}</span>}
                                  <span className="mt-2 block text-sm font-bold text-primary">{money(transfer.price)}</span>
                                </span>
                              </span>
                            </button>
                          );
                        })}
                        {option.transfers.length === 0 && (
                          <p className="mb-2 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                            No transfer options are listed for this accommodation.
                          </p>
                        )}
                        <button
                          type="button"
                          aria-pressed={transferSelection?.type === "not_needed"}
                          onClick={() => setTransferSelection({ type: "not_needed" })}
                          className={`w-full rounded-lg border p-3 text-left transition-all hover:border-primary/50 ${transferSelection?.type === "not_needed" ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"}`}
                        >
                          <span className="flex items-start gap-3">
                            <span className="mt-1"><SelectionRadio selected={transferSelection?.type === "not_needed"} /></span>
                            <span>
                              <span className="block text-sm font-semibold">Clinic transfers not needed</span>
                              <span className="mt-1 block text-xs text-muted-foreground">I will arrange my own airport and clinic transportation.</span>
                            </span>
                          </span>
                        </button>
                      </section>
                    </div>
                  )}
                </article>
              );
            })}
            <button
              type="button"
              aria-pressed={accommodationNotNeeded}
              disabled={!hasConfirmedInterval}
              onClick={() => {
                setAccommodationNotNeeded(true);
                setAccommodationId("");
                setRoomId("");
                setSelectedServiceIds([]);
                setTransferSelection(null);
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
          {false && accommodation && (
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
                      [requestDetailsId]: value,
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
          {optionalLocked && <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/20 p-5 text-center"><p className="rounded-lg bg-card/95 px-4 py-3 text-sm font-medium shadow">{lockedOptionsMessage}</p></div>}
        </article>

      </div>
        </div>




<aside
  className="max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-border bg-card shadow-md shadow-primary/5 transition-shadow hover:shadow-xl hover:shadow-primary/10 xl:sticky xl:top-24"
  aria-live="polite"
>
  <div className="border-b border-border bg-soft-clay/40 px-4 py-4 sm:px-5">
    <div className="flex items-center gap-3">
      <CalendarCheck2 size={30} className="shrink-0 text-primary" aria-hidden="true" />
      <div className="h-12 w-px bg-primary/30" aria-hidden="true" />
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Booking summary</p>
        <h3 className="mt-1 text-xl font-extrabold text-deep-clay-brown">Your booking</h3>
      </div>
    </div>
  </div>

  <div className="space-y-3 p-4 sm:p-5">
    <section className="overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center gap-3 border-b border-border bg-soft-clay/40 px-4 py-3">
        <span className="rounded-full bg-blush-terracotta/70 p-2 text-primary"><Stethoscope size={19} aria-hidden="true" /></span>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Clinic</p>
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-muted-foreground">Clinic treatment</span>
          <span className="font-bold text-deep-clay-brown">{details.price === null ? "Pending" : money(details.price)}</span>
        </div>
        <p className="text-lg font-bold text-deep-clay-brown">{details.procedure}</p>
        <p className="text-sm text-muted-foreground">{details.clinicName}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays size={15} aria-hidden="true" />
          <span>{formatDate(details.finalStartDate || details.startDate)}{(details.finalEndDate || details.endDate) ? ` – ${formatDate(details.finalEndDate || details.endDate)}` : ""}</span>
        </div>
        {details.price === null && <p className="text-xs text-muted-foreground">The clinic has not set the consultation price yet.</p>}
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <div>
            <p className="text-sm font-bold text-deep-clay-brown">Total to pay at clinic</p>
            <p className="text-xs text-muted-foreground">Clinic treatment price only.</p>
          </div>
          <span className="font-bold text-deep-clay-brown">{!bookingAccepted ? "Locked" : clinicPaymentAtClinic === null ? "Pending" : money(clinicPaymentAtClinic)}</span>
        </div>
      </div>
    </section>

    <section className="overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center gap-3 border-b border-border bg-soft-clay/40 px-4 py-3">
        <span className="rounded-full bg-blush-terracotta/70 p-2 text-primary"><Plane size={19} aria-hidden="true" /></span>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Trip</p>
      </div>
      <div className="space-y-3 p-4">
        {accommodation ? (
          <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
            <div className="flex min-w-0 gap-2">
              <BedDouble size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-deep-clay-brown">Accommodation</p>
                <p className="text-xs text-muted-foreground">{accommodation.name}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedRoom ? `${selectedRoom.name} · ${nights} night${nights === 1 ? "" : "s"}` : "Choose a room type"}
                </p>
              </div>
            </div>
            <span className="shrink-0 font-bold text-deep-clay-brown">{selectedRoom ? money(roomTotal) : "—"}</span>
          </div>
        ) : <p className="text-sm text-muted-foreground">No hotel selected.</p>}

        {selectedServices.map((service) => (
          <div key={service.id} className="flex items-start justify-between gap-3 border-b border-border pb-3">
            <div>
              <p className="text-sm text-deep-clay-brown">{service.name}</p>
              {!service.isIncluded && (
                <p className="text-xs text-muted-foreground">
                  {money(service.price)} × {nights} night{nights === 1 ? "" : "s"}
                </p>
              )}
            </div>
            <span className="shrink-0 font-semibold text-deep-clay-brown">{service.isIncluded ? "Included" : money(service.price * nights)}</span>
          </div>
        ))}

        {transferSelected && (
          <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
            <div className="flex gap-2">
              <Car size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-deep-clay-brown">{selectedTransfer?.name}</p>
                <p className="text-xs text-muted-foreground">{selectedTransfer?.description || "Transfer"}</p>
              </div>
            </div>
            <span className="shrink-0 font-bold text-deep-clay-brown">{money(transferTotal)}</span>
          </div>
        )}

        {hotelPaymentTotal > 0 && (
          <div className="flex items-start justify-between gap-3 pt-1">
            <div>
              <p className="text-sm font-bold text-deep-clay-brown">Total to pay at hotel</p>
              <p className="text-xs text-muted-foreground">
                ({selectedRoom ? `${money(selectedRoom.price)} × ${nights} nights` : "No room selected"}
                {serviceTotal > 0 ? ` + ${money(serviceTotal)} services` : ""}
                {transferSelected ? ` + ${money(transferTotal)} transfer` : ""})
              </p>
            </div>
            <span className="shrink-0 font-bold text-deep-clay-brown">{money(hotelPaymentTotal)}</span>
          </div>
        )}
      </div>
    </section>

    {bookingAccepted && (
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-soft-clay/40 p-4">
        <ShieldCheck size={30} className="shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 border-l border-primary/30 pl-3"><p className="text-sm font-bold text-deep-clay-brown">Coordination and booking guarantee fee</p><p className="text-xs text-muted-foreground">To secure your procedure date, hotel room, and transfer.</p></div>
        <span className="ml-auto shrink-0 text-xl font-extrabold text-primary">{money(clinicTripFee)}</span>
      </div>
    )}

    <button
      type="button"
      disabled={!bookingAccepted}
      onClick={() => {
        setPaymentNotice("");
        setPaymentVerificationOpen(true);
      }}
      className="w-full rounded-xl bg-deep-clay-brown px-5 py-4 text-base font-bold text-white shadow-md shadow-deep-clay-brown/25 transition-all duration-200 hover:-translate-y-1 hover:bg-burnt-sienna hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-clay-brown focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none disabled:hover:translate-y-0"
    >
      Reserve
    </button>
    {!bookingAccepted && <p role="status" className="text-center text-xs text-muted-foreground">{paymentLockMessage}</p>}
    {bookingAccepted && <div className="mt-3 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
      <CircleHelp size={16} className="text-primary" aria-hidden="true" />
      <span>Free cancellation until 48h before arrival</span>
    </div>}
  </div>

  <div className="hidden">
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
            {accommodation.name} · {selectedRoom ? `${nights} night${nights === 1 ? "" : "s"}` : "Choose a room type"}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {selectedRoom?.name ?? ""}
          </span>
        </span>
        <span className="font-semibold">{selectedRoom ? money(roomTotal) : "—"}</span>
      </div>
    )}

    {selectedServices.map((service) => (
      <div key={service.id} className="flex justify-between gap-4 border-b border-border pb-4 text-sm">
        <span>
          <span className="block font-medium">{service.name}</span>
          {!service.isIncluded && (
            <span className="mt-1 block text-xs text-muted-foreground">
              {money(service.price)} × {nights} night{nights === 1 ? "" : "s"}
            </span>
          )}
        </span>
        <span className="font-semibold">{service.isIncluded ? "Included" : money(service.price * nights)}</span>
      </div>
    ))}

    {transferSelected && (
      <div className="flex justify-between gap-4 border-b border-border pb-4 text-sm">
        <span className="font-medium">{selectedTransfer?.name}</span>
        <span className="font-semibold">{money(transferTotal)}</span>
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
          {!bookingAccepted
            ? paymentLockMessage
            : details.price === null
              ? "Clinic price pending"
              : "Clinic treatment price only."}
        </p>
      </div>
      <span className="text-sm font-semibold text-muted-foreground">
        {!bookingAccepted ? "Locked" : clinicPaymentAtClinic === null ? "Pending" : money(clinicPaymentAtClinic)}
      </span>
    </div>

    {hotelPaymentTotal > 0 && (
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Total to pay at hotel</p>
          <p className="text-xs text-muted-foreground">
            ({selectedRoom ? `${money(selectedRoom.price)} × ${nights} nights` : "No room selected"}
            {serviceTotal > 0 ? ` + ${money(serviceTotal)} services` : ""}
            {transferSelected ? ` + ${money(transferTotal)} transfer` : ""})
          </p>
        </div>
        <span className="text-sm font-semibold text-muted-foreground">{money(hotelPaymentTotal)}</span>
      </div>
    )}

    {bookingAccepted && (
      <div className="flex items-center justify-between gap-4 rounded-xl border border-primary/25 bg-primary/5 p-3">
        <span>
          <span className="block text-base font-bold">
            Coordination and booking guarantee fee
          </span>
          <span className="text-xs text-muted-foreground">
            To secure your procedure date, hotel room, and transfer.
          </span>
        </span>
        <span className="text-xl font-extrabold text-primary">
          {money(clinicTripFee)}
        </span>
      </div>
    )}

    <button
      type="button"
      disabled={!bookingAccepted}
      onClick={() => {
        setPaymentNotice("");
        setPaymentVerificationOpen(true);
      }}
      className="w-full rounded-xl bg-deep-clay-brown px-5 py-4 text-base font-bold text-white shadow-md shadow-deep-clay-brown/25 transition-all duration-200 hover:-translate-y-1 hover:bg-burnt-sienna hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-clay-brown focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none disabled:hover:translate-y-0"
    >
      Reserve
    </button>
    {!bookingAccepted && <p role="status" className="text-center text-xs text-muted-foreground">{paymentLockMessage}</p>}
    {bookingAccepted && <div className="mt-3 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
      <span className="group relative inline-flex">
        <button
          type="button"
          aria-label="More about cancellation terms"
          aria-describedby="cancellation-terms-tooltip"
          className="peer inline-flex h-5 w-5 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <CircleHelp size={16} aria-hidden="true" />
        </button>
        <span
          id="cancellation-terms-tooltip"
          role="tooltip"
          className="invisible absolute bottom-full left-0 z-20 mb-2 w-64 max-w-[calc(100vw-4rem)] translate-x-0 rounded-lg border border-border bg-card px-3 py-2 text-left text-xs leading-5 text-foreground opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100"
        >
          Additional cancellation terms will be shared once they are confirmed.
        </span>
      </span>
      <span>Free cancellation until 48h before arrival</span>
    </div>}
  </div>
</aside>

{previewAccommodation && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-deep-clay-brown/25 p-4 backdrop-blur-[2px]"
    onClick={(event) => {
      if (event.target === event.currentTarget) setPreviewAccommodation(null);
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="accommodation-preview-title"
      className="w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
    >
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Photo preview</p>
          <h2 id="accommodation-preview-title" className="mt-1 text-lg font-bold">{previewAccommodation.name}</h2>
        </div>
        <button
          type="button"
          aria-label="Close photo preview"
          onClick={() => setPreviewAccommodation(null)}
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-soft-clay hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X size={20} />
        </button>
      </div>
      <div className="flex aspect-[4/3] items-center justify-center bg-background sm:aspect-[16/9]">
        <ImageIcon size={88} strokeWidth={1.25} className="text-primary/35" aria-hidden="true" />
      </div>
    </section>
  </div>
)}

{paymentVerificationOpen && bookingAccepted && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-deep-clay-brown/25 p-4 backdrop-blur-[2px]"
    onClick={(event) => {
      if (event.target === event.currentTarget) setPaymentVerificationOpen(false);
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-verification-title"
      className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
    >
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card px-5 py-4 sm:px-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Before payment</p>
          <h2 id="payment-verification-title" className="mt-1 text-xl font-bold">Verify your details</h2>
          <p className="mt-1 text-sm text-muted-foreground">Please check your contact and travel details before continuing.</p>
        </div>
        <button
          type="button"
          aria-label="Close verification window"
          onClick={() => setPaymentVerificationOpen(false)}
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-soft-clay hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X size={20} />
        </button>
      </div>

      <form
        className="payment-verification-scroll min-h-0 space-y-6 overflow-y-auto p-5 sm:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          setPaymentNotice("Your details are ready. Secure card payment is not connected yet.");
        }}
      >
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="font-semibold">{details.clinicName} · {details.procedure}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(details.finalStartDate || details.startDate)}
            {(details.finalEndDate || details.endDate) ? ` – ${formatDate(details.finalEndDate || details.endDate)}` : ""}
          </p>
        </div>

        <fieldset className="space-y-4">
          <legend className="mb-2 text-base font-semibold">Main traveler</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              First name <span className="text-red-500">*</span>
              <input required autoFocus value={verification.firstName} onChange={(event) => setVerification((current) => ({ ...current, firstName: event.target.value }))} className={paymentVerificationInputClass} />
            </label>
            <label className="text-sm font-medium">
              Last name <span className="text-red-500">*</span>
              <input required value={verification.lastName} onChange={(event) => setVerification((current) => ({ ...current, lastName: event.target.value }))} className={paymentVerificationInputClass} />
            </label>
            <label className="text-sm font-medium">
              Email <span className="text-red-500">*</span>
              <input required type="email" value={verification.email} onChange={(event) => setVerification((current) => ({ ...current, email: event.target.value }))} className={paymentVerificationInputClass} />
            </label>
            <label className="text-sm font-medium">
              Phone <span className="text-red-500">*</span>
              <input required type="tel" value={verification.phone} onChange={(event) => setVerification((current) => ({ ...current, phone: event.target.value }))} className={paymentVerificationInputClass} />
            </label>
            <label className="text-sm font-medium">
              City <span className="text-red-500">*</span>
              <input required value={verification.city} onChange={(event) => setVerification((current) => ({ ...current, city: event.target.value }))} className={paymentVerificationInputClass} />
            </label>
            <label className="text-sm font-medium">
              Country <span className="text-red-500">*</span>
              <input required value={verification.country} onChange={(event) => setVerification((current) => ({ ...current, country: event.target.value }))} className={paymentVerificationInputClass} />
            </label>
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-t border-border pt-5">
          <legend className="text-base font-semibold">Second traveler <span className="font-normal text-muted-foreground">(optional)</span></legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={verification.hasCompanion} onChange={(event) => setVerification((current) => ({ ...current, hasCompanion: event.target.checked }))} className="h-4 w-4 accent-primary" />
            Another person is traveling with me
          </label>
          {verification.hasCompanion && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">
                First name <span className="text-red-500">*</span>
                <input required value={verification.companionFirstName} onChange={(event) => setVerification((current) => ({ ...current, companionFirstName: event.target.value }))} className={paymentVerificationInputClass} />
              </label>
              <label className="text-sm font-medium">
                Last name <span className="text-red-500">*</span>
                <input required value={verification.companionLastName} onChange={(event) => setVerification((current) => ({ ...current, companionLastName: event.target.value }))} className={paymentVerificationInputClass} />
              </label>
              <label className="text-sm font-medium">
                Email <span className="text-red-500">*</span>
                <input required type="email" value={verification.companionEmail} onChange={(event) => setVerification((current) => ({ ...current, companionEmail: event.target.value }))} className={paymentVerificationInputClass} />
              </label>
              <label className="text-sm font-medium">
                Phone <span className="text-red-500">*</span>
                <input required type="tel" value={verification.companionPhone} onChange={(event) => setVerification((current) => ({ ...current, companionPhone: event.target.value }))} className={paymentVerificationInputClass} />
              </label>
            </div>
          )}
        </fieldset>

        <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <h3 className="font-semibold">Payment summary</h3>
          <div className="flex justify-between gap-4 text-sm"><span>Pay now online · Coordination fee</span><strong>{money(clinicTripFee)}</strong></div>
          <div className="flex justify-between gap-4 border-t border-primary/15 pt-3 text-sm text-muted-foreground"><span>Payment at clinic (clinic treatment only)</span><span>{clinicPaymentAtClinic === null ? "Pending" : money(clinicPaymentAtClinic)}</span></div>
          {hotelPaymentTotal > 0 && <div className="flex justify-between gap-4 border-t border-primary/15 pt-3 text-sm text-muted-foreground"><span>Total to pay at hotel</span><span>{money(hotelPaymentTotal)}</span></div>}
        </div>

        {paymentNotice && <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm text-foreground">{paymentNotice}</p>}
        <button type="submit" className="w-full rounded-xl bg-primary px-5 py-3.5 font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
          Payment
        </button>
      </form>
    </section>
  </div>
)}


      </div>
    </section>
  );
}
