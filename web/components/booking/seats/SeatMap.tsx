import { ArrowUp, DoorOpen, Accessibility } from "lucide-react";

import { SeatItem } from "@/components/booking/seats/SeatItem";
import type { TripSeat } from "@/types/seat";

type SeatMapProps = {
  seats: TripSeat[];
  selectedSeatNumbers: number[];
  onToggle: (seatNumber: number) => void;
};

function chunkSeats(seats: TripSeat[], size: number) {
  const rows: TripSeat[][] = [];

  for (let index = 0; index < seats.length; index += size) {
    rows.push(seats.slice(index, index + size));
  }

  return rows;
}

export function SeatMap({ seats, selectedSeatNumbers, onToggle }: SeatMapProps) {
  const rows = chunkSeats(seats, 4);

  return (
    <div aria-label="Coach seat map" className="mx-auto max-w-3xl">
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-sm border border-track-mist bg-[#F7F9F8] px-3 py-2 text-[0.72rem] text-signal-navy">
          <ArrowUp className="h-4 w-4 text-signal-amber" aria-hidden="true" />
          <span className="font-medium">Direction of travel</span>
          <span className="text-[#61747B]">Front of train</span>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[620px] rounded-[1.25rem] border border-track-mist bg-[#FBFCFA] px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between border-b border-dashed border-track-mist pb-3">
            <div className="inline-flex items-center gap-2 text-[0.68rem] text-[#61747B]">
              <DoorOpen className="h-4 w-4" aria-hidden="true" />
              <span>Front door</span>
            </div>
            <div className="inline-flex items-center gap-2 text-[0.68rem] text-[#61747B]">
      
              <span>Priority space near door</span>
            </div>
            <div className="inline-flex items-center gap-2 text-[0.68rem] text-[#61747B]">
              <span>Front door</span>
              <DoorOpen className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-[52px_minmax(0,1fr)_52px_minmax(0,1fr)_52px] items-center gap-x-3">
            <div className="text-center font-mono text-[0.62rem] tracking-[0.08em] text-[#61747B] uppercase">
              Window
            </div>
            <div className="grid grid-cols-2 gap-2 text-center font-mono text-[0.62rem] tracking-[0.08em] text-[#61747B] uppercase">
              <span>A</span>
              <span>B</span>
            </div>
            <div className="text-center font-mono text-[0.62rem] tracking-[0.08em] text-[#61747B] uppercase">
              Aisle
            </div>
            <div className="grid grid-cols-2 gap-2 text-center font-mono text-[0.62rem] tracking-[0.08em] text-[#61747B] uppercase">
              <span>C</span>
              <span>D</span>
            </div>
            <div className="text-center font-mono text-[0.62rem] tracking-[0.08em] text-[#61747B] uppercase">
              Window
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {rows.map((row, rowIndex) => {
              const [leftWindow, leftAisle, rightAisle, rightWindow] = row;
              const rowNumber = rowIndex + 1;

              return (
                <div
                  key={rowNumber}
                  className="grid grid-cols-[52px_minmax(0,1fr)_52px_minmax(0,1fr)_52px] items-center gap-x-3"
                >
                  <div className="flex items-center justify-center" aria-hidden="true">
                    <span className="h-px w-8 bg-[#AFC0C7]" />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {leftWindow ? (
                      <SeatItem
                        seat={leftWindow}
                        selected={selectedSeatNumbers.includes(leftWindow.seatNumber)}
                        onToggle={onToggle}
                      />
                    ) : (
                      <div />
                    )}
                    {leftAisle ? (
                      <SeatItem
                        seat={leftAisle}
                        selected={selectedSeatNumbers.includes(leftAisle.seatNumber)}
                        onToggle={onToggle}
                      />
                    ) : (
                      <div />
                    )}
                  </div>

                  <div className="flex items-center justify-center">
                    <span className="font-mono text-[0.62rem] text-[#8A969A]">
                      {String(rowNumber).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {rightAisle ? (
                      <SeatItem
                        seat={rightAisle}
                        selected={selectedSeatNumbers.includes(rightAisle.seatNumber)}
                        onToggle={onToggle}
                      />
                    ) : (
                      <div />
                    )}
                    {rightWindow ? (
                      <SeatItem
                        seat={rightWindow}
                        selected={selectedSeatNumbers.includes(rightWindow.seatNumber)}
                        onToggle={onToggle}
                      />
                    ) : (
                      <div />
                    )}
                  </div>

                  <div className="flex items-center justify-center" aria-hidden="true">
                    <span className="h-px w-8 bg-[#AFC0C7]" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-dashed border-track-mist pt-3">
            <div className="inline-flex items-center gap-2 text-[0.68rem] text-[#61747B]">
              <DoorOpen className="h-4 w-4" aria-hidden="true" />
              <span>Rear door</span>
            </div>
            <p className="text-[0.68rem] text-[#61747B]">
              A and D are window seats. B and C are aisle seats.
            </p>
            <div className="inline-flex items-center gap-2 text-[0.68rem] text-[#61747B]">
              <span>Rear door</span>
              <DoorOpen className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
