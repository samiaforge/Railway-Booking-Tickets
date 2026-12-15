"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { ArrowLeft, LockKeyhole } from "lucide-react"

import { BookingProgress } from "@/components/booking/BookingProgress"
import { TripJourneySummary } from "@/components/booking/TripJourneySummary"
import { SiteNavbar } from "@/components/site-navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  bookingLookupErrorMessage,
  getBookingById,
  isValidBookingId,
  normalizeBookingIdentifier,
  startCheckout,
} from "@/lib/api/bookings"
import { formatBdt } from "@/lib/trip-utils"
import type { BookingDetail } from "@/types/booking"

const genderLabels: Record<
  BookingDetail["passengers"][number]["gender"],
  string
> = {
  female: "Female",
  male: "Male",
  other: "Other",
}

const idTypeLabels: Record<
  NonNullable<BookingDetail["passengers"][number]["idType"]>,
  string
> = {
  nid: "NID",
  birth_registration: "Birth registration",
}

const APPROVED_SSLCOMMERZ_GATEWAY_HOSTNAMES = new Set([
  "sandbox.sslcommerz.com",
])

function getSafeSslCommerzGatewayUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }

  const raw = value.trim()
  if (!raw) {
    return null
  }

  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }

  if (url.protocol !== "https:") {
    return null
  }

  // Exact hostname allowlist only (no wildcard or suffix matching).
  if (!APPROVED_SSLCOMMERZ_GATEWAY_HOSTNAMES.has(url.hostname)) {
    return null
  }

  if (url.username || url.password || url.port) {
    return null
  }

  return url.toString()
}

function formatHoldExpiry(value: string | null) {
  if (!value) return "Not available"

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value))
}

