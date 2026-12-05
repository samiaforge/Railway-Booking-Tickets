"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { BookingProgress } from "@/components/booking/BookingProgress";
import { BookingSummary } from "@/components/booking/BookingSummary";
import { TripJourneySummary } from "@/components/booking/TripJourneySummary";
import { SeatLegend } from "@/components/booking/seats/SeatLegend";
import { SeatMap } from "@/components/booking/seats/SeatMap";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SiteNavbar } from "@/components/site-navbar";
import { getTripById, getTripSeats } from "@/lib/api/trips";
import type { TripSeat, TripSeatsResponse } from "@/types/seat";
import type { Trip } from "@/types/trip";

type SeatSelectionData = {
  trip: Trip;
  seats: TripSeatsResponse;
};

export default function TripSeatsPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;

  const [trip, setTrip] = React.useState<Trip | null>(null);
  const [seats, setSeats] = React.useState<TripSeat[]>([]);
  const [selectedSeatNumbers, setSelectedSeatNumbers] = React.useState<number[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState("");

  const fetchSeats = React.useCallback(async (): Promise<SeatSelectionData> => {
    const [tripData, seatsData] = await Promise.all([
      getTripById(tripId),
      getTripSeats(tripId),
    ]);

    return { trip: tripData, seats: seatsData };
  }, [tripId]);

  React.useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const data = await fetchSeats();
        if (!active) return;

        setTrip(data.trip);
        setSeats(data.seats.seats);
        setSelectedSeatNumbers((current) =>
          current.filter((seatNumber) =>
            data.seats.seats.some(
              (seat) => seat.seatNumber === seatNumber && seat.status === "available",
            ),
          ),
        );
      } catch (error) {
        if (!active) return;

        setTrip(null);
        setSeats([]);
        setErrorMessage(
          error instanceof Error ? error.message : "Seat selection could not be loaded.",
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
  }, [fetchSeats]);

  async function handleRetry() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const data = await fetchSeats();
      setTrip(data.trip);
      setSeats(data.seats.seats);
      setSelectedSeatNumbers((current) =>
        current.filter((seatNumber) =>
          data.seats.seats.some(
            (seat) => seat.seatNumber === seatNumber && seat.status === "available",
          ),
        ),
      );
    } catch (error) {
      setTrip(null);
      setSeats([]);
      setErrorMessage(
        error instanceof Error ? error.message : "Seat selection could not be loaded.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function toggleSeat(seatNumber: number) {
    setSelectedSeatNumbers((current) => {
      if (current.includes(seatNumber)) {
        return current.filter((value) => value !== seatNumber);
      }

      return [...current, seatNumber].sort((a, b) => a - b);
    });
  }

  function handleContinue() {
    if (selectedSeatNumbers.length === 0) return;
    const seatsParam = selectedSeatNumbers.join(",");
    router.push(`/trips/${tripId}/passengers?seats=${encodeURIComponent(seatsParam)}`);
  }

  let content: React.ReactNode;

  if (isLoading) {
    content = (
      <Card className="mt-6">
        <CardContent>
          <p className="text-sm text-muted">Loading seats...</p>
        </CardContent>
      </Card>
    );
  } else if (errorMessage || !trip) {
    content = (
      <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-signal-navy">Could not load seats</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              {errorMessage || "Seat selection could not be loaded."}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void handleRetry()}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  } else {
    content = (
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <TripJourneySummary trip={trip} />

          <Card>
            <CardContent className="pt-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.01em] text-signal-navy">
                    Choose seats
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Select available seats for this trip. Held and booked seats cannot be selected.
                  </p>
                </div>
                <p className="font-mono text-[0.72rem] text-[#61747B]">
                  {trip.availableSeats} of {trip.totalSeats} available
                </p>
              </div>

              <div className="mt-4">
                <SeatLegend />
              </div>

              <div className="mt-5">
                <SeatMap
                  seats={seats}
                  selectedSeatNumbers={selectedSeatNumbers}
                  onToggle={toggleSeat}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <BookingSummary
            fareAmountMinor={trip.fare.amountMinor}
            selectedSeatNumbers={selectedSeatNumbers}
            onContinue={handleContinue}
          />
        </div>
      </div>
    );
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
          <BookingProgress current="seats" />
          <div>
            <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
              Seat selection
            </p>
            <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
              Choose your seats
            </h1>
          </div>
        </div>

        {content}
      </main>
    </div>
  );
}
