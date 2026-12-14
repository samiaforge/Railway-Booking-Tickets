import { getBookingsPage } from "@/lib/api/bookings";
import type { BookingDetail } from "@/types/booking";

export type BookingPagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
};

/**
 * Loads a page of bookings visible to the current session.
 * Staff receive all bookings; the API scopes passengers to their own.
 */
export async function loadBookings(
  page: number,
  pageSize: number,
): Promise<{
  bookings: BookingDetail[];
  pagination: BookingPagination | null;
  error: string | null;
}> {
  try {
    const result = await getBookingsPage(page, pageSize);
    return {
      bookings: result.bookings,
      pagination: result.pagination,
      error: null,
    };
  } catch (error) {
    return {
      bookings: [],
      pagination: null,
      error:
        error instanceof Error
          ? error.message
          : "Could not load bookings. Try refreshing.",
    };
  }
}
