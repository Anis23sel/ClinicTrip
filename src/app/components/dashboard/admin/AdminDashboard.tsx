"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Building2,
  Check,
  ClipboardList,
  Hotel,
  Link2,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/app/utils/supabase/client";
import { AdminDashboardSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

type Status = "Active" | "Pending" | "Suspended";
type DashboardTab = "overview" | "patients" | "clinics" | "accommodations" | "associations";
type Patient = {
  id: string;
  profileId: string;
  name: string;
  email: string;
  phone: string;
  joined: string;
  status: Status;
};
type Clinic = {
  id: string;
  profileId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  cityId: string;
  specialties: string;
  status: Status;
};
type Accommodation = {
  id: string;
  profileId: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  rooms: number;
  status: Status;
};
type Association = { clinicId: string; accommodationId: string };
type AdminData = {
  patients: Patient[];
  clinics: Clinic[];
  accommodations: Accommodation[];
  associations: Association[];
};
type EntityType = "clinic" | "accommodation";
type ClinicEdit = { name: string; email: string; cityId: string };
type AccommodationEdit = { name: string; city: string; address: string };

const supabase = createClient();

const tabs: { id: DashboardTab; label: string; icon: typeof Users }[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "patients", label: "Patients", icon: Users },
  { id: "clinics", label: "Clinics", icon: Building2 },
  { id: "accommodations", label: "Accommodations", icon: Hotel },
  { id: "associations", label: "Clinic partnerships", icon: Link2 },
];

type AdminProfileRow = { id: string; user_id: string; role: string; account_status: Status };
type CityRow = { id: string; city: string };

async function fetchAdminData(): Promise<{ data: AdminData; cities: CityRow[] }> {
  const results = await Promise.all([
    supabase.from("profiles").select("id, user_id, role, account_status"),
    supabase.from("patients").select("id, profile_id, first_name, last_name, email, phone"),
    supabase.from("clinics").select("id, profile_id, clinic_name, email, phone, city_id, is_active"),
    supabase.from("cities").select("id, city").order("city"),
    supabase.from("clinic_procedures").select("clinic_id, procedure_id"),
    supabase.from("medical_procedure").select("id, name"),
    supabase.from("accommodations").select("id, name, city, address, is_active"),
    supabase.from("accommodation_partners").select("user_id, accommodation_id, email, phone"),
    supabase.from("accommodation_rooms").select("accommodation_id, available_rooms"),
    supabase.from("clinic_accommodations").select("clinic_id, accommodation_id"),
  ]);
  const failedQuery = results.find((result) => result.error);
  if (failedQuery?.error) throw failedQuery.error;

  const [
    profilesResult,
    patientsResult,
    clinicsResult,
    citiesResult,
    clinicProceduresResult,
    proceduresResult,
    accommodationsResult,
    partnersResult,
    roomsResult,
    associationsResult,
  ] = results;
  const profiles = (profilesResult.data ?? []) as AdminProfileRow[];
  const cities = (citiesResult.data ?? []) as CityRow[];
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const profileByUserId = new Map(profiles.map((profile) => [profile.user_id, profile]));
  const cityById = new Map(cities.map((city) => [String(city.id), city.city]));
  const procedureById = new Map((proceduresResult.data ?? []).map((procedure) => [String(procedure.id), procedure.name]));
  const specialtiesByClinic = new Map<string, Set<string>>();

  for (const link of clinicProceduresResult.data ?? []) {
    const specialty = procedureById.get(String(link.procedure_id));
    if (!specialty) continue;
    const current = specialtiesByClinic.get(String(link.clinic_id)) ?? new Set<string>();
    current.add(specialty);
    specialtiesByClinic.set(String(link.clinic_id), current);
  }

  const data: AdminData = {
    patients: (patientsResult.data ?? []).flatMap((patient) => {
      const profile = profileById.get(patient.profile_id);
      if (!profile || profile.role !== "patient") return [];
      return [{
        id: String(patient.id),
        profileId: profile.id,
        name: [patient.first_name, patient.last_name].filter(Boolean).join(" "),
        email: patient.email ?? "",
        phone: patient.phone ?? "",
        joined: "—",
        status: profile.account_status,
      }];
    }),
    clinics: (clinicsResult.data ?? []).flatMap((clinic) => {
      const profile = profileById.get(clinic.profile_id);
      if (!profile || profile.role !== "clinic") return [];
      return [{
        id: String(clinic.id),
        profileId: profile.id,
        name: clinic.clinic_name,
        email: clinic.email ?? "",
        phone: clinic.phone ?? "",
        city: cityById.get(String(clinic.city_id)) ?? "Unknown city",
        cityId: String(clinic.city_id),
        specialties: [...(specialtiesByClinic.get(String(clinic.id)) ?? [])].join(", ") || "No specialties listed",
        status: profile.account_status,
      }];
    }),
    accommodations: (accommodationsResult.data ?? []).flatMap((accommodation) => {
      const partner = (partnersResult.data ?? []).find((item) => item.accommodation_id === accommodation.id);
      if (!partner) return [];
      const profile = profileByUserId.get(partner.user_id);
      if (!profile || profile.role !== "accommodation") return [];
      const rooms = (roomsResult.data ?? [])
        .filter((room) => room.accommodation_id === accommodation.id)
        .reduce((total, room) => total + Number(room.available_rooms ?? 0), 0);
      return [{
        id: String(accommodation.id),
        profileId: profile.id,
        userId: partner.user_id,
        name: accommodation.name,
        email: partner.email ?? "",
        phone: partner.phone ?? "",
        city: accommodation.city,
        address: accommodation.address,
        rooms,
        status: profile.account_status,
      }];
    }),
    associations: (associationsResult.data ?? []).map((association) => ({
      clinicId: String(association.clinic_id),
      accommodationId: String(association.accommodation_id),
    })),
  };
  return { data, cities };
}

