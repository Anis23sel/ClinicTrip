import { Suspense } from "react";
import AccommodationDashboard from "@/app/components/accommodation/AccommodationDashboard";

export default function AccommodationDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background px-4 py-8 text-center text-muted-foreground">Loading accommodation dashboard...</div>}>
      <AccommodationDashboard />
    </Suspense>
  );
}
