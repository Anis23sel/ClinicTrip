"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building, Calendar, Home, Images, MessageSquare, Stethoscope, Users } from 'lucide-react';
import { createClient } from '@/app/utils/supabase/client';
import ClinicAccommodations from '../../components/dashboard/clinic/ClinicAccommodations';
import ClinicBookings from '@/app/components/dashboard/clinic/ClinicBookings';
import ClinicDoctors from '../../components/dashboard/clinic/ClinicDoctors';
import ClinicProcedures from '../../components/dashboard/clinic/ClinicProcedures';
import ClinicProfile from '../../components/dashboard/clinic/ClinicProfile';
import ClinicOverview from '@/app/components/dashboard/clinic/ClinicOverview';
import ClinicGalleryManager from '@/app/components/dashboard/clinic/ClinicGalleryManager';
import ClinicMessages from '@/app/components/dashboard/clinic/ClinicMessages';
import { ClinicContentSkeleton, ClinicDashboardSkeleton } from '@/app/components/dashboard/DashboardSkeletons';

type Tab = 'overview' | 'profile' | 'doctors' | 'procedures' | 'accommodations' | 'gallery' | 'bookings' | 'messages';

export type ClinicRecord = {
  id: string;
  clinic_name: string;
  address: string | null;
  phone: string | null;
  state: string | null;
  website: string | null;
  country: string | null;
  city_id: string | null;
  email: string | null;
};

export type ClinicProcedureRecord = {
  id: string;
  procedure_id: string;
  starting_price: number | string | null;
  recovery_days: number;
  procedure: { name: string; description: string | null } | null;
};

export type MedicalProcedureOption = {
  id: string;
  name: string;
};

export type ClinicBookingRecord = {
  id: string;
  patientName: string;
  procedure: string | null;
  startDate: string | null;
  endDate: string | null;
  finalStartDate: string | null;
  finalEndDate: string | null;
  clinicDecision: boolean;
  patientDecision: boolean;
  price: number | null;
};

const supabase = createClient();

const tabs = [
  { id: 'overview' as const, label: 'Overview', icon: Building },
  { id: 'profile' as const, label: 'Clinic Profile', icon: Building },
  { id: 'doctors' as const, label: 'Doctors', icon: Users },
  { id: 'procedures' as const, label: 'Procedures', icon: Stethoscope },
  { id: 'accommodations' as const, label: 'Accommodations', icon: Home },
  { id: 'gallery' as const, label: 'Gallery', icon: Images },
  { id: 'bookings' as const, label: 'Consultations', icon: Calendar },
  { id: 'messages' as const, label: 'Messages', icon: MessageSquare },
];

function ClinicDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const tabParam = searchParams.get("tab");
  const requestIdParam = searchParams.get("requestId");

  const activeTab = tabs.find(({ id }) => id === tabParam)?.id ?? (requestIdParam ? 'messages' : 'overview');
  const [selectedRequestIdFromBooking, setSelectedRequestIdFromBooking] = useState<string | null>(requestIdParam);


  const [clinic, setClinic] = useState<ClinicRecord | null>(null);
  const [procedures, setProcedures] = useState<ClinicProcedureRecord[]>([]);
  const [medicalProcedures, setMedicalProcedures] = useState<MedicalProcedureOption[]>([]);
  const [bookings, setBookings] = useState<ClinicBookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const setActiveTab = (tab: Tab) => {
    const params = new URLSearchParams(searchParamsString);
    params.set("tab", tab);
    router.replace(`/dashboard/clinic?${params.toString()}`, { scroll: false });
  };

  const handleOpenMessages = (requestId: string) => {
    setSelectedRequestIdFromBooking(requestId);
    setActiveTab('messages');
  };

  useEffect(() => {
    const loadClinicDashboard = async () => {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error('Please sign in to view your clinic dashboard.');

      const { data: profile, error: profileError } = await supabase.from('profiles').select('id').eq('user_id', user.id).single();
      if (profileError || !profile) throw profileError || new Error('Your clinic profile was not found.');

      const { data: clinicRow, error: clinicError } = await supabase
        .from('clinics')
        .select('id, clinic_name, address, phone, website, country, city_id, email')
        .eq('profile_id', profile.id)
        .maybeSingle();
      if (clinicError || !clinicRow) throw clinicError || new Error('No clinic is linked to your account.');
      setClinic(clinicRow as ClinicRecord);

      const [{ data: procedureRows, error: procedureError }, { data: requestRows, error: requestError }, { data: medicalProcedureRows, error: procedureCatalogError }, { data: categoryRows, error: categoryError }, { data: domainRows, error: domainError }] = await Promise.all([
        supabase.from('clinic_procedures').select('id, procedure_id, starting_price, recovery_days').eq('clinic_id', clinicRow.id),
        supabase.from('Patient_request').select('id, created_at, id_patient, id_clinic, procedure, start_date, end_date, final_start_date, final_end_date, clinic_decision, patient_decision, price').eq('id_clinic', clinicRow.id).order('created_at', { ascending: false }),
        supabase.from('medical_procedure').select('id, name, category_id').order('name'),
        supabase.from('medical_categories').select('id, domain_id'),
        supabase.from('medical_domains').select('id, name'),
      ]);
      if (procedureError) console.error('Failed to load clinic procedures:', procedureError);
      if (requestError) console.error('Failed to load clinic consultations:', requestError);
      if (procedureCatalogError) console.error('Failed to load procedure options:', procedureCatalogError);
      if (categoryError) console.error('Failed to load procedure categories:', categoryError);
      if (domainError) console.error('Failed to load medical domains:', domainError);

      const allowedDomainIds = new Set((domainRows || [])
        .filter((domain) => ['hair', 'plastic', 'dental', 'bariatric', 'aesthetic'].some((keyword) => domain.name.toLowerCase().includes(keyword)))
        .map((domain) => String(domain.id)));
      const allowedCategoryIds = new Set((categoryRows || [])
        .filter((category) => category.domain_id !== null && allowedDomainIds.has(String(category.domain_id)))
        .map((category) => String(category.id)));
      const allowedProcedures = (medicalProcedureRows || []).filter((procedure) =>
        procedure.category_id !== null && allowedCategoryIds.has(String(procedure.category_id))
      );
      const allowedProcedureIds = new Set(allowedProcedures.map((procedure) => String(procedure.id)));
      setMedicalProcedures(allowedProcedures.map((procedure) => ({ id: String(procedure.id), name: procedure.name })));

      const procedureIds = [...new Set((procedureRows || [])
        .map((procedure) => procedure.procedure_id)
        .filter((procedureId) => allowedProcedureIds.has(String(procedureId))))];
      const { data: medicalProcedures, error: medicalProcedureError } = procedureIds.length
        ? await supabase.from('medical_procedure').select('id, name, description').in('id', procedureIds)
        : { data: [], error: null };
      if (medicalProcedureError) console.error('Failed to load medical procedures:', medicalProcedureError);
      const medicalProcedureById = new Map((medicalProcedures || []).map((procedure) => [String(procedure.id), procedure]));
      setProcedures((procedureRows || []).filter((procedure) => allowedProcedureIds.has(String(procedure.procedure_id))).map((procedure) => ({
        ...procedure,
        procedure: medicalProcedureById.get(String(procedure.procedure_id)) || null,
      })) as ClinicProcedureRecord[]);
      const patientIds = [...new Set((requestRows || []).map((request) => request.id_patient))];
      const { data: patients, error: patientsError } = patientIds.length
        ? await supabase.from('patients').select('id, first_name, last_name').in('id', patientIds)
        : { data: [], error: null };
      if (patientsError) console.error('Failed to load booking patients:', patientsError);
      const patientNames = new Map((patients || []).map((patient) => [String(patient.id), [patient.first_name, patient.last_name].filter(Boolean).join(' ')]));
      setBookings((requestRows || []).map((request) => ({
        id: String(request.id),
        patientName: patientNames.get(String(request.id_patient)) || 'Patient',
        procedure: request.procedure || null,
        startDate: request.start_date,
        endDate: request.end_date,
        finalStartDate: request.final_start_date || null,
        finalEndDate: request.final_end_date || null,
        clinicDecision: request.clinic_decision ?? false,
        patientDecision: request.patient_decision ?? false,
        price: request.price !== null && request.price !== undefined ? Number(request.price) : null,
      })));
    };

    loadClinicDashboard().catch((loadError) => {
      console.error('Failed to load clinic dashboard:', loadError);
      setError(loadError instanceof Error ? loadError.message : 'We could not load your clinic dashboard.');
    }).finally(() => setLoading(false));
  }, []);

  const updateClinic = async (nextClinic: ClinicRecord) => {
    if (!clinic) return;
    const { error: updateError } = await supabase.from('clinics').update({
      clinic_name: nextClinic.clinic_name,
      address: nextClinic.address,
      phone: nextClinic.phone,
      state: nextClinic.state,
      website: nextClinic.website,
      country: nextClinic.country,
      email: nextClinic.email,
    }).eq('id', clinic.id);
    if (updateError) throw updateError;
    setClinic(nextClinic);
  };

  const addProcedure = async (procedureId: string, startingPrice: number, recoveryDays: number) => {
    if (!clinic) return;
    if (!medicalProcedures.some((procedure) => procedure.id === procedureId)) {
      throw new Error('Choose a procedure from an available category.');
    }

    const { data: procedure, error: insertError } = await supabase
      .from('clinic_procedures')
      .insert({ clinic_id: clinic.id, procedure_id: procedureId, starting_price: startingPrice, recovery_days: recoveryDays })
      .select('id, procedure_id, starting_price, recovery_days')
      .single();
    if (insertError || !procedure) throw insertError || new Error('The procedure could not be added.');

    const procedureDetails = medicalProcedures.find((option) => option.id === String(procedure.procedure_id));
    setProcedures((current) => [...current, {
      id: String(procedure.id),
      procedure_id: String(procedure.procedure_id),
      starting_price: procedure.starting_price,
      recovery_days: procedure.recovery_days,
      procedure: procedureDetails ? { name: procedureDetails.name, description: null } : null,
    }]);
  };

  const updateProcedure = async (clinicProcedureId: string, startingPrice: number, recoveryDays: number) => {
    const response = await fetch('/api/clinic/procedures', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clinicProcedureId, startingPrice, recoveryDays }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The procedure could not be updated.');

    setProcedures((current) => current.map((procedure) => procedure.id === clinicProcedureId
      ? { ...procedure, starting_price: result.procedure.starting_price, recovery_days: result.procedure.recovery_days }
      : procedure));
  };

  const deleteProcedure = async (clinicProcedureId: string) => {
    const response = await fetch('/api/clinic/procedures', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clinicProcedureId }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The procedure could not be removed.');

    setProcedures((current) => current.filter((procedure) => procedure.id !== clinicProcedureId));
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary px-4 py-8 text-primary-foreground">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-3xl font-bold">Clinic Dashboard</h1>
          <div className="mt-2 text-primary-foreground/80">
            {clinic?.clinic_name ?? (
              <span className="inline-block h-5 w-44 rounded bg-primary-foreground/20 animate-pulse" aria-label="Loading clinic name" />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex gap-8">
          <aside className="w-64 shrink-0">
            <div className="sticky top-24 rounded-lg border border-border bg-card p-4">
              <nav className="space-y-2">
                {tabs.map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => setActiveTab(id)} className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 transition-colors ${activeTab === id ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    <Icon size={20} />
                    {label}
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            {loading && <ClinicContentSkeleton />}
            {!loading && error && <p role="alert" className="text-destructive">{error}</p>}
            {!loading && !error && activeTab === 'overview' && clinic && <ClinicOverview clinicName={clinic.clinic_name} bookings={bookings} onNavigate={setActiveTab} />}
            {!loading && !error && activeTab === 'profile' && clinic && <ClinicProfile clinic={clinic} onSave={updateClinic} />}
            {activeTab === 'doctors' && <ClinicDoctors />}
            {!loading && !error && activeTab === 'procedures' && <ClinicProcedures procedures={procedures} procedureOptions={medicalProcedures} onAddProcedure={addProcedure} onUpdateProcedure={updateProcedure} onDeleteProcedure={deleteProcedure} />}
            {activeTab === 'accommodations' && <ClinicAccommodations />}
            {!loading && !error && activeTab === 'gallery' && clinic && <ClinicGalleryManager clinicId={clinic.id} />}
            {!loading && !error && activeTab === 'bookings' && clinic && (
              <ClinicBookings clinicId={clinic.id} onOpenMessages={handleOpenMessages} />
            )}
            {!loading && !error && activeTab === 'messages' && clinic && (
              <ClinicMessages clinicId={clinic.id} initialRequestId={selectedRequestIdFromBooking} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ClinicDashboard() {
  return (
    <Suspense fallback={<ClinicDashboardSkeleton />}>
      <ClinicDashboardContent />
    </Suspense>
  );
}
