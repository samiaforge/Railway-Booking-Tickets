"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { loadBookings, type BookingPagination } from "@/lib/booking-data";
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

function buildPageHref(pathname: string, current: URLSearchParams, page: number) {
  const params = new URLSearchParams(current.toString());
  if (page <= 1) {
    params.delete("page");
  } else {
    params.set("page", String(page));
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function BookingList({ page }: { page: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();

  const [bookings, setBookings] = React.useState<BookingDetail[]>([]);
  const [pagination, setPagination] = React.useState<BookingPagination | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [refreshing, startTransition] = React.useTransition();

  const isStaff = hasStaffRole(session?.user.role);
  const sessionReady = !isPending;

  React.useEffect(() => {
    if (!isStaff) {
      return;
    }

    let active = true;

    void (async () => {
      const result = await loadBookings(page, 10);
      if (!active) return;
      setBookings(result.bookings);
      setPagination(result.pagination);
      setError(result.error);
      setIsLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [isStaff, page, reloadKey]);

  function refresh() {
    setIsLoading(true);
    setError(null);
    startTransition(() => {
      setReloadKey((key) => key + 1);
      router.refresh();
    });
  }

  function goToPage(nextPage: number) {
    const totalPages = pagination?.totalPages ?? 0;
    if (nextPage < 1 || (totalPages > 0 && nextPage > totalPages)) return;
    setIsLoading(true);
    setError(null);
    router.push(buildPageHref(pathname, searchParams, nextPage));
  }

  const currentPage = pagination?.page ?? page;
  const pageCount = pagination?.totalPages ?? 0;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  if (!sessionReady) {
    return (
      <div className="mt-8" aria-busy="true">
        <p className="text-sm text-muted">Loading bookings...</p>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="mt-8 border-l-2 border-signal-amber bg-white px-4 py-3">
        <p className="text-sm leading-6 text-muted">
          <span className="font-medium text-signal-navy">Operator or admin access required.</span>{" "}
          Sign in with a staff account to review all bookings.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[0.68rem] tracking-[0.08em] text-muted">
          {isLoading
            ? "Loading..."
            : `${pagination?.totalItems ?? bookings.length} ${(pagination?.totalItems ?? bookings.length) === 1 ? "booking" : "bookings"}`}
        </p>
        <button
          type="button"
          onClick={refresh}
          disabled={isLoading || refreshing}
          aria-busy={isLoading || refreshing}
          className="inline-flex h-9 items-center justify-center rounded-sm border border-track-mist px-3 text-sm font-medium text-signal-navy transition-colors hover:bg-[#eef3f0] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-2 font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : null}

      <div className="mt-4 border border-track-mist bg-white">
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
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted">
                    Bookings could not be loaded.
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted">
                    No bookings found.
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

        <div className="flex flex-col gap-3 border-t border-track-mist px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            {pagination
              ? `Page ${pagination.page} of ${pagination.totalPages} · Showing ${bookings.length} of ${pagination.totalItems}`
              : "Showing bookings. This view is read-only."}
          </p>

          {pageCount > 1 ? (
            <nav className="flex flex-wrap items-center gap-2" aria-label="Pagination">
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                className="inline-flex h-8 items-center justify-center rounded-sm border border-track-mist px-3 text-xs font-medium text-signal-navy transition-colors hover:bg-[#eef3f0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>

              {pages.map((pageNumber) => (
                <Link
                  key={pageNumber}
                  href={buildPageHref(pathname, searchParams, pageNumber)}
                  onClick={(event) => {
                    if (pageNumber === currentPage) {
                      event.preventDefault();
                      return;
                    }
                    event.preventDefault();
                    goToPage(pageNumber);
                  }}
                  aria-current={pageNumber === currentPage ? "page" : undefined}
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-sm border px-2 text-xs font-medium transition-colors ${
                    pageNumber === currentPage
                      ? "border-signal-navy bg-signal-navy text-white"
                      : "border-track-mist text-signal-navy hover:bg-[#eef3f0]"
                  }`}
                >
                  {pageNumber}
                </Link>
              ))}

              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= pageCount}
                className="inline-flex h-8 items-center justify-center rounded-sm border border-track-mist px-3 text-xs font-medium text-signal-navy transition-colors hover:bg-[#eef3f0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}
