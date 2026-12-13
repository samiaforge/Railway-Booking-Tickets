"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { getDashboardSummary, type DashboardSummary } from "@/lib/admin-api";
import { USER_ROLES } from "@/lib/roles";

const modules = [
  {
    href: "/dashboard/users",
    label: "Users & roles",
    description: "Review accounts and change access between passenger, operator, and admin.",
    status: "Open now",
  },
  {
    href: "/dashboard/stations",
    label: "Stations & routes",
    description: "Maintain the ordered station catalogue used by trains and search.",
    status: "Planned",
  },
  {
    href: "/dashboard/trains",
    label: "Trains & schedules",
    description: "Browse your trains and add new ones with fixed fares.",
    status: "Open now",
  },
  {
    href: "/dashboard/bookings",
    label: "All bookings",
    description: "Review every booking read-only with optional trip filters.",
    status: "Planned",
  },
  {
    href: "/dashboard/exceptions",
    label: "Exceptions",
    description: "Inspect validated payments that could not be fulfilled.",
    status: "Planned",
  },
  {
    href: "/dashboard/chat",
    label: "Assistant",
    description: "Ask questions in a chat interface. Backend connection comes later.",
    status: "Open now",
  },
] as const;

const statusLabels: Array<{
  key: keyof DashboardSummary["bookingStatusBreakdown"];
  label: string;
}> = [
  { key: "pending_payment", label: "Pending payment" },
  { key: "confirmed", label: "Confirmed" },
  { key: "cancelled", label: "Cancelled" },
];

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3.5 8h9M8.5 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function formatBdt(amountMinor: number) {
  return `BDT ${(amountMinor / 100).toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="border border-track-mist bg-white px-5 py-4">
      <p className="font-mono text-[0.65rem] tracking-[0.1em] text-muted uppercase">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-signal-navy">{value}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
    </div>
  );
}

export function AdminDashboardOverview() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSummary() {
      try {
        const data = await getDashboardSummary();
        if (active) {
          setSummary(data);
          setError(null);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Dashboard summary could not be loaded.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadSummary();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="max-w-2xl">
        <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Operations desk</p>
        <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
          Admin workspace
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          Manage access, keep the catalogue in order, and review booking activity. Modules
          will open here as each one is built.
        </p>
      </header>

      <section className="mt-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-signal-navy">Overview</h2>
            <p className="mt-1 text-sm text-muted">Booking activity summary for the operations desk.</p>
          </div>
          {isLoading ? (
            <p className="font-mono text-[0.65rem] tracking-[0.08em] text-muted">Loading summary...</p>
          ) : null}
        </div>

        {error ? (
          <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Confirmed tickets"
            value={isLoading ? "—" : String(summary?.confirmedTickets ?? 0)}
            detail="Bookings confirmed after payment validation."
          />
          <StatCard
            label="Last 7 days"
            value={isLoading ? "—" : String(summary?.totalBookingsLast7Days ?? 0)}
            detail="Total bookings created in the last 7 days."
          />
          <StatCard
            label="Seats sold"
            value={isLoading ? "—" : String(summary?.seatsSold ?? 0)}
            detail="Seats on confirmed bookings."
          />
          <StatCard
            label="Revenue"
            value={isLoading ? "—" : formatBdt(summary?.revenueMinor ?? 0)}
            detail="Total fare from confirmed bookings."
          />
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <div className="border border-track-mist bg-white">
            <div className="border-b border-track-mist px-5 py-4">
              <h3 className="text-sm font-semibold text-signal-navy">Booking status breakdown</h3>
              <p className="mt-1 text-sm text-muted">Selected booking statuses.</p>
            </div>
            <dl className="divide-y divide-track-mist">
              {statusLabels.map((status) => (
                <div
                  key={status.key}
                  className="flex items-center justify-between gap-4 px-5 py-3"
                >
                  <dt className="text-sm text-muted">{status.label}</dt>
                  <dd className="font-mono text-sm font-medium text-signal-navy">
                    {isLoading ? "—" : (summary?.bookingStatusBreakdown[status.key] ?? 0)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="border border-track-mist bg-white">
            <div className="border-b border-track-mist px-5 py-4">
              <h3 className="text-sm font-semibold text-signal-navy">Top trains</h3>
              <p className="mt-1 text-sm text-muted">By confirmed tickets.</p>
            </div>
            {isLoading ? (
              <p className="px-5 py-4 text-sm text-muted">Loading...</p>
            ) : (summary?.topTrains.length ?? 0) === 0 ? (
              <p className="px-5 py-4 text-sm text-muted">No confirmed bookings yet.</p>
            ) : (
              <ul className="divide-y divide-track-mist">
                {summary?.topTrains.map((train, index) => (
                  <li
                    key={train.trainId}
                    className="flex items-center justify-between gap-4 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-signal-navy">
                        <span className="mr-2 font-mono text-[0.7rem] text-muted">
                          {index + 1}.
                        </span>
                        {train.trainName}
                      </p>
                      <p className="mt-0.5 font-mono text-[0.65rem] tracking-[0.04em] text-muted">
                        {train.trainNumber}
                      </p>
                    </div>
                    <p className="shrink-0 text-right">
                      <span className="block font-mono text-sm font-medium text-signal-navy">
                        {train.confirmedTickets}
                      </span>
                      <span className="block text-[0.7rem] text-muted">confirmed</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="mt-8 border border-track-mist bg-white">
        <div className="flex flex-col gap-1 border-b border-track-mist px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-signal-navy">Admin modules</h2>
            <p className="mt-1 text-sm text-muted">Grouped by the approved admin use cases.</p>
          </div>
          <p className="font-mono text-[0.65rem] tracking-[0.08em] text-muted">5 modules</p>
        </div>

        <ul className="divide-y divide-track-mist">
          {modules.map((module) => {
            const open = module.status === "Open now";

            return (
              <li key={module.href}>
                <Link
                  href={module.href}
                  className="group flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-[#f7f9f7] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-signal-navy">{module.label}</span>
                      <span
                        className={[
                          "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[0.6rem]",
                          open
                            ? "border-platform-green/30 bg-platform-green/8 text-platform-green"
                            : "border-track-mist bg-[#f4f6f3] text-muted",
                        ].join(" ")}
                      >
                        {module.status}
                      </span>
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-muted">
                      {module.description}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-signal-navy">
                    Open
                    <ArrowIcon />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-9 max-w-3xl">
        <h2 className="text-base font-semibold text-signal-navy">Role model</h2>
        <p className="mt-1 text-sm text-muted">
          Public sign-up always starts as a passenger. Staff roles are assigned from user
          management.
        </p>

        <dl className="mt-4 divide-y divide-track-mist border-y border-track-mist">
          {USER_ROLES.map((role) => (
            <div key={role.value} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <dt className="text-sm font-medium text-signal-navy">{role.label}</dt>
              <dd className="text-sm leading-6 text-muted">{role.summary}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
