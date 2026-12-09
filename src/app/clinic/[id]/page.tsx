"use client";

import { useEffect, useState } from "react";
import { MapPin, Plane, Car, BedDouble, ChevronDown, ChevronLeft, ChevronRight, Image as ImageIcon, Plus, X } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/app/utils/supabase/client";
import ClinicGallery, { type ClinicGalleryImage } from "@/app/components/clinic/ClinicGallery";
import FavoriteButton from "@/app/components/search/FavoriteButton";
import { usePatientFavorites } from "@/app/components/search/usePatientFavorites";
import { useAccommodationFavorites } from "@/app/components/search/useAccommodationFavorites";
import { Star } from "lucide-react";
import FinalDateRangePicker from "@/app/components/dashboard/clinic/FinalDateRangePicker";

type BookingTab = "clinic" | "trip";

type ClinicProcedure = {
  id: string;
  name: string;
  description: string | null;
  recovery_days: number;
  starting_price: number | null;
};

type ClinicDoctor = {
  id: string;
  name: string;
  speciality: string | null;
  procedures: string[];
};

type ClinicReview = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user_name?: string;
};

type ClinicData = {
  id: string;
  name: string;
  city: string;
  country: string;
  description: string | null;
  images: ClinicGalleryImage[];
  procedures: ClinicProcedure[];
  doctors: ClinicDoctor[];
  reviews: ClinicReview[];
  averageRating: number | null;
  reviewCount: number;
  isClinicUser?: boolean;
  hasUserReviewed?: boolean;
};

type AccommodationTripOption = {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  distanceFromClinic: string | null;
  images: { id: string; caption: string | null; publicUrl: string }[];
  rooms: { id: string; name: string; price: number; available: number }[];
  services: { id: string; name: string; isIncluded: boolean; price: number }[];
  transfers: { id: string; name: string; description: string | null; price: number }[];
};

function addCalendarDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatCalendarDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export default function ClinicPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Keep Supabase client stable
  const [supabase] = useState(() => createClient());

  /*
   * ============================================================
   * SEARCH FILTERS
   * ============================================================
   */

  const proceduresParam = searchParams.get("procedures");

  const selectedProcedures = proceduresParam
    ? proceduresParam
        .split(",")
        .map((procedure) => decodeURIComponent(procedure).trim())
        .filter(Boolean)
    : [];

  const [clinic, setClinic] = useState<ClinicData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tripData, setTripData] = useState<{
    clinicId: string;
    accommodations: AccommodationTripOption[];
    loading: boolean;
    error: string;
  }>({ clinicId: "", accommodations: [], loading: true, error: "" });
  const {
    isPatient,
    favoriteClinicIds,
    pendingClinicIds,
    loading: favoritesLoading,
    toggleFavorite,
  } = usePatientFavorites();
  const {
    isPatient: isAccommodationPatient,
    favoriteAccommodationIds,
    pendingAccommodationIds,
    loading: accommodationFavoritesLoading,
    error: accommodationFavoritesError,
    toggleFavorite: toggleAccommodationFavorite,
  } = useAccommodationFavorites();

  const [activeTab, setActiveTab] = useState<BookingTab>("clinic");
  const [accommodationPhotoIndexes, setAccommodationPhotoIndexes] = useState<Record<string, number>>({});
  const currentTripData = tripData.clinicId === String(id)
    ? tripData
    : { clinicId: String(id), accommodations: [], loading: true, error: "" };

  /*
   * ============================================================
   * BOOKING INFORMATION
   * ============================================================
   */

  const [booking, setBooking] = useState({
    doctorId: "",
    startDate: "",
    endDate: "",

    // Accommodation
    accommodationId: "",
    roomType: "",
    nights: 1,
    includeBreakfast: false,
    includeDinner: false,

    // Transfer
    transferPackage: false,
  });

  /*
   * ============================================================
   * DATE PICKER
   * ============================================================
   */

  const [dateRange, setDateRange] = useState({ from: "", to: "" });

  /*
   * ============================================================
   * PROCEDURES SELECTED BY PATIENT
   * ============================================================
   */

  const [selectedProcedureIds, setSelectedProcedureIds] =
    useState<string[]>([]);
  const [procedureSelectorOpen, setProcedureSelectorOpen] = useState(false);

  /*
   * ============================================================
   * LOAD CLINIC
   * ============================================================
   */

  useEffect(() => {
    const loadClinic = async () => {
      setLoading(true);
      setError("");

      /*
       * 1. Load clinic
       */

      const { data: clinicRow, error: clinicError } =
        await supabase
          .from("clinics")
          .select("id, clinic_name, country, city_id")
          .eq("id", id)
          .single();

      if (clinicError || !clinicRow) {
        throw clinicError || new Error("Clinic not found.");
      }

      /*
       * 2. Load city
       */

      const { data: cityRow, error: cityError } = await supabase
        .from("cities")
        .select("city")
        .eq("id", clinicRow.city_id)
        .single();

      if (cityError) {
        throw cityError;
      }

      const { data: clinicImageRows, error: clinicImagesError } = await supabase
        .from("clinic_images")
        .select("id, storage_path, caption, display_order, created_at")
        .eq("clinic_id", id)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (clinicImagesError) {
        console.error("Failed to load clinic images:", clinicImagesError);
      }

      const clinicImages: ClinicGalleryImage[] = (clinicImageRows || []).map((image) => ({
        id: String(image.id),
        caption: image.caption,
        publicUrl: supabase.storage.from("clinic-images").getPublicUrl(image.storage_path).data.publicUrl,
      }));

      /*
       * 3. Load ALL procedures offered by this clinic
       */

      const { data: clinicProcedureRows, error: procedureError } =
        await supabase
          .from("clinic_procedures")
          .select(`
            id,
            starting_price,
            recovery_days,
            procedure_id,
            medical_procedure (
              id,
              name,
              description
            )
          `)
          .eq("clinic_id", id);

      if (procedureError) {
        throw procedureError;
      }

      /*
       * Build ALL clinic procedures.
       */

      const procedures: ClinicProcedure[] = (clinicProcedureRows || [])
        .map((row) => {
          const procedure = Array.isArray(row.medical_procedure)
            ? row.medical_procedure[0]
            : row.medical_procedure;

          if (!procedure) return null;

          return {
            id: String(row.id),
            name: procedure.name,
            description: procedure.description,
            recovery_days: row.recovery_days,
            starting_price:
              row.starting_price !== null
                ? Number(row.starting_price)
                : null,
          };
        })
        .filter(
          (procedure): procedure is ClinicProcedure =>
            procedure !== null
        );

       /*
       * ==============
       * LOAD REVIEWS 
       * ==============
       */
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data: reviewRows, error: reviewError } = await supabase
        .from("reviews")
        .select("id, rating, comment, created_at, user_id")
        .eq("clinic_id", id)
        .order("created_at", { ascending: false });

      if (reviewError) {
        console.error("Failed to load reviews:", reviewError);
      }

      const patientsMap = new Map<string, { first_name: string; last_name: string }>();

      if (reviewRows && reviewRows.length > 0) {
        const reviewUserIds = [...new Set(reviewRows.map((r) => r.user_id).filter(Boolean))];

        // Fetch profiles for the users who wrote reviews
        const { data: profileRows } = await supabase
          .from("profiles")
          .select("id, user_id")
          .in("user_id", reviewUserIds);

        if (profileRows && profileRows.length > 0) {
          const userToProfileIdMap = new Map<string, string>();
          const profileIds: string[] = [];

          profileRows.forEach((p) => {
            if (p.user_id && p.id) {
              userToProfileIdMap.set(p.user_id, p.id);
              profileIds.push(p.id);
            }
          });

          // Fetch patient details for the profiles
          const { data: patientRows } = await supabase
            .from("patients")
            .select("profile_id, first_name, last_name")
            .in("profile_id", profileIds);

          if (patientRows && patientRows.length > 0) {
            const profileToPatientMap = new Map<string, { first_name: string; last_name: string }>();
            patientRows.forEach((pt) => {
              if (pt.profile_id) {
                profileToPatientMap.set(pt.profile_id, {
                  first_name: pt.first_name,
                  last_name: pt.last_name,
                });
              }
            });

            // Map user_id from reviews to patient info
            reviewRows.forEach((rev) => {
              if (rev.user_id) {
                const profileId = userToProfileIdMap.get(rev.user_id);
                if (profileId) {
                  const patientInfo = profileToPatientMap.get(profileId);
                  if (patientInfo) {
                    patientsMap.set(rev.user_id, patientInfo);
                  }
                }
              }
            });
          }
        }
      }

      const reviews: ClinicReview[] = (reviewRows || []).map((rev) => {
        const patient = patientsMap.get(String(rev.user_id));
        const fullName = patient ? `${patient.first_name || ''} ${patient.last_name || ''}`.trim() : "";

        return {
          id: rev.id,
          rating: rev.rating,
          comment: rev.comment,
          created_at: rev.created_at,
          user_name: fullName || "Verified Patient",
        };
      });

      // Determine if the current user is a clinic user
      let isClinicUser = false;
      if (user) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", user.id)
          .single();
        
        if (profileData && profileData.role === "clinic") {
          isClinicUser = true;
        }
      }

      const hasUserReviewed = user ? (reviewRows || []).some((rev) => rev.user_id === user.id) : false;

      const reviewCount = reviews.length;
      let averageRating: number | null = null;
      if (reviewCount > 0) {
        const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
        averageRating = Number((sum / reviewCount).toFixed(1));
      }
      /*
       * ========================================================
       * INITIAL PROCEDURE SELECTION
       * ========================================================
       */

      const initiallySelectedProcedureIds =
        selectedProcedures.length > 0
          ? procedures
              .filter((procedure) =>
                selectedProcedures.some(
                  (selected) =>
                    selected.toLowerCase() ===
                    procedure.name.toLowerCase()
                )
              )
              .map((procedure) => procedure.id)
          : [];

      setSelectedProcedureIds(initiallySelectedProcedureIds);

      /*
       * 4. Load doctors + speciality + procedures
       */

      const { data: doctorRows, error: doctorError } = await supabase
        .from("doctors")
        .select(`
          id,
          first_name,
          last_name,
          speciality_id,
          specialities (
            id,
            name
          ),
          doctors_procedures (
            procedure_id,
            medical_procedure (
              name
            )
          )
        `)
        .eq("clinic_id", id);

      if (doctorError) {
        throw doctorError;
      }

      const doctors: ClinicDoctor[] = (doctorRows || []).map((doctor) => {
        const speciality = Array.isArray(doctor.specialities)
          ? doctor.specialities[0]
          : doctor.specialities;

        const doctorProcedures = (doctor.doctors_procedures || [])
          .map((dp) => {
            const procedure = Array.isArray(dp.medical_procedure)
              ? dp.medical_procedure[0]
              : dp.medical_procedure;

            return procedure?.name || null;
          })
          .filter((name): name is string => Boolean(name));

        return {
          id: String(doctor.id),
          name: `${doctor.first_name} ${doctor.last_name}`,
          speciality: speciality?.name || null,
          procedures: doctorProcedures,
        };
      });

      /*
       * 5. Save complete clinic
       */

      setClinic({
        id: String(clinicRow.id),
        name: clinicRow.clinic_name,
        city: cityRow?.city || "",
        country: clinicRow.country || "",
        description: null,
        images: clinicImages,
        procedures,
        doctors,
        reviews,
        averageRating,
        reviewCount,
        isClinicUser,
        hasUserReviewed,
      });
    };

    loadClinic()
      .catch((loadError) => {
        console.error("Failed to load clinic:", loadError);

        setError(
          loadError instanceof Error
            ? loadError.message
            : "We could not load this clinic."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, supabase, selectedProcedures.join(",")]);

  useEffect(() => {
    let cancelled = false;
    const loadTripOptions = async () => {
      try {
        const { data: links, error: linksError } = await supabase
          .from("clinic_accommodations")
          .select("accommodation_id")
          .eq("clinic_id", id);
        if (linksError) throw linksError;

        const accommodationIds = [...new Set((links ?? []).map((link) => String(link.accommodation_id)))];
        if (accommodationIds.length === 0) {
          if (!cancelled) {
            setTripData({ clinicId: String(id), accommodations: [], loading: false, error: "" });
          }
          return;
        }

        const [
          { data: propertyRows, error: propertiesError },
          { data: imageRows, error: imagesError },
          { data: roomRows, error: roomsError },
          { data: transferRows, error: transfersError },
          { data: serviceRows, error: servicesError },
        ] = await Promise.all([
          supabase
            .from("accommodations")
            .select("id, name, city, address, distance_from_clinic")
            .in("id", accommodationIds)
            .eq("is_active", true)
            .order("name"),
          supabase
            .from("accommodation_images")
            .select("id, accommodation_id, storage_path, caption, display_order, created_at")
            .in("accommodation_id", accommodationIds)
            .order("display_order", { ascending: true })
            .order("created_at", { ascending: true }),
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

        if (propertiesError) throw propertiesError;
        if (imagesError) throw imagesError;
        if (roomsError) throw roomsError;

        // Transfers and services are optional sub-lists: never fail the whole card for them.
        const safeTransferRows = transfersError ? [] : (transferRows ?? []);
        const safeServiceRows = servicesError ? [] : (serviceRows ?? []);

        const imagesByAccommodation = new Map<string, AccommodationTripOption["images"]>();
        (imageRows ?? []).forEach((image) => {
          const currentImages = imagesByAccommodation.get(image.accommodation_id) ?? [];
          currentImages.push({
            id: String(image.id),
            caption: image.caption,
            publicUrl: supabase.storage
              .from("accommodation-images")
              .getPublicUrl(image.storage_path).data.publicUrl,
          });
          imagesByAccommodation.set(image.accommodation_id, currentImages);
        });

        const roomsByAccommodation = new Map<string, AccommodationTripOption["rooms"]>();
        (roomRows ?? []).forEach((room) => {
          const currentRooms = roomsByAccommodation.get(room.accommodation_id) ?? [];
          currentRooms.push({
            id: String(room.id),
            name: room.room_name,
            price: Number(room.price_per_night),
            available: Number(room.available_rooms),
          });
          roomsByAccommodation.set(room.accommodation_id, currentRooms);
        });

        const transfersByAccommodation = new Map<string, AccommodationTripOption["transfers"]>();
        safeTransferRows.forEach((transfer) => {
          const currentTransfers = transfersByAccommodation.get(transfer.accommodation_id) ?? [];
          currentTransfers.push({
            id: String(transfer.id),
            name: transfer.name,
            description: transfer.description,
            price: Number(transfer.price),
          });
          transfersByAccommodation.set(transfer.accommodation_id, currentTransfers);
        });

        const servicesByAccommodation = new Map<string, AccommodationTripOption["services"]>();
        safeServiceRows.forEach((service) => {
          const currentServices = servicesByAccommodation.get(service.accommodation_id) ?? [];
          currentServices.push({
            id: String(service.id),
            name: service.name,
            isIncluded: Boolean(service.is_included),
            price: Number(service.price),
          });
          servicesByAccommodation.set(service.accommodation_id, currentServices);
        });

        const accommodations: AccommodationTripOption[] = (propertyRows ?? []).map((property) => ({
          id: String(property.id),
          name: property.name,
          city: property.city,
          address: property.address,
          distanceFromClinic: property.distance_from_clinic === null
            ? null
            : String(property.distance_from_clinic),
          images: imagesByAccommodation.get(String(property.id)) ?? [],
          rooms: roomsByAccommodation.get(String(property.id)) ?? [],
          services: servicesByAccommodation.get(String(property.id)) ?? [],
          transfers: transfersByAccommodation.get(String(property.id)) ?? [],
        }));

        if (!cancelled) {
          setTripData({ clinicId: String(id), accommodations, loading: false, error: "" });
        }
      } catch (loadError) {
        console.error("loadTripOptions error:", loadError);
        if (!cancelled) {
          setTripData({
            clinicId: String(id),
            accommodations: [],
            loading: false,
            error: loadError instanceof Error
              ? loadError.message
              : "We couldn't load partner accommodation options.",
          });
        }
      }
    };

    void loadTripOptions();
    return () => { cancelled = true; };
  }, [id, supabase]);

  /*
   * ============================================================
   * CONTACT CLINIC
   * ============================================================
   */

  const handleContactClinic = async () => {
    if (!clinic) return;

    /*
     * Patient must select at least one procedure.
     */

    if (selectedProcedureIds.length === 0) {
      alert("Please select at least one procedure.");
      return;
    }

    if (!booking.startDate) {
      alert("Please select your travel start date.");
      return;
    }

    const recoveryDays = Math.max(
      0,
      ...clinic.procedures
        .filter((procedure) => selectedProcedureIds.includes(procedure.id))
        .map((procedure) => procedure.recovery_days)
    );
    const minimumTravelEnd = addCalendarDays(booking.startDate, recoveryDays);
    if (recoveryDays > 0 && minimumTravelEnd && (!booking.endDate || booking.endDate < minimumTravelEnd)) {
      alert(`Please extend your travel dates to include the estimated recovery period, through ${formatCalendarDate(minimumTravelEnd)}.`);
      return;
    }
    if (!booking.endDate) {
      alert("Please select your travel end date.");
      return;
    }

    /*
     * Check authentication.
     */

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    /*
     * Convert selected procedure IDs into names.
     */

    const selectedProcedureNames = clinic.procedures
      .filter((procedure) =>
        selectedProcedureIds.includes(procedure.id)
      )
      .map((procedure) => procedure.name);

    /*
     * Create patient request.
     */

    const response = await fetch("/api/patient-requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        clinicId: clinic.id,
        procedures: selectedProcedureNames,
        doctorId: booking.doctorId || null,
        startDate: booking.startDate || null,
        endDate: booking.endDate || null,
      }),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => null);

      console.error("Failed to create patient request:", result);

      alert(
        result?.error ||
          "Something went wrong while contacting the clinic."
      );

      return;
    }

    router.push("/dashboard/patient");
  };

  /*
   * ============================================================
   * DATE RANGE CHANGE
   * ============================================================
   */

  const handleDateRangeChange = (range: { startDate: string; endDate: string }) => {
    setDateRange({ from: range.startDate, to: range.endDate });
    setBooking((prev) => ({
      ...prev,
      startDate: range.startDate,
      endDate: range.endDate,
    }));
  };

  /*
   * ============================================================
   * LOADING
   * ============================================================
   */

 /*
   * ============================================================
   * LOADING (PROFESSIONAL SKELETON LOADER)
   * ============================================================
   */

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        {/* Hero Skeleton */}
        <div className="bg-gradient-to-br from-primary/80 to-primary/60 text-primary-foreground py-12 px-4 animate-pulse">
          <div className="max-w-7xl mx-auto space-y-3">
            <div className="h-10 bg-primary-foreground/20 rounded-lg w-1/3"></div>
            <div className="h-5 bg-primary-foreground/20 rounded-lg w-1/4"></div>
          </div>
        </div>

        {/* Main Content Skeleton */}
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            
            {/* Left Column Skeleton */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-card rounded-xl border border-border p-6 space-y-6">
                
                {/* Tabs Skeleton */}
                <div className="flex gap-4 border-b border-border pb-4">
                  <div className="h-8 bg-muted rounded-lg flex-1 animate-pulse"></div>
                  <div className="h-8 bg-muted rounded-lg flex-1 animate-pulse"></div>
                  <div className="h-8 bg-muted rounded-lg flex-1 animate-pulse"></div>
                </div>

                {/* About Section Skeleton */}
                <div className="space-y-3">
                  <div className="h-6 bg-muted rounded-md w-1/4 animate-pulse"></div>
                  <div className="h-4 bg-muted rounded-md w-full animate-pulse"></div>
                  <div className="h-4 bg-muted rounded-md w-5/6 animate-pulse"></div>
                </div>

                {/* Gallery Image Skeleton */}
                <div className="h-64 bg-muted rounded-xl w-full animate-pulse"></div>

                {/* Procedures Skeleton */}
                <div className="space-y-4">
                  <div className="h-6 bg-muted rounded-md w-1/3 animate-pulse"></div>
                  <div className="grid gap-3">
                    <div className="h-24 bg-muted/50 border border-border rounded-xl animate-pulse"></div>
                    <div className="h-24 bg-muted/50 border border-border rounded-xl animate-pulse"></div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Column / Sidebar Skeleton */}
            <div className="lg:col-span-1">
              <div className="bg-card rounded-xl border border-border p-6 space-y-6 sticky top-8">
                <div className="h-6 bg-muted rounded-md w-1/2 animate-pulse"></div>
                <div className="h-12 bg-muted rounded-xl w-full animate-pulse"></div>
                <div className="h-40 bg-muted/50 rounded-xl w-full animate-pulse"></div>
                <div className="h-10 bg-primary/20 rounded-xl w-full animate-pulse"></div>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  /*
   * ============================================================
   * ERROR
   * ============================================================
   */

  if (error || !clinic) {
    return (
      <div className="p-8">
        {error || "Clinic not found."}
      </div>
    );
  }

  /*
   * ============================================================
   * DISPLAYED PROCEDURES
   * ============================================================
   */

  const selectedClinicProcedures = clinic.procedures.filter((procedure) =>
    selectedProcedureIds.includes(procedure.id)
  );
  const selectedDoctor = clinic.doctors.find((doctor) => doctor.id === booking.doctorId);
  const proceduresAvailableToAdd = clinic.procedures.filter(
    (procedure) => !selectedProcedureIds.includes(procedure.id)
  );
  const estimatedRecoveryDays = Math.max(
    0,
    ...selectedClinicProcedures.map((procedure) => procedure.recovery_days)
  );
  const estimatedRecoveryStart = dateRange.from
    ? addCalendarDays(dateRange.from, 1)
    : null;
  const estimatedRecoveryEnd = dateRange.from
    ? addCalendarDays(dateRange.from, estimatedRecoveryDays)
    : null;
  const travelWindowNeedsExtension = Boolean(
    dateRange.from &&
    estimatedRecoveryDays > 0 &&
    estimatedRecoveryEnd &&
    (!dateRange.to || dateRange.to < estimatedRecoveryEnd)
  );

  /*
   * ============================================================
   * RENDER
   * ============================================================
   */

  return (
    <div className="min-h-screen bg-background">

      {/* ========================================================
          HERO
      ======================================================== */}

      <div className="bg-gradient-to-br from-primary to-primary/80 px-4 py-12 text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-6">
          <div>
            <h1 className="mb-2 text-4xl font-bold">
              {clinic.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-primary-foreground/90">
              <div className="flex items-center gap-2">
                <MapPin size={16} aria-hidden="true" />
                <span>{clinic.city}, {clinic.country}</span>
              </div>
              <span className="sr-only" aria-label={`${clinic.averageRating ?? 0} out of 5 stars`}>
                ★ {clinic.averageRating === null ? "No rating" : clinic.averageRating}
              </span>
              <span className="flex items-center gap-1 text-sm font-semibold text-primary-foreground">
                <Star size={16} className="fill-yellow-400 text-yellow-400" aria-hidden="true" />
                <span>{clinic.averageRating === null ? "Not rated" : clinic.averageRating.toFixed(1)}</span>
              </span>
              <span className="text-sm text-primary-foreground/80">
                ({clinic.reviewCount} {clinic.reviewCount === 1 ? "review" : "reviews"})
              </span>
            </div>
          </div>

          <FavoriteButton
            clinicName={clinic.name}
            isFavorite={favoriteClinicIds.has(String(clinic.id))}
            isPending={pendingClinicIds.has(String(clinic.id))}
            isCheckingAccount={favoritesLoading}
            isPatient={isPatient}
            onToggle={() => void toggleFavorite(clinic.id)}
          />
        </div>
      </div>

      {/* ========================================================
          MAIN
      ======================================================== */}

      <div className="max-w-7xl mx-auto px-4 py-8">

        <div className="grid lg:grid-cols-3 gap-8">

          {/* ====================================================
              LEFT
          ==================================================== */}

          <div className="lg:col-span-2">

            <div className="bg-card rounded-xl border border-border shadow-md shadow-deep-clay-brown/5">

              {/* Tabs */}

              <div className="border-b border-border flex">

                {([
                  { id: "clinic", label: "Clinic" },
                  { id: "trip", label: "Trip (Hotel & Transfer)" },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 py-4 px-6 border-b-2 transition-colors capitalize font-semibold text-sm ${
                      activeTab === tab.id
                        ? "border-primary text-primary bg-soft-clay"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

              </div>

              {/* ==================================================
                  TAB CONTENT
              ================================================== */}

              <div className="p-6">

                {/* ==================================================
                    CLINIC TAB
                ================================================== */}

                {activeTab === "clinic" && (
                  <div className="space-y-6">

                    {/* ABOUT */}

                    <div>

                      <h3 className="text-xl font-semibold mb-3">
                        About the Clinic
                      </h3>

                      <p className="text-muted-foreground leading-relaxed">
                        {clinic.description ||
                          "Learn more about this clinic and the procedures and specialists available."}
                      </p>

                    </div>

                    <ClinicGallery images={clinic.images} />

                    {/* PROCEDURES */}

                    <div>

                      <h3 className="text-xl font-semibold mb-3">
                        Procedure Details
                      </h3>

                      <p className="mb-4 text-sm text-muted-foreground">
                        {selectedClinicProcedures.length === 0
                          ? "Choose the procedures you want included in your request."
                          : `${selectedClinicProcedures.length} procedure${selectedClinicProcedures.length === 1 ? "" : "s"} selected for your request.`}
                      </p>

                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-medium text-foreground">Selected procedures</span>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setProcedureSelectorOpen((open) => !open)}
                            disabled={clinic.procedures.length === 0}
                            aria-expanded={procedureSelectorOpen}
                            aria-haspopup="true"
                            aria-controls="clinic-procedure-options"
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Plus size={16} aria-hidden="true" />
                            Add procedure
                            <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${procedureSelectorOpen ? "rotate-180" : ""}`} />
                          </button>

                          {procedureSelectorOpen && (
                            <div
                              id="clinic-procedure-options"
                              className="absolute right-0 z-20 mt-2 max-h-72 w-72 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-xl"
                            >
                              {proceduresAvailableToAdd.length === 0 ? (
                                <p className="px-3 py-2 text-sm text-muted-foreground">
                                  All procedures offered by this clinic are already selected.
                                </p>
                              ) : (
                                proceduresAvailableToAdd.map((procedure) => (
                                  <button
                                    key={procedure.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedProcedureIds((current) =>
                                        current.includes(procedure.id)
                                          ? current
                                          : [...current, procedure.id]
                                      );
                                      setProcedureSelectorOpen(false);
                                    }}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent"
                                  >
                                    <span className="font-medium">{procedure.name}</span>
                                    {procedure.starting_price !== null && (
                                      <span className="shrink-0 text-xs text-muted-foreground">
                                        From ${procedure.starting_price.toLocaleString()}
                                      </span>
                                    )}
                                  </button>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {selectedClinicProcedures.length > 0 ? (
                        <div className="space-y-3">
                          {selectedClinicProcedures.map((procedure) => (
                            <div key={procedure.id} className="flex items-center justify-between gap-4 rounded-xl border-2 border-primary bg-soft-clay p-4 shadow-sm shadow-deep-clay-brown/5 transition-shadow hover:shadow-lg hover:shadow-deep-clay-brown/10">
                              <div className="min-w-0">
                                <p className="font-semibold">{procedure.name}</p>
                                <p className="text-muted-foreground text-sm">
                                  {procedure.starting_price !== null
                                    ? `From $${procedure.starting_price.toLocaleString()}`
                                    : "Price provided by clinic"}
                                  {` · ${procedure.recovery_days} recovery day${procedure.recovery_days === 1 ? "" : "s"}`}
                                </p>
                              </div>
                              <button
                                type="button"
                                aria-label={`Remove ${procedure.name} from your request`}
                                onClick={() =>
                                  setSelectedProcedureIds((current) =>
                                    current.filter((procedureId) => procedureId !== procedure.id)
                                  )
                                }
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive"
                              >
                                <X size={16} aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                          Choose a procedure to add it to your request.
                        </div>
                      )}
                    </div>

                    {/* DOCTORS */}

                    <div>

                      <h3 className="text-xl font-semibold mb-3">
                        Select Doctor
                      </h3>

                      <p className="text-sm text-muted-foreground mb-4">
                        You can choose your doctor now or choose one
                        later.
                      </p>

                      <div className="space-y-3">

                        {/* Choose later */}

                        <label
                          className={`flex gap-4 border-2 rounded-xl p-4 cursor-pointer transition-all hover:shadow-lg hover:shadow-deep-clay-brown/10 ${
                            booking.doctorId === ""
                              ? "border-primary bg-soft-clay"
                              : "border-border hover:border-primary/50"
                          }`}
                        >

                          <input
                            type="radio"
                            name="doctor"
                            value=""
                            checked={booking.doctorId === ""}
                            onChange={() =>
                              setBooking((prev) => ({
                                ...prev,
                                doctorId: "",
                              }))
                            }
                            className="mt-1 accent-primary"
                          />

                          <div>

                            <h4 className="font-semibold">
                              Choose the doctor later
                            </h4>

                            <p className="text-muted-foreground text-sm">
                              We’ll help you select the right
                              specialist after your inquiry.
                            </p>

                          </div>

                        </label>

                        {/* Doctors */}

                        {clinic.doctors.map((doctor) => (

                          <label
                            key={doctor.id}
                            className={`flex gap-4 border-2 rounded-xl p-4 cursor-pointer transition-all hover:shadow-lg hover:shadow-deep-clay-brown/10 ${
                              booking.doctorId === doctor.id
                                ? "border-primary bg-soft-clay"
                                : "border-border hover:border-primary/50"
                            }`}
                          >

                            <input
                              type="radio"
                              name="doctor"
                              value={doctor.id}
                              checked={
                                booking.doctorId === doctor.id
                              }
                              onChange={(e) =>
                                setBooking((prev) => ({
                                  ...prev,
                                  doctorId: e.target.value,
                                }))
                              }
                              className="mt-1 accent-primary"
                            />

                            <div>

                              <h4 className="font-semibold">
                                {doctor.name}
                              </h4>

                              {doctor.speciality && (
                                <p className="text-primary text-sm">
                                  {doctor.speciality}
                                </p>
                              )}

                              {doctor.procedures.length > 0 && (
                                <p className="text-muted-foreground text-sm">
                                  Procedures:{" "}
                                  {doctor.procedures
                                    .slice(0, 3)
                                    .join(", ")}
                                </p>
                              )}

                            </div>

                          </label>

                        ))}

                      </div>

                    </div>

                    {/* DATES */}

                    {selectedClinicProcedures.length > 0 && (
                      <div
                        role={travelWindowNeedsExtension ? "alert" : "status"}
                        className={`rounded-xl border p-4 ${
                          travelWindowNeedsExtension
                            ? "border-primary/40 bg-blush-terracotta text-foreground"
                            : "border-primary/20 bg-soft-clay"
                        }`}
                      >
                        <h4 className="font-semibold">Estimated recovery dates</h4>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Based on {estimatedRecoveryDays} estimated recovery{" "}
                          {estimatedRecoveryDays === 1 ? "day" : "days"} after your selected start date.
                          {selectedClinicProcedures.length > 1
                            ? " The longest estimate is used for your selected procedures."
                            : ""}
                        </p>
                        {dateRange.from && estimatedRecoveryDays > 0 && estimatedRecoveryStart && estimatedRecoveryEnd ? (
                          <p className="mt-2 font-medium">
                            {formatCalendarDate(estimatedRecoveryStart)} – {formatCalendarDate(estimatedRecoveryEnd)}
                          </p>
                        ) : estimatedRecoveryDays === 0 ? (
                          <p className="mt-2 font-medium">No additional recovery days estimated.</p>
                        ) : (
                          <p className="mt-2 text-sm font-medium">Choose a start date to see the estimated recovery dates.</p>
                        )}
                        <p className="mt-2 text-xs text-muted-foreground">
                          Your selected start date is treated as the procedure day; the clinic will confirm the actual procedure and recovery dates.
                        </p>
                        {travelWindowNeedsExtension && estimatedRecoveryEnd && (
                          <p className="mt-3 text-sm font-semibold text-primary">
                            Extend your travel window through {formatCalendarDate(estimatedRecoveryEnd)} to include the estimated recovery period.
                          </p>
                        )}
                      </div>
                    )}

                    <FinalDateRangePicker
                      startDate={dateRange.from}
                      endDate={dateRange.to}
                      onChange={handleDateRangeChange}
                      title="Travel window"
                      inline
                    />

                  </div>
                )}

                {/* ==================================================
                    ACCOMMODATION TAB
                ================================================== */}

                {activeTab === "trip" && (
                  <div className="space-y-5">

                    <div>

                      <h3 className="text-xl font-semibold">
                        Select Accommodation & Transfer
                      </h3>

                      <p className="text-sm text-muted-foreground mt-1">
                        Choose a partner hotel, room, and private transfer for your stay.
                      </p>

                    </div>

                    {currentTripData.loading && (
                      <p role="status" className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
                        Loading partner accommodations...
                      </p>
                    )}

                    {currentTripData.error && (
                      <p role="alert" className="rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive">
                        We couldn&apos;t load partner accommodations: {currentTripData.error}
                      </p>
                    )}

                    {accommodationFavoritesError && (
                      <p role="alert" className="rounded-xl border border-destructive/30 bg-card p-4 text-sm text-destructive">
                        {accommodationFavoritesError}
                      </p>
                    )}

                    {!currentTripData.loading && !currentTripData.error && currentTripData.accommodations.length === 0 && (
                      <p role="status" className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
                        No partner accommodations are currently linked to this clinic.
                      </p>
                    )}

                    {!currentTripData.loading && !currentTripData.error && currentTripData.accommodations.map((accommodation) => (

                      <div
                        key={accommodation.id}
                        className="border-2 border-border rounded-xl p-5"
                      >

                        <div className="relative mb-4 flex h-48 items-center justify-center overflow-hidden rounded-lg border border-border bg-soft-clay shadow-md shadow-primary/10 sm:h-64">
                          <ImageIcon size={48} strokeWidth={1.4} className="text-primary/40" aria-hidden="true" />
                          {accommodation.images.length > 0 && (
                            <Image
                              src={accommodation.images[(accommodationPhotoIndexes[accommodation.id] ?? 0) % accommodation.images.length].publicUrl}
                              alt={accommodation.images[(accommodationPhotoIndexes[accommodation.id] ?? 0) % accommodation.images.length].caption || `${accommodation.name} accommodation`}
                              fill
                              unoptimized
                              sizes="(max-width: 640px) 100vw, 672px"
                              className="object-cover"
                              onError={(event) => { event.currentTarget.style.display = "none"; }}
                              onLoad={(event) => { event.currentTarget.style.display = ""; }}
                            />
                          )}
                          <button
                            type="button"
                            aria-label={`Previous photo for ${accommodation.name}`}
                            disabled={accommodation.images.length === 0}
                            onClick={() => setAccommodationPhotoIndexes((current) => ({
                              ...current,
                              [accommodation.id]: ((current[accommodation.id] ?? 0) - 1 + accommodation.images.length) % accommodation.images.length,
                            }))}
                            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-primary shadow-md transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Next photo for ${accommodation.name}`}
                            disabled={accommodation.images.length === 0}
                            onClick={() => setAccommodationPhotoIndexes((current) => ({
                              ...current,
                              [accommodation.id]: ((current[accommodation.id] ?? 0) + 1) % accommodation.images.length,
                            }))}
                            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-primary shadow-md transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <ChevronRight size={20} />
                          </button>
                          <span aria-live="polite" className="absolute bottom-3 right-3 rounded-full bg-card/95 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm">
                            {accommodation.images.length > 0
                              ? ((accommodationPhotoIndexes[accommodation.id] ?? 0) % accommodation.images.length) + 1
                              : 0} / {accommodation.images.length}
                          </span>
                          <div className="absolute right-3 top-3">
                            <FavoriteButton
                              clinicName={accommodation.name}
                              itemType="accommodation"
                              isFavorite={favoriteAccommodationIds.has(accommodation.id)}
                              isPending={pendingAccommodationIds.has(accommodation.id)}
                              isCheckingAccount={accommodationFavoritesLoading}
                              isPatient={isAccommodationPatient}
                              onToggle={() => {
                                void toggleAccommodationFavorite(accommodation.id);
                              }}
                            />
                          </div>
                        </div>

                        <div className="mb-4">

                          <h4 className="font-semibold text-lg">
                            {accommodation.name}
                          </h4>

                          <p className="text-sm text-muted-foreground">
                            {[accommodation.distanceFromClinic, accommodation.city, accommodation.address].filter(Boolean).join(" · ") || "Location not specified"}
                          </p>

                        </div>

                        <div className="space-y-4 border-t border-border pt-4">

                          <div>

                            <div className="mb-3 flex items-center gap-2">
                              <BedDouble size={17} className="text-primary" aria-hidden="true" />
                              <p className="text-sm text-muted-foreground">Hotel</p>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-2">

                              {accommodation.rooms.map((room) => (

                                <div
                                  key={room.id}
                                  className="p-3 rounded-lg border-2 border-border"
                                >

                                  <div className="font-medium text-sm">
                                    {room.name}
                                  </div>

                                  <div className="text-primary font-semibold text-sm">
                                    ${room.price.toLocaleString()}/night
                                  </div>

                                  <div className="mt-1 text-xs text-muted-foreground">
                                    {room.available} available
                                  </div>

                                </div>

                              ))}

                              {accommodation.rooms.length === 0 && (
                                <p className="text-sm text-muted-foreground">No rooms are currently available.</p>
                              )}

                            </div>

                          </div>

                          <div>

                            <p className="mb-2 text-sm text-muted-foreground">Services</p>

                            <div className="space-y-2">
                              {accommodation.services.map((service) => (
                                <div key={service.id} className="flex items-center justify-between">
                                  <span className="text-sm">{service.name}</span>
                                  <span className="text-primary text-sm font-semibold">
                                    {service.isIncluded ? "Included" : `+$${service.price.toLocaleString()}`}
                                  </span>
                                </div>
                              ))}

                              {accommodation.services.length === 0 && (
                                <p className="text-sm text-muted-foreground">No additional services listed.</p>
                              )}

                            </div>

                          </div>

                        </div>

                        <div className="mt-5 border-t border-border pt-5">
                          <div className="mb-3 flex items-center gap-2">
                            <Car size={17} className="text-primary" aria-hidden="true" />
                            <p className="text-sm text-muted-foreground">Transfer</p>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {accommodation.transfers.map((transfer) => (
                              <div key={transfer.id} className="rounded-lg border-2 border-border p-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <p className="text-sm font-medium">{transfer.name}</p>
                                    {transfer.description && <p className="mt-1 text-xs text-muted-foreground">{transfer.description}</p>}
                                  </div>
                                  <Car size={18} className="shrink-0 text-primary" aria-hidden="true" />
                                </div>
                                <p className="mt-3 text-sm font-semibold text-primary">
                                  ${transfer.price.toLocaleString()}
                                </p>
                              </div>
                            ))}
                            {accommodation.transfers.length === 0 && (
                              <p className="text-sm text-muted-foreground">No transfer options listed.</p>
                            )}
                          </div>
                        </div>

                      </div>

                    ))}

                  </div>
                )}

                {/* ==================================================
                    TRANSFER TAB
                ================================================== */}

                {false && (
                  <div className="space-y-5">

                    <div>

                      <h3 className="text-xl font-semibold">
                        Transfer Services
                      </h3>

                      <p className="text-sm text-muted-foreground mt-1">
                        Make your transportation between the airport,
                        hotel, and clinic easier.
                      </p>

                    </div>

                    <div className="border-2 border-border rounded-xl p-5">

                      <div className="mb-4">

                        <h4 className="font-semibold text-lg mb-1">
                          Complete Transfer Package
                        </h4>

                        <p className="text-sm text-muted-foreground mb-3">
                          Airport pick-up and drop-off plus daily
                          hotel ↔ clinic transfers.
                        </p>

                        <div className="text-primary font-bold text-xl">
                          $80{" "}
                          <span className="text-sm font-normal text-muted-foreground">
                            total
                          </span>
                        </div>

                      </div>

                      <div className="grid sm:grid-cols-2 gap-3 border-t border-border pt-4">

                        {/* Airport Transfer */}

                        <div className="flex items-center gap-3 bg-background rounded-lg p-3">

                          <Plane
                            size={18}
                            className="text-primary shrink-0"
                          />

                          <div>

                            <p className="text-sm font-medium">
                              Airport Transfer
                            </p>

                            <p className="text-xs text-muted-foreground">
                              Round-trip to hotel
                            </p>

                            <p className="text-xs text-primary font-semibold">
                              $50
                            </p>

                          </div>

                        </div>

                        {/* Clinic Transfers */}

                        <div className="flex items-center gap-3 bg-background rounded-lg p-3">

                          <Car
                            size={18}
                            className="text-primary shrink-0"
                          />

                          <div>

                            <p className="text-sm font-medium">
                              Clinic Transfers
                            </p>

                            <p className="text-xs text-muted-foreground">
                              Daily hotel ↔ clinic
                            </p>

                            <p className="text-xs text-primary font-semibold">
                              $30
                            </p>

                          </div>

                        </div>

                      </div>

                    </div>

                    <p className="text-sm text-muted-foreground bg-accent/30 rounded-xl p-4">
                      All transfers include professional drivers and
                      comfortable vehicles. Transfer times are coordinated
                      with your appointment schedule.
                    </p>

                  </div>
                )}

              </div>

            </div>

          </div>

          {/* ========================================================
              RIGHT SIDEBAR
          ======================================================== */}

          <div className="space-y-5">

            {/* Your Request */}

            <div className="bg-soft-clay rounded-xl border-2 border-primary p-6 shadow-md shadow-deep-clay-brown/10 transition-shadow hover:shadow-lg hover:shadow-deep-clay-brown/15">

              <h3 className="font-semibold text-lg mb-2">
                Your Request
              </h3>

              <p className="text-sm text-muted-foreground">
                Select at least one procedure and your travel dates before
                contacting the clinic.
              </p>

              {selectedClinicProcedures.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-primary/15 pt-4">
                  {selectedClinicProcedures.map((procedure) => (
                    <div key={procedure.id} className="flex items-start justify-between gap-3 text-sm">
                      <span className="font-medium">{procedure.name}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {procedure.starting_price !== null
                          ? `$${procedure.starting_price.toLocaleString()}`
                          : "Price on request"}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 space-y-2 border-t border-primary/15 pt-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-muted-foreground">Doctor</span>
                  <span className="text-right font-medium">
                    {selectedDoctor?.name || "Choose doctor later"}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-muted-foreground">From</span>
                  <span className="text-right font-medium">
                    {booking.startDate ? formatCalendarDate(booking.startDate) : "Not selected"}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-muted-foreground">To</span>
                  <span className="text-right font-medium">
                    {booking.endDate ? formatCalendarDate(booking.endDate) : "Not selected"}
                  </span>
                </div>
              </div>

              {selectedProcedureIds.length > 0 &&
                dateRange.from &&
                dateRange.to && (
                  <button
                    type="button"
                    onClick={handleContactClinic}
                    className="w-full mt-5 px-6 py-3 rounded-lg transition-opacity text-center font-semibold bg-primary text-primary-foreground hover:opacity-90"
                  >
                    Contact the clinic and start now
                  </button>
                )}

            </div>

            {/* Route Map */}

            <div className="bg-card rounded-xl border border-border p-5 shadow-sm shadow-deep-clay-brown/5 transition-shadow hover:shadow-lg hover:shadow-deep-clay-brown/10">

              <h3 className="font-semibold mb-3">
                Route Map
              </h3>

              <div className="aspect-square bg-gradient-to-br from-primary/20 to-blush-terracotta rounded-lg flex items-center justify-center">

                <div className="text-center text-muted-foreground">

                  <MapPin
                    size={44}
                    className="mx-auto mb-2 text-primary/50"
                  />

                  <p className="text-sm font-medium">
                    Hotel ↔ Clinic
                  </p>

                  <p className="text-xs opacity-70 mt-1">
                    {clinic.city}, {clinic.country}
                  </p>

                </div>

              </div>

            </div>

          </div>

        </div>

        {/* REVIEWS & COMMENTS SECTION */}
        <div className="border-t border-border pt-6 mt-8 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold">
              Patient Reviews & Comments ({clinic.reviewCount})
            </h3>
            {clinic.averageRating !== null && (
              <div className="flex items-center gap-1 font-semibold text-foreground">
                <span className="text-primary font-bold">★ {clinic.averageRating}</span> 
                <span className="text-muted-foreground text-sm">/ 5</span>
              </div>
            )}
          </div>

          {/* Review List */}
          <div className="space-y-4">
            {clinic.reviews.length === 0 ? (
              <p className="text-base text-muted-foreground">
                No reviews yet. Be the first to share your experience!
              </p>
            ) : (
              clinic.reviews.map((rev) => {
                const initials = rev.user_name && rev.user_name !== "Verified Patient"
                  ? rev.user_name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2)
                  : "P";

                return (
                  <div key={rev.id} className="border border-border rounded-xl p-5 bg-card/50 space-y-3 shadow-sm shadow-deep-clay-brown/5">
                    <div className="flex items-center justify-between">
                      
                      {/* Avatar + Name + Ratings */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blush-terracotta text-primary font-bold flex items-center justify-center text-sm shrink-0">
                          {initials}
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground text-sm">{rev.user_name}</h4>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span
                                  key={i}
                                  className={`text-sm ${
                                    i < rev.rating ? "text-yellow-400" : "text-muted-foreground/30"
                                  }`}
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                            <span className="text-xs font-semibold text-foreground">
                              ({rev.rating}/5)
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="text-sm text-muted-foreground">
                        {new Date(rev.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    {rev.comment && (
                      <p className="text-base text-muted-foreground leading-relaxed pl-13">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Message if user has already reviewed or is a clinic */}
          {clinic.isClinicUser ? (
            <div className="border border-border bg-muted/50 rounded-xl p-5 text-center">
              <p className="text-sm text-muted-foreground">Reviews are written by verified patients who have experienced care at our partner clinics.</p>
            </div>
          ) : clinic.hasUserReviewed ? (
            <div className="border border-primary/20 bg-soft-clay rounded-xl p-5 text-center space-y-1.5">
              <p className="text-base font-semibold text-primary">You have already reviewed this clinic.</p>
              <p className="text-sm text-muted-foreground">Thank you for helping the community with your feedback!</p>
            </div>
          ) : (
            <ReviewForm 
              clinicId={clinic.id} 
              onReviewAdded={(newReview) => {
                setClinic((prev) => {
                  if (!prev) return null;
                  const updatedReviews = [newReview, ...prev.reviews];
                  const newCount = updatedReviews.length;
                  const newSum = updatedReviews.reduce((acc, r) => acc + r.rating, 0);
                  const newAverage = Number((newSum / newCount).toFixed(1));

                  return {
                    ...prev,
                    reviews: updatedReviews,
                    reviewCount: newCount,
                    averageRating: newAverage,
                    hasUserReviewed: true,
                  };
                });
              }} 
            />
          )}
        </div>
      </div>

    </div>
  );
}

function ReviewForm({ clinicId, onReviewAdded }: { clinicId: string; onReviewAdded: (newReview: ClinicReview) => void }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [supabase] = useState(() => createClient());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (rating === 0) {
      alert("Please select a star rating before submitting.");
      return;
    }

    setSubmitting(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert("Please log in to leave a review.");
      setSubmitting(false);
      return;
    }

    // Fetch the user's profile to get their name
    const { data: profileData } = await supabase
      .from("profiles")
      .select("id")
      .eq("user_id", user.id)
      .single();

    let userName = "Verified Patient";
    if (profileData) {
      const { data: patientData } = await supabase
        .from("patients")
        .select("first_name, last_name")
        .eq("profile_id", profileData.id)
        .single();
      
      if (patientData) {
        userName = `${patientData.first_name || ''} ${patientData.last_name || ''}`.trim() || "Verified Patient";
      }
    }

    // Insert the review into the db
    const { data: insertedReview, error } = await supabase.from("reviews").insert({
      clinic_id: clinicId,
      user_id: user.id,
      rating,
      comment,
    }).select().single();

    setSubmitting(false);

    if (error) {
      alert(error.message);
    } else {
      // Create a new review object to pass back to the parent component
      const newReview: ClinicReview = {
        id: insertedReview?.id || Date.now().toString(),
        rating,
        comment,
        created_at: new Date().toISOString(),
        user_name: userName,
      };

      setComment("");
      setRating(0);
      onReviewAdded(newReview);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border border-border rounded-xl p-4 space-y-4 bg-background">
      <h4 className="font-semibold text-sm">Leave your review</h4>
      
      <div>
        <label className="block text-xs text-muted-foreground mb-1.5">Rating</label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className="p-1 focus:outline-none transition-transform hover:scale-110"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
            >
              <Star
                className={`w-6 h-6 transition-colors ${
                  (hoverRating || rating) >= star
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-muted-foreground/30"
                }`}
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-muted-foreground">
            {rating > 0 ? `(${rating}/5)` : "(Select rating)"}
          </span>
        </div>
      </div>

      <div>
        <label className="block text-xs text-muted-foreground mb-1">Comment</label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience..."
          className="w-full border border-border rounded-lg p-2 text-sm bg-input-background"
          rows={3}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
      >
        {submitting ? "Submitting..." : "Submit Review"}
      </button>
    </form>
  );
}
