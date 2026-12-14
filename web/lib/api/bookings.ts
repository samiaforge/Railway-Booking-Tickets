import type {
  BookingDetail,
  CheckoutSessionResponse,
  HoldRequest,
  HoldResponse,
} from "@/types/booking";

export type BookingPagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
};

export type BookingsPageResult = {
  bookings: BookingDetail[];
  pagination: BookingPagination;
};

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

function normalizePagination(value: unknown): BookingPagination | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const p = value as Record<string, unknown>;
  const { page, pageSize, totalItems, totalPages, hasNext } = p;

  if (
    typeof page !== "number" ||
    !Number.isInteger(page) ||
    typeof pageSize !== "number" ||
    !Number.isInteger(pageSize) ||
    typeof totalItems !== "number" ||
    !Number.isInteger(totalItems) ||
    typeof totalPages !== "number" ||
    !Number.isInteger(totalPages) ||
    typeof hasNext !== "boolean"
  ) {
    return null;
  }

  return { page, pageSize, totalItems, totalPages, hasNext };
}

export async function getBookingsPage(
  page: number,
  pageSize: number,
): Promise<BookingsPageResult> {
  const headers = await getAuthHeaders();
  const response = await fetch(
    `${API_URL}/api/v1/bookings?page=${encodeURIComponent(String(page))}&pageSize=${encodeURIComponent(String(pageSize))}`,
    {
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Bookings could not be loaded."));
  }

  const data = (await response.json()) as {
    bookings?: BookingDetail[];
    pagination?: unknown;
  };

  const bookings = Array.isArray(data.bookings) ? data.bookings : [];
  const pagination = normalizePagination(data.pagination) ?? {
    page,
    pageSize,
    totalItems: bookings.length,
    totalPages: 1,
    hasNext: false,
  };

  return { bookings, pagination };
}

export async function getMyBookings(): Promise<BookingDetail[]> {
  const result = await getBookingsPage(1, 50);
  return result.bookings;
}

export async function startCheckout(bookingId: string): Promise<CheckoutSessionResponse> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/api/v1/payments/checkout-session`, {
    method: "POST",
    headers,
    body: JSON.stringify({ bookingId }),
  });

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
