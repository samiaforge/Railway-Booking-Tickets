"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Compass,
  MapPin,
  Ticket,
  TrainFront,
} from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getMyBookings } from "@/lib/api/bookings";
import { authClient } from "@/lib/auth-client";
import { formatBdt, formatDuration, formatJourneyDate } from "@/lib/trip-utils";
import type { BookingDetail } from "@/types/booking";

function getDhakaNowKey() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = new Map(parts.map((part) => [part.type, part.value]));
  return `${values.get("year") ?? "0000"}-${values.get("month") ?? "00"}-${values.get("day") ?? "00"}T${values.get("hour") ?? "00"}:${values.get("minute") ?? "00"}`;
}

function addDaysToDate(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);

  if (!year || !month || !day) {
    return date;
  }

  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function departureKey(booking: BookingDetail) {
  return `${booking.journeyDate}T${booking.departureTime}`;
}

function arrivalKey(booking: BookingDetail) {
  return `${addDaysToDate(booking.journeyDate, booking.arrivalDayOffset)}T${booking.arrivalTime}`;
}

function isUpcomingBooking(booking: BookingDetail, nowKey: string) {
  return booking.bookingStatus === "confirmed" && departureKey(booking) >= nowKey;
}

function isCompletedBooking(booking: BookingDetail, nowKey: string) {
  if (String(booking.bookingStatus) === "completed") {
    return true;
  }

  return booking.bookingStatus === "confirmed" && arrivalKey(booking) <= nowKey;
}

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

function bookingDetailHref(booking: BookingDetail) {
  const bookingId = encodeURIComponent(booking.bookingId);

  switch (String(booking.bookingStatus)) {
    case "pending_payment":
      return `/trips/${encodeURIComponent(booking.tripId)}/payment?bookingId=${bookingId}`;
    case "failed":
    case "expired":
      return `/payment/failure?bookingId=${bookingId}`;
    case "cancelled":
      return `/payment/cancel?bookingId=${bookingId}`;
    case "confirming":
    case "confirmed":
    case "completed":
      return `/payment/success?bookingId=${bookingId}`;
    default:
      return "/bookings";
  }
}

function stationLabel(station: BookingDetail["origin"]) {
  return station.code ? `${station.name} (${station.code})` : station.name;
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

function SummaryCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="border border-track-mist bg-white px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[0.65rem] tracking-[0.1em] text-muted uppercase">{label}</p>
        <Icon className="h-4 w-4 text-[#61747B]" />
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-signal-navy">{value}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
    </div>
  );
}

function UpcomingJourneySkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="flex flex-wrap items-center gap-4">
        <div className="h-12 w-40 animate-pulse bg-track-mist" />
        <div className="h-4 w-6 animate-pulse bg-track-mist" />
        <div className="h-12 w-40 animate-pulse bg-track-mist" />
      </div>
      <div className="grid gap-4 border-t border-track-mist pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="space-y-2">
            <div className="h-3 w-20 animate-pulse bg-track-mist" />
            <div className="h-4 w-28 animate-pulse bg-track-mist" />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-track-mist pt-4">
        <div className="h-3 w-40 animate-pulse bg-track-mist" />
        <div className="h-9 w-28 animate-pulse bg-track-mist" />
      </div>
    </div>
  );
}

