import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingList } from "@/components/dashboard/booking-list";
import { StaffAccessGate } from "@/components/dashboard/staff-access-gate";

export const metadata: Metadata = {
  title: "Bookings",
};

// Booking data is never static: fetch it per request for the current session.
export const dynamic = "force-dynamic";

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const pageParam = Array.isArray(params.page) ? params.page[0] : params.page;
  const page = Number.parseInt(pageParam ?? "1", 10);
  const safePage = Number.isFinite(page) && page > 0 ? page : 1;

  return (
    <StaffAccessGate>
      <div className="mx-auto max-w-6xl">
        <header className="max-w-2xl">
          <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Oversight</p>
          <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            All Bookings
          </h1>
          <p className="mt-3 text-sm leading-7 text-muted">
            Read-only view of every booking across the system, newest first.
          </p>
        </header>

        <Suspense fallback={<p className="mt-8 text-sm text-muted">Loading bookings...</p>}>
          <BookingList page={safePage} />
        </Suspense>
      </div>
    </StaffAccessGate>
  );
}
