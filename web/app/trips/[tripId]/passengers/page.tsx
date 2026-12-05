import { SiteNavbar } from "@/components/site-navbar";
import { BookingProgress } from "@/components/booking/BookingProgress";

export default function TripPassengersPage() {
  return (
    <div className="min-h-svh bg-[#F4F6F3] text-signal-navy">
      <SiteNavbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="space-y-4">
          <BookingProgress current="passengers" />
          <div>
            <p className="font-mono text-[0.66rem] tracking-[0.08em] text-[#61747B] uppercase">
              Passenger details
            </p>
            <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
              Passenger information
            </h1>
          </div>
        </div>
      </main>
    </div>
  );
}
