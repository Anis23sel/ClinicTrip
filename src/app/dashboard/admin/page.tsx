import { Suspense } from "react";
import AdminDashboard from "@/app/components/dashboard/admin/AdminDashboard";

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background px-4 py-8 text-center text-muted-foreground">Loading admin dashboard...</div>}>
      <AdminDashboard />
    </Suspense>
  );
}