function badgeClass(status: Status) {
  if (status === "Active") return "bg-success-background text-success-foreground";
  if (status === "Pending") return "bg-amber-100 text-amber-900";
  return "bg-error-background text-error-foreground";
}

export default function AdminDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [data, setData] = useState<AdminData>({ patients: [], clinics: [], accommodations: [], associations: [] });
  const [cities, setCities] = useState<CityRow[]>([]);
  const [ready, setReady] = useState(false);
  const [accessReady, setAccessReady] = useState(false);
  const activeTab = tabs.find(({ id }) => id === tabParam)?.id ?? "overview";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | Status>("All");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<{ type: EntityType; id?: string } | null>(null);
  const [clinicForLink, setClinicForLink] = useState("");
  const [accommodationForLink, setAccommodationForLink] = useState("");
  const [showPatientDetails, setShowPatientDetails] = useState<Patient | null>(null);

  const setActiveTab = (tab: DashboardTab) => {
    router.replace(`/dashboard/admin?tab=${tab}`, { scroll: false });
  };

  useEffect(() => {
    let cancelled = false;
    const loadDashboard = async () => {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();
        if (profileError) throw profileError;
        if (profile?.role !== "admin") {
          router.replace("/login");
          return;
        }

        const result = await fetchAdminData();
        if (!cancelled) {
          setData(result.data);
          setCities(result.cities);
          setAccessReady(true);
          setError("");
        }
      } catch (accessError) {
        console.error("Could not load admin dashboard data:", accessError);
        if (!cancelled) setError(accessError instanceof Error ? accessError.message : "We couldn't load admin dashboard data.");
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const counts = useMemo(() => ({
    patients: data.patients.length,
    clinics: data.clinics.length,
    accommodations: data.accommodations.length,
    pending: [...data.patients, ...data.clinics, ...data.accommodations].filter((item) => item.status === "Pending").length,
  }), [data]);

  const refreshData = async () => {
    const result = await fetchAdminData();
    setData(result.data);
    setCities(result.cities);
  };

  const signOut = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(`Could not sign out: ${signOutError.message}`);
      return;
    }
    router.replace("/login");
  };

  const updateStatus = async (type: "patient" | EntityType, id: string, status: Status) => {
    setError("");
    setNotice("");
    setSaving(true);
    try {
      let profileUpdate;
      if (type === "patient") {
        const patient = data.patients.find((item) => item.id === id);
        if (!patient) throw new Error("The selected patient is no longer in the list. Refresh and try again.");
        profileUpdate = await supabase.from("profiles")
          .update({ account_status: status }).eq("id", patient.profileId).select("id").single();
      } else if (type === "clinic") {
        const clinic = data.clinics.find((item) => item.id === id);
        if (!clinic) throw new Error("The selected clinic is no longer in the list. Refresh and try again.");
        profileUpdate = await supabase.from("profiles")
          .update({ account_status: status }).eq("id", clinic.profileId).select("id").single();
      } else {
        const accommodation = data.accommodations.find((item) => item.id === id);
        if (!accommodation) throw new Error("The selected accommodation is no longer in the list. Refresh and try again.");
        profileUpdate = await supabase.from("profiles")
          .update({ account_status: status }).eq("id", accommodation.profileId).select("id").single();
      }
      const { error: profileError } = profileUpdate;
      if (profileError) throw profileError;

      if (type === "clinic") {
        const { error: clinicError } = await supabase
          .from("clinics")
          .update({ is_active: status === "Active" })
          .eq("id", id)
          .select("id")
          .single();
        if (clinicError) throw clinicError;
      } else if (type === "accommodation") {
        const { error: accommodationError } = await supabase
          .from("accommodations")
          .update({ is_active: status === "Active" })
          .eq("id", id)
          .select("id")
          .single();
        if (accommodationError) throw accommodationError;
      }

      await refreshData();
      setNotice(`${type === "patient" ? "Patient" : type === "clinic" ? "Clinic" : "Accommodation"} status changed to ${status.toLowerCase()}.`);
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not update account status.");
      try {
        await refreshData();
      } catch (refreshError) {
        setError(`${statusError instanceof Error ? statusError.message : "Could not update account status."} Data refresh failed: ${refreshError instanceof Error ? refreshError.message : "unknown error"}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const saveEntity = async (type: EntityType, values: ClinicEdit | AccommodationEdit, id: string) => {
    setError("");
    setNotice("");
    setSaving(true);
    try {
      if (type === "clinic") {
        const clinic = values as ClinicEdit;
        const { error: updateError } = await supabase
          .from("clinics")
          .update({ clinic_name: clinic.name, email: clinic.email, city_id: clinic.cityId })
          .eq("id", id)
          .select("id")
          .single();
        if (updateError) throw updateError;
      } else {
        const accommodation = values as AccommodationEdit;
        const { error: updateError } = await supabase
          .from("accommodations")
          .update({ name: accommodation.name, city: accommodation.city, address: accommodation.address })
          .eq("id", id)
          .select("id")
          .single();
        if (updateError) throw updateError;
      }
      await refreshData();
      setEditing(null);
      setNotice(type === "clinic" ? "Clinic details updated." : "Accommodation details updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save these changes.");
    } finally {
      setSaving(false);
    }
  };

  const addAssociation = async () => {
    if (!clinicForLink || !accommodationForLink) {
      setError("Choose both a clinic and an accommodation to create a partnership.");
      return;
    }
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const { error: insertError } = await supabase.from("clinic_accommodations").insert({
        clinic_id: clinicForLink,
        accommodation_id: accommodationForLink,
      });
      if (insertError) {
        if (insertError.code === "23505") throw new Error("This clinic and accommodation are already associated.");
        throw insertError;
      }
      await refreshData();
      setClinicForLink("");
      setAccommodationForLink("");
      setNotice("Clinic and accommodation linked.");
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : "Could not create this partnership.");
    } finally {
      setSaving(false);
    }
  };

  const removeAssociation = async (association: Association) => {
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const { error: deleteError } = await supabase
        .from("clinic_accommodations")
        .delete()
        .eq("clinic_id", association.clinicId)
        .eq("accommodation_id", association.accommodationId)
        .select("clinic_id")
        .single();
      if (deleteError) throw deleteError;
      await refreshData();
      setNotice("Partnership removed.");
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Could not remove this partnership.");
    } finally {
      setSaving(false);
    }
  };
  const filteredPatients = data.patients.filter((patient) =>
    (statusFilter === "All" || patient.status === statusFilter)
    && `${patient.name} ${patient.email} ${patient.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  const filteredClinics = data.clinics.filter((clinic) =>
    (statusFilter === "All" || clinic.status === statusFilter)
    && `${clinic.name} ${clinic.email} ${clinic.phone} ${clinic.city} ${clinic.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  const filteredAccommodations = data.accommodations.filter((accommodation) =>
    (statusFilter === "All" || accommodation.status === statusFilter)
    && `${accommodation.name} ${accommodation.email} ${accommodation.phone} ${accommodation.city} ${accommodation.id}`.toLowerCase().includes(search.toLowerCase()),
  );

  const activeCount = (items: { status: Status }[]) => items.filter((item) => item.status === "Active").length;
  const clinicName = (id: string) => data.clinics.find((item) => item.id === id)?.name ?? "Clinic removed";
  const accommodationName = (id: string) => data.accommodations.find((item) => item.id === id)?.name ?? "Accommodation removed";

  if (!ready) {
    return <AdminDashboardSkeleton />;
  }
  if (!accessReady) {
    return (
      <main className="min-h-[60vh] px-4 py-16 text-center">
        <p role="alert" className="text-error">{error || "Admin access is required to view this dashboard."}</p>
        <button onClick={() => router.replace("/login")} className="mt-4 rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent">Return to sign in</button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-accent/40 pb-12">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck size={23} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">ClinicTrip administration</p>
              <h1 className="text-xl font-bold">Admin dashboard</h1>
            </div>
          </div>
          <button onClick={signOut} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        
        {error && <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-lg bg-error-background p-3 text-sm text-error-foreground"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={16} /></button></div>}
        {notice && <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-success-background p-3 text-sm text-success-foreground"><span>{notice}</span><button aria-label="Dismiss notification" onClick={() => setNotice("")}><X size={16} /></button></div>}

        <div className="grid gap-6 lg:grid-cols-[245px_minmax(0,1fr)]">
          <aside className="h-fit rounded-xl border border-border bg-card p-3">
            <nav aria-label="Admin dashboard" className="flex gap-2 overflow-x-auto lg:flex-col">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => { setActiveTab(id); setSearch(""); setStatusFilter("All"); setNotice(""); }} className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium transition lg:w-full ${activeTab === id ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                  <Icon size={18} /> {label}
                </button>
              ))}
            </nav>
            
          </aside>

          <section className="min-w-0">
            {activeTab === "overview" && (
              <>
                <div className="mb-6">
                  <p className="text-sm text-muted-foreground">Platform administration</p>
                  <h2 className="mt-1 text-2xl font-bold">Overview</h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard label="Patients" value={counts.patients} note={`${activeCount(data.patients)} active`} icon={Users} />
                  <StatCard label="Clinics" value={counts.clinics} note={`${activeCount(data.clinics)} active`} icon={Building2} />
                  <StatCard label="Accommodations" value={counts.accommodations} note={`${activeCount(data.accommodations)} active`} icon={Hotel} />
                  <StatCard label="Needs review" value={counts.pending} note="Pending approval" icon={ClipboardList} />
                </div>

                <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_1fr]">
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="font-semibold">Review queue</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Approve pending partner listings or inspect new patient accounts.</p>
                    <div className="mt-4 space-y-3">
                      {[
                        ...data.clinics.filter((item) => item.status === "Pending").map((item) => ({ kind: "clinic" as const, id: item.id, name: item.name, location: item.city })),
                        ...data.accommodations.filter((item) => item.status === "Pending").map((item) => ({ kind: "accommodation" as const, id: item.id, name: item.name, location: item.city })),
                        ...data.patients.filter((item) => item.status === "Pending").map((item) => ({ kind: "patient" as const, id: item.id, name: item.name, location: item.email })),
                      ].map((item) => (
                        <div key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
                          <div><p className="font-medium">{item.name}</p><p className="text-xs capitalize text-muted-foreground">{item.kind} · {item.location}</p></div>
                          <button disabled={saving} onClick={() => void updateStatus(item.kind, item.id, "Active")} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"><Check size={14} /> Approve</button>
                        </div>
                      ))}
                      {counts.pending === 0 && <p className="rounded-lg bg-accent p-4 text-sm text-muted-foreground">Nothing is waiting for review.</p>}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div><h3 className="font-semibold">Clinic partnerships</h3><p className="mt-1 text-sm text-muted-foreground">Clinic and accommodation links</p></div>
                      <button onClick={() => setActiveTab("associations")} className="text-sm font-medium text-primary hover:underline">Manage</button>
                    </div>
                    <div className="mt-4 space-y-3">
                      {data.associations.slice(0, 4).map((association) => (
                        <div key={`${association.clinicId}-${association.accommodationId}`} className="flex items-center gap-3 rounded-lg bg-accent p-3">
                          <div className="rounded-lg bg-card p-2 text-primary"><Link2 size={16} /></div>
                          <div className="min-w-0"><p className="truncate text-sm font-medium">{clinicName(association.clinicId)}</p><p className="truncate text-xs text-muted-foreground">{accommodationName(association.accommodationId)}</p></div>
                        </div>
                      ))}
                      {data.associations.length === 0 && <p className="text-sm text-muted-foreground">No clinic partnerships yet.</p>}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "patients" && (
              <DirectoryHeader title="Patients" description="Review patient profiles and manage account status." search={search} onSearch={setSearch} statusFilter={statusFilter} onStatusFilter={setStatusFilter}>
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <div className="hidden grid-cols-[1.4fr_1.5fr_1fr_125px_130px] gap-3 border-b border-border px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid">
                    <span>Patient</span><span>Email</span><span>Joined</span><span>Status</span><span>Actions</span>
                  </div>
                  {filteredPatients.map((patient) => (
                    <div key={patient.id} className="grid gap-3 border-b border-border p-4 last:border-b-0 md:grid-cols-[1.4fr_1.5fr_1fr_125px_130px] md:items-center md:px-5">
                      <div>
                        <p className="font-medium">{patient.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Phone Number: {patient.phone || "Not provided"}
                        </p>
                      </div>
                      <span className="break-all text-sm text-muted-foreground">{patient.email}</span>
                      <span className="text-sm text-muted-foreground">{patient.joined}</span>
                      <StatusBadge status={patient.status} />
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => setShowPatientDetails(patient)} className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent">Details</button>
                        <StatusMenu disabled={saving} status={patient.status} onSelect={(status) => void updateStatus("patient", patient.id, status)} />
                      </div>
                    </div>
                  ))}
                  {filteredPatients.length === 0 && <EmptyState text="No patients match your search." />}
                </div>
              </DirectoryHeader>
            )}

            {activeTab === "clinics" && (
              <DirectoryHeader title="Clinics" description="Review live clinic listings, contact details, and account status. Clinics register through the clinic signup flow." search={search} onSearch={setSearch} statusFilter={statusFilter} onStatusFilter={setStatusFilter}>
                <div className="grid gap-4 xl:grid-cols-2">
                  {filteredClinics.map((clinic) => (
                    <article key={clinic.id} className="rounded-xl border border-border bg-card p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3"><div className="rounded-lg bg-accent p-2.5 text-primary"><Building2 size={20} /></div><div className="min-w-0"><h3 className="truncate font-semibold">{clinic.name}</h3><p className="text-xs text-muted-foreground">Phone Number: {clinic.phone || "Not provided"}</p></div></div>
                        <StatusBadge status={clinic.status} />
                      </div>
                      <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                        <p className="break-all">{clinic.email}</p><p className="flex items-center gap-1.5"><MapPin size={14} /> {clinic.city}</p><p>{clinic.specialties}</p>
                      </div>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <p className="text-xs text-muted-foreground">{data.associations.filter((item) => item.clinicId === clinic.id).length} linked accommodations</p>
                        <div className="flex gap-2">
                          <button aria-label={`Edit ${clinic.name}`} onClick={() => setEditing({ type: "clinic", id: clinic.id })} className="rounded-md border border-border p-2 hover:bg-accent"><Pencil size={15} /></button>
                          <StatusMenu disabled={saving} status={clinic.status} onSelect={(status) => void updateStatus("clinic", clinic.id, status)} />
                        </div>
                      </div>
                    </article>
                  ))}
                  {filteredClinics.length === 0 && <EmptyState text="No clinics match your search." />}
                </div>
              </DirectoryHeader>
            )}

            {activeTab === "accommodations" && (
              <DirectoryHeader title="Accommodations" description="Manage live accommodation partner listings and their status. Partners register through accommodation signup." search={search} onSearch={setSearch} statusFilter={statusFilter} onStatusFilter={setStatusFilter}>
                <div className="grid gap-4 xl:grid-cols-2">
                  {filteredAccommodations.map((accommodation) => (
                    <article key={accommodation.id} className="rounded-xl border border-border bg-card p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3"><div className="rounded-lg bg-accent p-2.5 text-primary"><Hotel size={20} /></div><div className="min-w-0"><h3 className="truncate font-semibold">{accommodation.name}</h3><p className="text-xs text-muted-foreground">Phone Number: {accommodation.phone || "Not provided"}</p></div></div>
                        <StatusBadge status={accommodation.status} />
                      </div>
                      <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                        <p className="break-all">{accommodation.email}</p><p className="flex items-center gap-1.5"><MapPin size={14} /> {accommodation.address}, {accommodation.city}</p><p>{accommodation.rooms} rooms</p>
                      </div>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <p className="text-xs text-muted-foreground">{data.associations.filter((item) => item.accommodationId === accommodation.id).length} linked clinics</p>
                        <div className="flex gap-2">
                          <button aria-label={`Edit ${accommodation.name}`} onClick={() => setEditing({ type: "accommodation", id: accommodation.id })} className="rounded-md border border-border p-2 hover:bg-accent"><Pencil size={15} /></button>
                          <StatusMenu disabled={saving} status={accommodation.status} onSelect={(status) => void updateStatus("accommodation", accommodation.id, status)} />
                        </div>
                      </div>
                    </article>
                  ))}
                  {filteredAccommodations.length === 0 && <EmptyState text="No accommodations match your search." />}
                </div>
              </DirectoryHeader>
            )}

            {activeTab === "associations" && (
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Clinic partnerships</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Associate clinics with one or more accommodations and remove links when they are no longer relevant.</p>
                </div>
                <div className="mb-6 rounded-xl border border-border bg-card p-5">
                  <h3 className="font-semibold">Create a partnership</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Only active clinics and accommodations are available to associate.</p>
                  <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
                    <label className="text-sm font-medium">Clinic
                      <select value={clinicForLink} onChange={(event) => setClinicForLink(event.target.value)} className="mt-2 w-full rounded-lg border border-border bg-input-background px-3 py-3">
                        <option value="">Select a clinic</option>
                        {data.clinics.filter((item) => item.status === "Active").map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name} — {clinic.city}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-medium">Accommodation
                      <select value={accommodationForLink} onChange={(event) => setAccommodationForLink(event.target.value)} className="mt-2 w-full rounded-lg border border-border bg-input-background px-3 py-3">
                        <option value="">Select an accommodation</option>
                        {data.accommodations.filter((item) => item.status === "Active").map((accommodation) => <option key={accommodation.id} value={accommodation.id}>{accommodation.name} — {accommodation.city}</option>)}
                      </select>
                    </label>
                    <button disabled={saving} onClick={() => void addAssociation()} className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"><Plus size={16} /> Associate</button>
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card p-5">
                  <div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Current partnerships</h3><p className="mt-1 text-sm text-muted-foreground">{data.associations.length} association{data.associations.length === 1 ? "" : "s"}</p></div><Link2 className="text-primary" size={20} /></div>
                  <div className="space-y-3">
                    {data.associations.map((association) => (
                      <div key={`${association.clinicId}-${association.accommodationId}`} className="grid gap-3 rounded-lg border border-border p-4 md:grid-cols-[1fr_auto_1fr_auto] md:items-center">
                        <div><p className="text-xs text-muted-foreground">Clinic</p><p className="font-medium">{clinicName(association.clinicId)}</p></div>
                        <Link2 size={18} className="hidden text-muted-foreground md:block" />
                        <div><p className="text-xs text-muted-foreground">Accommodation</p><p className="font-medium">{accommodationName(association.accommodationId)}</p></div>
                        <button disabled={saving} onClick={() => void removeAssociation(association)} className="rounded-md border border-border px-3 py-2 text-sm hover:border-error/40 hover:text-error disabled:opacity-50">Remove</button>
                      </div>
                    ))}
                    {data.associations.length === 0 && <EmptyState text="No partnerships yet. Use the form above to associate a clinic and accommodation." />}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {editing && (
        <EntityDialog
          type={editing.type}
          entity={editing.id ? editing.type === "clinic" ? data.clinics.find((item) => item.id === editing.id) : data.accommodations.find((item) => item.id === editing.id) : undefined}
          cities={cities}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={(values) => editing.id ? void saveEntity(editing.type, values, editing.id) : undefined}
        />
      )}
      {showPatientDetails && (
        <Dialog title="Patient details" onClose={() => setShowPatientDetails(null)}>
          <div className="space-y-3 text-sm">
            <DetailRow label="Name" value={showPatientDetails.name} />
            <DetailRow label="Patient ID" value={showPatientDetails.id} />
            <DetailRow label="Email" value={showPatientDetails.email} />
            <DetailRow label="Phone Number" value={showPatientDetails.phone || "Not provided"} />
            <DetailRow label="Joined" value={showPatientDetails.joined} />
            <div className="flex items-center justify-between border-t border-border pt-3"><span className="text-muted-foreground">Status</span><StatusBadge status={showPatientDetails.status} /></div>
          </div>
        </Dialog>
      )}
    </main>
  );
}

function StatCard({ label, value, note, icon: Icon }: { label: string; value: number; note: string; icon: typeof Users }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between text-muted-foreground"><span className="text-sm">{label}</span><Icon size={18} /></div>
      <p className="mt-4 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass(status)}`}>{status}</span>;
}

function StatusMenu({ status, onSelect, disabled = false }: { status: Status; onSelect: (status: Status) => void; disabled?: boolean }) {
  const nextStatus: Status = status === "Active" ? "Suspended" : "Active";
  return (
    <button disabled={disabled} onClick={() => onSelect(nextStatus)} aria-label={`${status === "Active" ? "Suspend" : "Activate"} account`} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50">
      {status === "Active" ? "Suspend" : "Activate"}
    </button>
  );
}

function DirectoryHeader({ title, description, search, onSearch, statusFilter, onStatusFilter, action, children }: {
  title: string;
  description: string;
  search: string;
  onSearch: (value: string) => void;
  statusFilter: "All" | Status;
  onStatusFilter: (value: "All" | Status) => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-2xl font-bold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{description}</p></div>
        {action}
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search {title.toLowerCase()}</span>
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}...`} className="w-full rounded-lg border border-border bg-card py-2.5 pl-10 pr-3 outline-none focus:ring-2 focus:ring-ring" />
        </label>
        <select aria-label="Filter by status" value={statusFilter} onChange={(event) => onStatusFilter(event.target.value as "All" | Status)} className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm">
          <option value="All">All statuses</option><option value="Active">Active</option><option value="Pending">Pending</option><option value="Suspended">Suspended</option>
        </select>
      </div>
      {children}
    </>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">{text}</p>;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 border-b border-border pb-3 last:border-0"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium">{value}</span></div>;
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="admin-dialog-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-card p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between"><h2 id="admin-dialog-title" className="text-xl font-bold">{title}</h2><button onClick={onClose} aria-label="Close dialog" className="rounded-md p-1 hover:bg-accent"><X size={19} /></button></div>
        {children}
      </section>
    </div>
  );
}

function EntityDialog({ type, entity, cities, saving, onClose, onSave }: {
  type: EntityType;
  entity?: Clinic | Accommodation;
  cities: CityRow[];
  saving: boolean;
  onClose: () => void;
  onSave: (values: ClinicEdit | AccommodationEdit) => void;
}) {
  const isClinic = type === "clinic";
  const clinic = isClinic && entity ? entity as Clinic : undefined;
  const accommodation = !isClinic && entity ? entity as Accommodation : undefined;
  const [name, setName] = useState(clinic?.name ?? accommodation?.name ?? "");
  const [email, setEmail] = useState(clinic?.email ?? "");
  const [city, setCity] = useState(clinic?.city ?? accommodation?.city ?? "");
  const [cityId, setCityId] = useState(clinic?.cityId ?? "");
  const [address, setAddress] = useState(accommodation?.address ?? "");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isClinic) onSave({ name: name.trim(), email: email.trim(), cityId });
    else onSave({ name: name.trim(), city: city.trim(), address: address.trim() });
  };

  return (
    <Dialog title={`Edit ${isClinic ? "clinic" : "accommodation"}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label={isClinic ? "Clinic name" : "Accommodation name"} value={name} onChange={setName} required disabled={saving} />
        {isClinic ? (
          <>
            <FormField label="Contact email" value={email} onChange={setEmail} type="email" required disabled={saving} />
            <label className="block text-sm font-medium">City
              <select required value={cityId} onChange={(event) => setCityId(event.target.value)} disabled={saving} className="mt-2 w-full rounded-lg border border-border bg-input-background px-3 py-3">
                <option value="">Select a city</option>
                {cities.map((item) => <option key={item.id} value={item.id}>{item.city}</option>)}
              </select>
            </label>
            <p className="text-sm text-muted-foreground">Specialties are managed through the clinic’s procedure listings.</p>
          </>
        ) : (
          <>
            <FormField label="Contact email" value={email || "—"} onChange={() => {}} disabled />
            <FormField label="City" value={city} onChange={setCity} required disabled={saving} />
            <FormField label="Address" value={address} onChange={setAddress} required disabled={saving} />
          </>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2.5 text-sm hover:bg-accent">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">{saving ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function FormField({ label, value, onChange, required = false, type = "text", min, disabled = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  min?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">{label}
      <input type={type} min={min} required={required} disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 w-full rounded-lg border border-border bg-input-background px-3 py-3 outline-none focus:ring-2 focus:ring-ring disabled:bg-accent disabled:text-muted-foreground" />
    </label>
  );
}
