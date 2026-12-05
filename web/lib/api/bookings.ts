import type { HoldRequest, HoldResponse } from "@/types/booking";

type ApiErrorBody = {
  error?: {
    message?: string;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function getJwtToken() {
  const response = await fetch(`${API_URL}/api/auth/token`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as { token?: string };
  return data.token ?? null;
}

async function getAuthHeaders() {
  const token = await getJwtToken();

  if (!token) {
    throw new Error("Please sign in to continue.");
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

async function readErrorMessage(response: Response, fallback: string) {
  try {
    const body = (await response.json()) as ApiErrorBody;
    return body.error?.message || fallback;
  } catch {
    return fallback;
  }
}

export async function createHold(input: HoldRequest): Promise<HoldResponse> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/api/v1/bookings/hold`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Seats could not be held."));
  }

  return (await response.json()) as HoldResponse;
}
