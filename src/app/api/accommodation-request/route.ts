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

function optionalUuid(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getTodayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
    const patientRequestId =
      typeof body.patientRequestId === "string" ? body.patientRequestId.trim() : "";
    if (!patientRequestId) {
      return NextResponse.json({ error: "Patient request is required." }, { status: 400 });
    }

    const patientId = await getPatientId(supabase, user.id);
    if (!patientId) {
      return NextResponse.json({ error: "Your patient profile could not be found." }, { status: 400 });
    }

    const { data: patientRequest, error: patientRequestError } = await supabase
      .from("Patient_request")
      .select("id, final_start_date, final_end_date, clinic_decision, cancelled_at")
      .eq("id", patientRequestId)
      .eq("id_patient", patientId)
      .maybeSingle();
    if (patientRequestError) {
      return NextResponse.json({ error: "We could not load this consultation." }, { status: 500 });
    }
    if (!patientRequest) {
      return NextResponse.json({ error: "Patient request not found." }, { status: 404 });
    }
    if (!patientRequest.clinic_decision) {
      return NextResponse.json({ error: "The clinic must confirm your dates first." }, { status: 409 });
    }
    if (patientRequest.cancelled_at) {
      return NextResponse.json({ error: "This consultation has been cancelled." }, { status: 409 });
    }
    if (!patientRequest.final_start_date || !patientRequest.final_end_date) {
      return NextResponse.json({ error: "Final procedure dates are required." }, { status: 400 });
    }

    const accommodationNotNeeded = body.accommodationNotNeeded === true;
    const transferNotNeeded = accommodationNotNeeded
      ? true
      : body.transferNotNeeded === true;
    const accommodationId = accommodationNotNeeded ? null : optionalUuid(body.accommodationId);
    const roomId = accommodationNotNeeded ? null : optionalUuid(body.roomId);
    const transferId =
      accommodationNotNeeded || transferNotNeeded ? null : optionalUuid(body.transferId);
    const checkInDate = accommodationNotNeeded
      ? null
      : (
          typeof body.checkInDate === "string" && isValidDate(body.checkInDate)
            ? body.checkInDate
            : patientRequest.final_start_date
        );
    const checkOutDate = accommodationNotNeeded ? null : (
      typeof body.checkOutDate === "string" ? body.checkOutDate.trim() : ""
    );
    const totalPrice =
      typeof body.totalPrice === "number" && Number.isFinite(body.totalPrice)
        ? Math.max(0, body.totalPrice)
        : 0;
    const serviceIds = Array.isArray(body.serviceIds)
      ? [...new Set(
          body.serviceIds
            .filter((value: unknown): value is string => typeof value === "string")
            .map((value: string) => value.trim())
            .filter(Boolean)
        )]
      : [];

    if (!accommodationNotNeeded) {
      if (!accommodationId || !roomId || !checkOutDate) {
        return NextResponse.json(
          { error: "Accommodation, room and check-out date are required." },
          { status: 400 }
        );
      }
      if (!isValidDate(checkInDate) || !isValidDate(checkOutDate)) {
        return NextResponse.json(
          { error: "Check-in and check-out dates must be valid." },
          { status: 400 }
        );
      }
      const today = getTodayString();
      if (checkInDate < today) {
        return NextResponse.json(
          { error: "Check-in date cannot be before today." },
          { status: 400 }
        );
      }
      if (checkOutDate < checkInDate) {
        return NextResponse.json(
          { error: "Check-out date cannot be before check-in date." },
          { status: 400 }
        );
      }

      const [{ data: accommodation, error: accommodationError }, { data: room, error: roomError }] =
        await Promise.all([
          supabase.from("accommodations").select("id").eq("id", accommodationId).single(),
          supabase
            .from("accommodation_rooms")
            .select("id, accommodation_id")
            .eq("id", roomId)
            .eq("accommodation_id", accommodationId)
            .single(),
        ]);
      if (accommodationError || !accommodation) {
        return NextResponse.json({ error: "Accommodation not found." }, { status: 400 });
      }
      if (roomError || !room) {
        return NextResponse.json({ error: "Room not found for this accommodation." }, { status: 400 });
      }

      if (transferId) {
        const { data: transfer, error: transferError } = await supabase
          .from("accommodation_transfers")
          .select("id, accommodation_id")
          .eq("id", transferId)
          .eq("accommodation_id", accommodationId)
          .maybeSingle();
        if (transferError || !transfer) {
          return NextResponse.json({ error: "Transfer not found for this accommodation." }, { status: 400 });
        }
      }
    }

    const { data, error } = await supabase
      .from("accommodation_request")
      .upsert(
        {
          patient_request_id: patientRequestId,
          patient_id: patientId,
          accommodation_id: accommodationId,
          room_id: roomId,
          transfer_id: transferId,
          check_in_date: checkInDate,
          check_out_date: checkOutDate,
          accommodation_not_needed: accommodationNotNeeded,
          transfer_not_needed: transferNotNeeded,
          total_price: totalPrice,
          status: "pending",
        },
        { onConflict: "patient_request_id" }
      )
      .select("id, patient_request_id, accommodation_id, room_id, transfer_id, check_in_date, check_out_date, accommodation_not_needed, transfer_not_needed, nights, total_price, status")
      .single();

    if (error) {
      console.error("Failed to upsert accommodation request:", error);
      const detail = error.message
        ? ` ${error.code ? `[${error.code}] ` : ""}${error.message}`
        : "";
      return NextResponse.json(
        { error: `We could not save your accommodation request.${detail}` },
        { status: 500 }
      );
    }

    if (!accommodationNotNeeded && serviceIds.length > 0) {
      const { data: services, error: servicesError } = await supabase
        .from("accommodation_services")
        .select("id, accommodation_id, is_included, price")
        .in("id", serviceIds)
        .eq("accommodation_id", accommodationId)
        .eq("is_active", true);

      if (servicesError) {
        console.error("Failed to load selected accommodation services:", servicesError);
        return NextResponse.json(
          { error: "We could not validate the selected accommodation services." },
          { status: 500 }
        );
      }

      const validServices = (services ?? []).filter((service) =>
        serviceIds.includes(String(service.id))
      );

      if (validServices.length !== serviceIds.length) {
        return NextResponse.json(
          { error: "One or more selected services are not available for this accommodation." },
          { status: 400 }
        );
      }

      const { error: deleteServicesError } = await supabase
        .from("accommodation_request_services")
        .delete()
        .eq("accommodation_request_id", data.id);

      if (deleteServicesError) {
        console.error("Failed to clear accommodation request services:", deleteServicesError);
        return NextResponse.json(
          { error: "We could not update the selected accommodation services." },
          { status: 500 }
        );
      }

      const serviceRows = validServices.map((service) => ({
        accommodation_request_id: data.id,
        service_id: service.id,
        price: service.is_included ? 0 : Number(service.price ?? 0),
      }));

      if (serviceRows.length > 0) {
        const { error: insertServicesError } = await supabase
          .from("accommodation_request_services")
          .insert(serviceRows);

        if (insertServicesError) {
          console.error("Failed to save accommodation request services:", insertServicesError);
          const detail = insertServicesError.message
            ? ` ${insertServicesError.code ? `[${insertServicesError.code}] ` : ""}${insertServicesError.message}`
            : "";
          return NextResponse.json(
            { error: `We could not save the selected accommodation services.${detail}` },
            { status: 500 }
          );
        }
      }
    } else if (accommodationNotNeeded) {
      const { error: clearServicesError } = await supabase
        .from("accommodation_request_services")
        .delete()
        .eq("accommodation_request_id", data.id);

      if (clearServicesError) {
        console.error("Failed to clear accommodation request services:", clearServicesError);
        return NextResponse.json(
          { error: "We could not update the selected accommodation services." },
          { status: 500 }
        );
      }
    } else {
      const { error: clearServicesError } = await supabase
        .from("accommodation_request_services")
        .delete()
        .eq("accommodation_request_id", data.id);

      if (clearServicesError) {
        console.error("Failed to clear accommodation request services:", clearServicesError);
        return NextResponse.json(
          { error: "We could not update the selected accommodation services." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ success: true, accommodationRequest: data });
  } catch (error) {
    console.error("Accommodation request API error:", error);
    return NextResponse.json(
      { error: "Something went wrong while saving your accommodation request." },
      { status: 500 }
    );
  }
}
