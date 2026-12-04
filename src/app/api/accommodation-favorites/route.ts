import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/app/utils/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const privateJson = (body: unknown, status = 200) => NextResponse.json(body, {
  status,
  headers: { "Cache-Control": "private, no-store, max-age=0" },
});

async function getPatientContext() {
  const supabase = createClient(await cookies());
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { response: privateJson({ error: "Please sign in to manage favorites." }, 401) };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (profileError) return { response: privateJson({ error: "We couldn't verify this account." }, 500) };
  if (!profile || profile.role !== "patient") return { response: privateJson({ error: "A patient account is required." }, 403) };

  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (patientError) return { response: privateJson({ error: "We couldn't verify this patient account." }, 500) };
  if (!patient) return { response: privateJson({ error: "No patient profile is linked to this account." }, 403) };

  return { supabase, patientId: String(patient.id) };
}

export async function GET() {
  const context = await getPatientContext();
  if ("response" in context) return context.response;

  const { data, error } = await context.supabase
    .from("accommodation_favorites")
    .select("accommodation_id, created_at")
    .eq("patient_id", context.patientId)
    .order("created_at", { ascending: false });

  if (error) return privateJson({ error: "We couldn't load your saved accommodations." }, 500);
  return privateJson({ favoriteAccommodationIds: (data || []).map((item) => String(item.accommodation_id)) });
}

async function getAccommodationId(request: Request) {
  let body: { accommodationId?: unknown };
  try {
    body = await request.json();
  } catch {
    return null;
  }
  const accommodationId = typeof body.accommodationId === "string" ? body.accommodationId.trim() : "";
  return UUID_PATTERN.test(accommodationId) ? accommodationId : null;
}

export async function POST(request: Request) {
  const context = await getPatientContext();
  if ("response" in context) return context.response;

  const accommodationId = await getAccommodationId(request);
  if (!accommodationId) return privateJson({ error: "A valid accommodation ID is required." }, 400);

  const { data: accommodation, error: accommodationError } = await context.supabase
    .from("accommodations")
    .select("id")
    .eq("id", accommodationId)
    .maybeSingle();
  if (accommodationError) return privateJson({ error: "We couldn't verify this accommodation." }, 500);
  if (!accommodation) return privateJson({ error: "Accommodation not found." }, 404);

  const { error } = await context.supabase
    .from("accommodation_favorites")
    .insert({ patient_id: context.patientId, accommodation_id: accommodationId });
  if (error && error.code !== "23505") return privateJson({ error: "We couldn't save this accommodation." }, 500);

  return privateJson({ success: true, isFavorite: true });
}

export async function DELETE(request: Request) {
  const context = await getPatientContext();
  if ("response" in context) return context.response;

  const accommodationId = await getAccommodationId(request);
  if (!accommodationId) return privateJson({ error: "A valid accommodation ID is required." }, 400);

  const { error } = await context.supabase
    .from("accommodation_favorites")
    .delete()
    .eq("patient_id", context.patientId)
    .eq("accommodation_id", accommodationId);
  if (error) return privateJson({ error: "We couldn't remove this accommodation." }, 500);

  return privateJson({ success: true, isFavorite: false });
}
