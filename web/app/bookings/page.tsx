"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  TrainFront,
} from "lucide-react";

import { SiteNavbar } from "@/components/site-navbar";
import { Card, CardContent } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { getMyBookings } from "@/lib/api/bookings";
import { formatBdt, formatDuration, formatJourneyDate } from "@/lib/trip-utils";
import type { BookingDetail } from "@/types/booking";

function statusLabel(status: BookingDetail["bookingStatus"]) {
  switch (status) {
    case "confirmed":
      return "Confirmed";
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
      return status;
  }
}

function statusClasses(status: BookingDetail["bookingStatus"]) {
  switch (status) {
    case "confirmed":
      return "bg-[#287A67]/10 text-[#1f6454] border-[#287A67]/20";
    case "pending_payment":
    case "confirming":
      return "bg-signal-amber/10 text-[#8a5a00] border-signal-amber/30";
    case "failed":
    case "cancelled":
    case "expired":
      return "bg-stop-red/8 text-stop-red border-stop-red/20";
    default:
      return "bg-[#EEF2F1] text-signal-navy border-track-mist";
  }
}

function bookingHref(booking: BookingDetail) {
  if (booking.bookingStatus === "pending_payment") {
    return `/trips/${encodeURIComponent(booking.tripId)}/payment?bookingId=${encodeURIComponent(booking.bookingId)}`;
  }

  return `/payment/success?bookingId=${encodeURIComponent(booking.bookingId)}`;
}

function BookingCard({ booking }: { booking: BookingDetail }) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="flex flex-col gap-4 border-b border-track-mist bg-[#F8FAF8] px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div>
            <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
              Booking
            </p>
            <div className="mt-2 flex items-center gap-2 text-signal-navy">
              <TrainFront className="h-4 w-4 text-[#61747B]" aria-hidden="true" />
              <p className="text-base font-semibold tracking-[-0.01em]">
                {booking.trainName || "Train"}
              </p>
            </div>
            <p className="mt-1 font-mono text-[0.78rem] text-[#61747B]">
              Train {booking.trainNumber || "—"}
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <span
              className={`inline-flex rounded-sm border px-2.5 py-1 text-[0.72rem] font-medium ${statusClasses(booking.bookingStatus)}`}
            >
              {statusLabel(booking.bookingStatus)}
            </span>
            <p className="text-xs text-[#61747B]">
              Ref:{" "}
              <span className="font-mono text-signal-navy">
                {booking.bookingReference ?? "Pending"}
              </span>
            </p>
          </div>
        </div>

        <div className="grid gap-5 px-5 py-5 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
              Journey
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-signal-navy">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#61747B]" aria-hidden="true" />
                <span className="font-medium">{booking.origin.name}</span>
                {booking.origin.code ? (
                  <span className="font-mono text-[0.72rem] text-[#61747B]">{booking.origin.code}</span>
                ) : null}
              </span>
              <span className="text-[#61747B]" aria-hidden="true">to</span>
              <span className="inline-flex items-center gap-2">
                <span className="font-medium">{booking.destination.name}</span>
                {booking.destination.code ? (
                  <span className="font-mono text-[0.72rem] text-[#61747B]">{booking.destination.code}</span>
                ) : null}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#61747B]">
              <p className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-signal-navy">{formatJourneyDate(booking.journeyDate)}</span>
              </p>
              <p className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-signal-navy">
                  {booking.departureTime}–{booking.arrivalTime}
                </span>
                <span className="text-[#61747B]">({formatDuration(booking.durationMinutes)})</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3 lg:grid-cols-2">
            <div>
              <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">Seats</p>
              <p className="mt-2 font-mono text-signal-navy">{booking.seatNumbers.join(", ")}</p>
            </div>
            <div>
              <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">Total</p>
              <p className="mt-2 font-mono font-medium text-signal-navy">{formatBdt(booking.totalFareMinor)}</p>
            </div>
            <div>
              <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">Passengers</p>
              <p className="mt-2 font-mono text-signal-navy">{booking.passengers.length}</p>
            </div>
          </div>

          <div className="flex lg:justify-end">
            <Link href={bookingHref(booking)} className={buttonClasses({ variant: "outline" })}>
              <Ticket className="h-4 w-4" />
              View booking
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function BookingsPage() {
  const [bookings, setBookings] = React.useState<BookingDetail[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const data = await getMyBookings();
        if (!active) return;
        setBookings(data);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Bookings could not be loaded.");
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const needsSignIn = error.toLowerCase().includes("sign in");

  return (
    <div className="min-h-svh bg-[#F4F6F3] text-signal-navy">
      <SiteNavbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-signal-navy"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to search
        </Link>

        <div className="mt-5">
          <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
            My bookings
          </p>
          <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            Your bookings
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            View your saved bookings, passenger details, and current booking status.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          {isLoading ? (
            <Card>
              <CardContent>
                <p className="text-sm text-muted">Loading your bookings...</p>
              </CardContent>
            </Card>
          ) : error ? (
            <Card className="border-stop-red/40 bg-[#fdf3f2]">
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-signal-navy">Could not load bookings</p>
                  <p className="mt-1 text-sm leading-6 text-muted">{error}</p>
                </div>
                {needsSignIn ? (
                  <Link href="/login" className={buttonClasses({ variant: "outline" })}>
                    Sign in
                  </Link>
                ) : null}
              </CardContent>
            </Card>
          ) : bookings.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-signal-navy">No bookings yet</p>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    When you book a trip, it will appear here.
                  </p>
                </div>
                <Link href="/search" className={buttonClasses()}>
                  Find trains
                </Link>
              </CardContent>
            </Card>
          ) : (
            bookings.map((booking) => <BookingCard key={booking.bookingId} booking={booking} />)
          )}
        </div>
      </main>
    </div>
  );
}
