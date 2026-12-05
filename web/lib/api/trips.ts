import type { TripSeatsResponse } from "@/types/seat";
import type { Trip } from "@/types/trip";

type ApiErrorBody = {
  error?: {
    message?: string;
  };
};

type TripsResponse = ApiErrorBody & {
  data?: Trip[];
};

type TripResponse = ApiErrorBody & {
  data?: Trip;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function readErrorMessage(response: Response, fallback: string) {
  try {
    const body = (await response.json()) as ApiErrorBody;
    return body.error?.message || fallback;
  } catch {
    return fallback;
  }
}

export async function getUpcomingTrips(): Promise<Trip[]> {
  const response = await fetch(`${API_URL}/api/v1/trips`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Trips could not be loaded."));
  }

  const body = (await response.json()) as TripsResponse;

  return body.data ?? [];
}

export async function getTripById(tripId: string): Promise<Trip> {
  const response = await fetch(`${API_URL}/api/v1/trips/${encodeURIComponent(tripId)}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Trip could not be loaded."));
  }

  const body = (await response.json()) as TripResponse;

  if (!body.data) {
    throw new Error("Trip could not be loaded.");
  }

  return body.data;
}

export async function getTripSeats(tripId: string): Promise<TripSeatsResponse> {
  const response = await fetch(
    `${API_URL}/api/v1/trips/${encodeURIComponent(tripId)}/seats`,
    {
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Seat map could not be loaded."));
  }

  return (await response.json()) as TripSeatsResponse;
}
