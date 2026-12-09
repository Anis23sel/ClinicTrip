import { Suspense } from "react";
import AccommodationDashboard from "@/app/components/accommodation/AccommodationDashboard";
import { AccommodationDashboardSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

export default function AccommodationDashboardPage() {
  return (
    <Suspense fallback={<AccommodationDashboardSkeleton />}>
      <AccommodationDashboard />
    </Suspense>
  );
}
