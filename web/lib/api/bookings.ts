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
    code?: string;
    message?: string;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const BOOKING_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const BOOKING_REFERENCE_PATTERN = /^RWL[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const BOOKING_LOOKUP_STATUS_MESSAGES: Record<number, string> = {
  401: "Please sign in to view this booking.",
  403: "You do not have permission to view this booking.",
  404: "Booking not found.",
};

export class BookingLookupError extends Error {
  status: number;
  code: string;
  backendMessage: string;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    backendMessage?: string;
  }) {
    super(params.message);
    this.name = "BookingLookupError";
    this.status = params.status;
    this.code = params.code;
    this.backendMessage = params.backendMessage ?? params.message;
  }
}

export function normalizeBookingIdentifier(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidBookingId(value: string | null | undefined) {
  return BOOKING_ID_PATTERN.test(normalizeBookingIdentifier(value));
}

export function isValidBookingReference(value: string | null | undefined) {
  return BOOKING_REFERENCE_PATTERN.test(normalizeBookingIdentifier(value));
}

export function isValidBookingLookupIdentifier(
  value: string | null | undefined,
) {
  return isValidBookingId(value) || isValidBookingReference(value);
}

export function bookingLookupErrorMessage(
  error: unknown,
  fallback = "Booking could not be loaded.",
) {
  if (!(error instanceof BookingLookupError)) {
    return error instanceof Error ? error.message : fallback;
  }

  return BOOKING_LOOKUP_STATUS_MESSAGES[error.status] ?? error.message;
}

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

async function readApiError(
  response: Response,
  fallback: string,
): Promise<{ message: string; code: string }> {
  try {
    const body = (await response.json()) as ApiErrorBody;
    return {
      message: body.error?.message || fallback,
      code: body.error?.code || "",
    };
  } catch {
    return { message: fallback, code: "" };
  }
}

async function readErrorMessage(response: Response, fallback: string) {
  const { message } = await readApiError(response, fallback);
  return message;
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
  const normalizedBookingId = normalizeBookingIdentifier(bookingId);

  if (!isValidBookingLookupIdentifier(normalizedBookingId)) {
    throw new BookingLookupError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "This booking identifier is invalid.",
    });
  }

  const headers = await getAuthHeaders();
  const response = await fetch(
    `${API_URL}/api/v1/bookings/${encodeURIComponent(normalizedBookingId)}`,
    {
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const { message: backendMessage, code } = await readApiError(
      response,
      "Booking could not be loaded.",
    );
    throw new BookingLookupError({
      status: response.status,
      code: code || "BOOKING_LOAD_FAILED",
      message:
        BOOKING_LOOKUP_STATUS_MESSAGES[response.status] ?? backendMessage,
      backendMessage,
    });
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
