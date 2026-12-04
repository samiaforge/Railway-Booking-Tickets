import Link from "next/link";
import { ArrowRight } from "lucide-react";

import {
  formatBdt,
  formatDuration,
  formatJourneyDate,
} from "@/lib/trip-utils";
import type { Trip, TripStation } from "@/types/trip";

function getSeatBadge(availableSeats: number) {
  if (availableSeats <= 0) {
    return {
      label: "Sold out",
      className: "border-stop-red/30 bg-stop-red/6 text-stop-red",
    };
  }

  if (availableSeats <= 10) {
    return {
      label: "Filling fast",
      className: "border-[#E6A23C]/45 bg-[#E6A23C]/10 text-[#815700]",
    };
  }

  return null;
}

function StationTime({
  time,
  station,
  align,
  dayOffset,
  className,
}: {
  time: string;
  station: TripStation;
  align: "left" | "right";
  dayOffset?: number;
  className?: string;
}) {
  return (
    <div
      className={[
        "min-w-0",
        align === "right" ? "text-right" : "text-left",
        className ?? "",
      ].join(" ")}
    >
      <p className="font-mono text-[1.35rem] font-medium leading-none tracking-[-0.02em] text-signal-navy sm:text-[1.65rem]">
        {time}
        {dayOffset ? (
          <span className="ml-1 align-super font-sans text-[0.58rem] font-normal text-[#61747B]">
            +{dayOffset} {dayOffset === 1 ? "day" : "days"}
          </span>
        ) : null}
      </p>
      <p className="mt-2 text-[0.82rem] font-medium leading-5 text-signal-navy">
        {station.name}
      </p>
      <p
        className={[
          "mt-0.5 font-mono text-[0.64rem] tracking-[0.06em] text-[#61747B]",
          station.code ? "" : "invisible",
        ].join(" ")}
      >
        {station.code || "---"}
      </p>
    </div>
  );
}

function JourneyLine({
  durationMinutes,
  className,
}: {
  durationMinutes: number;
  className?: string;
}) {
  return (
    <div className={["min-w-0", className ?? ""].join(" ")}>
      <p className="text-center font-mono text-[0.68rem] text-[#61747B]">
        {formatDuration(durationMinutes)}
      </p>
      <div className="mt-2 flex items-center" aria-hidden="true">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-signal-navy bg-white" />
        <span className="h-px flex-1 bg-track-mist" />
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-signal-navy" />
      </div>
      <p className="mt-2 text-center text-[0.64rem] text-[#61747B]">Direct journey</p>
    </div>
  );
}

export function TrainCard({ trip }: { trip: Trip }) {
  const soldOut = trip.availableSeats <= 0;
  const seatBadge = getSeatBadge(trip.availableSeats);

  return (
    <article className="border border-track-mist bg-white">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pb-3 pt-4">
        <div className="min-w-0">
          <p className="font-mono text-[0.66rem] tracking-[0.07em] text-[#61747B]">
            Train {trip.trainNumber}
          </p>
          <h3 className="mt-1 truncate text-[1.02rem] font-semibold tracking-[-0.01em] text-signal-navy">
            {trip.trainName}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {seatBadge ? (
            <span
              className={[
                "rounded-sm border px-2 py-0.5 text-[0.64rem] font-medium",
                seatBadge.className,
              ].join(" ")}
            >
              {seatBadge.label}
            </span>
          ) : null}
          <span className="font-mono text-[0.64rem] text-[#61747B]">
            {formatJourneyDate(trip.journeyDate)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-track-mist px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)] sm:items-center sm:gap-5">
        <StationTime time={trip.departureTime} station={trip.origin} align="left" className="order-1" />

        <JourneyLine
          durationMinutes={trip.durationMinutes}
          className="order-3 col-span-2 sm:order-2 sm:col-span-1"
        />

        <StationTime
          time={trip.arrivalTime}
          station={trip.destination}
          align="right"
          dayOffset={trip.arrivalDayOffset}
          className="order-2 sm:order-3"
        />
      </div>

      <div className="flex flex-col gap-4 border-t border-track-mist bg-[#FBFCFA] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-end gap-6">
          <div>
            <p className="text-[0.66rem] text-[#61747B]">Fare per seat</p>
            <p className="mt-1 font-mono text-lg font-medium text-signal-navy">
              {formatBdt(trip.fare.amountMinor)}
            </p>
          </div>
          <div>
            <p className="text-[0.66rem] text-[#61747B]">Available seats</p>
            <p
              className={[
                "mt-1 font-mono text-lg font-medium",
                soldOut ? "text-stop-red" : "text-[#287A67]",
              ].join(" ")}
            >
              {trip.availableSeats}
              <span className="ml-1 font-sans text-[0.66rem] font-normal text-[#61747B]">
                of {trip.totalSeats}
              </span>
            </p>
          </div>
        </div>

        {soldOut ? (
          <span className="inline-flex h-10 items-center justify-center rounded-sm border border-track-mist bg-[#F4F6F3] px-5 text-sm font-medium text-[#61747B]">
            Sold out
          </span>
        ) : (
          <Link
            href={`/trips/${trip.tripId}/seats`}
            className="group inline-flex h-10 items-center justify-center gap-2 rounded-sm border border-[#F2CE2E] bg-[#F2CE2E] px-5 text-sm font-medium text-signal-navy transition-colors hover:border-[#d4922e] hover:bg-[#d4922e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal-navy/25"
          >
            Select Seats
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        )}
      </div>
    </article>
  );
}
