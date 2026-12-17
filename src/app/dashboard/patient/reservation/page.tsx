"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PatientRequestDetails from "@/app/components/dashboard/patient/PatientRequestDetails";
import { ReservationPageSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

function ReservationPageContent() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get("id");

  return (
    <PatientRequestDetails
      key={requestId ?? "reservation"}
      requestId={requestId}
      reservationOnly
    />
  );
}

export default function ReservationPage() {
  return (
    <Suspense fallback={<ReservationPageSkeleton />}>
      <ReservationPageContent />
    </Suspense>
  );
}
