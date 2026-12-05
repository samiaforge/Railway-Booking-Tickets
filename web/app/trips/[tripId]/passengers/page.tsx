"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BookingProgress } from "@/components/booking/BookingProgress";
import { TripJourneySummary } from "@/components/booking/TripJourneySummary";
import { SiteNavbar } from "@/components/site-navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createHold } from "@/lib/api/bookings";
import { getTripById } from "@/lib/api/trips";
import { formatBdt } from "@/lib/trip-utils";
import type { HoldPassenger, HoldResponse, PassengerGender, PassengerIdType } from "@/types/booking";
import type { Trip } from "@/types/trip";

type PassengerForm = {
  seatNumber: number;
  name: string;
  age: string;
  gender: PassengerGender | "";
  idType: "" | PassengerIdType;
  idLast4: string;
};

function parseSeatNumbers(value: string | null): number[] {
  if (!value) return [];
  const nums = value
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 100);
  return Array.from(new Set(nums)).sort((a, b) => a - b);
}

function makePassenger(seatNumber: number): PassengerForm {
  return {
    seatNumber,
    name: "",
    age: "",
    gender: "",
    idType: "",
    idLast4: "",
  };
}

function TripPassengersForm({
  tripId,
  seatNumbers,
}: {
  tripId: string;
  seatNumbers: number[];
}) {
  const [trip, setTrip] = React.useState<Trip | null>(null);
  const [isLoadingTrip, setIsLoadingTrip] = React.useState(true);
  const [tripError, setTripError] = React.useState("");

  const [contactEmail, setContactEmail] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [passengers, setPassengers] = React.useState<PassengerForm[]>(() =>
    seatNumbers.map(makePassenger),
  );

  const [submitError, setSubmitError] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [hold, setHold] = React.useState<HoldResponse | null>(null);

  React.useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const data = await getTripById(tripId);
        if (!active) return;
        setTrip(data);
      } catch (error) {
        if (!active) return;
        setTripError(error instanceof Error ? error.message : "Trip could not be loaded.");
      } finally {
        if (active) setIsLoadingTrip(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tripId]);

  function updatePassenger(seatNumber: number, patch: Partial<PassengerForm>) {
    setPassengers((current) =>
      current.map((p) => (p.seatNumber === seatNumber ? { ...p, ...patch } : p)),
    );
  }

  function validate(): string | null {
    if (seatNumbers.length === 0) return "No seats selected. Please go back and choose seats.";
    if (!contactEmail.trim()) return "Contact email is required.";
    if (!contactPhone.trim()) return "Contact phone is required.";

    for (const p of passengers) {
      if (!p.name.trim()) return `Passenger name is required for seat ${p.seatNumber}.`;
      const age = Number(p.age);
      if (!Number.isInteger(age) || age < 1 || age > 120) {
        return `Enter a valid age (1-120) for seat ${p.seatNumber}.`;
      }
      if (!p.gender) return `Select gender for seat ${p.seatNumber}.`;
      if (p.idType && !/^\d{4}$/.test(p.idLast4.trim())) {
        return `ID last 4 digits must be exactly 4 digits for seat ${p.seatNumber} (or leave ID type empty).`;
      }
      if (!p.idType && p.idLast4.trim()) {
        return `Select an ID type for seat ${p.seatNumber} or clear the last 4 digits.`;
      }
    }
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    const validationError = validate();
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    const payloadPassengers: HoldPassenger[] = passengers.map((p) => ({
      seatNumber: p.seatNumber,
      name: p.name.trim(),
      age: Number(p.age),
      gender: p.gender as PassengerGender,
      idType: p.idType === "" ? null : p.idType,
      idLast4: p.idLast4.trim() ? p.idLast4.trim() : null,
    }));

    setIsSubmitting(true);
    try {
      const result = await createHold({
        tripId,
        seatNumbers,
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        passengers: payloadPassengers,
      });
      setHold(result);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not hold seats.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const totalFareMinor = trip ? trip.fare.amountMinor * seatNumbers.length : 0;

  return (
    <div className="min-h-svh bg-[#F4F6F3] text-signal-navy">
      <SiteNavbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href={`/trips/${tripId}/seats`}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-signal-navy"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to seats
        </Link>

        <div className="mt-5 space-y-4">
          <BookingProgress current="passengers" />
          <div>
            <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
              Passenger details
            </p>
            <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
              Passenger information
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Enter booking contact details and one passenger for each selected seat.
            </p>
          </div>
        </div>

        {seatNumbers.length === 0 ? (
          <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]">
            <CardContent>
              <p className="text-sm font-medium text-signal-navy">No seats selected</p>
              <p className="mt-1 text-sm text-muted">Go back and select seats before continuing.</p>
            </CardContent>
          </Card>
        ) : isLoadingTrip ? (
          <Card className="mt-6">
            <CardContent>
              <p className="text-sm text-muted">Loading trip details...</p>
            </CardContent>
          </Card>
        ) : tripError || !trip ? (
          <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]">
            <CardContent>
              <p className="text-sm font-medium text-signal-navy">Could not load trip</p>
              <p className="mt-1 text-sm text-muted">{tripError || "Trip could not be loaded."}</p>
            </CardContent>
          </Card>
        ) : hold ? (
          <Card className="mt-6 border-[#2D6A4F]/30 bg-[#f2f8f5]">
            <CardContent className="pt-5">
              <h2 className="text-base font-semibold text-signal-navy">Seats held</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Your hold was created. Payment step will be connected next.
              </p>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[#61747B]">Booking ID</dt>
                  <dd className="font-mono text-signal-navy">{hold.bookingId}</dd>
                </div>
                <div>
                  <dt className="text-[#61747B]">Hold expires</dt>
                  <dd className="font-mono text-signal-navy">{new Date(hold.expiresAt).toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-[#61747B]">Seats</dt>
                  <dd className="font-mono text-signal-navy">{hold.seatNumbers.join(", ")}</dd>
                </div>
                <div>
                  <dt className="text-[#61747B]">Total</dt>
                  <dd className="font-mono text-signal-navy">{formatBdt(hold.fareBdt * hold.seatNumbers.length)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <form onSubmit={handleSubmit} className="space-y-6">
              <TripJourneySummary trip={trip} />

              <Card>
                <CardContent className="pt-5 space-y-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-[-0.01em] text-signal-navy">
                      Contact details
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Booking confirmation and notifications will use these details.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="contactEmail">Email</Label>
                      <Input
                        id="contactEmail"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="contactPhone">Phone number</Label>
                      <Input
                        id="contactPhone"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+8801XXXXXXXXX"
                        required
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {passengers.map((p, index) => (
                <Card key={p.seatNumber}>
                  <CardContent className="pt-5 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold tracking-[-0.01em] text-signal-navy">
                          Passenger {index + 1}
                        </h2>
                        <p className="mt-1 text-sm text-muted">Assigned to seat {p.seatNumber}</p>
                      </div>
                      <span className="rounded-sm bg-[#EEF2F1] px-2 py-1 font-mono text-[0.72rem] text-signal-navy">
                        Seat {p.seatNumber}
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor={`name-${p.seatNumber}`}>Full name</Label>
                        <Input
                          id={`name-${p.seatNumber}`}
                          value={p.name}
                          onChange={(e) => updatePassenger(p.seatNumber, { name: e.target.value })}
                          placeholder="Passenger full name"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`age-${p.seatNumber}`}>Age</Label>
                        <Input
                          id={`age-${p.seatNumber}`}
                          type="number"
                          min={1}
                          max={120}
                          value={p.age}
                          onChange={(e) => updatePassenger(p.seatNumber, { age: e.target.value })}
                          placeholder="Age"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`gender-${p.seatNumber}`}>Gender</Label>
                        <select
                          id={`gender-${p.seatNumber}`}
                          value={p.gender}
                          onChange={(e) =>
                            updatePassenger(p.seatNumber, {
                              gender: e.target.value as PassengerForm["gender"],
                            })
                          }
                          required
                          className="flex h-9 w-full rounded-md border border-track-mist bg-white px-3 py-1 text-sm text-signal-navy shadow-xs outline-none focus-visible:border-signal-navy/40 focus-visible:ring-[3px] focus-visible:ring-signal-navy/10"
                        >
                          <option value="">Select gender</option>
                          <option value="female">Female</option>
                          <option value="male">Male</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`idType-${p.seatNumber}`}>ID type (optional)</Label>
                        <select
                          id={`idType-${p.seatNumber}`}
                          value={p.idType}
                          onChange={(e) =>
                            updatePassenger(p.seatNumber, {
                              idType: e.target.value as PassengerForm["idType"],
                              ...(e.target.value === "" ? { idLast4: "" } : {}),
                            })
                          }
                          className="flex h-9 w-full rounded-md border border-track-mist bg-white px-3 py-1 text-sm text-signal-navy shadow-xs outline-none focus-visible:border-signal-navy/40 focus-visible:ring-[3px] focus-visible:ring-signal-navy/10"
                        >
                          <option value="">No ID</option>
                          <option value="nid">NID</option>
                          <option value="birth_registration">Birth registration</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`idLast4-${p.seatNumber}`}>ID last 4 digits (optional)</Label>
                        <Input
                          id={`idLast4-${p.seatNumber}`}
                          value={p.idLast4}
                          onChange={(e) =>
                            updatePassenger(p.seatNumber, {
                              idLast4: e.target.value.replace(/\D/g, "").slice(0, 4),
                            })
                          }
                          placeholder="1234"
                          inputMode="numeric"
                          maxLength={4}
                          disabled={!p.idType}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {submitError ? (
                <div className="rounded-md border border-stop-red/40 bg-[#fdf3f2] px-4 py-3 text-sm text-signal-navy">
                  {submitError}
                </div>
              ) : null}

              <div className="flex justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Holding seats..." : "Continue to payment"}
                </Button>
              </div>
            </form>

            <div>
              <Card>
                <CardContent className="pt-5">
                  <h2 className="text-base font-semibold tracking-[-0.01em] text-signal-navy">
                    Booking summary
                  </h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-[#61747B]">Selected seats</span>
                      <span className="text-right font-mono text-signal-navy">
                        {seatNumbers.join(", ")}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-[#61747B]">Passengers</span>
                      <span className="font-mono text-signal-navy">{seatNumbers.length}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-[#61747B]">Fare per seat</span>
                      <span className="font-mono text-signal-navy">{formatBdt(trip.fare.amountMinor)}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-t border-track-mist pt-3">
                      <span className="font-medium text-signal-navy">Total</span>
                      <span className="font-mono font-medium text-signal-navy">{formatBdt(totalFareMinor)}</span>
                    </div>
                  </div>
                  <p className="mt-3 text-[0.72rem] leading-5 text-[#61747B]">
                    One passenger is assigned to each selected seat.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function TripPassengersContent() {
  const params = useParams<{ tripId: string }>();
  const searchParams = useSearchParams();
  const tripId = params.tripId;
  const seatNumbers = React.useMemo(
    () => parseSeatNumbers(searchParams.get("seats")),
    [searchParams],
  );

  return <TripPassengersForm key={seatNumbers.join(",")} tripId={tripId} seatNumbers={seatNumbers} />;
}

export default function TripPassengersPage() {
  return (
    <React.Suspense fallback={<div className="min-h-svh bg-[#F4F6F3]" />}>
      <TripPassengersContent />
    </React.Suspense>
  );
}