function UpcomingJourneyCard({
  booking,
  isLoading,
}: {
  booking: BookingDetail | null;
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-signal-navy">Upcoming journey</h2>
          <p className="mt-1 text-sm text-muted">Your next confirmed trip.</p>
        </div>
        {!isLoading && booking ? <StatusBadge status={booking.bookingStatus} /> : null}
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <UpcomingJourneySkeleton />
        ) : !booking ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-signal-navy">
                No upcoming confirmed journeys
              </p>
              <p className="mt-1 text-sm leading-6 text-muted">
                When you confirm a booking, your next trip will appear here.
              </p>
            </div>
            <Link href="/search" className={buttonClasses({ variant: "outline" })}>
              Find trains
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <div className="min-w-0">
                <p className="font-mono text-[0.64rem] tracking-[0.08em] text-[#61747B] uppercase">
                  From
                </p>
                <p className="mt-1 text-lg font-semibold tracking-[-0.01em] text-signal-navy">
                  {stationLabel(booking.origin)}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[0.72rem] text-[#61747B]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {booking.departureTime}
                </p>
              </div>

              <ArrowRight
                className="hidden h-4 w-4 text-[#61747B] sm:block"
                aria-hidden="true"
              />

              <div className="min-w-0">
                <p className="font-mono text-[0.64rem] tracking-[0.08em] text-[#61747B] uppercase">
                  To
                </p>
                <p className="mt-1 text-lg font-semibold tracking-[-0.01em] text-signal-navy">
                  {stationLabel(booking.destination)}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[0.72rem] text-[#61747B]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {booking.arrivalTime}
                  {booking.arrivalDayOffset > 0
                    ? ` +${booking.arrivalDayOffset} day`
                    : ""}
                </p>
              </div>
            </div>

            <dl className="grid gap-4 border-t border-track-mist pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-[0.64rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
                  Train
                </dt>
                <dd className="mt-1 text-sm font-medium text-signal-navy">
                  {booking.trainName || "Train"}
                </dd>
                <dd className="mt-0.5 font-mono text-[0.7rem] text-[#61747B]">
                  {booking.trainNumber || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[0.64rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
                  Journey date
                </dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-signal-navy">
                  <CalendarDays className="h-3.5 w-3.5 text-[#61747B]" aria-hidden="true" />
                  {formatJourneyDate(booking.journeyDate)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.64rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
                  Travel time
                </dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-signal-navy">
                  <Clock3 className="h-3.5 w-3.5 text-[#61747B]" aria-hidden="true" />
                  {booking.departureTime}–{booking.arrivalTime}
                </dd>
                <dd className="mt-0.5 text-[0.72rem] text-[#61747B]">
                  {formatDuration(booking.durationMinutes)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.64rem] font-medium tracking-[0.06em] text-[#61747B] uppercase">
                  Seats
                </dt>
                <dd className="mt-1 font-mono text-sm text-signal-navy">
                  {booking.seatNumbers.join(", ")}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-3 border-t border-track-mist pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#61747B]">
                Reference:{" "}
                <span className="font-mono text-signal-navy">
                  {booking.bookingReference ?? "Pending"}
                </span>
                <span className="mx-2 text-track-mist" aria-hidden="true">
                  |
                </span>
                Total:{" "}
                <span className="font-mono text-signal-navy">
                  {formatBdt(booking.totalFareMinor)}
                </span>
              </p>
              <Link
                href={bookingDetailHref(booking)}
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                <Ticket className="h-4 w-4" />
                View booking
              </Link>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RecentBookingsSkeleton() {
  return (
    <div className="divide-y divide-track-mist" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div key={item} className="space-y-2 px-5 py-4 sm:px-6">
          <div className="h-4 w-56 animate-pulse bg-track-mist" />
          <div className="h-3 w-40 animate-pulse bg-track-mist" />
          <div className="h-3 w-32 animate-pulse bg-track-mist" />
        </div>
      ))}
    </div>
  );
}

function RecentBookingsCard({
  bookings,
  isLoading,
}: {
  bookings: BookingDetail[];
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-signal-navy">Recent bookings</h2>
          <p className="mt-1 text-sm text-muted">Your latest three booking records.</p>
        </div>
        <Link
          href="/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-signal-navy underline-offset-4 hover:underline"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      {isLoading ? (
        <RecentBookingsSkeleton />
      ) : bookings.length === 0 ? (
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-signal-navy">No bookings yet</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              When you book a trip, it will appear here and in My Bookings.
            </p>
          </div>
          <Link href="/search" className={buttonClasses({ variant: "outline" })}>
            Find trains
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardContent>
      ) : (
        <ul className="divide-y divide-track-mist">
          {bookings.map((booking) => (
            <li key={booking.bookingId}>
              <Link
                href={bookingDetailHref(booking)}
                className="group flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#f7f9f7] sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-signal-navy">
                    {stationLabel(booking.origin)}{" "}
                    <span className="text-[#61747B]">to</span>{" "}
                    {stationLabel(booking.destination)}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#61747B]">
                    <span className="inline-flex items-center gap-1">
                      <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
                      {booking.trainName || "Train"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatJourneyDate(booking.journeyDate)}
                    </span>
                  </p>
                  <p className="mt-1 font-mono text-[0.68rem] text-[#61747B]">
                    Ref:{" "}
                    <span className="text-signal-navy">
                      {booking.bookingReference ?? "Pending"}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3 sm:justify-end">
                  <StatusBadge status={booking.bookingStatus} />
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#61747B] transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function QuickActionCard() {
  return (
    <Card className="border-signal-navy bg-signal-navy text-timetable-white">
      <CardContent className="flex h-full flex-col">
        <span
          className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-white/10 text-[#f2ce2e]"
          aria-hidden="true"
        >
          <Compass className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-[#f2ce2e]">
          Plan your next journey
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#61747B]">
          Search routes and dates, compare departures, and choose your seat.
        </p>
        <div className="mt-auto pt-5">
          <Link href="/search" className={buttonClasses({ className: "w-full" })}>
            Find trains
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function ErrorCard({
  message,
  needsSignIn,
  onRetry,
}: {
  message: string;
  needsSignIn: boolean;
  onRetry: () => void;
}) {
  return (
    <Card className="border-stop-red/40 bg-[#fdf3f2]">
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-signal-navy">
            Could not load your dashboard
          </p>
          <p className="mt-1 text-sm leading-6 text-muted">{message}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {needsSignIn ? (
            <Link href="/login" className={buttonClasses({ variant: "outline" })}>
              Sign in
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onRetry}
            className={buttonClasses({ variant: "outline" })}
          >
            Try again
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

export function PassengerDashboardOverview() {
  const { data: session } = authClient.useSession();
  const [bookings, setBookings] = React.useState<BookingDetail[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [reloadToken, setReloadToken] = React.useState(0);
  const [nowKey, setNowKey] = React.useState(() => getDhakaNowKey());

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowKey(getDhakaNowKey());
    }, 60_000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  React.useEffect(() => {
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
          loadError instanceof Error
            ? loadError.message
            : "Your dashboard could not be loaded.",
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
  }, [reloadToken]);

  const summary = React.useMemo(() => {
    const upcoming = bookings
      .filter((booking) => isUpcomingBooking(booking, nowKey))
      .sort((a, b) => departureKey(a).localeCompare(departureKey(b)));
    const completed = bookings.filter((booking) => isCompletedBooking(booking, nowKey));

    return {
      total: bookings.length,
      upcoming,
      completed,
      nextJourney: upcoming[0] ?? null,
    };
  }, [bookings, nowKey]);

  const recentBookings = bookings.slice(0, 3);
  const needsSignIn = error.toLowerCase().includes("sign in");
  const firstName = session?.user.name?.trim().split(/\s+/)[0] ?? "";
  const greeting = firstName ? `Welcome back, ${firstName}` : "Welcome to your dashboard";
  const summaryUnavailable = isLoading || Boolean(error);

  function retry() {
    setIsLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="max-w-2xl">
        <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">
          Passenger dashboard
        </p>
        <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
          {greeting}
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          Your journeys, bookings, and next steps in one place.
        </p>
      </header>

      <section className="mt-8" aria-label="Booking summary">
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Total bookings"
            value={summaryUnavailable ? "—" : String(summary.total)}
            detail="Every booking on your account."
            icon={Ticket}
          />
          <SummaryCard
            label="Upcoming trips"
            value={summaryUnavailable ? "—" : String(summary.upcoming.length)}
            detail="Confirmed journeys still ahead."
            icon={CalendarDays}
          />
          <SummaryCard
            label="Completed trips"
            value={summaryUnavailable ? "—" : String(summary.completed.length)}
            detail="Confirmed journeys already finished."
            icon={CheckCircle2}
          />
        </div>
      </section>

      {error ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <ErrorCard
            message={error}
            needsSignIn={needsSignIn}
            onRetry={retry}
          />
          <QuickActionCard />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <UpcomingJourneyCard
              booking={summary.nextJourney}
              isLoading={isLoading}
            />
            <RecentBookingsCard
              bookings={recentBookings}
              isLoading={isLoading}
            />
          </div>
          <QuickActionCard />
        </div>
      )}
    </div>
  );
}
