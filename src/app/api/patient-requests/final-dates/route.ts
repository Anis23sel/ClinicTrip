import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/app/utils/supabase/server";

async function getPatientId(
  supabase: ReturnType<typeof createClient>,
  userId: string
) {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .single();

  if (profileError || !profile) return null;

  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (patientError || !patient) return null;

  return patient.id;
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function inclusiveCalendarDayCount(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

export async function POST(request: Request) {
  try {
    const supabase = createClient(await cookies());
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
    }

    const body = await request.json();
    const requestId = typeof body.requestId === "string" ? body.requestId.trim() : "";
    const finalStartDate = body.finalStartDate;
    const finalEndDate = body.finalEndDate;
    const doctorId = typeof body.doctorId === "string" && body.doctorId.trim()
      ? body.doctorId.trim()
      : null;

    if (!requestId) {
      return NextResponse.json({ error: "Request ID is required." }, { status: 400 });
    }

    if (!isValidDate(finalStartDate) || !isValidDate(finalEndDate)) {
      return NextResponse.json(
        { error: "Please provide valid final start and end dates." },
        { status: 400 }
      );
    }

    if (finalEndDate < finalStartDate) {
      return NextResponse.json(
        { error: "The final end date cannot be before the final start date." },
        { status: 400 }
      );
    }

    const patientId = await getPatientId(supabase, user.id);
    if (!patientId) {
      return NextResponse.json(
        { error: "Your patient profile could not be found." },
        { status: 400 }
      );
    }

    const { data: patientRequest, error: requestError } = await supabase
      .from("Patient_request")
      .select("id, id_clinic, doctor_id, clinic_decision, cancelled_at, clinictrip_paid_at, treatment_days")
      .eq("id", requestId)
      .eq("id_patient", patientId)
      .maybeSingle();

    if (requestError) {
      console.error("Failed to load patient request:", requestError);
      return NextResponse.json(
        { error: "We could not load this consultation." },
        { status: 500 }
      );
    }

    if (!patientRequest) {
      return NextResponse.json({ error: "Patient request not found." }, { status: 404 });
    }

    if (!patientRequest.clinic_decision) {
      return NextResponse.json(
        { error: "The clinic must accept the request before final dates can be set." },
        { status: 409 }
      );
    }

    if (patientRequest.cancelled_at) {
      return NextResponse.json(
        { error: "This consultation has been cancelled." },
        { status: 409 }
      );
    }

    if (patientRequest.clinictrip_paid_at) {
      return NextResponse.json(
        { error: "Final dates cannot be changed after the booking fee has been paid." },
        { status: 409 }
      );
    }

    const treatmentDays = Number(patientRequest.treatment_days ?? 0);
    if (treatmentDays > 0) {
      const selectedDayCount = inclusiveCalendarDayCount(finalStartDate, finalEndDate);
      if (selectedDayCount !== treatmentDays) {
        return NextResponse.json(
          {
            error: `Please select exactly ${treatmentDays} day${treatmentDays === 1 ? "" : "s"} (${selectedDayCount} day${selectedDayCount === 1 ? "" : "s"} selected).`,
          },
          { status: 400 }
        );
      }
    }

    let assignedDoctorId = patientRequest.doctor_id ? String(patientRequest.doctor_id) : null;
    if (!assignedDoctorId && doctorId) {
      const { data: doctor, error: doctorError } = await supabase
        .from("doctors")
        .select("id")
        .eq("id", doctorId)
        .eq("clinic_id", patientRequest.id_clinic)
        .maybeSingle();

      if (doctorError) {
        console.error("Failed to validate selected doctor:", doctorError);
        return NextResponse.json(
          { error: "We could not validate the selected doctor." },
          { status: 500 }
        );
      }

      if (!doctor) {
        return NextResponse.json(
          { error: "Please choose a doctor from this clinic." },
          { status: 400 }
        );
      }

      assignedDoctorId = String(doctor.id);
    }

    if (!assignedDoctorId) {
      return NextResponse.json(
        { error: "Please choose a doctor before saving the final dates." },
        { status: 400 }
      );
    }

    const { data: updatedRequest, error: updateError } = await supabase
      .from("Patient_request")
      .update({
        final_start_date: finalStartDate,
        final_end_date: finalEndDate,
        doctor_id: assignedDoctorId,
        clinic_decision: false,
        patient_decision: false,
      })
      .eq("id", requestId)
      .eq("id_patient", patientId)
      .eq("clinic_decision", true)
      .is("cancelled_at", null)
      .is("clinictrip_paid_at", null)
      .select("id, final_start_date, final_end_date, doctor_id")
      .maybeSingle();

    if (updateError) {
      console.error("Failed to save patient final dates:", updateError);
      return NextResponse.json(
        { error: "We could not save your final dates. Please try again." },
        { status: 500 }
      );
    }

    if (!updatedRequest) {
      return NextResponse.json(
        { error: "This consultation can no longer be updated." },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true, request: updatedRequest });
  } catch (error) {
    console.error("Patient final dates API error:", error);
    return NextResponse.json(
      { error: "Something went wrong while saving your final dates." },
      { status: 500 }
    );
  }
}
