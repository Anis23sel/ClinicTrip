import Link from "next/link";
import { useEffect, useState } from "react";
import BookingCard from "../BookingCard";
import { createClient } from "@/app/utils/supabase/client";
import { CardsListSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

type RequestBooking = {
  id: string;
  clinicId: string;
  clinicName: string;
  procedure: string;
  startDate: string;
  endDate: string;
  doctor: string;
  date: string;
  location: string;
  price: number | null;
  treatmentDays: number;
  status: "pending" | "cancelled";
  accommodation: string | null;
  inquiryCompleted: boolean;
  clinicDecision: boolean;
  finalStartDate: string | null;
  finalEndDate: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  clinicTripPaidAt: string | null;
};

const supabase = createClient();

function formatRequestDate(
  startDate: string | null,
  endDate: string | null
) {
  if (!startDate) return "Not specified";

  const start = new Date(
    `${startDate}T00:00:00`
  ).toLocaleDateString();

  if (!endDate || startDate === endDate) {
    return start;
  }

  return `${start} - ${new Date(
    `${endDate}T00:00:00`
  ).toLocaleDateString()}`;
}

function getConsultationStatusPriority(request: RequestBooking) {
  if (request.cancelledAt) return 4;
  if (request.clinicDecision && request.finalStartDate && request.finalEndDate) return 0;
  if (request.finalStartDate && request.finalEndDate) return 1;
  if (request.clinicDecision) return 2;
  if (request.inquiryCompleted) return 1;
  return 3;
}

interface PatientRequestsProps {
  onOpenMessages?: (requestId: string) => void;
  onViewDetails?: (requestId: string) => void;
}

export default function PatientRequests({ onOpenMessages, onViewDetails }: PatientRequestsProps) {
  const [requests, setRequests] = useState<RequestBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadRequests = async () => {
      try {
        // ============================================================
        // 1. GET AUTHENTICATED USER
        // ============================================================

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user) {
          throw new Error(
            "Please sign in to view your consultations."
          );
        }

        // ============================================================
        // 2. GET PROFILE
        // ============================================================

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("id")
            .eq("user_id", user.id)
            .single();

        if (profileError || !profile) {
          throw (
            profileError ||
            new Error(
              "We could not find your profile."
            )
          );
        }

        // ============================================================
        // 3. GET PATIENT
        // ============================================================

        const { data: patient, error: patientError } =
          await supabase
            .from("patients")
            .select("id")
            .eq("profile_id", profile.id)
            .maybeSingle();

        if (patientError || !patient) {
          throw (
            patientError ||
            new Error(
              "No patient record is linked to your account."
            )
          );
        }

        // ============================================================
        // 4. GET PATIENT consultations
        // ============================================================

        const {
          data: requestRows,
          error: requestError,
        } = await supabase
          .from("Patient_request")
          .select(
            `
              id,
              created_at,
              id_patient,
              id_clinic,
              procedure,
              start_date,
              end_date,
              final_start_date,
              final_end_date,
              inquiry_completed,
              clinic_decision,
              doctor_id,
              price,
              treatment_days,
              cancelled_at,
              cancelled_by,
              clinictrip_paid_at
            `
          )
          .eq("id_patient", patient.id)
          .order("created_at", {
            ascending: false,
          });

        if (requestError) {
          throw requestError;
        }

        // ============================================================
        // 5. GET CLINICS
        // ============================================================

        const clinicIds = [
          ...new Set(
            (requestRows || []).map(
              (request) => request.id_clinic
            )
          ),
        ];

        const {
          data: clinicRows,
          error: clinicError,
        } = clinicIds.length
          ? await supabase
              .from("clinics")
              .select(
                "id, clinic_name, address, country"
              )
              .in("id", clinicIds)
          : { data: [], error: null };

        if (clinicError) {
          throw clinicError;
        }

        const clinics = new Map(
          (clinicRows || []).map((clinic) => [
            String(clinic.id),
            clinic,
          ])
        );

        // ============================================================
        // 6. GET DOCTORS
        // ============================================================

        const doctorIds = [
          ...new Set(
            (requestRows || [])
              .map((request) => request.doctor_id)
              .filter(Boolean)
              .map((doctorId) => String(doctorId))
          ),
        ];

        const {
          data: doctorRows,
          error: doctorError,
        } = doctorIds.length
          ? await supabase
              .from("doctors")
              .select(
                "id, first_name, last_name"
              )
              .in("id", doctorIds)
          : { data: [], error: null };

        if (doctorError) {
          throw doctorError;
        }

        // ============================================================
        // Create doctor map
        // doctor ID -> "First Name Last Name"
        // ============================================================

        const doctors = new Map(
          (doctorRows || []).map((doctor) => [
            String(doctor.id),
            `${doctor.first_name || ""} ${
              doctor.last_name || ""
            }`.trim(),
          ])
        );

        // ============================================================
        // 7. BUILD REQUESTS
        // ============================================================

        const mappedRequests: RequestBooking[] = (requestRows || []).map((request) => {
            const clinic = clinics.get(
              String(request.id_clinic)
            );

            const doctorName = request.doctor_id
              ? doctors.get(
                  String(request.doctor_id)
                )
              : null;

            return {
              id: String(request.id),

              clinicId: String(request.id_clinic),

              clinicName:
                clinic?.clinic_name ||
                "Clinic proposal",

              procedure:
                request.procedure ||
                "Not specified",

              // ----------------------------------------------------
              // Dates
              // ----------------------------------------------------

              startDate:
                request.start_date || "",

              endDate:
                request.end_date || "",

              finalStartDate:
                request.final_start_date || null,

              finalEndDate:
                request.final_end_date || null,

              date: formatRequestDate(
                request.start_date,
                request.end_date
              ),

              // ----------------------------------------------------
              // Doctor
              // ----------------------------------------------------

              doctor:
                doctorName || "Not assigned",

              // ----------------------------------------------------
              // Location
              // ----------------------------------------------------

              location: [
                clinic?.address,
                clinic?.country,
              ]
                .filter(Boolean)
                .join(", "),

              // ----------------------------------------------------
              // PRICE
              // ----------------------------------------------------
              //
              // This now comes directly from Patient_request.price.
              //
              // If the clinic has not proposed a price yet,
              // price will be NULL.
              //

              price:
                request.price !== null &&
                request.price !== undefined
                  ? Number(request.price)
                  : null,
              treatmentDays: Number(request.treatment_days ?? 0),

              status: request.cancelled_at ? "cancelled" : "pending",

              accommodation: null,

              inquiryCompleted:
                request.inquiry_completed ??
                false,

              clinicDecision:
                request.clinic_decision ??
                false,

              cancelledAt: request.cancelled_at,
              cancelledBy: request.cancelled_by,
              clinicTripPaidAt: request.clinictrip_paid_at,
            };
          });

        // order requests by status priority (completed first, then clinic decision, then inquiry completed, then pending, then cancelled)
        mappedRequests.sort(
          (first, second) =>
            getConsultationStatusPriority(first) -
            getConsultationStatusPriority(second)
        );
        setRequests(mappedRequests);
      } catch (loadError) {
        console.error(
          "Failed to load patient consultations:",
          loadError
        );

        setError(
          loadError instanceof Error
            ? loadError.message
            : "We could not load your consultations right now."
        );
      } finally {
        setLoading(false);
      }
    };

    loadRequests();
  }, []);

  return (
    <section>
      {/* ============================================================
          HEADER
      ============================================================ */}

      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold">
          My consultations
        </h2>

        <Link
          href="/search"
          className="rounded-lg bg-primary px-4 py-2 text-primary-foreground transition-opacity hover:opacity-90"
        >
          New consultation
        </Link>
      </div>

      {/* ============================================================
          REQUESTS
      ============================================================ */}

      <div className="space-y-4">

        {loading && <CardsListSkeleton />}

        {!loading && error && (
          <p
            role="alert"
            className="text-destructive"
          >
            {error}
          </p>
        )}

        {!loading &&
          !error &&
          requests.length === 0 && (
            <p className="text-muted-foreground">
              You have not made any consultations yet.
            </p>
          )}

        {!loading &&
          !error &&
          requests.map((request) => (
            <BookingCard
              key={request.id}
              booking={request}
              onOpenMessages={onOpenMessages}
              onViewDetails={onViewDetails}
            />
          ))}

      </div>
    </section>
  );
}