function BookingReviewForm({
  bookingId,
  tripId,
}: {
  bookingId: string
  tripId: string
}) {
  const [booking, setBooking] = React.useState<BookingDetail | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState("")
  const [payError, setPayError] = React.useState("")
  const [isPaying, setIsPaying] = React.useState(false)

  React.useEffect(() => {
    let active = true

    void (async () => {
      try {
        const data = await getBookingById(bookingId)
        if (!active) return
        setBooking(data)
      } catch (error) {
        if (!active) return
        setLoadError(
          bookingLookupErrorMessage(error, "Booking could not be loaded.")
        )
      } finally {
        if (active) setIsLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [bookingId])

  async function handlePayNow() {
    if (!booking || isPaying) return

    setPayError("")
    setIsPaying(true)

    try {
      const session = await startCheckout(booking.bookingId)
      const gatewayUrl = getSafeSslCommerzGatewayUrl(session.gatewayUrl)

      if (!gatewayUrl) {
        setPayError(
          "Payment could not be started because the payment gateway response was invalid. Please try again."
        )
        setIsPaying(false)
        return
      }

      window.location.assign(gatewayUrl)
    } catch (error) {
      setPayError(
        error instanceof Error ? error.message : "Payment could not be started."
      )
      setIsPaying(false)
    }
  }

  const isHoldExpired = booking?.bookingStatus === "expired"
  const isPayable = booking?.bookingStatus === "pending_payment"

  if (isLoading) {
    return (
      <Card className="mt-6">
        <CardContent>
          <p className="text-sm text-muted">Loading booking details...</p>
        </CardContent>
      </Card>
    )
  }

  if (loadError || !booking) {
    return (
      <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-signal-navy">
              Could not load booking
            </p>
            <p className="mt-1 text-sm leading-6 text-muted">
              {loadError || "Booking could not be loaded."}
            </p>
          </div>
          <Link
            href={`/trips/${tripId}/seats`}
            className="inline-flex text-sm font-medium text-signal-navy underline-offset-4 hover:underline"
          >
            Choose seats again
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <TripJourneySummary trip={booking} />

        <Card>
          <CardContent className="pt-5">
            <h2 className="text-base font-semibold tracking-[-0.01em] text-signal-navy">
              Contact details
            </h2>
            <p className="mt-1 text-sm text-muted">
              Confirmation and ticket updates will be sent to these details.
            </p>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[0.66rem] text-[#61747B]">Email</dt>
                <dd className="mt-1 text-sm break-all text-signal-navy">
                  {booking.contactEmail}
                </dd>
              </div>
              <div>
                <dt className="text-[0.66rem] text-[#61747B]">Phone</dt>
                <dd className="mt-1 font-mono text-sm text-signal-navy">
                  {booking.contactPhone}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-[-0.01em] text-signal-navy">
                  Passengers
                </h2>
                <p className="mt-1 text-sm text-muted">
                  One passenger is assigned to each seat.
                </p>
              </div>
              <span className="rounded-sm bg-[#EEF2F1] px-2 py-1 font-mono text-[0.72rem] text-signal-navy">
                {booking.passengers.length} passenger
                {booking.passengers.length === 1 ? "" : "s"}
              </span>
            </div>

            <ul className="mt-4 space-y-3">
              {booking.passengers.map((passenger) => (
                <li
                  key={passenger.seatNumber}
                  className="flex flex-wrap items-start justify-between gap-3 border-t border-track-mist pt-3 first:border-t-0 first:pt-0"
                >
                  <div>
                    <p className="text-sm font-medium text-signal-navy">
                      {passenger.name}
                    </p>
                    <p className="mt-1 text-sm text-[#61747B]">
                      {passenger.age} years · {genderLabels[passenger.gender]}
                      {passenger.idType && passenger.idLast4 ? (
                        <>
                          {" "}
                          · {idTypeLabels[passenger.idType]} ending{" "}
                          {passenger.idLast4}
                        </>
                      ) : null}
                    </p>
                  </div>
                  <span className="rounded-sm bg-[#EEF2F1] px-2 py-1 font-mono text-[0.72rem] text-signal-navy">
                    Seat {passenger.seatNumber}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardContent className="pt-5">
            <p className="font-mono text-[0.66rem] tracking-[0.07em] text-[#61747B] uppercase">
              Payment summary
            </p>
            <h2 className="mt-1 text-base font-semibold tracking-[-0.01em] text-signal-navy">
              Amount due
            </h2>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#61747B]">Seats</span>
                <span className="text-right font-mono text-signal-navy">
                  {booking.seatNumbers.join(", ")}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#61747B]">Fare per seat</span>
                <span className="font-mono text-signal-navy">
                  {formatBdt(booking.fare.amountMinor)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#61747B]">Passengers</span>
                <span className="font-mono text-signal-navy">
                  {booking.passengers.length}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 border-t border-track-mist pt-3">
                <span className="font-medium text-signal-navy">Total</span>
                <span className="font-mono font-medium text-signal-navy">
                  {formatBdt(booking.totalFareMinor)}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-sm bg-[#F4F6F3] px-3 py-2">
              <p className="text-[0.72rem] leading-5 text-[#61747B]">
                Seats are held until{" "}
                <span className="font-mono text-signal-navy">
                  {formatHoldExpiry(booking.expiresAt)}
                </span>
                .
              </p>
            </div>

            {isHoldExpired ? (
              <div className="mt-4 rounded-sm border border-stop-red/40 bg-[#fdf3f2] px-3 py-2 text-[0.78rem] leading-5 text-signal-navy">
                This hold has expired and the seats are no longer reserved.
                Choose seats again to continue.
              </div>
            ) : !isPayable ? (
              <div className="mt-4 rounded-sm border border-track-mist bg-[#f4f6f3] px-3 py-2 text-[0.78rem] leading-5 text-signal-navy">
                This booking is no longer awaiting payment.
              </div>
            ) : null}

            {payError ? (
              <div className="mt-4 rounded-sm border border-stop-red/40 bg-[#fdf3f2] px-3 py-2 text-[0.78rem] leading-5 text-signal-navy">
                {payError}
              </div>
            ) : null}

            <Button
              className="mt-4 w-full"
              onClick={() => void handlePayNow()}
              disabled={!isPayable || isPaying}
            >
              <LockKeyhole className="h-4 w-4" />
              <p>{isPaying ? "Starting payment..." : "Pay Now"}</p>
            </Button>

            <p className="mt-3 text-[0.72rem] leading-5 text-[#61747B]">
              You will continue to the SSLCommerz sandbox page to complete
              payment. The booking is confirmed only after the server validates
              the payment.
            </p>

            <p className="mt-3 font-mono text-[0.64rem] break-all text-[#8a9a9f]">
              Booking ID: {booking.bookingId}
            </p>
          </CardContent>
        </Card>

        <p className="flex items-start gap-2 px-1 text-[0.72rem] leading-5 text-[#61747B]">
          <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Card details are entered only on the hosted payment page and are never
          stored by this application.
        </p>
      </div>
    </div>
  )
}

function TripPaymentContent() {
  const params = useParams<{ tripId: string }>()
  const searchParams = useSearchParams()
  const tripId = params.tripId
  const rawBookingId = normalizeBookingIdentifier(searchParams.get("bookingId"))
  const bookingId = isValidBookingId(rawBookingId) ? rawBookingId : ""

  let content: React.ReactNode

  if (!bookingId) {
    content = (
      <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-signal-navy">
              No booking selected
            </p>
            <p className="mt-1 text-sm leading-6 text-muted">
              Start from seat selection and complete the passenger details to
              review a booking.
            </p>
          </div>
          <Link
            href={`/trips/${tripId}/seats`}
            className="inline-flex text-sm font-medium text-signal-navy underline-offset-4 hover:underline"
          >
            Choose seats
          </Link>
        </CardContent>
      </Card>
    )
  } else {
    content = <BookingReviewForm bookingId={bookingId} tripId={tripId} />
  }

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
              Review and pay
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Check your journey, passengers, and total before continuing to
              secure payment.
            </p>
          </div>
        </div>

        {content}
      </main>
    </div>
  )
}

export default function TripPaymentPage() {
  return (
    <React.Suspense fallback={<div className="min-h-svh bg-[#F4F6F3]" />}>
      <TripPaymentContent />
    </React.Suspense>
  )
}
