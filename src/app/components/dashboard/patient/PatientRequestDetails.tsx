"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plane, BedDouble, CalendarCheck2, Car, Check, CircleHelp, Clock3, ExternalLink, Image as ImageIcon, MapPin, ShieldCheck, Stethoscope, X } from "lucide-react";
import { createClient } from "@/app/utils/supabase/client";
import { RequestDetailsSkeleton, ReservationPageSkeleton } from "@/app/components/dashboard/DashboardSkeletons";
import FinalDateRangePicker from "../clinic/FinalDateRangePicker";
import ImageGallery, { type GalleryImage } from "../../clinic/ImageGallery";

type RequestDetails = {
  id: string;
  clinicId: string;
  clinicName: string;
  address: string;
  country: string;
  procedure: string;
  doctor: string;
  doctorId: string | null;
  startDate: string | null;
  endDate: string | null;
  finalStartDate: string | null;
  finalEndDate: string | null;
  price: number | null;
  treatmentDays: number;
  inquiryCompleted: boolean;
  clinicApproved: boolean;
  cancelledAt: string | null;
  clinicTripPaidAt: string | null;
};

type ConsultationStatus = {
  label: "Request submitted" | "Under review" | "Confirmation required" | "Case declined" | "Confirmed";
  color: string;
  icon: "clock" | "check" | "declined";
};

