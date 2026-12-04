import type { DepartureWindow, Trip, TripSort } from "@/types/trip";

export const DEPARTURE_WINDOWS: Array<{
  id: DepartureWindow;
  label: string;
  range: string;
}> = [
  { id: "early", label: "Early", range: "00:00 – 05:59" },
  { id: "morning", label: "Morning", range: "06:00 – 11:59" },
  { id: "afternoon", label: "Afternoon", range: "12:00 – 17:59" },
  { id: "night", label: "Night", range: "18:00 – 23:59" },
];

export function getDepartureWindow(departureTime: string): DepartureWindow {
  const hour = Number(departureTime.slice(0, 2));

  if (hour < 6) {
    return "early";
  }

  if (hour < 12) {
    return "morning";
  }

  if (hour < 18) {
    return "afternoon";
  }

  return "night";
}

export function formatBdt(amountMinor: number) {
  const amount = amountMinor / 100;
  const hasFraction = !Number.isInteger(amount);

  return `BDT ${amount.toLocaleString("en-US", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  })}`;
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) {
    return `${remainingMinutes}m`;
  }

  if (remainingMinutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${remainingMinutes}m`;
}

export function formatJourneyDate(journeyDate: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${journeyDate}T00:00:00Z`));
}

export function formatCheckedTime(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function byDeparture(a: Trip, b: Trip) {
  const dateOrder = a.journeyDate.localeCompare(b.journeyDate);

  if (dateOrder !== 0) {
    return dateOrder;
  }

  return a.departureTime.localeCompare(b.departureTime);
}

export function sortTrips(trips: Trip[], sort: TripSort) {
  const sorted = [...trips];

  sorted.sort((a, b) => {
    switch (sort) {
      case "fare":
        return a.fare.amountMinor - b.fare.amountMinor || byDeparture(a, b);
      case "duration":
        return a.durationMinutes - b.durationMinutes || byDeparture(a, b);
      case "seats":
        return b.availableSeats - a.availableSeats || byDeparture(a, b);
      default:
        return byDeparture(a, b);
    }
  });

  return sorted;
}
