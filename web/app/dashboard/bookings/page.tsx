"use client";

import * as React from "react";

import { getMyBookings } from "@/lib/api/bookings";
import { authClient } from "@/lib/auth-client";
import { hasStaffRole } from "@/lib/roles";
import { formatBdt, formatDuration, formatJourneyDate } from "@/lib/trip-utils";
import type { BookingDetail } from "@/types/booking";

function statusLabel(status: BookingDetail["bookingStatus"]) {
  switch (String(status)) {
    case "confirmed":
      return "Confirmed";
    case "completed":
      return "Completed";
    case "pending_payment":
      return "Pending payment";
    case "confirming":
      return "Confirming";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
    default:
      return String(status);
  }
}

function statusClasses(status: BookingDetail["bookingStatus"]) {
  switch (String(status)) {
    case "confirmed":
    case "completed":
      return "border-[#287A67]/20 bg-[#287A67]/10 text-[#1f6454]";
    case "pending_payment":
    case "confirming":
      return "border-signal-amber/30 bg-signal-amber/10 text-[#8a5a00]";
    case "failed":
    case "cancelled":
    case "expired":
      return "border-stop-red/20 bg-stop-red/8 text-stop-red";
    default:
      return "border-track-mist bg-[#EEF2F1] text-signal-navy";
  }
}

function paymentLabel(status: BookingDetail["paymentStatus"]) {
  switch (String(status)) {
    case "succeeded":
      return "Paid";
    case "succeeded_unfulfilled":
      return "Paid, unfulfilled";
    case "pending":
      return "Awaiting payment";
    default:
      return String(status);
  }
}

function StatusBadge({ status }: { status: BookingDetail["bookingStatus"] }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-sm border px-2.5 py-1 text-[0.72rem] font-medium ${statusClasses(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}

function BookingOwner({ booking }: { booking: BookingDetail }) {
  const leadPassenger = booking.passengers[0]?.name;
  const extraPassengers = booking.passengers.length - 1;

  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium text-signal-navy">
        {leadPassenger || booking.contactEmail}
      </p>
      {extraPassengers > 0 ? (
        <p className="mt-0.5 text-xs text-muted">
          +{extraPassengers} {extraPassengers === 1 ? "passenger" : "passengers"}
        </p>
      ) : null}
      <p className="mt-0.5 truncate font-mono text-[0.72rem] text-muted">{booking.contactEmail}</p>
      <p className="truncate font-mono text-[0.72rem] text-muted">{booking.contactPhone}</p>
    </div>
  );
}

export default function DashboardBookingsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [bookings, setBookings] = React.useState<BookingDetail[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  const isStaff = hasStaffRole(session?.user.role);
  const sessionReady = !isPending;

  React.useEffect(() => {
    if (!isStaff) {
      return;
    }

    let active = true;

    void (async () => {
      try {
        const data = await getMyBookings();
        if (!active) return;
        setBookings(data);
      } catch (loadError) {
        if (!active) return;
        setBookings([]);
        setError(
          loadError instanceof Error ? loadError.message : "Bookings could not be loaded.",
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [isStaff, reloadKey]);

  function retry() {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  if (!sessionReady) {
    return (
      <div className="mx-auto max-w-6xl" aria-busy="true">
        <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Oversight</p>
        <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
          All Bookings
        </h1>
        <p className="mt-3 text-sm text-muted">Loading bookings...</p>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-6xl">
        <header className="max-w-2xl">
          <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Oversight</p>
          <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            All Bookings
          </h1>
          <p className="mt-3 text-sm leading-7 text-muted">
            Every booking from across the system appears here.
          </p>
        </header>

        <div className="mt-8 border-l-2 border-signal-amber bg-white px-4 py-3">
          <p className="text-sm leading-6 text-muted">
            <span className="font-medium text-signal-navy">Operator or admin access required.</span>{" "}
            Sign in with a staff account to review all bookings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Oversight</p>
          <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            All Bookings
          </h1>
          <p className="mt-3 text-sm leading-7 text-muted">
            Read-only view of every booking across the system, newest first.
          </p>
        </div>
        <p className="font-mono text-[0.68rem] tracking-[0.08em] text-muted">
          {isLoading ? "Loading..." : `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}`}
        </p>
      </header>

      <div className="mt-6 border border-track-mist bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[64rem] border-collapse text-left" aria-busy={isLoading}>
            <thead>
              <tr className="border-b border-track-mist bg-[#eef2f0]">
                {["Booking", "Passenger", "Train", "Journey", "Seats", "Total", "Status"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="whitespace-nowrap px-5 py-3 text-sm font-semibold tracking-[0.02em] text-signal-navy"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted">
                    Loading bookings...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-stop-red">Could not load bookings</p>
                    <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">{error}</p>
                    <button
                      type="button"
                      onClick={retry}
                      className="mt-4 inline-flex items-center justify-center rounded-sm border border-track-mist px-4 py-2 text-sm font-medium text-signal-navy transition-colors hover:bg-[#eef3f0]"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted">
                    No bookings have been created yet.
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr
                    key={booking.bookingId}
                    className="border-b border-track-mist/75 last:border-0 hover:bg-[#f7f9f7]"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <p className="font-mono text-xs font-medium text-signal-navy">
                        {booking.bookingReference ?? "Not issued"}
                      </p>
                      <p className="mt-1 font-mono text-[0.65rem] text-muted">
                        {booking.bookingId.slice(-8)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <BookingOwner booking={booking} />
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-signal-navy">
                        {booking.trainName || "—"}
                      </p>
                      <p className="mt-0.5 font-mono text-[0.72rem] text-muted">
                        {booking.trainNumber || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm text-signal-navy">
                        {booking.origin.name}
                        {booking.origin.code ? (
                          <span className="ml-1 font-mono text-[0.7rem] text-muted">
                            {booking.origin.code}
                          </span>
                        ) : null}
                        <span className="mx-1.5 text-muted">→</span>
                        {booking.destination.name}
                        {booking.destination.code ? (
                          <span className="ml-1 font-mono text-[0.7rem] text-muted">
                            {booking.destination.code}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 whitespace-nowrap font-mono text-[0.72rem] text-muted">
                        {formatJourneyDate(booking.journeyDate)} · {booking.departureTime}–
                        {booking.arrivalTime}
                        {booking.arrivalDayOffset > 0 ? ` (+${booking.arrivalDayOffset}d)` : ""} ·{" "}
                        {formatDuration(booking.durationMinutes)}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-medium text-signal-navy">
                      {booking.seatNumbers.length}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-medium text-signal-navy">
                      {formatBdt(booking.totalFareMinor)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={booking.bookingStatus} />
                      <p className="mt-1 whitespace-nowrap text-[0.7rem] text-muted">
                        {paymentLabel(booking.paymentStatus)}
                      </p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-track-mist px-5 py-3 text-xs text-muted">
          Showing all bookings. This view is read-only.
        </div>
      </div>
    </div>
  );
}
