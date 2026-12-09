import type {
  BookingDetail,
  CheckoutSessionResponse,
  HoldRequest,
  HoldResponse,
} from "@/types/booking";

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

export async function getBookingById(bookingId: string): Promise<BookingDetail> {
  const headers = await getAuthHeaders();
  const response = await fetch(
    `${API_URL}/api/v1/bookings/${encodeURIComponent(bookingId)}`,
    {
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Booking could not be loaded."));
  }

  return (await response.json()) as BookingDetail;
}

export async function getMyBookings(): Promise<BookingDetail[]> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/api/v1/bookings`, {
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Bookings could not be loaded."));
  }

  const data = (await response.json()) as { bookings?: BookingDetail[] };
  return data.bookings ?? [];
}

export async function startCheckout(bookingId: string): Promise<CheckoutSessionResponse> {
  const headers = await getAuthHeaders();
  const response = await fetch(
    `${API_URL}/api/v1/payments/init?bookingId=${encodeURIComponent(bookingId)}`,
    {
      method: "GET",
      headers,
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Payment could not be started."));
  }

  const data = (await response.json()) as { url?: string; gatewayUrl?: string };
  const gatewayUrl = data.gatewayUrl ?? data.url;

  if (!gatewayUrl) {
    throw new Error("Payment could not be started.");
  }

  return { gatewayUrl };
}
