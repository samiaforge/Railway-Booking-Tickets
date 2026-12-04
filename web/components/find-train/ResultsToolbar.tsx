"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";

import { formatCheckedTime } from "@/lib/trip-utils";
import type { TripSort } from "@/types/trip";

type ResultsToolbarProps = {
  count: number;
  updatedAt: Date | null;
  sortBy: TripSort;
  filtersOpen: boolean;
  activeFilterCount: number;
  onSortChange: (sort: TripSort) => void;
  onToggleFilters: () => void;
};

const sortOptions: Array<{ value: TripSort; label: string }> = [
  { value: "departure", label: "Departure" },
  { value: "fare", label: "Lowest fare" },
  { value: "duration", label: "Duration" },
  { value: "seats", label: "Seats available" },
];

export function ResultsToolbar({
  count,
  updatedAt,
  sortBy,
  filtersOpen,
  activeFilterCount,
  onSortChange,
  onToggleFilters,
}: ResultsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-track-mist pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p aria-live="polite" className="text-sm font-medium text-signal-navy">
          {count} {count === 1 ? "trip" : "trips"}
        </p>
        {updatedAt ? (
          <p className="font-mono text-[0.64rem] text-[#61747B]">
            Availability checked {formatCheckedTime(updatedAt)}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleFilters}
          aria-expanded={filtersOpen}
          aria-controls="trip-filters"
          className="inline-flex h-9 items-center gap-2 rounded-sm border border-track-mist bg-white px-3 text-sm text-signal-navy transition-colors hover:bg-[#F4F6F3] lg:hidden"
        >
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
          Filters
          {activeFilterCount > 0 ? (
            <span className="font-mono text-[0.64rem] text-[#61747B]">
              ({activeFilterCount})
            </span>
          ) : null}
        </button>

        <label className="flex items-center gap-2 text-xs text-[#61747B]">
          Sort by
          <span className="relative">
            <select
              value={sortBy}
              onChange={(event) => onSortChange(event.target.value as TripSort)}
              className="h-9 appearance-none rounded-sm border border-track-mist bg-white pl-3 pr-8 text-sm text-signal-navy outline-none transition-colors focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61747B]"
            />
          </span>
        </label>
      </div>
    </div>
  );
}
