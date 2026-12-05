import { cn } from "@/lib/utils";
import type { TripSeat } from "@/types/seat";

type SeatItemProps = {
  seat: TripSeat;
  selected: boolean;
  onToggle: (seatNumber: number) => void;
};

const statusLabel: Record<TripSeat["status"], string> = {
  available: "Available",
  held: "Held",
  booked: "Booked",
};

export function SeatItem({ seat, selected, onToggle }: SeatItemProps) {
  const isAvailable = seat.status === "available";
  const isSelectable = isAvailable || selected;

  return (
    <button
      type="button"
      aria-label={`Seat ${seat.seatNumber}, ${selected ? "selected" : statusLabel[seat.status].toLowerCase()}`}
      aria-pressed={selected}
      disabled={!isSelectable}
      onClick={() => onToggle(seat.seatNumber)}
      className={cn(
        "flex aspect-square w-full items-center justify-center rounded-sm border font-mono text-[0.72rem] font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal-navy/25",
        selected &&
          "border-signal-navy bg-signal-navy text-white hover:bg-[#1d4f67]",
        !selected &&
          isAvailable &&
          "border-track-mist bg-white text-signal-navy hover:border-signal-navy/40 hover:bg-[#F4F8F7]",
        seat.status === "held" &&
          !selected &&
          "cursor-not-allowed border-[#E6C97A] bg-[#FBF3DC] text-[#8A6508]",
        seat.status === "booked" &&
          !selected &&
          "cursor-not-allowed border-[#9BCDBF] bg-[#EAF5F1] text-platform-green",
        !isSelectable && "disabled:opacity-100",
      )}
    >
      <span aria-hidden="true">{seat.seatNumber}</span>
    </button>
  );
}
