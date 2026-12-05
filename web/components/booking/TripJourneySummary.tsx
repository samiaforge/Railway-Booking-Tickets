import { Card, CardContent } from "@/components/ui/card";
import { formatBdt, formatDuration, formatJourneyDate } from "@/lib/trip-utils";
import type { Trip } from "@/types/trip";

type TripJourneySummaryProps = {
  trip: Pick<
    Trip,
    | "trainNumber"
    | "trainName"
    | "origin"
    | "destination"
    | "journeyDate"
    | "departureTime"
    | "arrivalTime"
    | "arrivalDayOffset"
    | "durationMinutes"
    | "fare"
  >;
};

export function TripJourneySummary({ trip }: TripJourneySummaryProps) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="font-mono text-[0.66rem] tracking-[0.07em] text-[#61747B]">
          Train {trip.trainNumber}
        </p>
        <h2 className="mt-1 text-[1.2rem] font-semibold tracking-[-0.02em] text-signal-navy">
          {trip.trainName}
        </h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-[0.66rem] text-[#61747B]">Route</dt>
            <dd className="mt-1 text-sm font-medium text-signal-navy">
              {trip.origin.name} to {trip.destination.name}
            </dd>
          </div>

          <div>
            <dt className="text-[0.66rem] text-[#61747B]">Journey date</dt>
            <dd className="mt-1 font-mono text-sm text-signal-navy">
              {formatJourneyDate(trip.journeyDate)}
            </dd>
          </div>

          <div>
            <dt className="text-[0.66rem] text-[#61747B]">Departure / arrival</dt>
            <dd className="mt-1 font-mono text-sm text-signal-navy">
              {trip.departureTime} - {trip.arrivalTime}
              {trip.arrivalDayOffset > 0 ? ` (+${trip.arrivalDayOffset} day)` : ""}
            </dd>
          </div>

          <div>
            <dt className="text-[0.66rem] text-[#61747B]">Duration / fare</dt>
            <dd className="mt-1 text-sm text-signal-navy">
              <span className="font-mono">{formatDuration(trip.durationMinutes)}</span>
              <span className="mx-2 text-track-mist">|</span>
              <span className="font-mono">{formatBdt(trip.fare.amountMinor)}</span>
              <span className="text-[#61747B]"> per seat</span>
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
