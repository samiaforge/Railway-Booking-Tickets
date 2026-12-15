"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  AlertCircle,
  Clock3,
  CreditCard,
  RefreshCw,
  Ticket,
} from "lucide-react";

import { BookingProgress } from "@/components/booking/BookingProgress";
import { SiteNavbar } from "@/components/site-navbar";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  isValidBookingId,
  isValidBookingReference,
  normalizeBookingIdentifier,
  getBookingById,
} from "@/lib/api/bookings";
import { formatBdt, formatJourneyDate } from "@/lib/trip-utils";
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

function formatHoldExpiry(value: string | null) {
  if (!value) return "Not available";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

function FailureSummary({ booking }: { booking: BookingDetail }) {
  const canRetry = booking.bookingStatus === "pending_payment";
  const paymentPath = `/trips/${booking.tripId}/payment?bookingId=${encodeURIComponent(booking.bookingId)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 border-b border-track-mist pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span
            className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-stop-red/10 text-stop-red"
            aria-hidden="true"
          >
            <AlertCircle className="h-6 w-6" />
          </span>
          <div>
            <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
              Payment not completed
            </p>
            <h2 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.03em] text-signal-navy sm:text-[2rem]">
              Payment could not be completed
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              {canRetry
                ? "Your booking is saved, but the payment was not confirmed. You can review the booking and try payment again while the hold is still active."
                : "This booking is no longer waiting for payment. The details below show the latest booking record."}
            </p>
          </div>
        </div>

        <div className="rounded-sm border border-track-mist bg-[#F8FAF8] px-4 py-3 sm:min-w-[220px]">
          <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
            Booking status
          </p>
          <p className="mt-2 text-base font-semibold text-signal-navy">
            {statusLabel(booking.bookingStatus)}
          </p>
          <p className="mt-2 text-xs text-[#61747B]">
            Booking ID: <span className="font-mono text-signal-navy">{booking.bookingId}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="rounded-sm border border-track-mist bg-white">
          <div className="border-b border-track-mist bg-[#F8FAF8] px-5 py-4">
            <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
              Booking details
            </p>
            <p className="mt-2 text-base font-semibold tracking-[-0.01em] text-signal-navy">
              {booking.trainName}
            </p>
            <p className="mt-1 font-mono text-[0.78rem] text-[#61747B]">
              Train {booking.trainNumber}
            </p>
          </div>

          <dl className="grid gap-4 px-5 py-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[0.66rem] tracking-[0.04em] text-[#61747B] uppercase">Route</dt>
              <dd className="mt-1 font-medium text-signal-navy">
                {booking.origin.name} to {booking.destination.name}
              </dd>
            </div>
            <div>
              <dt className="text-[0.66rem] tracking-[0.04em] text-[#61747B] uppercase">Journey date</dt>
              <dd className="mt-1 font-mono text-signal-navy">
                {formatJourneyDate(booking.journeyDate)}
              </dd>
            </div>
            <div>
              <dt className="text-[0.66rem] tracking-[0.04em] text-[#61747B] uppercase">Departure / arrival</dt>
              <dd className="mt-1 font-mono text-signal-navy">
                {booking.departureTime} - {booking.arrivalTime}
                {booking.arrivalDayOffset > 0 ? ` (+${booking.arrivalDayOffset} day)` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-[0.66rem] tracking-[0.04em] text-[#61747B] uppercase">Seats</dt>
              <dd className="mt-1 font-mono text-signal-navy">{booking.seatNumbers.join(", ")}</dd>
            </div>
            <div>
              <dt className="text-[0.66rem] tracking-[0.04em] text-[#61747B] uppercase">Passengers</dt>
              <dd className="mt-1 text-signal-navy">
                {booking.passengers.map((p) => p.name).join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-[0.66rem] tracking-[0.04em] text-[#61747B] uppercase">Total amount</dt>
              <dd className="mt-1 font-mono font-medium text-signal-navy">
                {formatBdt(booking.totalFareMinor)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-sm border border-track-mist bg-[#FBFCFA] px-5 py-5">
          <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
            What to do next
          </p>
          <ul className="mt-4 space-y-4 text-sm leading-6 text-[#4f636d]">
            <li className="flex gap-3">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" aria-hidden="true" />
              <span>
                {canRetry
                  ? "If the hold is still active, return to the payment page and try again."
                  : "This booking cannot be paid from this page. Start a new seat selection if you still want to travel."}
              </span>
            </li>
            <li className="flex gap-3">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" aria-hidden="true" />
              <span>
                Hold expiry:{" "}
                <span className="font-mono text-signal-navy">{formatHoldExpiry(booking.expiresAt)}</span>
              </span>
            </li>
            <li className="flex gap-3">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" aria-hidden="true" />
              <span>No card details are stored by Signal &amp; Schedule. Payment is completed only through SSLCommerz.</span>
            </li>
            <li className="flex gap-3">
              <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" aria-hidden="true" />
              <span>You can check the latest booking status from My Bookings at any time.</span>
            </li>
          </ul>

          <div className="mt-6 flex flex-col gap-3">
            {canRetry ? (
              <Link href={paymentPath} className={buttonClasses()}>
                Try payment again
              </Link>
            ) : (
              <Link href={`/trips/${booking.tripId}/seats`} className={buttonClasses()}>
                Choose seats again
              </Link>
            )}
            <Link href="/bookings" className={buttonClasses({ variant: "outline" })}>
              View in My Bookings
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function FailurePageShell({ children }: { children: React.ReactNode }) {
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

        <div className="mt-5 space-y-4">
          <BookingProgress current="payment" />
          <div>
            <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
              Payment
            </p>
            <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
              Payment unsuccessful
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              The payment was not confirmed. Review the booking status below before trying again.
            </p>
          </div>
        </div>

        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}

function MissingBooking() {
  return (
    <FailurePageShell>
      <Card className="border-stop-red/40 bg-[#fdf3f2]">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-signal-navy">Could not load booking</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              No booking was provided. Open this page from a payment attempt or from My Bookings.
            </p>
          </div>
          <Link
            href="/bookings"
            className="inline-flex text-sm font-medium text-signal-navy underline-offset-4 hover:underline"
          >
            Go to My Bookings
          </Link>
        </CardContent>
      </Card>
    </FailurePageShell>
  );
}

function BookingFailureView({ bookingId }: { bookingId: string }) {
  const [booking, setBooking] = React.useState<BookingDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const data = await getBookingById(bookingId);
        if (!active) return;
        setBooking(data);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Booking details could not be loaded.");
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [bookingId]);

  return (
    <FailurePageShell>
      {isLoading ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted">Loading booking details...</p>
          </CardContent>
        </Card>
      ) : error || !booking ? (
        <Card className="border-stop-red/40 bg-[#fdf3f2]">
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-signal-navy">Could not load booking</p>
              <p className="mt-1 text-sm leading-6 text-muted">
                {error || "Booking details could not be loaded."}
              </p>
            </div>
            <Link
              href="/bookings"
              className="inline-flex text-sm font-medium text-signal-navy underline-offset-4 hover:underline"
            >
              Go to My Bookings
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6 sm:pt-7">
            <FailureSummary booking={booking} />
          </CardContent>
        </Card>
      )}
    </FailurePageShell>
  );
}

function PaymentFailureContent() {
  const searchParams = useSearchParams();
  const rawBookingId = normalizeBookingIdentifier(searchParams.get("bookingId"));
  const rawReference = normalizeBookingIdentifier(searchParams.get("reference"));

  let bookingId = "";
  if (isValidBookingId(rawBookingId)) {
    bookingId = rawBookingId;
  } else if (isValidBookingReference(rawReference)) {
    bookingId = rawReference;
  }

  if (!bookingId) {
    return <MissingBooking />;
  }

  return <BookingFailureView bookingId={bookingId} />;
}

export default function PaymentFailurePage() {
  return (
    <React.Suspense fallback={<div className="min-h-svh bg-[#F4F6F3]" />}>
      <PaymentFailureContent />
    </React.Suspense>
  );
}
