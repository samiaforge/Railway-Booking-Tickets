"use client";

import { AdminDashboardOverview } from "@/components/admin-dashboard-overview";
import { PassengerDashboardOverview } from "@/components/passenger-dashboard-overview";
import { authClient } from "@/lib/auth-client";
import { hasStaffRole } from "@/lib/roles";

function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl" aria-busy="true">
      <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Dashboard</p>
      <div className="mt-3 h-10 w-72 max-w-full animate-pulse bg-track-mist" aria-hidden="true" />
      <p className="mt-3 text-sm text-muted">Loading your dashboard...</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((item) => (
          <div key={item} className="border border-track-mist bg-white px-5 py-4">
            <div className="h-3 w-24 animate-pulse bg-track-mist" />
            <div className="mt-4 h-7 w-16 animate-pulse bg-track-mist" />
            <div className="mt-3 h-3 w-36 animate-pulse bg-track-mist" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <DashboardLoading />;
  }

  if (hasStaffRole(session?.user.role)) {
    return <AdminDashboardOverview />;
  }

  return <PassengerDashboardOverview />;
}