function getConsultationStatus(details: Pick<RequestDetails, "inquiryCompleted" | "clinicApproved" | "finalStartDate" | "finalEndDate" | "cancelledAt">): ConsultationStatus {
  if (details.cancelledAt) {
    return { label: "Case declined", color: "bg-accent text-muted-foreground", icon: "declined" };
  }

  const finalDateInterval = daysBetween(details.finalStartDate, details.finalEndDate);
  if (details.clinicApproved && finalDateInterval !== null && finalDateInterval >= 0) {
    return { label: "Confirmed", color: "bg-primary text-primary-foreground", icon: "check" };
  }

  if (details.finalStartDate && details.finalEndDate) {
    return { label: "Under review", color: "bg-blush-terracotta/35 text-burnt-sienna", icon: "clock" };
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
  images: GalleryImage[];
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

type DoctorOption = {
  id: string;
  name: string;
  speciality: string;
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

function daysBetween(startDate: string | null, endDate: string | null) {
  if (!startDate || !endDate) return null;
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

function calendarDayCount(startDate: string, endDate: string) {
  const interval = daysBetween(startDate, endDate);
  return interval === null ? null : interval + 1;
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

export default function PatientRequestDetails({
  requestId,
  reservationOnly = false,
}: {
  requestId: string | null;
  reservationOnly?: boolean;
}) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [details, setDetails] = useState<RequestDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clinicImages, setClinicImages] = useState<GalleryImage[]>([]);
  const [clinicImagesLoading, setClinicImagesLoading] = useState(true);
  const [finalDateInputs, setFinalDateInputs] = useState({
    startDate: "",
    endDate: "",
  });
  const [doctorOptions, setDoctorOptions] = useState<DoctorOption[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [savingFinalDates, setSavingFinalDates] = useState(false);
  const [finalDatesError, setFinalDatesError] = useState("");
  const [accommodationId, setAccommodationId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [accommodationOptions, setAccommodationOptions] = useState<AccommodationOption[]>([]);
  const [previewAccommodation, setPreviewAccommodation] = useState<AccommodationOption | null>(null);
  const [accommodationsLoading, setAccommodationsLoading] = useState(true);
  const [accommodationError, setAccommodationError] = useState("");
  const [accommodationNotNeeded, setAccommodationNotNeeded] = useState(true);
  const [stayRangeByRequest, setStayRangeByRequest] = useState<Record<string, { startDate: string; endDate: string }>>({});
  const [transferSelection, setTransferSelection] = useState<TransferSelection>(null);
  const [paymentVerificationOpen, setPaymentVerificationOpen] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState("");
  const [savingAccommodationRequest, setSavingAccommodationRequest] = useState(false);
  const [accommodationRequestError, setAccommodationRequestError] = useState("");
  const [accommodationRequestStatus, setAccommodationRequestStatus] = useState<"pending" | "confirmed" | "cancelled" | null>(null);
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
          .select("id, id_clinic, id_patient, procedure, start_date, end_date, final_start_date, final_end_date, doctor_id, price, treatment_days, inquiry_completed, clinic_decision, cancelled_at, clinictrip_paid_at")
          .eq("id", requestId)
          .eq("id_patient", patient.id)
          .maybeSingle();
        if (requestError || !request) throw new Error("This consultation could not be found.");

        const [{ data: clinic, error: clinicError }, doctorResult, accommodationRequestResult] = await Promise.all([
          supabase.from("clinics").select("id, clinic_name, address, country").eq("id", request.id_clinic).maybeSingle(),
          request.doctor_id
            ? supabase.from("doctors").select("first_name, last_name").eq("id", request.doctor_id).maybeSingle()
            : Promise.resolve({ data: null, error: null }),
          supabase
            .from("accommodation_request")
            .select("id, accommodation_id, room_id, transfer_id, check_in_date, check_out_date, accommodation_not_needed, transfer_not_needed, status")
            .eq("patient_request_id", request.id)
            .maybeSingle(),
        ]);
        if (clinicError) throw clinicError;
        if (doctorResult.error) throw doctorResult.error;
        if (accommodationRequestResult.error) throw accommodationRequestResult.error;
        if (!clinic) throw new Error("The clinic linked to this consultation could not be found.");

        if (!cancelled) {
          setDetails({
            id: String(request.id),
            clinicId: String(request.id_clinic),
            clinicName: clinic.clinic_name || "Clinic",
            address: clinic.address || "",
            country: clinic.country || "",
            procedure: request.procedure || "Consultation",
            doctor: doctorResult.data ? `${doctorResult.data.first_name || ""} ${doctorResult.data.last_name || ""}`.trim() : "Not assigned",
            doctorId: request.doctor_id ? String(request.doctor_id) : null,
            startDate: request.start_date,
            endDate: request.end_date,
            finalStartDate: request.final_start_date,
            finalEndDate: request.final_end_date,
            price: request.price === null ? null : Number(request.price),
            treatmentDays: Number(request.treatment_days ?? 0),
            inquiryCompleted: request.inquiry_completed ?? false,
            clinicApproved: request.clinic_decision ?? false,
            cancelledAt: request.cancelled_at,
            clinicTripPaidAt: request.clinictrip_paid_at,
          });
          setFinalDateInputs({
            startDate: request.final_start_date || request.start_date || "",
            endDate: request.final_end_date || request.end_date || "",
          });
          setSelectedDoctorId(request.doctor_id ? String(request.doctor_id) : "");
          const savedAccommodationRequest = accommodationRequestResult.data;
          if (savedAccommodationRequest) {
            setAccommodationRequestStatus(
              savedAccommodationRequest.status === "confirmed" || savedAccommodationRequest.status === "cancelled"
                ? savedAccommodationRequest.status
                : "pending"
            );
            setAccommodationNotNeeded(savedAccommodationRequest.accommodation_not_needed ?? false);
            setAccommodationId(savedAccommodationRequest.accommodation_id ? String(savedAccommodationRequest.accommodation_id) : "");
            setRoomId(savedAccommodationRequest.room_id ? String(savedAccommodationRequest.room_id) : "");
            setTransferSelection(savedAccommodationRequest.transfer_id
              ? { type: "transfer", transferId: String(savedAccommodationRequest.transfer_id) }
              : savedAccommodationRequest.transfer_not_needed
                ? { type: "not_needed" }
                : null);
            const { data: savedServices, error: savedServicesError } = await supabase
              .from("accommodation_request_services")
              .select("service_id")
              .eq("accommodation_request_id", savedAccommodationRequest.id);
            if (savedServicesError) throw savedServicesError;
            setSelectedServiceIds((savedServices ?? []).map((service) => String(service.service_id)));
            if (savedAccommodationRequest.check_out_date) {
              setStayRangeByRequest((current) => ({
                ...current,
                [String(request.id)]: {
                  startDate: savedAccommodationRequest.check_in_date || request.final_start_date || "",
                  endDate: savedAccommodationRequest.check_out_date,
                },
              }));
            }
          }
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "We could not load this consultation.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadDetails();
    const requestChannel = supabase
      .channel(`patient-request-${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "Patient_request",
          filter: `id=eq.${requestId}`,
        },
        () => {
          void loadDetails();
        }
      )
      .subscribe();
    return () => {
      cancelled = true;
      void supabase.removeChannel(requestChannel);
    };
  }, [requestId, supabase]);

  const handleSaveFinalDates = async () => {
    if (!details?.clinicApproved || details.cancelledAt) return;

    const { startDate, endDate } = finalDateInputs;
    if (!details.doctorId && !selectedDoctorId) {
      setFinalDatesError("Please choose a doctor before saving the final dates.");
      return;
    }
    if (!startDate || !endDate) {
      setFinalDatesError("Please select both final procedure dates.");
      return;
    }
    if (endDate < startDate) {
      setFinalDatesError("The final end date cannot be before the final start date.");
      return;
    }
    if (details.treatmentDays > 0) {
      const selectedDayCount = calendarDayCount(startDate, endDate);
      if (selectedDayCount !== details.treatmentDays) {
        setFinalDatesError(
          `Please select exactly ${details.treatmentDays} day${details.treatmentDays === 1 ? "" : "s"}. Your current selection is ${selectedDayCount ?? 0} day${selectedDayCount === 1 ? "" : "s"}.`
        );
        return;
      }
    }

    setSavingFinalDates(true);
    setFinalDatesError("");
    try {
      const response = await fetch("/api/patient-requests/final-dates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: details.id,
          finalStartDate: startDate,
          finalEndDate: endDate,
          doctorId: details.doctorId ? undefined : selectedDoctorId,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "We could not save your final dates.");
      }

      setDetails((current) => current ? {
        ...current,
        finalStartDate: result.request.final_start_date,
        finalEndDate: result.request.final_end_date,
        doctorId: result.request.doctor_id ? String(result.request.doctor_id) : current.doctorId,
        doctor: current.doctorId
          ? current.doctor
          : doctorOptions.find((doctor) => doctor.id === selectedDoctorId)?.name || current.doctor,
        clinicApproved: false,
      } : current);
    } catch (saveError) {
      console.error("Failed to save patient final dates:", saveError);
      setFinalDatesError(saveError instanceof Error ? saveError.message : "We could not save your final dates.");
    } finally {
      setSavingFinalDates(false);
    }
  };

  useEffect(() => {
    if (!details?.clinicId) return;

    let cancelled = false;
    const loadDoctors = async () => {
      setDoctorsLoading(true);
      const { data, error: doctorsError } = await supabase
        .from("doctors")
        .select("id, first_name, last_name")
        .eq("clinic_id", details.clinicId)
        .order("first_name", { ascending: true });

      if (!cancelled) {
        if (doctorsError) {
          console.error("Failed to load clinic doctors:", doctorsError);
          setDoctorOptions([]);
        } else {
          setDoctorOptions((data || []).map((doctor) => ({
            id: String(doctor.id),
            name: `${doctor.first_name || ""} ${doctor.last_name || ""}`.trim() || "Doctor",
            speciality: "",
          })));
        }
        setDoctorsLoading(false);
      }
    };

    void loadDoctors();
    return () => {
      cancelled = true;
    };
  }, [details?.clinicId, supabase]);

  useEffect(() => {
    if (!details?.clinicId) return;

    let cancelled = false;

    const loadClinicImages = async () => {
      setClinicImagesLoading(true);

      const { data, error: imagesError } = await supabase
        .from("clinic_images")
        .select("id, storage_path, caption, display_order, created_at")
        .eq("clinic_id", details.clinicId)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (cancelled) return;

      if (imagesError) {
        console.error("Failed to load clinic images:", imagesError);
        setClinicImages([]);
      } else {
        setClinicImages((data || []).map((image) => ({
          id: String(image.id),
          caption: image.caption,
          publicUrl: supabase.storage
            .from("clinic-images")
            .getPublicUrl(image.storage_path).data.publicUrl,
        })));
      }

      setClinicImagesLoading(false);
    };

    void loadClinicImages();

    return () => {
      cancelled = true;
    };
  }, [details?.clinicId, supabase]);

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
          { data: images, error: imagesError },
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
          supabase
            .from("accommodation_images")
            .select("id, accommodation_id, storage_path, caption, display_order, created_at")
            .in("accommodation_id", accommodationIds)
            .order("display_order", { ascending: true })
            .order("created_at", { ascending: true }),
        ]);
        if (propertyError) throw propertyError;
        if (roomsError) throw roomsError;
        if (transfersError) throw transfersError;
        if (servicesError) throw servicesError;
        if (imagesError) throw imagesError;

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

        const imagesByAccommodation = new Map<string, GalleryImage[]>();
        (images ?? []).forEach((image) => {
          const accommodationId = String(image.accommodation_id);
          const accommodationImages = imagesByAccommodation.get(accommodationId) ?? [];
          accommodationImages.push({
            id: String(image.id),
            caption: image.caption,
            publicUrl: supabase.storage
              .from("accommodation-images")
              .getPublicUrl(image.storage_path).data.publicUrl,
          });
          imagesByAccommodation.set(accommodationId, accommodationImages);
        });

        const availableOptions = (properties ?? [])
          .map((property) => ({
            id: String(property.id),
            name: property.name,
            city: property.city ?? "",
            distanceFromClinic: property.distance_from_clinic === null
              ? ""
              : String(property.distance_from_clinic),
            images: imagesByAccommodation.get(String(property.id)) ?? [],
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

  const hasFinalDates = Boolean(details?.finalStartDate && details.finalEndDate);
  const stayStartDate = hasFinalDates ? details?.finalStartDate ?? null : null;
  const stayEndDate = hasFinalDates ? details?.finalEndDate ?? null : null;
  const clinicIntervalNights = daysBetween(stayStartDate, stayEndDate);
  const hasValidFinalDateRange = clinicIntervalNights !== null && clinicIntervalNights >= 0;
  if (loading) {
    return reservationOnly ? <ReservationPageSkeleton /> : <RequestDetailsSkeleton />;
  }
  if (error || !details) return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-destructive">{error || "Consultation not found."}</p>;
  const requestDetailsId = details.id;
  const consultationStatus = getConsultationStatus(details);
  const selectedTreatmentDayCount = calendarDayCount(
    finalDateInputs.startDate,
    finalDateInputs.endDate
  );
  const selectedTreatmentDurationIsValid =
    details.treatmentDays <= 0 ||
    selectedTreatmentDayCount === details.treatmentDays;

  const selectedStayRange = stayRangeByRequest[details.id];
  const checkInDate = selectedStayRange?.startDate || (hasValidFinalDateRange ? stayStartDate : null);
  const selectedCheckOutDate = selectedStayRange?.endDate || null;
  const nights = daysBetween(checkInDate, selectedCheckOutDate) ?? 0;
  const accommodation = hasValidFinalDateRange && !accommodationNotNeeded
    ? accommodationOptions.find((option) => option.id === accommodationId)
    : undefined;
  const selectedRoom = accommodation?.rooms.find((room) => room.id === roomId);
  const selectedServices = selectedRoom
    ? accommodation?.services.filter((service) => selectedServiceIds.includes(service.id)) ?? []
    : [];
  const checkOutDate = selectedCheckOutDate;
  const roomTotal = selectedRoom ? selectedRoom.price * nights : 0;
  const serviceTotal = selectedServices.reduce((total, service) => total + (service.isIncluded ? 0 : service.price), 0) * nights;
  const accommodationTotal = roomTotal + serviceTotal;
  const selectedTransfer = accommodation && transferSelection?.type === "transfer"
    ? accommodation.transfers.find((transfer) => transfer.id === transferSelection.transferId)
    : undefined;
  const clinicTripFee = 120;
  const transferSelected = Boolean(selectedTransfer);
  const hotelPaymentTotal = accommodationTotal;
  const consultationConfirmed = details.clinicApproved && hasValidFinalDateRange && !details.cancelledAt;
  const canReserve = consultationConfirmed;
  const lockedOptionsMessage = details.cancelledAt
    ? "Consultation cancelled"
    : !details.clinicApproved
      ? hasFinalDates
        ? "Waiting for the clinic to confirm your final dates."
        : "Available after clinic approval"
      : !hasValidFinalDateRange
        ? "Set final procedure dates in the consultation details."
        : "Available after clinic confirmation";
  const paymentLockMessage = details.cancelledAt
    ? "This consultation is cancelled. Payment and add-ons are unavailable."
    : !details.clinicApproved
      ? hasFinalDates
        ? "The clinic must confirm your final dates before accommodation and reservation are available."
        : "Payment and add-ons are available after clinic approval."
      : !hasValidFinalDateRange
        ? "Set final procedure dates in the consultation details to unlock accommodation and reservation."
        : "Payment and add-ons are available once the clinic confirms your final dates.";
  const clinicPaymentAtClinic = details.price === null || !consultationConfirmed ? null : details.price;
  const money = (value: number, currency = "USD") => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  const optionalLocked = !canReserve;
  const paymentVerificationInputClass = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  if (reservationOnly) {
    return (
      <section aria-labelledby="reservation-heading" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">ClinicTrip reservation</p>
            <h1 id="reservation-heading" className="mt-1 text-2xl font-bold text-deep-clay-brown">Complete your reservation</h1>
          </div>
        </div>
<nav
  aria-label="Reservation progress"
  className="mb-6 rounded-2xl border border-border bg-card px-5 py-5 sm:px-7"
>
  <ol className="flex items-center text-sm">
    {/* Step 1 */}
    <li className="flex shrink-0 items-center gap-2 font-semibold text-primary">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Check size={16} />
      </span>
      <span className="hidden whitespace-nowrap sm:inline">Your selection</span>
    </li>

    {/* Trait 1 (remplit tout l'espace entre 1 et 2) */}
    <li aria-hidden="true" className="mx-3 h-px flex-1 bg-primary sm:mx-4" />

    {/* Step 2 */}
    <li
      aria-current="step"
      className="flex shrink-0 items-center gap-2 font-bold text-deep-clay-brown"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        2
      </span>
      <span className="hidden whitespace-nowrap sm:inline">Your information</span>
    </li>

    <li aria-hidden="true" className="mx-3 h-px flex-1 bg-border sm:mx-4" />

    {/* Step 3 */}
    <li className="flex shrink-0 items-center gap-2 font-medium text-muted-foreground">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-border bg-card">
        3
      </span>
      <span className="hidden whitespace-nowrap sm:inline">Finalize reservation</span>
    </li>
  </ol>
</nav>


        <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside className="space-y-4 lg:sticky lg:top-24" aria-label="Booking summary">
            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border bg-soft-clay/40 px-5 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-terracotta/70 text-primary"><Stethoscope size={18} /></span>
                <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Clinic</p><p className="text-sm font-semibold text-deep-clay-brown">Treatment details</p></div>
              </div>
              <div className="space-y-3 p-5">
                {clinicImagesLoading ? (
                  <div className="h-36 animate-pulse rounded-xl bg-muted" />
                ) : clinicImages[0] ? (
                  <Image
                    src={clinicImages[0].publicUrl}
                    alt={details.clinicName}
                    width={600}
                    height={176}
                    unoptimized
                    className="h-36 w-full rounded-xl object-cover"
                  />
                ) : null}
                <div>
                  <p className="text-base font-bold text-deep-clay-brown">{details.clinicName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{details.procedure}</p>
                </div>
                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CalendarCheck2 size={16} className="mt-0.5 shrink-0 text-primary" />
                  <span>{formatDate(details.finalStartDate || details.startDate)}{(details.finalEndDate || details.endDate) ? ` - ${formatDate(details.finalEndDate || details.endDate)}` : ""}</span>
                </div>
                {details.address && <div className="flex items-start gap-2 text-sm text-muted-foreground"><MapPin size={16} className="mt-0.5 shrink-0 text-primary" /><span>{[details.address, details.country].filter(Boolean).join(", ")}</span></div>}
                {details.doctor !== "Not assigned" && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Doctor</span>
                    <strong className="text-deep-clay-brown">{details.doctor}</strong>
                  </div>
                )}
                {details.treatmentDays > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Treatment duration</span>
                    <strong className="text-deep-clay-brown">{details.treatmentDays} day{details.treatmentDays === 1 ? "" : "s"}</strong>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm font-semibold text-muted-foreground">Total to pay at the clinic</span>
                  <strong className="text-deep-clay-brown">{details.price === null ? "Pending" : money(details.price)}</strong>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border bg-soft-clay/40 px-5 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-terracotta/70 text-primary"><Plane size={18} /></span>
                <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Trip</p><p className="text-sm font-semibold text-deep-clay-brown">Accommodation and travel</p></div>
              </div>
              <div className="space-y-3 p-5">
                {accommodationNotNeeded ? (
                  <p className="rounded-xl bg-soft-clay/50 px-4 py-3 text-sm text-muted-foreground">Accommodation not needed</p>
                ) : accommodation ? (
                  <>
                    {accommodation.images[0] && <Image src={accommodation.images[0].publicUrl} alt={accommodation.name} width={600} height={176} unoptimized className="h-36 w-full rounded-xl object-cover" />}
                    <div>
                      <p className="font-bold text-deep-clay-brown">{accommodation.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{[accommodation.city, accommodation.distanceFromClinic].filter(Boolean).join(" - ")}</p>
                    </div>
                    {selectedStayRange?.startDate && selectedStayRange.endDate && (
                      <div className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CalendarCheck2 size={16} className="mt-0.5 shrink-0 text-primary" />
                        <span>{formatDate(selectedStayRange.startDate)} - {formatDate(selectedStayRange.endDate)}</span>
                      </div>
                    )}
                    {selectedRoom && (
                      <div className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
                        <div>
                          <p className="text-sm font-semibold text-deep-clay-brown">{selectedRoom.name}</p>
                          <p className="text-xs text-muted-foreground">{nights} night{nights === 1 ? "" : "s"}</p>
                        </div>
                        <strong className="text-sm text-deep-clay-brown">{money(roomTotal)}</strong>
                      </div>
                    )}
                    {selectedServices.map((service) => (
                      <div key={service.id} className="flex items-start justify-between gap-3 rounded-xl border border-border p-3 text-sm">
                        <div>
                          <p className="font-semibold text-deep-clay-brown">{service.name}</p>
                          {!service.isIncluded && (
                            <p className="mt-1 text-xs text-muted-foreground">{money(service.price)} / night</p>
                          )}
                        </div>
                        <strong className="shrink-0 text-deep-clay-brown">
                          {service.isIncluded ? "Included" : money(service.price * nights)}
                        </strong>
                      </div>
                    ))}
                    {selectedTransfer && (
                      <div className="flex gap-3 rounded-xl border border-border p-3">
                        <Car size={17} className="mt-0.5 shrink-0 text-primary" />
                        <div>
                          <p className="text-sm font-semibold text-deep-clay-brown">{selectedTransfer.name}</p>
                          <p className="text-xs text-muted-foreground">{selectedTransfer.description}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <span className="text-sm font-semibold text-muted-foreground">Total to pay at the hotel</span>
                      <strong className="text-deep-clay-brown">{money(hotelPaymentTotal)}</strong>
                    </div>
                  </>
                ) : <p className="text-sm text-muted-foreground">No accommodation selected.</p>}
              </div>
            </section>

            <div className="space-y-2 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex justify-between gap-4 text-sm"><span className="text-primary">Pass VIP</span><strong className="text-primary">{money(clinicTripFee)}</strong></div>
            </div>
          </aside>

          <form
            className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-7"
            onSubmit={(event) => {
              event.preventDefault();
              setPaymentNotice("Your details are ready. Secure card payment is not connected yet.");
            }}
          >
            <div>
              <h2 className="text-xl font-bold text-deep-clay-brown">Main traveler</h2>
              <p className="mt-1 text-sm text-muted-foreground">Review and edit your prefilled information.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">First name <span className="text-red-500">*</span><input required value={verification.firstName} onChange={(event) => setVerification((current) => ({ ...current, firstName: event.target.value }))} className={paymentVerificationInputClass} /></label>
              <label className="text-sm font-medium">Last name <span className="text-red-500">*</span><input required value={verification.lastName} onChange={(event) => setVerification((current) => ({ ...current, lastName: event.target.value }))} className={paymentVerificationInputClass} /></label>
              <label className="text-sm font-medium">Email <span className="text-red-500">*</span><input required type="email" value={verification.email} onChange={(event) => setVerification((current) => ({ ...current, email: event.target.value }))} className={paymentVerificationInputClass} /></label>
              <label className="text-sm font-medium">Phone <span className="text-red-500">*</span><input required type="tel" value={verification.phone} onChange={(event) => setVerification((current) => ({ ...current, phone: event.target.value }))} className={paymentVerificationInputClass} /></label>
              <label className="text-sm font-medium">City <span className="text-red-500">*</span><input required value={verification.city} onChange={(event) => setVerification((current) => ({ ...current, city: event.target.value }))} className={paymentVerificationInputClass} /></label>
              <label className="text-sm font-medium">Country <span className="text-red-500">*</span><input required value={verification.country} onChange={(event) => setVerification((current) => ({ ...current, country: event.target.value }))} className={paymentVerificationInputClass} /></label>
            </div>

            <fieldset className="space-y-4 border-t border-border pt-5">
              <legend className="text-base font-semibold text-deep-clay-brown">Second traveler <span className="font-normal text-muted-foreground">(optional)</span></legend>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={verification.hasCompanion} onChange={(event) => setVerification((current) => ({ ...current, hasCompanion: event.target.checked }))} className="h-4 w-4 accent-primary" />Another person is traveling with me</label>
              {verification.hasCompanion && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">First name <span className="text-red-500">*</span><input required value={verification.companionFirstName} onChange={(event) => setVerification((current) => ({ ...current, companionFirstName: event.target.value }))} className={paymentVerificationInputClass} /></label>
                  <label className="text-sm font-medium">Last name <span className="text-red-500">*</span><input required value={verification.companionLastName} onChange={(event) => setVerification((current) => ({ ...current, companionLastName: event.target.value }))} className={paymentVerificationInputClass} /></label>
                  <label className="text-sm font-medium">Email <span className="text-red-500">*</span><input required type="email" value={verification.companionEmail} onChange={(event) => setVerification((current) => ({ ...current, companionEmail: event.target.value }))} className={paymentVerificationInputClass} /></label>
                  <label className="text-sm font-medium">Phone <span className="text-red-500">*</span><input required type="tel" value={verification.companionPhone} onChange={(event) => setVerification((current) => ({ ...current, companionPhone: event.target.value }))} className={paymentVerificationInputClass} /></label>
                </div>
              )}
            </fieldset>

            <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <h3 className="font-semibold text-deep-clay-brown">Payment summary</h3>
              <div className="flex justify-between gap-4 text-sm"><span>Pay now online · Pass VIP</span><strong>{money(clinicTripFee)}</strong></div>
              <div className="flex justify-between gap-4 border-t border-primary/15 pt-3 text-sm text-muted-foreground"><span>Total to pay at the clinic</span><span>{clinicPaymentAtClinic === null ? "Pending" : money(clinicPaymentAtClinic)}</span></div>
              {hotelPaymentTotal > 0 && <div className="flex justify-between gap-4 border-t border-primary/15 pt-3 text-sm text-muted-foreground"><span>Total to pay at the hotel</span><span>{money(hotelPaymentTotal)}</span></div>}
            </div>

            {paymentNotice && <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm text-foreground">{paymentNotice}</p>}
            <div className="flex justify-end  pt-5">
              <button type="submit" className="rounded-xl bg-deep-clay-brown px-6 py-3.5 font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-burnt-sienna focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-clay-brown focus-visible:ring-offset-2">
                Proceed to Payment
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  const handleReserve = async () => {
    if (!canReserve) return;
    if (!accommodationNotNeeded && (!accommodationId || !roomId || !checkOutDate)) {
      setAccommodationRequestError("Please choose an accommodation.");
      return;
    }

    setSavingAccommodationRequest(true);
    setAccommodationRequestError("");
    setPaymentNotice("");
    try {
      const response = await fetch("/api/accommodation-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientRequestId: details.id,
          accommodationNotNeeded,
          accommodationId: accommodationNotNeeded ? null : accommodationId,
          roomId: accommodationNotNeeded ? null : roomId,
          checkInDate: accommodationNotNeeded ? null : checkInDate,
          transferId: accommodationNotNeeded
            ? null
            : transferSelection?.type === "transfer"
              ? transferSelection.transferId
              : null,
          transferNotNeeded: accommodationNotNeeded
            ? true
            : transferSelection?.type === "not_needed",
          checkOutDate: accommodationNotNeeded ? null : checkOutDate,
          serviceIds: accommodationNotNeeded ? [] : selectedServiceIds,
          totalPrice: accommodationNotNeeded ? 0 : accommodationTotal,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "We could not save your accommodation request.");
      }
      setAccommodationRequestStatus("pending");
      router.push(`/dashboard/patient/reservation?id=${encodeURIComponent(details.id)}`);
    } catch (saveError) {
      console.error("Failed to save accommodation request:", saveError);
      setAccommodationRequestError(
        saveError instanceof Error
          ? saveError.message
          : "We could not save your accommodation request."
      );
    } finally {
      setSavingAccommodationRequest(false);
    }
  };

  return (
    <section aria-labelledby="request-details-heading" className="space-y-6">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <header>
            <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Consultation</p>
            <h2 id="request-details-heading" className="mt-1 text-2xl font-bold">Request details</h2>
            {consultationStatus.label === "Confirmation required" && (
              <p className="mt-2 text-muted-foreground">Set your final procedure dates. Accommodation and reservation will unlock once the clinic confirms them.</p>
            )}
            {consultationStatus.label === "Under review" && (
              <p className="mt-2 text-muted-foreground">Your final procedure dates have been submitted and are waiting for clinic approval. Accommodation and reservation will unlock once the clinic confirms them.</p>
            )}
          </header>

      <div className="flex flex-col gap-5">
        <article className="rounded-xl border-2 border-primary bg-card p-5 shadow-sm shadow-deep-clay-brown/5 transition-shadow hover:shadow-lg hover:shadow-deep-clay-brown/10">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-soft-clay p-2 text-primary"><Stethoscope size={20} /></span>
              <div><h3 className="text-lg font-semibold">Clinic</h3><p className="text-sm text-muted-foreground">Your selected consultation</p></div>
            </div>
            <div className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${consultationStatus.color}`}>
              {consultationStatus.icon === "check" ? <Check size={15} /> : consultationStatus.icon === "declined" ? <X size={15} /> : <Clock3 size={15} />}
              {consultationStatus.label}
            </div>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(220px,38%)_minmax(0,1fr)]">
            <aside className="min-w-0">
              {clinicImagesLoading ? (
                <div className="h-52 animate-pulse rounded-xl border border-border bg-muted sm:h-56" />
              ) : (
                <ImageGallery
                  images={clinicImages}
                  imageLabel={details.clinicName}
                  compact
                />
              )}
              <button
                type="button"
                onClick={() => window.open(`/clinic/${details.clinicId}`, "_blank", "noopener,noreferrer")}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-primary bg-card px-4 py-2.5 text-sm font-semibold text-primary shadow-sm transition hover:bg-accent"
              >
                <ExternalLink size={16} />
                View clinic page
              </button>
            </aside>
            <div className="min-w-0 space-y-4">
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Clinic</p><p className="mt-1 font-semibold">{details.clinicName}</p></div>
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Procedure</p><p className="mt-1 font-medium">{details.procedure}</p></div>
            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">Doctor</p><p className="mt-1 font-medium">{details.doctor}</p></div>
            <div className="flex gap-2 text-sm text-muted-foreground"><MapPin size={16} className="mt-0.5 shrink-0 text-primary" />{[details.address, details.country].filter(Boolean).join(", ") || "Location not specified"}</div>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm text-primary">Consultation price</span><span className="font-bold text-primary">{details.price === null ? "Pending" : money(details.price)}</span>
          </div>
          {details.treatmentDays > 0 && (
            <div className="mt-3 flex items-center justify-between border-t border-border pt-4">
              <span className="text-sm text-primary">Treatment duration</span>
              <span className="font-bold text-primary">
                {details.treatmentDays} day{details.treatmentDays === 1 ? "" : "s"}
              </span>
            </div>
          )}
            </div>
          </div>

          {details.finalStartDate && details.finalEndDate && !details.cancelledAt && (
            <section className="mt-5 rounded-xl border border-border bg-soft-clay/55 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-sm">
                  <CalendarCheck2 size={19} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-bold text-deep-clay-brown">Final procedure dates</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${details.clinicApproved ? "bg-primary text-primary-foreground" : "border border-primary/15 bg-card text-primary"}`}>
                      {details.clinicApproved ? "Confirmed" : "Awaiting confirmation"}
                    </span>
                  </div>
                  <p className="mt-2 text-base font-bold text-deep-clay-brown">
                    {formatDate(details.finalStartDate)}
                    <span className="mx-2 text-muted-foreground">–</span>
                    {formatDate(details.finalEndDate)}
                  </p>
                  {!details.clinicApproved && (
                    <p role="status" className="mt-2 text-sm leading-5 text-muted-foreground">
                      Final dates submitted. The clinic will confirm them after review.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {details.clinicApproved && !hasValidFinalDateRange && !details.cancelledAt && (
            <section className="mt-5 rounded-xl border border-border bg-soft-clay/55">
              <div className="flex items-start gap-3 border-b border-border px-4 py-4 sm:px-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                  <CalendarCheck2 size={19} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-deep-clay-brown">Set final procedure dates</h4>
                    <span className="rounded-full border border-primary/15 bg-card px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                      Required
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    Select your confirmed treatment period. The clinic will review it before accommodation and reservation are unlocked.
                  </p>
                  {details.treatmentDays > 0 && (
                    <p className="mt-2 inline-flex rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-primary">
                      Required duration: {details.treatmentDays} day{details.treatmentDays === 1 ? "" : "s"}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5">
                {!details.doctorId && (
                  <div className="mb-4">
                    <label htmlFor={`final-doctor-${details.id}`} className="mb-1.5 block text-sm font-medium text-deep-clay-brown">
                      Choose a doctor
                    </label>
                    <select
                      id={`final-doctor-${details.id}`}
                      value={selectedDoctorId}
                      onChange={(event) => {
                        setSelectedDoctorId(event.target.value);
                        setFinalDatesError("");
                      }}
                      disabled={savingFinalDates || doctorsLoading}
                      className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">
                        {doctorsLoading ? "Loading doctors..." : "Select a doctor"}
                      </option>
                      {doctorOptions.map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          {doctor.name}
                        </option>
                      ))}
                    </select>
                    {!doctorsLoading && doctorOptions.length === 0 && (
                      <p className="mt-2 text-xs text-destructive">No doctors are currently available for this clinic.</p>
                    )}
                  </div>
                )}

                <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-deep-clay-brown">
                      Procedure date range
                    </label>
                    <FinalDateRangePicker
                      startDate={finalDateInputs.startDate}
                      endDate={finalDateInputs.endDate}
                      onChange={({ startDate, endDate }) => {
                        setFinalDateInputs({ startDate, endDate });
                        setFinalDatesError("");
                      }}
                      disabled={savingFinalDates || Boolean(details.cancelledAt) || Boolean(details.clinicTripPaidAt)}
                      title="Final procedure dates"
                      twoMonths
                      formatDisplayDates
                      keepOpenAfterSelection
                      exactRangeDays={details.treatmentDays}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleSaveFinalDates()}
                    disabled={
                      savingFinalDates ||
                      Boolean(details.cancelledAt) ||
                      Boolean(details.clinicTripPaidAt) ||
                      (!details.doctorId && !selectedDoctorId) ||
                      !selectedTreatmentDurationIsValid
                    }
                    className="h-[46px] whitespace-nowrap rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingFinalDates ? "Saving..." : details.finalStartDate && details.finalEndDate ? "Update dates" : "Save final dates"}
                  </button>
                </div>

                {details.treatmentDays > 0 && finalDateInputs.startDate && finalDateInputs.endDate && (
                  <p className={`mt-3 text-xs font-medium ${selectedTreatmentDurationIsValid ? "text-primary" : "text-destructive"}`}>
                    Selected: {selectedTreatmentDayCount ?? 0} day{selectedTreatmentDayCount === 1 ? "" : "s"}
                  </p>
                )}

                {details.clinicTripPaidAt ? (
                  <p className="mt-3 flex items-start gap-2 rounded-lg border border-border bg-card/70 px-3 py-2.5 text-sm text-muted-foreground">
                    <CircleHelp size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                    Final dates can no longer be changed after the booking fee is paid.
                  </p>
                ) : (
                  <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                    <CircleHelp size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                    You can update these dates until they are confirmed by the clinic.
                  </p>
                )}

                {finalDatesError && (
                  <p role="alert" className="mt-3 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm font-medium text-destructive">
                    {finalDatesError}
                  </p>
                )}
              </div>
            </section>
          )}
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
                  <div
                    role="button"
                    tabIndex={canReserve ? 0 : -1}
                    aria-pressed={isSelected}
                    aria-label={`${isSelected ? "Deselect" : "Select"} ${option.name}`}
                    onClick={() => {
                      if (!canReserve || accommodationsLoading) return;
                      if (!isSelected) {
                        setRoomId("");
                        setSelectedServiceIds([]);
                        setTransferSelection(null);
                      }
                      setAccommodationNotNeeded(false);
                      setAccommodationId(option.id);
                    }}
                    onKeyDown={(event) => {
                      if (!canReserve) return;
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        if (!isSelected) {
                          setRoomId("");
                          setSelectedServiceIds([]);
                          setTransferSelection(null);
                        }
                        setAccommodationNotNeeded(false);
                        setAccommodationId(option.id);
                      }
                    }}
                    className={`grid cursor-pointer items-start gap-4 rounded-lg border p-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:grid-cols-[minmax(180px,38%)_minmax(0,1fr)] ${isSelected ? "border-2 border-primary bg-soft-clay" : "border-border bg-background hover:border-primary/50"} ${!canReserve ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    <aside className="min-w-0">
                      <ImageGallery
                        images={option.images}
                        imageLabel={option.name}
                        compact
                      />
                    </aside>
                    <div className="relative min-w-0 px-1 py-1 pr-10 text-left sm:px-2">
                      <span className="absolute right-0 top-0" aria-hidden="true">
                        <SelectionRadio selected={isSelected} />
                      </span>
                      <p className="block pr-8 text-lg font-semibold text-deep-clay-brown">{option.name}</p>
                      <div className="mt-3 space-y-2.5">
                        <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <MapPin size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                          <span>{[option.city, option.distanceFromClinic].filter(Boolean).join(" · ") || "Location unavailable"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm font-medium text-primary">
                          <BedDouble size={16} className="shrink-0" aria-hidden="true" />
                          <span>{option.rooms.length} room type{option.rooms.length === 1 ? "" : "s"} available</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="mt-4 space-y-5 border-t border-border pt-4">
                      <section aria-label="Accommodation stay dates">
                        <h4 className="mb-2 text-sm font-semibold">Check-in / Check-out dates</h4>
                        <FinalDateRangePicker
                          startDate={selectedStayRange?.startDate ?? checkInDate ?? ""}
                          endDate={selectedStayRange?.endDate ?? ""}
                          onChange={(range) => {
                            setStayRangeByRequest((current) => ({
                              ...current,
                              [requestDetailsId]: range,
                            }));
                          }}
                          disabled={!canReserve}
                          title="Choose accommodation dates"
                          twoMonths
                          formatDisplayDates
                        />
                        <p className="mt-2 text-xs text-muted-foreground">
                          You can choose check-in and check-out dates before the procedure date.
                        </p>
                        {nights > 0 && (
                          <p className="mt-2 text-xs font-medium text-primary">
                            {nights} night{nights === 1 ? "" : "s"} selected
                          </p>
                        )}
                      </section>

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
                                disabled={!canReserve}
                                onClick={() => setRoomId(room.id)}
                                className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-all hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"}`}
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

                      <section aria-label={`Services at ${option.name}`}>
                        <h4 className="mb-2 text-sm font-semibold">Hotel services</h4>
                        {option.services.length > 0 ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {[...option.services]
                              .sort((first, second) => Number(second.isIncluded) - Number(first.isIncluded))
                              .map((service) => {
                              const selected = selectedServiceIds.includes(service.id);
                              const allInclusiveSelected = option.services.some((item) =>
                                !item.isIncluded &&
                                /all[-\s]*inclusive/i.test(item.name) &&
                                selectedServiceIds.includes(item.id)
                              );
                              const blockedByAllInclusive =
                                allInclusiveSelected &&
                                !service.isIncluded &&
                                /^(dinner|lunch)$/i.test(service.name.trim());
                              return service.isIncluded ? (
                                <div key={service.id} className="flex min-h-14 items-center justify-between gap-3 rounded-lg border border-border bg-soft-clay/55 p-3">
                                  <span className="flex items-center gap-2 text-sm font-medium">
                                    <Check size={15} className="shrink-0 text-primary" aria-hidden="true" />
                                    {service.name}
                                  </span>
                                  <span className="shrink-0 text-sm font-semibold text-primary">Included</span>
                                </div>
                              ) : (
                                <label
                                  key={service.id}
                                  className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 ${selected ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"} ${!selectedRoomForOption || blockedByAllInclusive ? "cursor-not-allowed opacity-50" : "hover:border-primary/50"}`}
                                >
                                  <span className="flex min-w-0 items-center gap-3">
                                    <input
                                      type="checkbox"
                                      checked={selected}
                                      disabled={!canReserve || !selectedRoomForOption || blockedByAllInclusive}
                                      onChange={(event) => {
                                        setSelectedServiceIds((current) => {
                                          const allInclusive = /all[-\s]*inclusive/i.test(service.name);
                                          if (event.target.checked) {
                                            if (allInclusive) {
                                              const mealIds = option.services
                                                .filter((item) => !item.isIncluded && /^(dinner|lunch)$/i.test(item.name.trim()))
                                                .map((item) => item.id);
                                              return [...new Set([...current.filter((id) => !mealIds.includes(id)), service.id])];
                                            }
                                            return [...new Set([...current, service.id])];
                                          }
                                          return current.filter((id) => id !== service.id);
                                        });
                                      }}
                                      className="h-4 w-4 shrink-0 accent-primary"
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
                              disabled={!canReserve}
                              onClick={() => setTransferSelection({ type: "transfer", transferId: transfer.id })}
                              className={`mb-2 w-full rounded-lg border p-3 text-left transition-all hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"}`}
                            >
                              <span className="flex items-start gap-3">
                                <span className="mt-1"><SelectionRadio selected={selected} /></span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-semibold">{transfer.name}</span>
                                  {transfer.description && <span className="mt-1 block text-xs leading-5 text-muted-foreground">{transfer.description}</span>}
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
                          disabled={!canReserve}
                          onClick={() => setTransferSelection({ type: "not_needed" })}
                          className={`w-full rounded-lg border p-3 text-left transition-all hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 ${transferSelection?.type === "not_needed" ? "border-2 border-primary bg-soft-clay" : "border-border bg-background"}`}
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
              disabled={!canReserve}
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
          {!hasValidFinalDateRange && <p role="status" className="mt-3 text-sm text-muted-foreground">Save your final procedure dates in the Clinic card to choose accommodation.</p>}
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
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3  border-border pb-3">
          <div className="flex min-w-0 gap-2">
            <Stethoscope size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-deep-clay-brown">Clinic treatment</p>
              <p className="text-xs text-muted-foreground">{details.procedure}</p>
              <p className="text-xs text-muted-foreground">{details.clinicName}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(details.finalStartDate || details.startDate)}
                {(details.finalEndDate || details.endDate) ? ` – ${formatDate(details.finalEndDate || details.endDate)}` : ""}
              </p>
            </div>
          </div>
          <span className="shrink-0 font-bold text-deep-clay-brown">
            {details.price === null ? "Pending" : money(details.price)}
          </span>
        </div>
        {details.price === null && (
          <p className="text-xs text-muted-foreground">The clinic has not set the consultation price yet.</p>
        )}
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
                {selectedStayRange?.startDate && selectedStayRange.endDate && (
                  <p className="text-xs text-muted-foreground">
                    {formatDate(selectedStayRange.startDate)} – {formatDate(selectedStayRange.endDate)}
                  </p>
                )}
              </div>
            </div>
            <span className="shrink-0 font-bold text-deep-clay-brown">{selectedRoom ? money(roomTotal) : "—"}</span>
          </div>
        ) : <p className="text-sm text-muted-foreground">No hotel selected.</p>}

        {selectedServices.map((service) => (
          <div key={service.id} className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
            <div>
              <p className="text-sm font-semibold text-deep-clay-brown">{service.name}</p>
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
          </div>
        )}

        {hotelPaymentTotal > 0 && (
          <div className="flex items-start justify-between gap-3 pt-1">
            <div>
              <p className="text-sm font-bold text-deep-clay-brown">Total to pay at hotel</p>
              <p className="text-xs text-muted-foreground">
                ({selectedRoom ? `${money(selectedRoom.price)} × ${nights} nights` : "No room selected"}
                {serviceTotal > 0 ? ` + ${money(serviceTotal)} services` : ""})
              </p>
            </div>
            <span className="shrink-0 font-bold text-deep-clay-brown">{money(hotelPaymentTotal)}</span>
          </div>
        )}
      </div>
    </section>

    {canReserve && (
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-soft-clay/40 p-4">
        <ShieldCheck size={30} className="shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 border-l border-primary/30 pl-3"><p className="text-sm font-bold text-deep-clay-brown">Pass VIP</p><p className="text-xs text-muted-foreground">To secure your procedure date, hotel room, and transfer.</p></div>
        <span className="ml-auto shrink-0 text-xl font-extrabold text-primary">{money(clinicTripFee)}</span>
      </div>
    )}

    <button
      type="button"
      disabled={!canReserve || savingAccommodationRequest}
      onClick={() => void handleReserve()}
      className="w-full rounded-xl bg-deep-clay-brown px-5 py-4 text-base font-bold text-white shadow-md shadow-deep-clay-brown/25 transition-all duration-200 hover:-translate-y-1 hover:bg-burnt-sienna hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-clay-brown focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none disabled:hover:translate-y-0"
    >
      {savingAccommodationRequest ? "Saving..." : "Reserve"}
    </button>

    {accommodationRequestError && (
      <p role="alert" className="text-center text-xs text-destructive">{accommodationRequestError}</p>
    )}
    {!canReserve && <p role="status" className="text-center text-xs text-muted-foreground">{paymentLockMessage}</p>}
    {canReserve && <div className="mt-3 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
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
          {!consultationConfirmed
            ? paymentLockMessage
            : details.price === null
              ? "Clinic price pending"
              : "Clinic treatment price only."}
        </p>
      </div>
      <span className="text-sm font-semibold text-muted-foreground">
        {!consultationConfirmed ? "Locked" : clinicPaymentAtClinic === null ? "Pending" : money(clinicPaymentAtClinic)}
      </span>
    </div>

    {hotelPaymentTotal > 0 && (
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Total to pay at hotel</p>
          <p className="text-xs text-muted-foreground">
            (            {selectedRoom ? `${money(selectedRoom.price)} × ${nights} nights` : "No room selected"}
            {serviceTotal > 0 ? ` + ${money(serviceTotal)} services` : ""})
          </p>
        </div>
        <span className="text-sm font-semibold text-muted-foreground">{money(hotelPaymentTotal)}</span>
      </div>
    )}

    {canReserve && (
      <div className="flex items-center justify-between gap-4 rounded-xl border border-primary/25 bg-primary/5 p-3">
        <span>
          <span className="block text-primary font-bold">
            Pass VIP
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
      disabled={!canReserve || savingAccommodationRequest}
      onClick={() => void handleReserve()}
      className="w-full rounded-xl bg-deep-clay-brown px-5 py-4 text-base font-bold text-white shadow-md shadow-deep-clay-brown/25 transition-all duration-200 hover:-translate-y-1 hover:bg-burnt-sienna hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-clay-brown focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none disabled:hover:translate-y-0"
    >
      {savingAccommodationRequest ? "Saving..." : "Reserve"}
    </button>
    {!canReserve && <p role="status" className="text-center text-xs text-muted-foreground">{paymentLockMessage}</p>}
    {canReserve && <div className="mt-3 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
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
      <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-6">
        <ImageGallery
          images={previewAccommodation.images}
          imageLabel={previewAccommodation.name}
        />
      </div>
    </section>
  </div>
)}

{paymentVerificationOpen && canReserve && (
  <div className="w-full bg-background">
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-verification-title"
      className="mx-auto w-full"
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">ClinicTrip reservation</p>
          <h2 id="payment-verification-title" className="mt-1 text-xl font-bold">Complete your reservation</h2>
        </div>
        <button
          type="button"
          aria-label="Close and return"
          onClick={() => setPaymentVerificationOpen(false)}
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-soft-clay hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X size={20} />
        </button>
      </div>

      <nav aria-label="Reservation progress" className="mb-6 rounded-2xl border border-border bg-card px-5 py-5 sm:px-7">
        <ol className="grid grid-cols-3 items-center text-sm">
          <li className="flex items-center gap-2 font-semibold text-primary">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check size={16} /></span>
            <span className="hidden sm:inline">Your selection</span>
            <span className="h-px flex-1 bg-primary" />
          </li>
          <li className="flex items-center gap-2 font-bold text-deep-clay-brown">
            <span className="mx-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground sm:mx-0">2</span>
            <span className="hidden sm:inline">Your information</span>
            <span className="h-px flex-1 bg-border" />
          </li>
          <li className="flex items-center justify-end gap-2 font-medium text-muted-foreground">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-border bg-card">3</span>
            <span className="hidden sm:inline">Finalize reservation</span>
          </li>
        </ol>
      </nav>

      <div className="grid items-start gap-6 py-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-6" aria-label="Booking summary">
          <section className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-3 border-b border-border bg-soft-clay/40 px-5 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-terracotta/70 text-primary">
                <Stethoscope size={18} />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Clinic</p>
                <p className="text-sm font-semibold text-deep-clay-brown">Treatment details</p>
              </div>
            </div>
            <div className="space-y-3 p-5">
              <div>
                <p className="text-base font-bold text-deep-clay-brown">{details.clinicName}</p>
                <p className="mt-1 text-sm text-muted-foreground">{details.procedure}</p>
              </div>
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <CalendarCheck2 size={16} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  {formatDate(details.finalStartDate || details.startDate)}
                  {(details.finalEndDate || details.endDate) ? ` - ${formatDate(details.finalEndDate || details.endDate)}` : ""}
                </span>
              </div>
              {details.address && (
                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-primary" />
                  <span>{[details.address, details.country].filter(Boolean).join(", ")}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm text-muted-foreground">Treatment</span>
                <strong className="text-deep-clay-brown">{details.price === null ? "Pending" : money(details.price)}</strong>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-3 border-b border-border bg-soft-clay/40 px-5 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-terracotta/70 text-primary">
                <Plane size={18} />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Trip</p>
                <p className="text-sm font-semibold text-deep-clay-brown">Accommodation and travel</p>
              </div>
            </div>
            <div className="space-y-3 p-5">
              {accommodationNotNeeded ? (
                <p className="rounded-xl bg-soft-clay/50 px-4 py-3 text-sm text-muted-foreground">Accommodation not needed</p>
              ) : accommodation ? (
                <>
                  {accommodation.images[0] && (
                    <Image src={accommodation.images[0].publicUrl} alt={accommodation.name} width={600} height={176} unoptimized className="h-36 w-full rounded-xl object-cover" />
                  )}
                  <div>
                    <p className="font-bold text-deep-clay-brown">{accommodation.name}</p>
                    <p className="text-sm text-muted-foreground">{[accommodation.city, accommodation.distanceFromClinic].filter(Boolean).join(" - ")}</p>
                  </div>
                  {selectedRoom && (
                    <div className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
                      <div>
                        <p className="text-sm font-semibold text-deep-clay-brown">{selectedRoom.name}</p>
                        <p className="text-xs text-muted-foreground">{nights} night{nights === 1 ? "" : "s"}</p>
                        {selectedStayRange?.startDate && selectedStayRange.endDate && (
                          <p className="mt-1 text-xs text-muted-foreground">{formatDate(selectedStayRange.startDate)} - {formatDate(selectedStayRange.endDate)}</p>
                        )}
                      </div>
                      <strong className="text-sm text-deep-clay-brown">{money(roomTotal)}</strong>
                    </div>
                  )}
                  {selectedServices.map((service) => (
                    <div key={service.id} className="flex items-start justify-between gap-3 rounded-xl border border-border p-3 text-sm">
                      <div>
                        <p className="font-semibold text-deep-clay-brown">{service.name}</p>
                        {!service.isIncluded && (
                          <p className="mt-1 text-xs text-muted-foreground">{money(service.price)} / night</p>
                        )}
                      </div>
                      <strong className="shrink-0 text-deep-clay-brown">
                        {service.isIncluded ? "Included" : money(service.price * nights)}
                      </strong>
                    </div>
                  ))}
                  {selectedTransfer && (
                    <div className="flex gap-3 rounded-xl border border-border p-3">
                      <Car size={17} className="mt-0.5 shrink-0 text-primary" />
                      <div><p className="text-sm font-semibold text-deep-clay-brown">{selectedTransfer.name}</p><p className="text-xs text-muted-foreground">{selectedTransfer.description}</p></div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No accommodation selected.</p>
              )}
            </div>
          </section>

          <div className="space-y-2 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex justify-between gap-4 text-sm"><span className="text-primary">Pass VIP</span><strong className="text-primary">{money(clinicTripFee)}</strong></div>
            {hotelPaymentTotal > 0 && <div className="flex justify-between gap-4 text-sm"><span className="text-muted-foreground">To pay at hotel</span><strong className="text-deep-clay-brown">{money(hotelPaymentTotal)}</strong></div>}
          </div>
        </aside>

      <form
        className="payment-verification-scroll min-w-0 space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-7"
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
          <div className="flex justify-between gap-4 text-sm"><span>Pay now online · Pass VIP</span><strong>{money(clinicTripFee)}</strong></div>
          <div className="flex justify-between gap-4 border-t border-primary/15 pt-3 text-sm text-muted-foreground"><span>Payment at clinic (clinic treatment only)</span><span>{clinicPaymentAtClinic === null ? "Pending" : money(clinicPaymentAtClinic)}</span></div>
          {hotelPaymentTotal > 0 && <div className="flex justify-between gap-4 border-t border-primary/15 pt-3 text-sm text-muted-foreground"><span>Total to pay at hotel</span><span>{money(hotelPaymentTotal)}</span></div>}
        </div>

        {paymentNotice && <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm text-foreground">{paymentNotice}</p>}
        <div className="flex justify-end border-t border-border pt-5">
          <button type="submit" className="rounded-xl bg-deep-clay-brown px-6 py-3.5 font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-burnt-sienna focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-clay-brown focus-visible:ring-offset-2">
            Proceed to Payment
          </button>
        </div>
      </form>
      </div>
    </section>
  </div>
)}


      </div>
    </section>
  );
}
