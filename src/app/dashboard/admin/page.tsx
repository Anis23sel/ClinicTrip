import { Suspense } from "react";
import AdminDashboard from "@/app/components/dashboard/admin/AdminDashboard";
import { AdminDashboardSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboard />
    </Suspense>
  );
}
