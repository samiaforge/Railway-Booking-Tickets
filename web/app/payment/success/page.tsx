"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  Mail,
  MapPin,
  Ticket,
  TrainFront,
  UserRound,
} from "lucide-react";

import { BookingProgress } from "@/components/booking/BookingProgress";
import { SiteNavbar } from "@/components/site-navbar";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  isValidBookingId,
  isValidBookingReference,
  normalizeBookingIdentifier,
  getBookingById,
} from "@/lib/api/bookings";
import { formatBdt, formatDuration, formatJourneyDate } from "@/lib/trip-utils";
import type { BookingDetail } from "@/types/booking";

const genderLabels: Record<BookingDetail["passengers"][number]["gender"], string> = {
  female: "Female",
  male: "Male",
  other: "Other",
};

const idTypeLabels: Record<
  NonNullable<BookingDetail["passengers"][number]["idType"]>,
  string
> = {
  nid: "NID",
  birth_registration: "Birth registration",
};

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

function paymentStatusLabel(status: BookingDetail["paymentStatus"]) {
  switch (status) {
    case "succeeded":
      return "Paid";
    case "pending":
      return "Pending";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
    case "succeeded_unfulfilled":
      return "Paid (needs review)";
    default:
      return status;
  }
}

function TicketDetails({ booking }: { booking: BookingDetail }) {
  const isConfirmed = booking.bookingStatus === "confirmed";
  const isPaid =
    booking.paymentStatus === "succeeded" ||
    booking.paymentStatus === "succeeded_unfulfilled";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 border-b border-track-mist pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span
            className={[
              "mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
              isConfirmed ? "bg-[#287A67]/12 text-[#287A67]" : "bg-signal-amber/15 text-signal-amber",
            ].join(" ")}
            aria-hidden="true"
          >
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <div>
            <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
              {isConfirmed ? "Booking confirmed" : "Booking status"}
            </p>
            <h2 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.03em] text-signal-navy sm:text-[2rem]">
              {isConfirmed ? "You're booked!" : "Booking details"}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              {isConfirmed
                ? "Your payment was recorded and this ticket is confirmed. Keep the booking reference for your records."
                : `This booking is currently ${statusLabel(booking.bookingStatus).toLowerCase()}. The details below reflect the latest saved booking record.`}
            </p>
          </div>
        </div>

        <div className="rounded-sm border border-track-mist bg-[#F8FAF8] px-4 py-3 sm:min-w-[220px]">
          <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
            Booking reference
          </p>
          <p className="mt-2 font-mono text-lg font-semibold tracking-[0.04em] text-signal-navy">
            {booking.bookingReference ?? "Pending"}
          </p>
          <p className="mt-2 text-xs text-[#61747B]">
            Status: <span className="font-medium text-signal-navy">{statusLabel(booking.bookingStatus)}</span>
          </p>
        </div>
      </div>

      <div className="rounded-sm border border-track-mist bg-white" id="ticket-record">
        <div className="border-b border-track-mist bg-[#F8FAF8] px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[0.66rem] tracking-[0.07em] text-[#61747B] uppercase">
                E-ticket
              </p>
              <div className="mt-2 flex items-center gap-2 text-signal-navy">
                <TrainFront className="h-4 w-4 text-[#61747B]" aria-hidden="true" />
                <p className="text-base font-semibold tracking-[-0.01em]">
                  {booking.trainName}
                </p>
              </div>
              <p className="mt-1 font-mono text-[0.78rem] text-[#61747B]">
                Train {booking.trainNumber}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
                Journey date
              </p>
              <p className="mt-2 inline-flex items-center gap-2 font-mono text-sm text-signal-navy">
                <CalendarDays className="h-4 w-4 text-[#61747B]" aria-hidden="true" />
                {formatJourneyDate(booking.journeyDate)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-0 border-b border-track-mist lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="px-5 py-5 sm:px-6">
            <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
              Journey
            </p>
            <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <div>
                <p className="font-mono text-[1.65rem] font-semibold tracking-[-0.03em] text-signal-navy">
                  {booking.departureTime}
                </p>
                <p className="mt-2 flex items-start gap-2 text-sm text-signal-navy">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#61747B]" aria-hidden="true" />
                  <span>
                    <span className="font-medium">{booking.origin.name}</span>
                    {booking.origin.code ? (
                      <span className="ml-2 font-mono text-[0.72rem] text-[#61747B]">
                        {booking.origin.code}
                      </span>
                    ) : null}
                  </span>
                </p>
                <p className="mt-1 pl-6 text-xs text-[#61747B]">Departure</p>
              </div>

              <div className="hidden sm:block sm:pb-5">
                <div className="flex items-center gap-2 text-[#61747B]">
                  <span className="h-px w-10 bg-track-mist" aria-hidden="true" />
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                  <span className="h-px w-10 bg-track-mist" aria-hidden="true" />
                </div>
                <p className="mt-2 text-center font-mono text-[0.72rem] text-[#61747B]">
                  {formatDuration(booking.durationMinutes)}
                </p>
              </div>

              <div>
                <p className="font-mono text-[1.65rem] font-semibold tracking-[-0.03em] text-signal-navy">
                  {booking.arrivalTime}
                  {booking.arrivalDayOffset > 0 ? (
                    <span className="ml-2 align-middle text-sm font-normal text-[#61747B]">
                      +{booking.arrivalDayOffset} day
                    </span>
                  ) : null}
                </p>
                <p className="mt-2 flex items-start gap-2 text-sm text-signal-navy">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#61747B]" aria-hidden="true" />
                  <span>
                    <span className="font-medium">{booking.destination.name}</span>
                    {booking.destination.code ? (
                      <span className="ml-2 font-mono text-[0.72rem] text-[#61747B]">
                        {booking.destination.code}
                      </span>
                    ) : null}
                  </span>
                </p>
                <p className="mt-1 pl-6 text-xs text-[#61747B]">Arrival</p>
              </div>
            </div>

            <p className="mt-4 flex items-center gap-2 text-sm text-[#61747B] sm:hidden">
              <Clock3 className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono">{formatDuration(booking.durationMinutes)}</span>
            </p>
          </div>

          <div className="border-t border-track-mist bg-[#FBFCFA] px-5 py-5 sm:px-6 lg:border-t-0 lg:border-l">
            <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
              Fare &amp; payment
            </p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[#61747B]">Selected seats</dt>
                <dd className="text-right font-mono text-signal-navy">
                  {booking.seatNumbers.join(", ")}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[#61747B]">Passengers</dt>
                <dd className="font-mono text-signal-navy">{booking.passengers.length}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[#61747B]">Total paid</dt>
                <dd className="font-mono font-medium text-signal-navy">
                  {formatBdt(booking.totalFareMinor)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[#61747B]">Payment method</dt>
                <dd className="text-right text-signal-navy">
                  <span className="inline-flex items-center gap-2">
                    <CreditCard className="h-3.5 w-3.5 text-[#61747B]" aria-hidden="true" />
                    SSLCommerz
                  </span>
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 border-t border-track-mist pt-3">
                <dt className="text-[#61747B]">Payment status</dt>
                <dd className={isPaid ? "font-medium text-[#287A67]" : "font-medium text-signal-navy"}>
                  {paymentStatusLabel(booking.paymentStatus)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="px-5 py-5 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[0.66rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
                Passengers
              </p>
              <p className="mt-1 text-sm text-muted">Passenger details as saved on this booking.</p>
            </div>
            <span className="rounded-sm bg-[#EEF2F1] px-2 py-1 font-mono text-[0.72rem] text-signal-navy">
              {booking.passengers.length} passenger{booking.passengers.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-track-mist text-[0.68rem] tracking-[0.04em] text-[#61747B] uppercase">
                  <th className="py-2 pr-4 font-medium">Seat</th>
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Age</th>
                  <th className="py-2 pr-4 font-medium">Gender</th>
                  <th className="py-2 font-medium">ID</th>
                </tr>
              </thead>
              <tbody>
                {booking.passengers.map((passenger) => (
                  <tr key={`${passenger.seatNumber}-${passenger.name}`} className="border-b border-track-mist/70 last:border-b-0">
                    <td className="py-3 pr-4 font-mono text-signal-navy">{passenger.seatNumber}</td>
                    <td className="py-3 pr-4 font-medium text-signal-navy">
                      <span className="inline-flex items-center gap-2">
                        <UserRound className="h-3.5 w-3.5 text-[#61747B]" aria-hidden="true" />
                        {passenger.name}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#4f636d]">{passenger.age}</td>
                    <td className="py-3 pr-4 text-[#4f636d]">{genderLabels[passenger.gender]}</td>
                    <td className="py-3 text-[#4f636d]">
                      {passenger.idType && passenger.idLast4
                        ? `${idTypeLabels[passenger.idType]} · ****${passenger.idLast4}`
                        : "Not provided"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border-t border-track-mist bg-[#F8FAF8] px-5 py-4 sm:px-6">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#61747B]">
            <p className="inline-flex items-center gap-2">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono">{booking.contactEmail}</span>
            </p>
            <p className="inline-flex items-center gap-2">
              <span className="font-medium text-[#4f636d]">Contact:</span>
              <span className="font-mono">{booking.contactPhone}</span>
            </p>
            <p className="inline-flex items-center gap-2">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Booking ID: </span>
              <span className="font-mono">{booking.bookingId}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center print:hidden">
        <Button type="button" onClick={() => window.print()}>
          <Download className="h-4 w-4" />
          Download PDF
        </Button>
        <Link href="/bookings" className={buttonClasses({ variant: "outline" })}>
          View in My Bookings
        </Link>
      </div>

      <div className="rounded-sm border border-track-mist bg-[#F8FAF8] px-5 py-5">
        <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
          Before you travel
        </p>
        <h3 className="mt-2 text-base font-semibold tracking-[-0.01em] text-signal-navy">
          A few things to keep ready
        </h3>
        <ul className="mt-4 grid gap-3 text-sm leading-6 text-[#4f636d] sm:grid-cols-2">
          <li className="flex gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-amber" aria-hidden="true" />
            <span>Carry a valid photo ID that matches the passenger details on this ticket.</span>
          </li>
          <li className="flex gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-amber" aria-hidden="true" />
            <span>Arrive at the station at least 20 minutes before departure to find your platform.</span>
          </li>
          <li className="flex gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-amber" aria-hidden="true" />
            <span>Keep your booking reference handy for station checks or support.</span>
          </li>
          <li className="flex gap-3">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-amber" aria-hidden="true" />
            <span>If travel plans change, check the booking details in My Bookings for the latest status.</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

function SuccessPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-[#F4F6F3] text-signal-navy print:bg-white">
      <div className="print:hidden">
        <SiteNavbar />
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 print:max-w-none print:px-0 print:py-0">
        <div className="print:hidden">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-signal-navy"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to search
          </Link>

          <div className="mt-5 space-y-4">
            <BookingProgress current="ticket" completed />
            <div>
              <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
                Ticket
              </p>
              <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
                Payment successful
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                Your e-ticket is below. The details shown here are loaded from your booking record.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 print:mt-0">{children}</div>
      </main>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
          a[href]:after {
            content: none !important;
          }
        }
      `}</style>
    </div>
  );
}

function MissingBooking() {
  return (
    <SuccessPageShell>
      <Card className="border-stop-red/40 bg-[#fdf3f2]">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-signal-navy">Could not load booking</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              No booking was provided. Open this page from a completed payment or from My Bookings.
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
    </SuccessPageShell>
  );
}

function BookingSuccessView({ bookingId }: { bookingId: string }) {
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
    <SuccessPageShell>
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
        <Card className="print:border-0 print:shadow-none">
          <CardContent className="pt-6 sm:pt-7">
            <TicketDetails booking={booking} />
          </CardContent>
        </Card>
      )}
    </SuccessPageShell>
  );
}

function PaymentSuccessContent() {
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

  return <BookingSuccessView bookingId={bookingId} />;
}

export default function PaymentSuccessPage() {
  return (
    <React.Suspense fallback={<div className="min-h-svh bg-[#F4F6F3]" />}>
      <PaymentSuccessContent />
    </React.Suspense>
  );
}
