import type { Trip } from "@/types/trip";

type TripsResponse = {
  data?: Trip[];
  error?: {
    message?: string;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function getUpcomingTrips(): Promise<Trip[]> {
  const response = await fetch(`${API_URL}/api/v1/trips`, {
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Trips could not be loaded.";

    try {
      const body = (await response.json()) as TripsResponse;
      message = body.error?.message || message;
    } catch {
      // Keep the fallback message when the response is not JSON.
    }

    throw new Error(message);
  }

  const body = (await response.json()) as TripsResponse;

  return body.data ?? [];
}
